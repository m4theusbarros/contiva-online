CREATE TABLE public.rest_suppliers(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),org_id uuid NOT NULL REFERENCES public.organizations(id),name text NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 160),email text NOT NULL DEFAULT '',phone text NOT NULL DEFAULT '',notes text NOT NULL DEFAULT '',active boolean NOT NULL DEFAULT true,UNIQUE(org_id,id));
GRANT SELECT,INSERT,UPDATE ON public.rest_suppliers TO authenticated; GRANT ALL ON public.rest_suppliers TO service_role;
ALTER TABLE public.rest_suppliers ENABLE ROW LEVEL SECURITY;
CREATE POLICY read ON public.rest_suppliers FOR SELECT TO authenticated USING(public.org_has_service_access(org_id) AND public.org_role_of(org_id) IS NOT NULL AND EXISTS(SELECT 1 FROM public.organizations WHERE id=org_id AND kind='restaurant'));
CREATE POLICY write ON public.rest_suppliers FOR ALL TO authenticated USING(public.org_has_role(org_id,ARRAY['owner','manager']::public.org_role[])) WITH CHECK(public.org_has_role(org_id,ARRAY['owner','manager']::public.org_role[]) AND EXISTS(SELECT 1 FROM public.organizations WHERE id=org_id AND kind='restaurant'));
CREATE TRIGGER rest_supplier_guard BEFORE INSERT OR UPDATE ON public.rest_suppliers FOR EACH ROW EXECUTE FUNCTION public.rest_guard();
CREATE TABLE public.rest_ingredients(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),org_id uuid NOT NULL REFERENCES public.organizations(id),name text NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 120),unit text NOT NULL CHECK(unit IN ('kg','l','un')),minimum numeric(14,4) NOT NULL DEFAULT 0 CHECK(minimum>=0),stock numeric(14,4) NOT NULL DEFAULT 0 CHECK(stock>=0),average_cost numeric(14,6) NOT NULL DEFAULT 0 CHECK(average_cost>=0),supplier_id uuid,active boolean NOT NULL DEFAULT true,UNIQUE(org_id,id),FOREIGN KEY(org_id,supplier_id) REFERENCES public.rest_suppliers(org_id,id));
GRANT SELECT ON public.rest_ingredients TO authenticated; GRANT ALL ON public.rest_ingredients TO service_role;
ALTER TABLE public.rest_ingredients ENABLE ROW LEVEL SECURITY;
CREATE POLICY read ON public.rest_ingredients FOR SELECT TO authenticated USING(public.org_has_service_access(org_id) AND public.org_role_of(org_id) IS NOT NULL AND EXISTS(SELECT 1 FROM public.organizations WHERE id=org_id AND kind='restaurant'));
CREATE TABLE public.rest_stock_moves(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),org_id uuid NOT NULL REFERENCES public.organizations(id),ingredient_id uuid NOT NULL,kind text NOT NULL CHECK(kind IN ('purchase','waste','adjustment_in','adjustment_out','sale')),quantity numeric(14,4) NOT NULL CHECK(quantity>0),unit_cost numeric(14,6) NOT NULL CHECK(unit_cost>=0),notes text NOT NULL DEFAULT '',supplier_id uuid,order_id uuid,actor_id uuid NOT NULL,at timestamptz NOT NULL DEFAULT now(),FOREIGN KEY(org_id,ingredient_id) REFERENCES public.rest_ingredients(org_id,id),FOREIGN KEY(org_id,supplier_id) REFERENCES public.rest_suppliers(org_id,id),FOREIGN KEY(org_id,order_id) REFERENCES public.rest_orders(org_id,id));
GRANT SELECT ON public.rest_stock_moves TO authenticated; GRANT ALL ON public.rest_stock_moves TO service_role;
ALTER TABLE public.rest_stock_moves ENABLE ROW LEVEL SECURITY;
CREATE POLICY read ON public.rest_stock_moves FOR SELECT TO authenticated USING(public.org_has_role(org_id,ARRAY['owner','manager','finance','viewer']::public.org_role[]) AND EXISTS(SELECT 1 FROM public.organizations WHERE id=org_id AND kind='restaurant'));
CREATE TABLE public.rest_recipes(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),org_id uuid NOT NULL REFERENCES public.organizations(id),menu_item_id uuid NOT NULL,yield_quantity numeric(14,4) NOT NULL CHECK(yield_quantity>0),instructions text NOT NULL DEFAULT '',UNIQUE(org_id,id),UNIQUE(org_id,menu_item_id),FOREIGN KEY(org_id,menu_item_id) REFERENCES public.rest_menu_items(org_id,id));
GRANT SELECT ON public.rest_recipes TO authenticated; GRANT ALL ON public.rest_recipes TO service_role;
ALTER TABLE public.rest_recipes ENABLE ROW LEVEL SECURITY;
CREATE POLICY read ON public.rest_recipes FOR SELECT TO authenticated USING(public.org_has_service_access(org_id) AND public.org_role_of(org_id) IS NOT NULL AND EXISTS(SELECT 1 FROM public.organizations WHERE id=org_id AND kind='restaurant'));
CREATE TABLE public.rest_recipe_lines(org_id uuid NOT NULL,recipe_id uuid NOT NULL,ingredient_id uuid NOT NULL,quantity numeric(14,4) NOT NULL CHECK(quantity>0),PRIMARY KEY(recipe_id,ingredient_id),FOREIGN KEY(org_id,recipe_id) REFERENCES public.rest_recipes(org_id,id),FOREIGN KEY(org_id,ingredient_id) REFERENCES public.rest_ingredients(org_id,id));
GRANT SELECT ON public.rest_recipe_lines TO authenticated; GRANT ALL ON public.rest_recipe_lines TO service_role;
ALTER TABLE public.rest_recipe_lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY read ON public.rest_recipe_lines FOR SELECT TO authenticated USING(public.org_has_service_access(org_id) AND public.org_role_of(org_id) IS NOT NULL AND EXISTS(SELECT 1 FROM public.organizations WHERE id=org_id AND kind='restaurant'));
CREATE TABLE public.rest_sale_costs(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),org_id uuid NOT NULL,order_id uuid NOT NULL,order_item_id uuid NOT NULL UNIQUE,covered boolean NOT NULL,cost numeric(14,2) NOT NULL CHECK(cost>=0),revenue numeric(14,2) NOT NULL CHECK(revenue>=0),at timestamptz NOT NULL DEFAULT now(),FOREIGN KEY(org_id,order_id) REFERENCES public.rest_orders(org_id,id),FOREIGN KEY(order_item_id) REFERENCES public.rest_order_items(id));
GRANT SELECT ON public.rest_sale_costs TO authenticated; GRANT ALL ON public.rest_sale_costs TO service_role;
ALTER TABLE public.rest_sale_costs ENABLE ROW LEVEL SECURITY;
CREATE POLICY read ON public.rest_sale_costs FOR SELECT TO authenticated USING(public.org_has_role(org_id,ARRAY['owner','manager','finance','viewer']::public.org_role[]) AND EXISTS(SELECT 1 FROM public.organizations WHERE id=org_id AND kind='restaurant'));
CREATE FUNCTION public.rest_save_ingredient(_org uuid,_id uuid,_name text,_unit text,_minimum numeric,_supplier uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE i uuid; BEGIN
 IF NOT public.org_has_role(_org,ARRAY['owner','manager']::public.org_role[]) OR NOT EXISTS(SELECT 1 FROM organizations WHERE id=_org AND kind='restaurant') THEN RAISE EXCEPTION 'forbidden'; END IF;
 PERFORM 1 FROM organizations WHERE id=_org FOR UPDATE;
 IF _id IS NULL THEN INSERT INTO rest_ingredients(org_id,name,unit,minimum,supplier_id) VALUES(_org,trim(_name),_unit,_minimum,_supplier) RETURNING id INTO i;
 ELSE UPDATE rest_ingredients SET name=trim(_name),minimum=_minimum,supplier_id=_supplier WHERE id=_id AND org_id=_org AND unit=_unit RETURNING id INTO i; IF i IS NULL THEN RAISE EXCEPTION 'invalid_ingredient'; END IF; END IF;
 INSERT INTO audit_log(org_id,actor_id,action,entity,entity_id) VALUES(_org,auth.uid(),'save','rest_ingredient',i::text); RETURN i; END $$;
CREATE FUNCTION public.rest_move_stock(_org uuid,_ingredient uuid,_kind text,_quantity numeric,_cost numeric,_supplier uuid,_notes text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE i rest_ingredients; incoming boolean; BEGIN
 IF NOT public.org_has_role(_org,ARRAY['owner','manager','finance']::public.org_role[]) OR _kind NOT IN ('purchase','waste','adjustment_in','adjustment_out') OR _quantity IS NULL OR _quantity<=0 OR _cost IS NULL OR _cost<0 OR length(_notes)>500 THEN RAISE EXCEPTION 'invalid_movement'; END IF;
 PERFORM 1 FROM organizations WHERE id=_org AND kind='restaurant' FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'forbidden'; END IF;
 SELECT * INTO i FROM rest_ingredients WHERE id=_ingredient AND org_id=_org AND active FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'invalid_ingredient'; END IF;
 incoming:=_kind IN ('purchase','adjustment_in'); IF NOT incoming AND i.stock<_quantity THEN RAISE EXCEPTION 'insufficient_stock'; END IF;
 UPDATE rest_ingredients SET stock=i.stock+CASE WHEN incoming THEN _quantity ELSE -_quantity END,average_cost=CASE WHEN incoming THEN (i.stock*i.average_cost+_quantity*_cost)/(i.stock+_quantity) ELSE i.average_cost END WHERE id=i.id;
 INSERT INTO rest_stock_moves(org_id,ingredient_id,kind,quantity,unit_cost,supplier_id,notes,actor_id) VALUES(_org,i.id,_kind,_quantity,CASE WHEN incoming THEN _cost ELSE i.average_cost END,_supplier,coalesce(_notes,''),auth.uid());
 INSERT INTO audit_log(org_id,actor_id,action,entity,entity_id) VALUES(_org,auth.uid(),_kind,'rest_ingredient',i.id::text); END $$;
CREATE FUNCTION public.rest_save_recipe(_org uuid,_menu uuid,_yield numeric,_instructions text,_lines jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE r uuid; x jsonb; BEGIN
 IF NOT public.org_has_role(_org,ARRAY['owner','manager']::public.org_role[]) OR _yield IS NULL OR _yield<=0 OR jsonb_typeof(_lines)<>'array' OR jsonb_array_length(_lines) NOT BETWEEN 1 AND 100 OR length(_instructions)>4000 THEN RAISE EXCEPTION 'invalid_recipe'; END IF;
 PERFORM 1 FROM organizations WHERE id=_org AND kind='restaurant' FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'forbidden'; END IF;
 INSERT INTO rest_recipes(org_id,menu_item_id,yield_quantity,instructions) VALUES(_org,_menu,_yield,coalesce(_instructions,'')) ON CONFLICT(org_id,menu_item_id) DO UPDATE SET yield_quantity=excluded.yield_quantity,instructions=excluded.instructions RETURNING id INTO r;
 DELETE FROM rest_recipe_lines WHERE recipe_id=r AND org_id=_org;
 FOR x IN SELECT value FROM jsonb_array_elements(_lines) LOOP
  INSERT INTO rest_recipe_lines(org_id,recipe_id,ingredient_id,quantity) VALUES(_org,r,(x->>'ingredient_id')::uuid,(x->>'quantity')::numeric);
 END LOOP;
 INSERT INTO audit_log(org_id,actor_id,action,entity,entity_id) VALUES(_org,auth.uid(),'save','rest_recipe',r::text); RETURN r; END $$;
CREATE FUNCTION public.rest_close_inventory() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE x record; it record; c numeric; covered boolean; BEGIN
 IF NEW.status<>'closed' OR OLD.status='closed' THEN RETURN NEW; END IF;
 IF NOT public.org_has_role(NEW.org_id,ARRAY['owner','manager','finance']::public.org_role[]) THEN RAISE EXCEPTION 'forbidden'; END IF;
 PERFORM 1 FROM organizations WHERE id=NEW.org_id FOR UPDATE;
 FOR x IN SELECT l.ingredient_id,sum(l.quantity/r.yield_quantity*oi.quantity) AS needed FROM rest_order_items oi JOIN rest_recipes r ON r.menu_item_id=oi.menu_item_id AND r.org_id=oi.org_id JOIN rest_recipe_lines l ON l.recipe_id=r.id WHERE oi.order_id=NEW.id GROUP BY l.ingredient_id ORDER BY l.ingredient_id LOOP
  PERFORM 1 FROM rest_ingredients WHERE id=x.ingredient_id AND org_id=NEW.org_id AND active AND stock>=x.needed FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'insufficient_stock'; END IF;
 END LOOP;
 FOR it IN SELECT * FROM rest_order_items WHERE order_id=NEW.id LOOP
  SELECT EXISTS(SELECT 1 FROM rest_recipes r JOIN rest_recipe_lines l ON l.recipe_id=r.id WHERE r.menu_item_id=it.menu_item_id AND r.org_id=NEW.org_id) INTO covered;
  SELECT coalesce(sum(l.quantity/r.yield_quantity*i.average_cost*it.quantity),0) INTO c FROM rest_recipes r JOIN rest_recipe_lines l ON l.recipe_id=r.id JOIN rest_ingredients i ON i.id=l.ingredient_id WHERE r.menu_item_id=it.menu_item_id AND r.org_id=NEW.org_id;
  INSERT INTO rest_sale_costs(org_id,order_id,order_item_id,covered,cost,revenue) VALUES(NEW.org_id,NEW.id,it.id,covered,round(c,2),it.unit_price*it.quantity);
 END LOOP;
 FOR x IN SELECT l.ingredient_id,sum(l.quantity/r.yield_quantity*oi.quantity) AS needed FROM rest_order_items oi JOIN rest_recipes r ON r.menu_item_id=oi.menu_item_id AND r.org_id=oi.org_id JOIN rest_recipe_lines l ON l.recipe_id=r.id WHERE oi.order_id=NEW.id GROUP BY l.ingredient_id ORDER BY l.ingredient_id LOOP
  INSERT INTO rest_stock_moves(org_id,ingredient_id,kind,quantity,unit_cost,order_id,actor_id) SELECT NEW.org_id,id,'sale',x.needed,average_cost,NEW.id,auth.uid() FROM rest_ingredients WHERE id=x.ingredient_id;
  UPDATE rest_ingredients SET stock=stock-x.needed WHERE id=x.ingredient_id;
 END LOOP; RETURN NEW; END $$;
CREATE TRIGGER rest_close_inventory AFTER UPDATE OF status ON public.rest_orders FOR EACH ROW EXECUTE FUNCTION public.rest_close_inventory();
REVOKE ALL ON FUNCTION public.rest_save_ingredient(uuid,uuid,text,text,numeric,uuid),public.rest_move_stock(uuid,uuid,text,numeric,numeric,uuid,text),public.rest_save_recipe(uuid,uuid,numeric,text,jsonb),public.rest_close_inventory() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.rest_save_ingredient(uuid,uuid,text,text,numeric,uuid),public.rest_move_stock(uuid,uuid,text,numeric,numeric,uuid,text),public.rest_save_recipe(uuid,uuid,numeric,text,jsonb) TO authenticated,service_role;