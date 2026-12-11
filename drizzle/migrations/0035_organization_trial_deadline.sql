CREATE OR REPLACE FUNCTION public.org_trial_ends_at(_org uuid) RETURNS timestamptz LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT max(e.trial_ends_at) FROM public.organizations o
 JOIN public.organization_members m ON m.org_id=o.id AND m.role='owner' AND m.active
 JOIN public.service_entitlements e ON e.user_id=m.user_id AND e.service=o.kind::text
 WHERE o.id=_org AND o.archived_at IS NULL AND o.kind::text IN ('restaurant','hospitality')
 AND auth.uid() IS NOT NULL AND public.org_role_of(_org) IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION public.org_trial_ends_at(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.org_trial_ends_at(uuid) TO authenticated;