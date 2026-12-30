CREATE FUNCTION public.bs_professional_totals(_org uuid,_from date,_to date) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.bs_allowed(_org,'financeiro','view') THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF _from IS NULL OR _to IS NULL OR _to<_from OR _to-_from>366 THEN RAISE EXCEPTION 'invalid_period'; END IF;
 RETURN (WITH sold AS (
  SELECT a.professional_id AS pid,s.method,s.amount,s.commission FROM public.bs_sales s
  JOIN public.bs_appointments a ON a.id=s.appointment_id AND a.org_id=s.org_id
  WHERE s.org_id=_org AND s.reversed_at IS NULL AND (s.paid_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _from AND _to
 ), totals AS (SELECT pid,sum(amount) amount,sum(commission) commission,count(*) attended FROM sold GROUP BY pid),
 methods AS (SELECT pid,jsonb_agg(jsonb_build_object('method',method,'amount',amount) ORDER BY amount DESC,method) list FROM (SELECT pid,method,sum(amount) amount FROM sold GROUP BY pid,method) m GROUP BY pid)
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'active',p.active,'revenue',coalesce(t.amount,0),'commission',coalesce(t.commission,0),'attended',coalesce(t.attended,0),'methods',coalesce(m.list,'[]'::jsonb)) ORDER BY coalesce(t.amount,0) DESC,p.name,p.id),'[]'::jsonb)
 FROM public.bs_professionals p LEFT JOIN totals t ON t.pid=p.id LEFT JOIN methods m ON m.pid=p.id
 WHERE p.org_id=_org AND (p.active OR t.pid IS NOT NULL));
END $$;

CREATE FUNCTION public.bs_professional_receipts(_org uuid,_professional uuid,_from date,_to date,_page integer DEFAULT 0) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.bs_allowed(_org,'financeiro','view') THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF _from IS NULL OR _to IS NULL OR _to<_from OR _to-_from>366 OR _page IS NULL OR _page<0 OR _page>100000 THEN RAISE EXCEPTION 'invalid_period'; END IF;
 RETURN (SELECT coalesce(jsonb_agg(r ORDER BY r.paid_at DESC,r.id),'[]'::jsonb) FROM (
  SELECT s.id,s.paid_at,s.amount,s.commission,s.commission_rate,s.method,
   (SELECT string_agg(i.name||CASE WHEN i.quantity>1 THEN ' × '||i.quantity ELSE '' END,' + ' ORDER BY i.name) FROM public.bs_appointment_items i WHERE i.appointment_id=a.id) AS items
  FROM public.bs_sales s JOIN public.bs_appointments a ON a.id=s.appointment_id AND a.org_id=s.org_id
  WHERE s.org_id=_org AND a.professional_id=_professional AND s.reversed_at IS NULL AND (s.paid_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _from AND _to
  ORDER BY s.paid_at DESC,s.id LIMIT 50 OFFSET _page*50) r);
END $$;
REVOKE ALL ON FUNCTION public.bs_professional_totals(uuid,date,date),public.bs_professional_receipts(uuid,uuid,date,date,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.bs_professional_totals(uuid,date,date),public.bs_professional_receipts(uuid,uuid,date,date,integer) TO authenticated;