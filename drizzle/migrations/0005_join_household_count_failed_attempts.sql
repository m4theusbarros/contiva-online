CREATE OR REPLACE FUNCTION public.join_household(_code text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _h public.households%ROWTYPE;
  _found boolean;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  SELECT * INTO _h FROM public.households WHERE invite_code = _code FOR UPDATE;
  _found := FOUND;
  IF _found AND (_h.owner_id = _uid OR _h.partner_id = _uid) THEN RETURN _h.id; END IF;
  PERFORM public.invite_guard();
  -- Return NULL (not an exception) so the recorded attempt is kept.
  IF NOT _found OR _h.invite_expires_at <= now() THEN RETURN NULL; END IF;
  IF _h.partner_id IS NOT NULL THEN RAISE EXCEPTION 'household_full'; END IF;
  IF EXISTS (SELECT 1 FROM public.households WHERE owner_id = _uid AND partner_id IS NOT NULL) THEN
    RAISE EXCEPTION 'already_shared';
  END IF;
  IF EXISTS (SELECT 1 FROM public.households WHERE partner_id = _uid) THEN
    RAISE EXCEPTION 'already_member';
  END IF;
  DELETE FROM public.households WHERE owner_id = _uid AND partner_id IS NULL;
  UPDATE public.households SET partner_id = _uid, updated_at = now(),
    invite_code = encode(extensions.gen_random_bytes(12), 'hex') WHERE id = _h.id;
  RETURN _h.id;
END; $$;
REVOKE ALL ON FUNCTION public.join_household(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_household(text) TO authenticated;