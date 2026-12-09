CREATE OR REPLACE FUNCTION public.rest_save_order_item(_order uuid, _menu uuid, _quantity integer, _notes text, _weight numeric DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.rest_orders; m public.rest_menu_items; old_item public.rest_order_items; rate numeric; total numeric; weighted boolean; saved public.rest_order_items; c numeric;
BEGIN
 SELECT * INTO o FROM public.rest_orders WHERE id=_order FOR UPDATE;
 IF NOT FOUND OR NOT public.org_has_role(o.org_id,ARRAY['owner','manager','operator']::public.org_role[]) OR NOT public.org_can(o.org_id,'pedidos','edit') THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF o.status NOT IN ('open','preparing','served','closed') THEN RAISE EXCEPTION 'invalid_status'; END IF;
 IF o.status IN ('served','closed') AND NOT public.org_has_role(o.org_id,ARRAY['owner','manager']::public.org_role[]) THEN RAISE EXCEPTION 'forbidden'; END IF;
 SELECT * INTO old_item FROM public.rest_order_items WHERE order_id=_order AND menu_item_id=_menu FOR UPDATE;
 SELECT * INTO m FROM public.rest_menu_items WHERE id=_menu AND org_id=o.org_id AND (available OR old_item.id IS NOT NULL) FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'unavailable_item'; END IF;
 weighted:=CASE WHEN old_item.id IS NOT NULL THEN old_item.weight_kg IS NOT NULL ELSE m.sale_unit='kg' END;
 IF weighted THEN
  IF _weight IS NULL OR _weight::text IN ('NaN','Infinity','-Infinity') OR _weight<=0 OR _weight>999 OR _weight<>round(_weight,3) THEN RAISE EXCEPTION 'invalid_weight'; END IF;
  rate:=CASE WHEN old_item.id IS NOT NULL THEN old_item.price_per_kg ELSE m.price END;
  total:=round(rate*_weight,2);
  INSERT INTO public.rest_order_items(org_id,order_id,menu_item_id,name,unit_price,quantity,notes,weight_kg,price_per_kg) VALUES(o.org_id,o.id,m.id,m.name,total,1,coalesce(_notes,''),_weight,rate)
  ON CONFLICT(order_id,menu_item_id) DO UPDATE SET unit_price=EXCLUDED.unit_price,quantity=1,notes=EXCLUDED.notes,weight_kg=EXCLUDED.weight_kg RETURNING * INTO saved;
 ELSE
  IF _weight IS NOT NULL OR _quantity IS NULL OR _quantity NOT BETWEEN 1 AND 999 THEN RAISE EXCEPTION 'invalid_quantity'; END IF;
  INSERT INTO public.rest_order_items(org_id,order_id,menu_item_id,name,unit_price,quantity,notes) VALUES(o.org_id,o.id,m.id,m.name,m.price,_quantity,coalesce(_notes,''))
  ON CONFLICT(order_id,menu_item_id) DO UPDATE SET quantity=EXCLUDED.quantity,notes=EXCLUDED.notes RETURNING * INTO saved;
 END IF;
 IF o.status='closed' THEN
  SELECT coalesce(sum(CASE WHEN kind='sale' THEN quantity*unit_cost ELSE -quantity*unit_cost END),0) INTO c FROM public.rest_stock_moves WHERE order_item_id=saved.id AND kind IN ('sale','sale_return');
  INSERT INTO public.rest_sale_costs(org_id,order_id,order_item_id,covered,cost,revenue) VALUES(o.org_id,o.id,saved.id,coalesce(jsonb_array_length(saved.stock_basis),0)>0,round(greatest(c,0),2),saved.unit_price*saved.quantity)
  ON CONFLICT(order_item_id) DO UPDATE SET covered=EXCLUDED.covered,cost=EXCLUDED.cost,revenue=EXCLUDED.revenue;
  INSERT INTO public.audit_log(org_id,actor_id,action,entity,entity_id,details) VALUES(o.org_id,auth.uid(),'closed_order_correction','rest_order_items',saved.id::text,jsonb_build_object('before',to_jsonb(old_item),'after',to_jsonb(saved),'closed_at',o.closed_at));
 END IF;
END $$;
REVOKE ALL ON FUNCTION public.rest_save_order_item(uuid,uuid,integer,text,numeric) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.rest_save_order_item(uuid,uuid,integer,text,numeric) TO authenticated,service_role;
CREATE FUNCTION public.hosp_remove_reservation(_reservation uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.hosp_reservations;
BEGIN
 SELECT * INTO r FROM public.hosp_reservations WHERE id=_reservation FOR UPDATE;
 IF NOT FOUND OR NOT public.org_has_role(r.org_id,ARRAY['owner','manager']::public.org_role[]) OR NOT public.org_can(r.org_id,'reservas','delete') OR NOT public.org_can(r.org_id,'reservas','edit') THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF r.status<>'booked' THEN RAISE EXCEPTION 'invalid_status'; END IF;
 UPDATE public.hosp_reservations SET status='cancelled',cancelled_at=now() WHERE id=r.id;
END $$;
REVOKE ALL ON FUNCTION public.hosp_remove_reservation(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.hosp_remove_reservation(uuid) TO authenticated,service_role;