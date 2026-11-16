CREATE TABLE public.service_entitlements (
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 service text NOT NULL CHECK(service IN ('finance','restaurant','hospitality')),
 permanent boolean NOT NULL DEFAULT false,
 trial_started_at timestamptz,
 trial_ends_at timestamptz,
 granted_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,service),
 CHECK ((trial_started_at IS NULL AND trial_ends_at IS NULL) OR (trial_started_at IS NOT NULL AND trial_ends_at = trial_started_at + interval '7 days'))
);
GRANT SELECT ON public.service_entitlements TO authenticated;
GRANT ALL ON public.service_entitlements TO service_role;
ALTER TABLE public.service_entitlements ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_entitlements_read ON public.service_entitlements FOR SELECT TO authenticated USING(user_id=auth.uid());
INSERT INTO public.service_entitlements(user_id,service,trial_started_at,trial_ends_at)
SELECT p.id,u.raw_user_meta_data->>'terms_service',p.trial_ends_at-interval '7 days',p.trial_ends_at
FROM public.profiles p JOIN auth.users u ON u.id=p.id
WHERE u.raw_user_meta_data->>'terms_service' IN ('finance','restaurant','hospitality') AND u.raw_user_meta_data->'terms_accepted'='true'::jsonb;
COMMENT ON COLUMN public.profiles.trial_ends_at IS 'DEPRECATED: access uses service_entitlements; retained for legacy information only';
CREATE OR REPLACE FUNCTION public.start_service_trial(_service text,_accepted boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE t timestamptz:=now();
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
 IF _accepted IS DISTINCT FROM true OR _service IS NULL OR _service NOT IN ('finance','restaurant','hospitality') THEN RAISE EXCEPTION 'invalid_trial'; END IF;
 INSERT INTO public.service_entitlements(user_id,service,trial_started_at,trial_ends_at) VALUES(auth.uid(),_service,t,t+interval '7 days') ON CONFLICT(user_id,service) DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.start_service_trial(text,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.start_service_trial(text,boolean) TO authenticated;
CREATE OR REPLACE FUNCTION public.record_signup_terms() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE t timestamptz:=now();
BEGIN
 IF NEW.raw_user_meta_data->'terms_accepted'='true'::jsonb AND NEW.raw_user_meta_data->>'terms_version'='2026-11-16' AND NEW.raw_user_meta_data->>'terms_service' IN ('finance','restaurant','hospitality') THEN
 INSERT INTO public.terms_acceptances(user_id,service,terms_version,source) VALUES(NEW.id,NEW.raw_user_meta_data->>'terms_service','2026-11-16','email_signup');
 INSERT INTO public.profiles(id,name,email) VALUES(NEW.id,coalesce(NEW.raw_user_meta_data->>'name',''),NEW.email) ON CONFLICT(id) DO NOTHING;
 INSERT INTO public.service_entitlements(user_id,service,trial_started_at,trial_ends_at) VALUES(NEW.id,NEW.raw_user_meta_data->>'terms_service',t,t+interval '7 days') ON CONFLICT(user_id,service) DO NOTHING;
 END IF; RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.service_subscription_active(_uid uuid,_env text,_service text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS(SELECT 1 FROM public.service_entitlements WHERE user_id=_uid AND service=_service AND permanent)
 OR EXISTS(SELECT 1 FROM public.subscriptions s WHERE s.user_id=_uid AND s.environment=_env AND public.subscription_matches_service(s.product_id,_service)
 AND ((s.status IN ('active','trialing','past_due') AND (s.current_period_end IS NULL OR s.current_period_end>now())) OR (s.status='canceled' AND s.current_period_end>now())));
$$;
CREATE OR REPLACE FUNCTION public.sub_active(_uid uuid,_env text,_casal_only boolean) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT public.service_subscription_active(_uid,_env,'finance') AND (NOT _casal_only OR EXISTS(SELECT 1 FROM public.service_entitlements WHERE user_id=_uid AND service='finance' AND permanent) OR EXISTS(SELECT 1 FROM public.subscriptions s WHERE s.user_id=_uid AND s.environment=_env AND s.product_id='casal_plan' AND ((s.status IN ('active','trialing','past_due') AND (s.current_period_end IS NULL OR s.current_period_end>now())) OR (s.status='canceled' AND s.current_period_end>now()))));
$$;
CREATE OR REPLACE FUNCTION public.my_access(check_env text DEFAULT 'live') RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE _uid uuid:=auth.uid(); _mate uuid;
BEGIN
 IF _uid IS NULL THEN RETURN 'none'; END IF;
 IF public.sub_active(_uid,check_env,false) THEN RETURN 'paid'; END IF;
 SELECT CASE WHEN owner_id=_uid THEN partner_id ELSE owner_id END INTO _mate FROM public.households WHERE owner_id=_uid OR partner_id=_uid LIMIT 1;
 IF _mate IS NOT NULL AND public.sub_active(_mate,check_env,true) THEN RETURN 'paid'; END IF;
 IF EXISTS(SELECT 1 FROM public.service_entitlements WHERE user_id=_uid AND service='finance' AND trial_ends_at>now()) THEN RETURN 'trial'; END IF;
 RETURN 'expired';
END $$;
CREATE OR REPLACE FUNCTION public.org_service_access(_org uuid,_env text DEFAULT 'live') RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE _kind text;
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS(SELECT 1 FROM public.organization_members WHERE org_id=_org AND user_id=auth.uid()) THEN RETURN 'none'; END IF;
 SELECT kind::text INTO _kind FROM public.organizations WHERE id=_org;
 IF _kind NOT IN ('restaurant','hospitality') THEN RETURN 'none'; END IF;
 IF public.service_subscription_active(auth.uid(),_env,_kind) AND EXISTS(SELECT 1 FROM public.service_entitlements WHERE user_id=auth.uid() AND service=_kind AND permanent) THEN RETURN 'paid'; END IF;
 IF EXISTS(SELECT 1 FROM public.organization_members m WHERE m.org_id=_org AND m.role='owner' AND public.service_subscription_active(m.user_id,_env,_kind)) THEN RETURN 'paid'; END IF;
 IF EXISTS(SELECT 1 FROM public.organization_members m JOIN public.service_entitlements e ON e.user_id=m.user_id AND e.service=_kind WHERE m.org_id=_org AND m.role='owner' AND e.trial_ends_at>now()) THEN RETURN 'trial'; END IF;
 RETURN 'expired';
END $$;
CREATE OR REPLACE FUNCTION public.my_business_service_access(_service text,_env text) RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR _service NOT IN ('restaurant','hospitality') THEN RETURN 'none'; END IF;
 IF public.service_subscription_active(auth.uid(),_env,_service) OR EXISTS(SELECT 1 FROM public.organization_members m JOIN public.organizations o ON o.id=m.org_id WHERE m.user_id=auth.uid() AND o.kind::text=_service AND public.org_service_access(o.id,_env)='paid') THEN RETURN 'paid'; END IF;
 IF EXISTS(SELECT 1 FROM public.service_entitlements WHERE user_id=auth.uid() AND service=_service AND trial_ends_at>now()) OR EXISTS(SELECT 1 FROM public.organization_members m JOIN public.organizations o ON o.id=m.org_id WHERE m.user_id=auth.uid() AND o.kind::text=_service AND public.org_service_access(o.id,_env)='trial') THEN RETURN 'trial'; END IF;
 RETURN 'expired';
END $$;