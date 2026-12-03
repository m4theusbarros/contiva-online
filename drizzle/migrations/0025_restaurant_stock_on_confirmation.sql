ALTER TABLE public.rest_recipe_lines ADD COLUMN unit text CHECK (unit IS NULL OR unit IN ('kg','g','l','ml','un'));
COMMENT ON COLUMN public.rest_recipe_lines.unit IS 'Unit of quantity; NULL means the ingredient unit (rows created before units existed).';
ALTER TABLE public.rest_order_items ADD COLUMN stock_basis jsonb;
COMMENT ON COLUMN public.rest_order_items.stock_basis IS 'Recipe snapshot [{ingredient_id, per_unit}] in ingredient units taken at order confirmation; NULL until confirmed.';
ALTER TABLE public.rest_stock_moves ADD COLUMN order_item_id uuid REFERENCES public.rest_order_items(id);
CREATE INDEX rest_stock_moves_order_item_idx ON public.rest_stock_moves(order_item_id, ingredient_id) WHERE order_item_id IS NOT NULL;
ALTER TABLE public.rest_stock_moves DROP CONSTRAINT rest_stock_moves_kind_check;
ALTER TABLE public.rest_stock_moves ADD CONSTRAINT rest_stock_moves_kind_check CHECK (kind IN ('purchase','waste','adjustment_in','adjustment_out','sale','sale_return'));

CREATE FUNCTION public.rest_unit_factor(_from text, _to text) RETURNS numeric LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 SELECT CASE WHEN _from=_to THEN 1::numeric WHEN _from='g' AND _to='kg' THEN 0.001::numeric WHEN _from='ml' AND _to='l' THEN 0.001::numeric ELSE NULL END $$;
CREATE FUNCTION public.rest_status_consumes(_status text) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 SELECT coalesce(_status IN ('preparing','ready','served','closed'),false) $$;

