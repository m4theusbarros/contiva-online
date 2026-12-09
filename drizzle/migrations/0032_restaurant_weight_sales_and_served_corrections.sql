ALTER TABLE public.rest_menu_items ADD COLUMN sale_unit text NOT NULL DEFAULT 'un' CHECK(sale_unit IN ('un','kg'));
ALTER TABLE public.rest_order_items ADD COLUMN weight_kg numeric(12,3), ADD COLUMN price_per_kg numeric;
ALTER TABLE public.rest_order_items ADD CONSTRAINT rest_weight_valid CHECK ((weight_kg IS NULL AND price_per_kg IS NULL) OR (weight_kg > 0 AND weight_kg <= 999 AND price_per_kg >= 0 AND price_per_kg IS NOT NULL AND quantity=1));
CREATE FUNCTION public.rest_save_order_item(_order uuid, _menu uuid, _quantity integer, _notes text, _weight numeric DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.rest_orders; m public.rest_menu_items; old_item public.rest_order_items; rate numeric; total numeric; weighted boolean;
BEGIN
 SELECT * INTO o FROM public.rest_orders WHERE id=_order FOR UPDATE;
 IF NOT FOUND OR NOT public.org_has_role(o.org_id,ARRAY['owner','manager','operator']::public.org_role[]) THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF o.status NOT IN ('open','preparing','served') THEN RAISE EXCEPTION 'invalid_status'; END IF;
 IF o.status='served' AND NOT public.org_has_role(o.org_id,ARRAY['owner','manager']::public.org_role[]) THEN RAISE EXCEPTION 'forbidden'; END IF;
 SELECT * INTO m FROM public.rest_menu_items WHERE id=_menu AND org_id=o.org_id AND available FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'unavailable_item'; END IF;
 SELECT * INTO old_item FROM public.rest_order_items WHERE order_id=_order AND menu_item_id=_menu FOR UPDATE;
 weighted:=CASE WHEN old_item.id IS NOT NULL THEN old_item.weight_kg IS NOT NULL ELSE m.sale_unit='kg' END;
 IF weighted THEN
  IF _weight IS NULL OR _weight::text IN ('NaN','Infinity','-Infinity') OR _weight<=0 OR _weight>999 OR _weight<>round(_weight,3) THEN RAISE EXCEPTION 'invalid_weight'; END IF;
  rate:=CASE WHEN old_item.id IS NOT NULL THEN old_item.price_per_kg ELSE m.price END;
  total:=round(rate*_weight,2);
  INSERT INTO public.rest_order_items(org_id,order_id,menu_item_id,name,unit_price,quantity,notes,weight_kg,price_per_kg) VALUES(o.org_id,o.id,m.id,m.name,total,1,coalesce(_notes,''),_weight,rate)
  ON CONFLICT(order_id,menu_item_id) DO UPDATE SET unit_price=EXCLUDED.unit_price,quantity=1,notes=EXCLUDED.notes,weight_kg=EXCLUDED.weight_kg;
 ELSE
  IF _weight IS NOT NULL OR _quantity IS NULL OR _quantity NOT BETWEEN 1 AND 999 THEN RAISE EXCEPTION 'invalid_quantity'; END IF;
  INSERT INTO public.rest_order_items(org_id,order_id,menu_item_id,name,unit_price,quantity,notes) VALUES(o.org_id,o.id,m.id,m.name,m.price,_quantity,coalesce(_notes,''))
  ON CONFLICT(order_id,menu_item_id) DO UPDATE SET quantity=EXCLUDED.quantity,notes=EXCLUDED.notes;
 END IF;
END $$;
REVOKE ALL ON FUNCTION public.rest_save_order_item(uuid,uuid,integer,text,numeric) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.rest_save_order_item(uuid,uuid,integer,text,numeric) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.rest_set_order_item(_order uuid,_menu uuid,_quantity integer,_notes text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN PERFORM public.rest_save_order_item(_order,_menu,_quantity,_notes,NULL); END $$;
CREATE OR REPLACE FUNCTION public.rest_create_order(_org uuid, _table uuid, _customer text, _notes text, _items jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE oid uuid; x jsonb; tid uuid;
BEGIN
 IF NOT public.org_has_role(_org,ARRAY['owner','manager','operator']::public.org_role[]) THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF _items IS NULL OR jsonb_typeof(_items)<>'array' OR jsonb_array_length(_items) NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'invalid_items'; END IF;
 tid:=CASE WHEN _table='00000000-0000-0000-0000-000000000000'::uuid THEN NULL ELSE _table END;
 IF tid IS NOT NULL THEN PERFORM 1 FROM public.rest_tables WHERE id=tid AND org_id=_org AND active FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'invalid_table'; END IF; END IF;
 INSERT INTO public.rest_orders(org_id,table_id,customer,notes,created_by) VALUES(_org,tid,coalesce(_customer,''),coalesce(_notes,''),auth.uid()) RETURNING id INTO oid;
 FOR x IN SELECT value FROM jsonb_array_elements(_items) LOOP
  IF x->>'weight_kg' IS NULL AND (x->>'quantity')::numeric <> trunc((x->>'quantity')::numeric) THEN RAISE EXCEPTION 'invalid_quantity'; END IF;
  PERFORM public.rest_save_order_item(oid,(x->>'menu_item_id')::uuid,CASE WHEN x->>'weight_kg' IS NULL THEN (x->>'quantity')::integer ELSE 1 END,coalesce(x->>'notes',''),(x->>'weight_kg')::numeric);
 END LOOP;
 RETURN oid;
END $$;
DO $$ DECLARE def text; BEGIN
 SELECT pg_get_functiondef('public.rest_sync_item_stock(uuid,text)'::regprocedure) INTO def;
 def:=replace(def,'target integer;','target numeric;');
 def:=replace(def,'target:=it.quantity;','target:=coalesce(it.weight_kg,it.quantity);');
 EXECUTE def;
END $$;
DROP TRIGGER rest_item_stock ON public.rest_order_items;
CREATE TRIGGER rest_item_stock AFTER INSERT OR UPDATE OF quantity,weight_kg ON public.rest_order_items FOR EACH ROW EXECUTE FUNCTION public.rest_item_stock_trigger();
REVOKE ALL ON FUNCTION public.rest_create_order(uuid,uuid,text,text,jsonb),public.rest_set_order_item(uuid,uuid,integer,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.rest_create_order(uuid,uuid,text,text,jsonb),public.rest_set_order_item(uuid,uuid,integer,text) TO authenticated,service_role;
COMMENT ON COLUMN public.rest_order_items.weight_kg IS 'Total net kg for this menu line. Unit sales remain quantity-based; weighted lines store quantity=1 and unit_price=rounded full line total to preserve existing financial consumers.';
COMMENT ON COLUMN public.rest_order_items.price_per_kg IS 'Immutable menu-price snapshot for weighted lines; edits recompute totals from this rate, never a browser price.';