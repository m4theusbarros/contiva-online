-- Profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  email text,
  plan text NOT NULL DEFAULT 'trial',
  trial_ends_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (name) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Households (shared "casa")
CREATE TABLE public.households (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL UNIQUE,
  partner_id uuid UNIQUE,
  invite_code text NOT NULL UNIQUE DEFAULT substr(md5(random()::text || clock_timestamp()::text), 1, 12),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, DELETE ON public.households TO authenticated;
GRANT INSERT (owner_id, data) ON public.households TO authenticated;
GRANT UPDATE (data, updated_at) ON public.households TO authenticated;
GRANT ALL ON public.households TO service_role;
ALTER TABLE public.households ENABLE ROW LEVEL SECURITY;

CREATE POLICY "members read household" ON public.households FOR SELECT TO authenticated
  USING (auth.uid() = owner_id OR auth.uid() = partner_id);
CREATE POLICY "owner creates household" ON public.households FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "members update household" ON public.households FOR UPDATE TO authenticated
  USING (auth.uid() = owner_id OR auth.uid() = partner_id)
  WITH CHECK (auth.uid() = owner_id OR auth.uid() = partner_id);
CREATE POLICY "owner deletes household" ON public.households FOR DELETE TO authenticated
  USING (auth.uid() = owner_id);

-- Private per-user data
CREATE TABLE public.user_data (
  user_id uuid PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_data TO authenticated;
GRANT ALL ON public.user_data TO service_role;
ALTER TABLE public.user_data ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own data select" ON public.user_data FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own data insert" ON public.user_data FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own data update" ON public.user_data FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own data delete" ON public.user_data FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Housemate check (security definer avoids recursive RLS)
CREATE OR REPLACE FUNCTION public.is_housemate(_other uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.households h
    WHERE (h.owner_id = auth.uid() AND h.partner_id = _other)
       OR (h.partner_id = auth.uid() AND h.owner_id = _other)
  );
$$;

CREATE POLICY "read own or housemate profile" ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = id OR public.is_housemate(id));
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Join a household by invite code
CREATE OR REPLACE FUNCTION public.join_household(_code text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _h public.households%ROWTYPE;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  SELECT * INTO _h FROM public.households WHERE invite_code = _code;
  IF NOT FOUND THEN RAISE EXCEPTION 'invalid_code'; END IF;
  IF _h.owner_id = _uid OR _h.partner_id = _uid THEN RETURN _h.id; END IF;
  IF _h.partner_id IS NOT NULL THEN RAISE EXCEPTION 'household_full'; END IF;
  IF EXISTS (SELECT 1 FROM public.households WHERE owner_id = _uid AND partner_id IS NOT NULL) THEN
    RAISE EXCEPTION 'already_shared';
  END IF;
  IF EXISTS (SELECT 1 FROM public.households WHERE partner_id = _uid) THEN
    RAISE EXCEPTION 'already_member';
  END IF;
  DELETE FROM public.households WHERE owner_id = _uid AND partner_id IS NULL;
  UPDATE public.households SET partner_id = _uid, updated_at = now() WHERE id = _h.id;
  RETURN _h.id;
END;
$$;
REVOKE ALL ON FUNCTION public.join_household(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_household(text) TO authenticated;

-- Peek at an invite (who invited) without joining
CREATE OR REPLACE FUNCTION public.invite_info(_code text)
RETURNS TABLE(owner_name text, has_partner boolean) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(NULLIF(p.name, ''), 'Alguém'), h.partner_id IS NOT NULL
  FROM public.households h LEFT JOIN public.profiles p ON p.id = h.owner_id
  WHERE h.invite_code = _code;
$$;
REVOKE ALL ON FUNCTION public.invite_info(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.invite_info(text) TO authenticated;

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1), ''),
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Live updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.households;
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_data;