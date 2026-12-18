ALTER TABLE public.profiles ADD COLUMN avatar_data text;
ALTER TABLE public.profiles ADD CONSTRAINT profile_avatar_raster CHECK (avatar_data IS NULL OR (length(avatar_data) <= 250000 AND avatar_data ~ '^data:image/png;base64,[A-Za-z0-9+/=]+$'));
GRANT SELECT (avatar_data), UPDATE (avatar_data) ON public.profiles TO authenticated;
CREATE OR REPLACE FUNCTION public.record_signup_terms() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public AS $$
DECLARE t timestamptz:=now(); s text:=NEW.raw_user_meta_data->>'terms_service';
BEGIN
 IF NEW.raw_user_meta_data->'terms_accepted'='true'::jsonb AND NEW.raw_user_meta_data->>'terms_version'='2026-11-16' AND s IN ('account','finance','restaurant','hospitality') THEN
 INSERT INTO public.profiles(id,name,email) VALUES(NEW.id,coalesce(NEW.raw_user_meta_data->>'name',''),NEW.email) ON CONFLICT(id) DO NOTHING;
 INSERT INTO public.terms_acceptances(user_id,service,terms_version,source) VALUES(NEW.id,s,'2026-11-16','email_signup');
 IF s <> 'account' THEN
 INSERT INTO public.service_entitlements(user_id,service,trial_started_at,trial_ends_at) VALUES(NEW.id,s,t,t+interval '7 days') ON CONFLICT(user_id,service) DO NOTHING;
 END IF;
 END IF; RETURN NEW;
END; $$;