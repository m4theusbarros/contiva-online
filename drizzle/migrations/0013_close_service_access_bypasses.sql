CREATE OR REPLACE FUNCTION public.hosp_total(_res uuid)
RETURNS numeric LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT (r.check_out-r.check_in)*r.daily_rate-r.discount+r.fees
 +coalesce((SELECT sum(c.amount) FROM public.hosp_charges c WHERE c.reservation_id=r.id),0)
 FROM public.hosp_reservations r JOIN public.organizations o ON o.id=r.org_id
 WHERE r.id=_res AND o.kind='hospitality' AND public.org_has_role(r.org_id,ARRAY['owner','manager','finance','operator','viewer']::public.org_role[]);
$$;
CREATE POLICY finance_entitlement ON public.households AS RESTRICTIVE FOR ALL TO authenticated USING(public.has_access()) WITH CHECK(public.has_access());
CREATE POLICY finance_entitlement ON public.user_data AS RESTRICTIVE FOR ALL TO authenticated USING(public.has_access()) WITH CHECK(public.has_access());