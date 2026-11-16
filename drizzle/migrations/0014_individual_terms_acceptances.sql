CREATE TABLE public.terms_acceptances (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, service text NOT NULL CHECK(service IN ('finance','restaurant','hospitality')), terms_version text NOT NULL CHECK(terms_version='2026-11-16'), accepted_at timestamptz NOT NULL DEFAULT clock_timestamp(), source text NOT NULL CHECK(source IN ('email_signup','explicit_authenticated')), UNIQUE(user_id,service,terms_version));
GRANT SELECT ON public.terms_acceptances TO authenticated;
GRANT ALL ON public.terms_acceptances TO service_role;
ALTER TABLE public.terms_acceptances ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_acceptance_read ON public.terms_acceptances FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE FUNCTION public.record_terms_acceptance(_service text,_version text,_accepted boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
IF _accepted IS DISTINCT FROM true OR _version IS DISTINCT FROM '2026-11-16' OR _service IS NULL OR _service NOT IN ('finance','restaurant','hospitality') THEN RAISE EXCEPTION 'invalid_acceptance'; END IF;
INSERT INTO public.terms_acceptances(user_id,service,terms_version,source) VALUES(auth.uid(),_service,_version,'explicit_authenticated') ON CONFLICT(user_id,service,terms_version) DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.record_terms_acceptance(text,text,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_terms_acceptance(text,text,boolean) TO authenticated;
CREATE FUNCTION public.record_signup_terms() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF NEW.raw_user_meta_data->'terms_accepted'='true'::jsonb AND NEW.raw_user_meta_data->>'terms_version'='2026-11-16' AND NEW.raw_user_meta_data->>'terms_service' IN ('finance','restaurant','hospitality') THEN
INSERT INTO public.terms_acceptances(user_id,service,terms_version,source) VALUES(NEW.id,NEW.raw_user_meta_data->>'terms_service','2026-11-16','email_signup');
END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.record_signup_terms() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER contiva_signup_terms AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.record_signup_terms();