ALTER TABLE public.organizations ADD COLUMN archived_at timestamptz;
CREATE OR REPLACE FUNCTION public.manage_company(_org uuid, _action text, _name text DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _role public.org_role; _company public.organizations;
BEGIN
 SELECT * INTO _company FROM public.organizations WHERE id=_org FOR UPDATE;
 SELECT role INTO _role FROM public.organization_members WHERE org_id=_org AND user_id=auth.uid();
 IF auth.uid() IS NULL OR _role IS NULL OR _company.id IS NULL OR _company.archived_at IS NOT NULL OR _company.kind::text NOT IN ('restaurant','hospitality') THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF _action='rename' THEN
  IF _role NOT IN ('owner','manager') THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF _name IS NULL OR length(trim(_name)) NOT BETWEEN 1 AND 120 THEN RAISE EXCEPTION 'invalid_name'; END IF;
  UPDATE public.organizations SET name=trim(_name), updated_at=now() WHERE id=_org;
 ELSIF _action='archive' THEN
  IF _role<>'owner' THEN RAISE EXCEPTION 'forbidden'; END IF;
  UPDATE public.organizations SET archived_at=now(), updated_at=now() WHERE id=_org;
 ELSE RAISE EXCEPTION 'invalid_action'; END IF;
 INSERT INTO public.audit_log(org_id,actor_id,action,entity,entity_id) VALUES(_org,auth.uid(),_action,'organization',_org::text);
END $$;
REVOKE ALL ON FUNCTION public.manage_company(uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.manage_company(uuid,text,text) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.org_service_access(_org uuid, _env text DEFAULT 'live') RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE _kind text;
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS(SELECT 1 FROM public.organization_members WHERE org_id=_org AND user_id=auth.uid()) THEN RETURN 'none'; END IF;
 SELECT kind::text INTO _kind FROM public.organizations WHERE id=_org AND archived_at IS NULL;
 IF _kind IS NULL OR _kind NOT IN ('restaurant','hospitality') THEN RETURN 'none'; END IF;
 IF public.service_subscription_active(auth.uid(),_env,_kind) AND EXISTS(SELECT 1 FROM public.service_entitlements WHERE user_id=auth.uid() AND service=_kind AND permanent) THEN RETURN 'paid'; END IF;
 IF EXISTS(SELECT 1 FROM public.organization_members m WHERE m.org_id=_org AND m.role='owner' AND public.service_subscription_active(m.user_id,_env,_kind)) THEN RETURN 'paid'; END IF;
 IF EXISTS(SELECT 1 FROM public.organization_members m JOIN public.service_entitlements e ON e.user_id=m.user_id AND e.service=_kind WHERE m.org_id=_org AND m.role='owner' AND e.trial_ends_at>now()) THEN RETURN 'trial'; END IF;
 RETURN 'expired';
END $$;
CREATE OR REPLACE FUNCTION public.company_archive_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
 IF current_user IN ('authenticated','anon') AND (NEW.archived_at IS DISTINCT FROM OLD.archived_at OR NEW.kind IS DISTINCT FROM OLD.kind) THEN RAISE EXCEPTION 'forbidden'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER company_archive_guard BEFORE UPDATE ON public.organizations FOR EACH ROW EXECUTE FUNCTION public.company_archive_guard();