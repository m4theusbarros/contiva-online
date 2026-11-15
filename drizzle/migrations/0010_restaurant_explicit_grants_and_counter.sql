REVOKE ALL ON public.rest_menu_items, public.rest_tables, public.rest_orders, public.rest_order_items FROM anon, authenticated;
GRANT SELECT,INSERT,UPDATE ON public.rest_menu_items,public.rest_tables TO authenticated;
GRANT SELECT ON public.rest_orders,public.rest_order_items TO authenticated;
GRANT ALL ON public.rest_menu_items, public.rest_tables, public.rest_orders, public.rest_order_items TO service_role;
CREATE OR REPLACE FUNCTION public.rest_create_order(_org uuid,_table uuid,_customer text,_notes text,_items jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE oid uuid; x jsonb; m public.rest_menu_items; qty integer; tid uuid;
BEGIN
 IF NOT public.org_has_role(_org,ARRAY['owner','manager','operator']::public.org_role[]) THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF _items IS NULL OR jsonb_typeof(_items)<>'array' OR jsonb_array_length(_items) NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'invalid_items'; END IF;
 tid:=CASE WHEN _table='00000000-0000-0000-0000-000000000000'::uuid THEN NULL ELSE _table END;
 IF tid IS NOT NULL THEN
  PERFORM 1 FROM public.rest_tables WHERE id=tid AND org_id=_org AND active FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'invalid_table'; END IF;
 END IF;
 INSERT INTO public.rest_orders(org_id,table_id,customer,notes,created_by) VALUES(_org,tid,coalesce(_customer,''),coalesce(_notes,''),auth.uid()) RETURNING id INTO oid;
 FOR x IN SELECT value FROM jsonb_array_elements(_items) LOOP
  SELECT * INTO m FROM public.rest_menu_items WHERE id=(x->>'menu_item_id')::uuid AND org_id=_org AND available FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'unavailable_item'; END IF;
  qty:=(x->>'quantity')::integer;
  INSERT INTO public.rest_order_items(org_id,order_id,menu_item_id,name,unit_price,quantity,notes) VALUES(_org,oid,m.id,m.name,m.price,qty,coalesce(x->>'notes',''));
 END LOOP;
 RETURN oid;
END $$;