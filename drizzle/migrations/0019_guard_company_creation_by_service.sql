CREATE OR REPLACE FUNCTION public.can_create_organization(_kind public.org_kind, _env text DEFAULT 'live') RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO public AS $$
 SELECT auth.uid() IS NOT NULL AND _kind::text IN ('restaurant','hospitality') AND _env IN ('sandbox','live') AND (
 public.service_subscription_active(auth.uid(),_env,_kind::text)
 OR EXISTS(SELECT 1 FROM public.service_entitlements WHERE user_id=auth.uid() AND service=_kind::text AND trial_ends_at>now())
 );
$$;
REVOKE ALL ON FUNCTION public.can_create_organization(public.org_kind,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.can_create_organization(public.org_kind,text) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.create_organization(_name text, _kind public.org_kind, _env text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public AS $$
DECLARE _id uuid;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
 IF NOT public.can_create_organization(_kind,_env) THEN RAISE EXCEPTION 'service_access_required'; END IF;
 IF _name IS NULL OR length(trim(_name)) NOT BETWEEN 1 AND 120 THEN RAISE EXCEPTION 'invalid_name'; END IF;
 INSERT INTO public.organizations(name,kind,created_by) VALUES(trim(_name),_kind,auth.uid()) RETURNING id INTO _id;
 INSERT INTO public.organization_members(org_id,user_id,role) VALUES(_id,auth.uid(),'owner');
 INSERT INTO public.audit_log(org_id,actor_id,action,entity,entity_id) VALUES(_id,auth.uid(),'create','organization',_id::text);
 RETURN _id;
END;
$$;
REVOKE ALL ON FUNCTION public.create_organization(text,public.org_kind,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.create_organization(text,public.org_kind,text) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.create_organization(_name text,_kind public.org_kind) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public AS $$
BEGIN RETURN public.create_organization(_name,_kind,'live'); END;
$$;
REVOKE ALL ON FUNCTION public.create_organization(text,public.org_kind) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.create_organization(text,public.org_kind) TO authenticated,service_role;