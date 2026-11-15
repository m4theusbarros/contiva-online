-- Run against an isolated PostgreSQL database with the shipped restaurant migrations.
BEGIN;
INSERT INTO public.organizations VALUES ('11111111-1111-4111-8111-111111111111','restaurant'),('33333333-3333-4333-8333-333333333333','restaurant');
INSERT INTO public.organization_members VALUES
('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222','owner'),
('11111111-1111-4111-8111-111111111111','44444444-4444-4444-8444-444444444444','operator'),
('11111111-1111-4111-8111-111111111111','55555555-5555-4555-8555-555555555555','viewer'),
('11111111-1111-4111-8111-111111111111','66666666-6666-4666-8666-666666666666','finance'),
('33333333-3333-4333-8333-333333333333','77777777-7777-4777-8777-777777777777','owner');
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',true);
INSERT INTO public.rest_menu_items(id,org_id,name,price) VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111','Prato',19.90);
INSERT INTO public.rest_tables(id,org_id,name) VALUES ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','11111111-1111-4111-8111-111111111111','Mesa 1');
SELECT public.rest_create_order('11111111-1111-4111-8111-111111111111','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','','','[{"menu_item_id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","quantity":2,"unit_price":0.01}]');
DO $$ BEGIN
 IF (SELECT unit_price FROM public.rest_order_items LIMIT 1)<>19.90 THEN RAISE EXCEPTION 'forged price accepted'; END IF;
 BEGIN
  PERFORM public.rest_create_order('11111111-1111-4111-8111-111111111111','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','','','[{"menu_item_id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","quantity":1}]');
  RAISE EXCEPTION 'duplicate table order accepted';
 EXCEPTION WHEN unique_violation THEN NULL; END;
END $$;
UPDATE public.rest_menu_items SET price=30 WHERE id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
DO $$ BEGIN
 IF (SELECT unit_price FROM public.rest_order_items LIMIT 1)<>19.90 THEN RAISE EXCEPTION 'snapshot changed'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','44444444-4444-4444-8444-444444444444',true);
DO $$ DECLARE oid uuid; BEGIN
 SELECT id INTO oid FROM public.rest_orders LIMIT 1;
 BEGIN
  INSERT INTO public.rest_menu_items(org_id,name,price) VALUES('11111111-1111-4111-8111-111111111111','Forbidden',1);
  RAISE EXCEPTION 'operator menu insert accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  UPDATE public.rest_orders SET status='closed' WHERE id=oid;
  RAISE EXCEPTION 'direct order mutation accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM public.rest_set_order_item(oid,'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',3,'Sem cebola');
 IF (SELECT unit_price FROM public.rest_order_items LIMIT 1)<>19.90 THEN RAISE EXCEPTION 'snapshot overwritten'; END IF;
 PERFORM public.rest_order_status(oid,'preparing');
 PERFORM public.rest_order_status(oid,'ready');
 PERFORM public.rest_order_status(oid,'served');
 BEGIN
  PERFORM public.rest_order_status(oid,'closed');
  RAISE EXCEPTION 'operator close accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'forbidden' THEN RAISE; END IF; END;
END $$;
SELECT set_config('request.jwt.claim.sub','55555555-5555-4555-8555-555555555555',true);
DO $$ BEGIN
 BEGIN
  PERFORM public.rest_create_order('11111111-1111-4111-8111-111111111111',NULL,'','','[{"menu_item_id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","quantity":1}]');
  RAISE EXCEPTION 'viewer order accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'forbidden' THEN RAISE; END IF; END;
END $$;
SELECT set_config('request.jwt.claim.sub','77777777-7777-4777-8777-777777777777',true);
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM public.rest_orders) OR EXISTS(SELECT 1 FROM public.rest_order_items) OR EXISTS(SELECT 1 FROM public.rest_menu_items) OR EXISTS(SELECT 1 FROM public.rest_tables) THEN RAISE EXCEPTION 'cross tenant read'; END IF;
 BEGIN
  PERFORM public.rest_create_order('11111111-1111-4111-8111-111111111111',NULL,'','','[{"menu_item_id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","quantity":1}]');
  RAISE EXCEPTION 'cross tenant write accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'forbidden' THEN RAISE; END IF; END;
END $$;
SELECT set_config('request.jwt.claim.sub','66666666-6666-4666-8666-666666666666',true);
SELECT public.rest_order_status((SELECT id FROM public.rest_orders LIMIT 1),'closed');
DO $$ BEGIN
 IF (SELECT status FROM public.rest_orders LIMIT 1)<>'closed' THEN RAISE EXCEPTION 'finance close failed'; END IF;
 BEGIN
  PERFORM public.rest_order_status((SELECT id FROM public.rest_orders LIMIT 1),'preparing');
  RAISE EXCEPTION 'finance operation accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'forbidden' THEN RAISE; END IF; END;
END $$;
RESET ROLE;
DO $$ BEGIN
 IF has_table_privilege('anon','public.rest_orders','SELECT') THEN RAISE EXCEPTION 'anonymous read grant'; END IF;
 IF has_table_privilege('authenticated','public.rest_orders','UPDATE') THEN RAISE EXCEPTION 'direct order update grant'; END IF;
 IF (SELECT count(*) FROM public.audit_log)<10 THEN RAISE EXCEPTION 'missing audit'; END IF;
END $$;
ROLLBACK;