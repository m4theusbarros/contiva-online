CREATE OR REPLACE FUNCTION public.subscription_matches_service(_product text, _service text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 SELECT coalesce(CASE _service WHEN 'finance' THEN _product IN ('individual_plan','casal_plan') WHEN 'restaurant' THEN _product='restaurant_plan' WHEN 'hospitality' THEN _product='hospitality_plan' ELSE false END,false);
$$;
CREATE OR REPLACE FUNCTION public.service_subscription_active(_uid uuid,_env text,_service text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS(SELECT 1 FROM public.subscriptions s WHERE s.user_id=_uid AND s.environment=_env AND public.subscription_matches_service(s.product_id,_service)
 AND ((s.status IN ('active','trialing','past_due') AND (s.current_period_end IS NULL OR s.current_period_end>now())) OR (s.status='canceled' AND s.current_period_end>now())));
$$;
REVOKE ALL ON FUNCTION public.service_subscription_active(uuid,text,text) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.sub_active(_uid uuid,_env text,_casal_only boolean)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT public.service_subscription_active(_uid,_env,'finance') AND (NOT _casal_only OR EXISTS(SELECT 1 FROM public.subscriptions s WHERE s.user_id=_uid AND s.environment=_env AND s.product_id='casal_plan'
 AND ((s.status IN ('active','trialing','past_due') AND (s.current_period_end IS NULL OR s.current_period_end>now())) OR (s.status='canceled' AND s.current_period_end>now()))));
$$;
CREATE OR REPLACE FUNCTION public.org_service_access(_org uuid,_env text DEFAULT 'live')
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE _kind text;
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS(SELECT 1 FROM public.organization_members WHERE org_id=_org AND user_id=auth.uid()) THEN RETURN 'none'; END IF;
 SELECT kind::text INTO _kind FROM public.organizations WHERE id=_org;
 IF _kind NOT IN ('restaurant','hospitality') THEN RETURN 'none'; END IF;
 IF EXISTS(SELECT 1 FROM public.organization_members m WHERE m.org_id=_org AND m.role='owner' AND public.service_subscription_active(m.user_id,_env,_kind)) THEN RETURN 'paid'; END IF;
 IF EXISTS(SELECT 1 FROM public.organization_members m JOIN public.profiles p ON p.id=m.user_id WHERE m.org_id=_org AND m.role='owner' AND p.trial_ends_at>now()) THEN RETURN 'trial'; END IF;
 RETURN 'expired';
END; $$;
REVOKE ALL ON FUNCTION public.org_service_access(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.org_service_access(uuid,text) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.org_has_service_access(_org uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT CASE WHEN (SELECT kind FROM public.organizations WHERE id=_org)='business' THEN public.org_role_of(_org) IS NOT NULL ELSE public.org_service_access(_org,'live') IN ('paid','trial') OR public.org_service_access(_org,'sandbox') IN ('paid','trial') END;
$$;
REVOKE ALL ON FUNCTION public.org_has_service_access(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.org_has_service_access(uuid) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.org_has_role(_org uuid,_roles public.org_role[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT coalesce(public.org_role_of(_org)=ANY(_roles),false) AND public.org_has_service_access(_org);
$$;
DO $$ DECLARE t record; expected text; BEGIN
 FOR t IN SELECT tablename FROM pg_tables WHERE schemaname='public' AND (tablename LIKE 'hosp\_%' ESCAPE '\' OR tablename LIKE 'rest\_%' ESCAPE '\') LOOP
 expected:=CASE WHEN t.tablename LIKE 'hosp%' THEN 'hospitality' ELSE 'restaurant' END;
 EXECUTE format('CREATE POLICY service_entitlement ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (public.org_has_service_access(org_id) AND EXISTS(SELECT 1 FROM public.organizations o WHERE o.id=org_id AND o.kind::text=%L)) WITH CHECK (public.org_has_service_access(org_id) AND EXISTS(SELECT 1 FROM public.organizations o WHERE o.id=org_id AND o.kind::text=%L))',t.tablename,expected,expected);
 END LOOP;
END; $$;
CREATE OR REPLACE FUNCTION public.my_business_service_access(_service text,_env text)
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR _service NOT IN ('restaurant','hospitality') THEN RETURN 'none'; END IF;
 IF public.service_subscription_active(auth.uid(),_env,_service) OR EXISTS(SELECT 1 FROM public.organization_members m JOIN public.organizations o ON o.id=m.org_id WHERE m.user_id=auth.uid() AND o.kind::text=_service AND public.org_service_access(o.id,_env)='paid') THEN RETURN 'paid'; END IF;
 IF EXISTS(SELECT 1 FROM public.profiles WHERE id=auth.uid() AND trial_ends_at>now()) OR EXISTS(SELECT 1 FROM public.organization_members m JOIN public.organizations o ON o.id=m.org_id WHERE m.user_id=auth.uid() AND o.kind::text=_service AND public.org_service_access(o.id,_env)='trial') THEN RETURN 'trial'; END IF;
 RETURN 'expired';
END; $$;
REVOKE ALL ON FUNCTION public.my_business_service_access(text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.my_business_service_access(text,text) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.my_service_access(check_env text DEFAULT 'live')
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT jsonb_build_object('finance',public.my_access(check_env),'restaurant',public.my_business_service_access('restaurant',check_env),'hospitality',public.my_business_service_access('hospitality',check_env));
$$;
REVOKE ALL ON FUNCTION public.my_service_access(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.my_service_access(text) TO authenticated,service_role;