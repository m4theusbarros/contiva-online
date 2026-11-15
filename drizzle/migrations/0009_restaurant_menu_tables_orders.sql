CREATE TABLE public.rest_menu_items (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), org_id uuid NOT NULL REFERENCES public.organizations(id), name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120), category text NOT NULL DEFAULT 'Geral', description text NOT NULL DEFAULT '', price numeric(12,2) NOT NULL CHECK (price >= 0 AND price <= 99999999), available boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(org_id,id)
);
GRANT SELECT, INSERT, UPDATE ON public.rest_menu_items TO authenticated;
GRANT ALL ON public.rest_menu_items TO service_role;
ALTER TABLE public.rest_menu_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY read ON public.rest_menu_items FOR SELECT TO authenticated USING (public.org_role_of(org_id) IS NOT NULL);
CREATE POLICY insert_manager ON public.rest_menu_items FOR INSERT TO authenticated WITH CHECK (public.org_has_role(org_id, ARRAY['owner','manager']::public.org_role[]));
CREATE POLICY update_manager ON public.rest_menu_items FOR UPDATE TO authenticated USING (public.org_has_role(org_id, ARRAY['owner','manager']::public.org_role[])) WITH CHECK (public.org_has_role(org_id, ARRAY['owner','manager']::public.org_role[]));
CREATE TABLE public.rest_tables (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), org_id uuid NOT NULL REFERENCES public.organizations(id), name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 80), seats integer NOT NULL DEFAULT 2 CHECK (seats BETWEEN 1 AND 100), active boolean NOT NULL DEFAULT true, UNIQUE(org_id,name), UNIQUE(org_id,id)
);
GRANT SELECT, INSERT, UPDATE ON public.rest_tables TO authenticated;
GRANT ALL ON public.rest_tables TO service_role;
ALTER TABLE public.rest_tables ENABLE ROW LEVEL SECURITY;
CREATE POLICY read ON public.rest_tables FOR SELECT TO authenticated USING (public.org_role_of(org_id) IS NOT NULL);
CREATE POLICY insert_manager ON public.rest_tables FOR INSERT TO authenticated WITH CHECK (public.org_has_role(org_id, ARRAY['owner','manager']::public.org_role[]));
CREATE POLICY update_manager ON public.rest_tables FOR UPDATE TO authenticated USING (public.org_has_role(org_id, ARRAY['owner','manager']::public.org_role[])) WITH CHECK (public.org_has_role(org_id, ARRAY['owner','manager']::public.org_role[]));
CREATE TABLE public.rest_orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), org_id uuid NOT NULL REFERENCES public.organizations(id), table_id uuid, customer text NOT NULL DEFAULT '' CHECK(length(customer)<=120), notes text NOT NULL DEFAULT '' CHECK(length(notes)<=2000), status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','preparing','ready','served','closed','cancelled')), created_by uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), closed_at timestamptz, UNIQUE(org_id,id), FOREIGN KEY(org_id,table_id) REFERENCES public.rest_tables(org_id,id)
);
GRANT SELECT ON public.rest_orders TO authenticated;
GRANT ALL ON public.rest_orders TO service_role;
ALTER TABLE public.rest_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY read ON public.rest_orders FOR SELECT TO authenticated USING (public.org_role_of(org_id) IS NOT NULL);
CREATE UNIQUE INDEX rest_one_active_order_per_table ON public.rest_orders(table_id) WHERE table_id IS NOT NULL AND status NOT IN ('closed','cancelled');
CREATE TABLE public.rest_order_items (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), org_id uuid NOT NULL REFERENCES public.organizations(id), order_id uuid NOT NULL, menu_item_id uuid NOT NULL, name text NOT NULL, unit_price numeric(12,2) NOT NULL CHECK(unit_price>=0), quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 999), notes text NOT NULL DEFAULT '' CHECK(length(notes)<=500), UNIQUE(order_id,menu_item_id), FOREIGN KEY(org_id,order_id) REFERENCES public.rest_orders(org_id,id), FOREIGN KEY(org_id,menu_item_id) REFERENCES public.rest_menu_items(org_id,id)
);
GRANT SELECT ON public.rest_order_items TO authenticated;
GRANT ALL ON public.rest_order_items TO service_role;
ALTER TABLE public.rest_order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY read ON public.rest_order_items FOR SELECT TO authenticated USING (public.org_role_of(org_id) IS NOT NULL);
CREATE FUNCTION public.rest_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF TG_OP='UPDATE' AND NEW.org_id<>OLD.org_id THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.organizations WHERE id=NEW.org_id AND kind='restaurant') THEN RAISE EXCEPTION 'invalid_restaurant'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER rest_menu_guard BEFORE INSERT OR UPDATE ON public.rest_menu_items FOR EACH ROW EXECUTE FUNCTION public.rest_guard();
CREATE TRIGGER rest_tables_guard BEFORE INSERT OR UPDATE ON public.rest_tables FOR EACH ROW EXECUTE FUNCTION public.rest_guard();
CREATE TRIGGER rest_orders_guard BEFORE INSERT OR UPDATE ON public.rest_orders FOR EACH ROW EXECUTE FUNCTION public.rest_guard();
CREATE TRIGGER rest_items_guard BEFORE INSERT OR UPDATE ON public.rest_order_items FOR EACH ROW EXECUTE FUNCTION public.rest_guard();
CREATE FUNCTION public.rest_audit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 INSERT INTO public.audit_log(org_id,actor_id,action,entity,entity_id,details) VALUES(NEW.org_id,auth.uid(),TG_OP,TG_TABLE_NAME,NEW.id::text,jsonb_build_object('status',to_jsonb(NEW)->'status'));
 RETURN NEW;
