CREATE FUNCTION public.rest_remove_closed_order(_order uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.rest_orders; snap jsonb;
BEGIN
 SELECT * INTO o FROM public.rest_orders WHERE id=_order FOR UPDATE;
 IF NOT FOUND OR NOT public.org_has_role(o.org_id,ARRAY['owner','manager']::public.org_role[]) OR NOT public.org_can(o.org_id,'pedidos','delete') OR NOT public.org_can(o.org_id,'pedidos','edit') THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF o.status<>'closed' THEN RAISE EXCEPTION 'invalid_status'; END IF;
 SELECT jsonb_build_object('closed_at',o.closed_at,
   'items',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',i.id,'name',i.name,'quantity',i.quantity,'unit_price',i.unit_price,'weight_kg',i.weight_kg,'price_per_kg',i.price_per_kg)),'[]'::jsonb) FROM public.rest_order_items i WHERE i.order_id=o.id),
   'sale_costs',(SELECT coalesce(jsonb_agg(to_jsonb(c)),'[]'::jsonb) FROM public.rest_sale_costs c WHERE c.order_id=o.id)) INTO snap;
 DELETE FROM public.rest_sale_costs WHERE order_id=o.id AND org_id=o.org_id;
 -- Keeps closed_at; the status trigger returns consumed ingredients to stock.
 UPDATE public.rest_orders SET status='cancelled' WHERE id=o.id;
 INSERT INTO public.audit_log(org_id,actor_id,action,entity,entity_id,details) VALUES(o.org_id,auth.uid(),'closed_order_removed','rest_orders',o.id::text,snap);
END $$;
REVOKE ALL ON FUNCTION public.rest_remove_closed_order(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.rest_remove_closed_order(uuid) TO authenticated,service_role;

DROP FUNCTION public.hosp_remove_reservation(uuid);
CREATE FUNCTION public.hosp_remove_reservation(_reservation uuid, _refund boolean DEFAULT false) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.hosp_reservations; m record; refunded numeric:=0;
BEGIN
 SELECT * INTO r FROM public.hosp_reservations WHERE id=_reservation FOR UPDATE;
 IF NOT FOUND OR NOT public.org_has_role(r.org_id,ARRAY['owner','manager']::public.org_role[]) OR NOT public.org_can(r.org_id,'reservas','delete') OR NOT public.org_can(r.org_id,'reservas','edit') THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF r.status NOT IN ('booked','checked_in','checked_out') THEN RAISE EXCEPTION 'invalid_status'; END IF;
 IF coalesce(_refund,false) THEN
  FOR m IN SELECT p.method, sum(CASE WHEN p.kind='payment' THEN p.amount ELSE -p.amount END) AS net, coalesce(max(p.paid_at) FILTER (WHERE p.kind='payment'),now()) AS at
   FROM public.hosp_payments p WHERE p.reservation_id=r.id AND p.org_id=r.org_id
    AND NOT EXISTS(SELECT 1 FROM public.hosp_payment_corrections c WHERE c.original_id=p.id OR c.reversal_id=p.id)
   GROUP BY p.method HAVING sum(CASE WHEN p.kind='payment' THEN p.amount ELSE -p.amount END)>0 LOOP
   INSERT INTO public.hosp_payments(org_id,reservation_id,kind,method,amount,fee,paid_at) VALUES(r.org_id,r.id,'refund',m.method,m.net,0,m.at);
   refunded:=refunded+m.net;
  END LOOP;
 END IF;
 UPDATE public.hosp_reservations SET status='cancelled',cancelled_at=now() WHERE id=r.id;
 IF r.status='checked_in' THEN UPDATE public.hosp_rooms SET status='available' WHERE id=r.room_id AND org_id=r.org_id AND status='occupied'; END IF;
 INSERT INTO public.audit_log(org_id,actor_id,action,entity,entity_id,details) VALUES(r.org_id,auth.uid(),'reservation_removed','hosp_reservations',r.id::text,jsonb_build_object('previous_status',r.status,'refunded',refunded));
END $$;
REVOKE ALL ON FUNCTION public.hosp_remove_reservation(uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.hosp_remove_reservation(uuid,boolean) TO authenticated,service_role;