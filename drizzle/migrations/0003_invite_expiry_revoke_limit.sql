ALTER TABLE public.households ADD COLUMN invite_expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days');

CREATE TABLE public.invite_attempts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX invite_attempts_user_at ON public.invite_attempts (user_id, at);
GRANT ALL ON public.invite_attempts TO service_role;
ALTER TABLE public.invite_attempts ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.invite_guard() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  DELETE FROM public.invite_attempts WHERE user_id = _uid AND at < now() - interval '1 hour';
  IF (SELECT count(*) FROM public.invite_attempts WHERE user_id = _uid) >= 10 THEN
    RAISE EXCEPTION 'too_many_attempts';
  END IF;
  INSERT INTO public.invite_attempts(user_id) VALUES (_uid);
END; $$;
REVOKE ALL ON FUNCTION public.invite_guard() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.invite_info(_code text)
RETURNS TABLE(owner_name text, has_partner boolean) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.invite_guard();
  RETURN QUERY SELECT COALESCE(NULLIF(p.name, ''), 'Alguém'), h.partner_id IS NOT NULL
  FROM public.households h LEFT JOIN public.profiles p ON p.id = h.owner_id
  WHERE h.invite_code = _code AND h.invite_expires_at > now();
END; $$;
REVOKE ALL ON FUNCTION public.invite_info(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.invite_info(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.join_household(_code text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _h public.households%ROWTYPE;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  SELECT * INTO _h FROM public.households WHERE invite_code = _code FOR UPDATE;
  IF FOUND AND (_h.owner_id = _uid OR _h.partner_id = _uid) THEN RETURN _h.id; END IF;
  PERFORM public.invite_guard();
  IF NOT FOUND OR _h.invite_expires_at <= now() THEN RAISE EXCEPTION 'invalid_code'; END IF;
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

CREATE OR REPLACE FUNCTION public.current_invite(_renew boolean DEFAULT false)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _code text;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  UPDATE public.households
    SET invite_code = encode(extensions.gen_random_bytes(12), 'hex'),
        invite_expires_at = now() + interval '7 days'
    WHERE owner_id = _uid AND (_renew OR invite_expires_at <= now());
  SELECT invite_code INTO _code FROM public.households WHERE owner_id = _uid ORDER BY created_at LIMIT 1;
  RETURN _code;
END; $$;
REVOKE ALL ON FUNCTION public.current_invite(boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_invite(boolean) TO authenticated;