END $$;
CREATE TRIGGER rest_menu_audit AFTER INSERT OR UPDATE ON public.rest_menu_items FOR EACH ROW EXECUTE FUNCTION public.rest_audit();
CREATE TRIGGER rest_tables_audit AFTER INSERT OR UPDATE ON public.rest_tables FOR EACH ROW EXECUTE FUNCTION public.rest_audit();
CREATE TRIGGER rest_orders_audit AFTER INSERT OR UPDATE ON public.rest_orders FOR EACH ROW EXECUTE FUNCTION public.rest_audit();
CREATE TRIGGER rest_items_audit AFTER INSERT OR UPDATE ON public.rest_order_items FOR EACH ROW EXECUTE FUNCTION public.rest_audit();
CREATE FUNCTION public.rest_create_order(_org uuid,_table uuid,_customer text,_notes text,_items jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE oid uuid; x jsonb; m public.rest_menu_items; qty integer;
BEGIN
 IF NOT public.org_has_role(_org,ARRAY['owner','manager','operator']::public.org_role[]) THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF jsonb_typeof(_items)<>'array' OR jsonb_array_length(_items) NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'invalid_items'; END IF;
 IF _table IS NOT NULL THEN
  PERFORM 1 FROM public.rest_tables WHERE id=_table AND org_id=_org AND active FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'invalid_table'; END IF;
 END IF;
 INSERT INTO public.rest_orders(org_id,table_id,customer,notes,created_by) VALUES(_org,_table,coalesce(_customer,''),coalesce(_notes,''),auth.uid()) RETURNING id INTO oid;
 FOR x IN SELECT value FROM jsonb_array_elements(_items) LOOP
  SELECT * INTO m FROM public.rest_menu_items WHERE id=(x->>'menu_item_id')::uuid AND org_id=_org AND available FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'unavailable_item'; END IF;
  qty:=(x->>'quantity')::integer;
  INSERT INTO public.rest_order_items(org_id,order_id,menu_item_id,name,unit_price,quantity,notes) VALUES(_org,oid,m.id,m.name,m.price,qty,coalesce(x->>'notes',''));
 END LOOP;
 RETURN oid;
END $$;
CREATE FUNCTION public.rest_set_order_item(_order uuid,_menu uuid,_quantity integer,_notes text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.rest_orders; m public.rest_menu_items;
BEGIN
 SELECT * INTO o FROM public.rest_orders WHERE id=_order FOR UPDATE;
 IF NOT FOUND OR NOT public.org_has_role(o.org_id,ARRAY['owner','manager','operator']::public.org_role[]) THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF o.status NOT IN ('open','preparing') THEN RAISE EXCEPTION 'invalid_status'; END IF;
 IF _quantity NOT BETWEEN 1 AND 999 THEN RAISE EXCEPTION 'invalid_quantity'; END IF;
 SELECT * INTO m FROM public.rest_menu_items WHERE id=_menu AND org_id=o.org_id AND available FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'unavailable_item'; END IF;
 INSERT INTO public.rest_order_items(org_id,order_id,menu_item_id,name,unit_price,quantity,notes) VALUES(o.org_id,o.id,m.id,m.name,m.price,_quantity,coalesce(_notes,''))
 ON CONFLICT(order_id,menu_item_id) DO UPDATE SET quantity=EXCLUDED.quantity,notes=EXCLUDED.notes;
END $$;
CREATE FUNCTION public.rest_order_status(_order uuid,_status text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.rest_orders;
BEGIN
 SELECT * INTO o FROM public.rest_orders WHERE id=_order FOR UPDATE;
 IF NOT FOUND OR public.org_role_of(o.org_id) IS NULL THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF _status='cancelled' THEN
  IF NOT public.org_has_role(o.org_id,ARRAY['owner','manager']::public.org_role[]) THEN RAISE EXCEPTION 'forbidden'; END IF;
 ELSIF _status='closed' THEN
  IF NOT public.org_has_role(o.org_id,ARRAY['owner','manager','finance']::public.org_role[]) THEN RAISE EXCEPTION 'forbidden'; END IF;
 ELSE
  IF NOT public.org_has_role(o.org_id,ARRAY['owner','manager','operator']::public.org_role[]) THEN RAISE EXCEPTION 'forbidden'; END IF;
 END IF;
 IF o.status IN ('closed','cancelled') OR NOT (
  _status='cancelled' OR (o.status='open' AND _status='preparing') OR (o.status='preparing' AND _status='ready') OR (o.status='ready' AND _status='served') OR (o.status='served' AND _status='closed')
 ) THEN RAISE EXCEPTION 'invalid_status'; END IF;
 UPDATE public.rest_orders SET status=_status,closed_at=CASE WHEN _status IN ('closed','cancelled') THEN now() ELSE NULL END WHERE id=o.id;
END $$;
REVOKE ALL ON FUNCTION public.rest_guard(), public.rest_audit(), public.rest_create_order(uuid,uuid,text,text,jsonb), public.rest_set_order_item(uuid,uuid,integer,text), public.rest_order_status(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.rest_create_order(uuid,uuid,text,text,jsonb), public.rest_set_order_item(uuid,uuid,integer,text), public.rest_order_status(uuid,text) TO authenticated;