CREATE FUNCTION public.rest_sync_item_stock(_item uuid, _status text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE it rest_order_items; target integer; basis jsonb; b jsonb; ing rest_ingredients; need numeric; consumed numeric; val numeric; delta numeric; back_cost numeric; actor uuid; note text;
BEGIN
 SELECT * INTO it FROM rest_order_items WHERE id=_item FOR UPDATE;
 IF NOT FOUND THEN RETURN; END IF;
 IF public.rest_status_consumes(_status) THEN target:=it.quantity; ELSIF _status='cancelled' THEN target:=0; ELSE RETURN; END IF;
 basis:=it.stock_basis;
 IF basis IS NULL THEN
  IF target=0 THEN RETURN; END IF;
  SELECT coalesce(jsonb_agg(jsonb_build_object('ingredient_id',l.ingredient_id,'per_unit',round(l.quantity*public.rest_unit_factor(coalesce(l.unit,i.unit),i.unit)/r.yield_quantity,6)) ORDER BY l.ingredient_id),'[]'::jsonb) INTO basis
   FROM rest_recipes r JOIN rest_recipe_lines l ON l.recipe_id=r.id AND l.org_id=r.org_id JOIN rest_ingredients i ON i.id=l.ingredient_id AND i.org_id=r.org_id
   WHERE r.org_id=it.org_id AND r.menu_item_id=it.menu_item_id AND public.rest_unit_factor(coalesce(l.unit,i.unit),i.unit) IS NOT NULL;
  UPDATE rest_order_items SET stock_basis=basis WHERE id=it.id;
 END IF;
 SELECT coalesce(auth.uid(),created_by) INTO actor FROM rest_orders WHERE id=it.order_id;
 FOR b IN SELECT value FROM jsonb_array_elements(basis) ORDER BY value->>'ingredient_id' LOOP
  SELECT * INTO ing FROM rest_ingredients WHERE id=(b->>'ingredient_id')::uuid AND org_id=it.org_id FOR UPDATE;
  IF NOT FOUND THEN CONTINUE; END IF;
  need:=round((b->>'per_unit')::numeric*target,4);
  SELECT coalesce(sum(CASE WHEN kind='sale' THEN quantity ELSE -quantity END),0), coalesce(sum(CASE WHEN kind='sale' THEN quantity*unit_cost ELSE -quantity*unit_cost END),0)
   INTO consumed,val FROM rest_stock_moves WHERE order_item_id=it.id AND ingredient_id=ing.id AND kind IN ('sale','sale_return');
  delta:=need-consumed;
  note:=CASE WHEN _status='cancelled' THEN 'Pedido cancelado' WHEN consumed=0 THEN 'Pedido confirmado' ELSE 'Quantidade alterada para '||it.quantity END;
  IF delta>0 THEN
   IF ing.stock<delta THEN RAISE EXCEPTION 'insufficient_stock:%', ing.name; END IF;
   INSERT INTO rest_stock_moves(org_id,ingredient_id,kind,quantity,unit_cost,notes,order_id,order_item_id,actor_id) VALUES(it.org_id,ing.id,'sale',delta,ing.average_cost,note,it.order_id,it.id,actor);
   UPDATE rest_ingredients SET stock=stock-delta WHERE id=ing.id;
  ELSIF delta<0 THEN
   back_cost:=CASE WHEN consumed>0 THEN greatest(val/consumed,0) ELSE ing.average_cost END;
   INSERT INTO rest_stock_moves(org_id,ingredient_id,kind,quantity,unit_cost,notes,order_id,order_item_id,actor_id) VALUES(it.org_id,ing.id,'sale_return',-delta,round(back_cost,6),note,it.order_id,it.id,actor);
   UPDATE rest_ingredients SET average_cost=round((stock*average_cost+(-delta)*back_cost)/(stock-delta),6), stock=stock-delta WHERE id=ing.id;
  END IF;
 END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.rest_close_inventory() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE it record; c numeric; BEGIN
 IF NEW.status=OLD.status THEN RETURN NEW; END IF;
 IF NEW.status='closed' AND NOT public.org_has_role(NEW.org_id,ARRAY['owner','manager','finance']::public.org_role[]) THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF NOT (public.rest_status_consumes(NEW.status) OR NEW.status='cancelled') THEN RETURN NEW; END IF;
 PERFORM 1 FROM organizations WHERE id=NEW.org_id FOR UPDATE;
 FOR it IN SELECT id FROM rest_order_items WHERE order_id=NEW.id ORDER BY id LOOP PERFORM public.rest_sync_item_stock(it.id,NEW.status); END LOOP;
 IF NEW.status='closed' THEN
  FOR it IN SELECT * FROM rest_order_items WHERE order_id=NEW.id LOOP
   SELECT coalesce(sum(CASE WHEN kind='sale' THEN quantity*unit_cost ELSE -quantity*unit_cost END),0) INTO c FROM rest_stock_moves WHERE order_item_id=it.id AND kind IN ('sale','sale_return');
   INSERT INTO rest_sale_costs(org_id,order_id,order_item_id,covered,cost,revenue) VALUES(NEW.org_id,NEW.id,it.id,coalesce(jsonb_array_length(it.stock_basis),0)>0,round(greatest(c,0),2),it.unit_price*it.quantity) ON CONFLICT (order_item_id) DO NOTHING;
  END LOOP;
 END IF;
 RETURN NEW; END $$;

CREATE FUNCTION public.rest_item_stock_trigger() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE s text; BEGIN
 SELECT status INTO s FROM rest_orders WHERE id=NEW.order_id;
 IF NOT public.rest_status_consumes(s) THEN RETURN NEW; END IF;
 PERFORM 1 FROM organizations WHERE id=NEW.org_id FOR UPDATE;
 PERFORM public.rest_sync_item_stock(NEW.id,s);
 RETURN NEW; END $$;
CREATE TRIGGER rest_item_stock AFTER INSERT OR UPDATE OF quantity ON public.rest_order_items FOR EACH ROW EXECUTE FUNCTION public.rest_item_stock_trigger();

CREATE OR REPLACE FUNCTION public.rest_save_recipe(_org uuid,_menu uuid,_yield numeric,_instructions text,_lines jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE r uuid; x jsonb; u text; lu text; BEGIN
 IF NOT public.org_has_role(_org,ARRAY['owner','manager']::public.org_role[]) OR _yield IS NULL OR _yield<=0 OR jsonb_typeof(_lines)<>'array' OR jsonb_array_length(_lines) NOT BETWEEN 1 AND 100 OR length(_instructions)>4000 THEN RAISE EXCEPTION 'invalid_recipe'; END IF;
 PERFORM 1 FROM organizations WHERE id=_org AND kind='restaurant' FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'forbidden'; END IF;
 INSERT INTO rest_recipes(org_id,menu_item_id,yield_quantity,instructions) VALUES(_org,_menu,_yield,coalesce(_instructions,'')) ON CONFLICT(org_id,menu_item_id) DO UPDATE SET yield_quantity=excluded.yield_quantity,instructions=excluded.instructions RETURNING id INTO r;
 DELETE FROM rest_recipe_lines WHERE recipe_id=r AND org_id=_org;
 FOR x IN SELECT value FROM jsonb_array_elements(_lines) LOOP
  SELECT unit INTO u FROM rest_ingredients WHERE id=(x->>'ingredient_id')::uuid AND org_id=_org; IF NOT FOUND THEN RAISE EXCEPTION 'invalid_ingredient'; END IF;
  lu:=coalesce(nullif(x->>'unit',''),u); IF public.rest_unit_factor(lu,u) IS NULL THEN RAISE EXCEPTION 'invalid_unit'; END IF;
  INSERT INTO rest_recipe_lines(org_id,recipe_id,ingredient_id,quantity,unit) VALUES(_org,r,(x->>'ingredient_id')::uuid,(x->>'quantity')::numeric,lu);
 END LOOP;
 INSERT INTO audit_log(org_id,actor_id,action,entity,entity_id) VALUES(_org,auth.uid(),'save','rest_recipe',r::text); RETURN r; END $$;

REVOKE ALL ON FUNCTION public.rest_sync_item_stock(uuid,text), public.rest_item_stock_trigger(), public.rest_close_inventory() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rest_sync_item_stock(uuid,text) TO service_role;