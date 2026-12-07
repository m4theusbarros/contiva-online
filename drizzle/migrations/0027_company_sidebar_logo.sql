ALTER TABLE public.organizations ADD COLUMN logo_data text;
ALTER TABLE public.organizations ADD CONSTRAINT organizations_logo_raster CHECK (logo_data IS NULL OR (length(logo_data) <= 250000 AND logo_data ~ '^data:image/png;base64,[A-Za-z0-9+/]+={0,2}$'));
CREATE OR REPLACE FUNCTION public.set_company_logo(_org uuid, _logo text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE _company public.organizations; _role public.org_role;
BEGIN
 SELECT * INTO _company FROM public.organizations WHERE id=_org FOR UPDATE;
 SELECT role INTO _role FROM public.organization_members WHERE org_id=_org AND user_id=auth.uid();
 IF auth.uid() IS NULL OR _role IS NULL OR _role NOT IN ('owner','manager') OR _company.id IS NULL OR _company.archived_at IS NOT NULL OR _company.kind::text NOT IN ('restaurant','hospitality') THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF _logo IS NOT NULL AND (length(_logo)>250000 OR _logo !~ '^data:image/png;base64,[A-Za-z0-9+/]+={0,2}$') THEN RAISE EXCEPTION 'invalid_logo'; END IF;
 UPDATE public.organizations SET logo_data=_logo, updated_at=now() WHERE id=_org;
 INSERT INTO public.audit_log(org_id,actor_id,action,entity,entity_id) VALUES(_org,auth.uid(),'logo_update','organization',_org::text);
END $$;
REVOKE ALL ON FUNCTION public.set_company_logo(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_company_logo(uuid,text) TO authenticated,service_role;
GRANT SELECT (logo_data) ON public.organizations TO authenticated;
COMMENT ON COLUMN public.organizations.logo_data IS 'Tenant sidebar logo: normalized small PNG, changed through set_company_logo.';