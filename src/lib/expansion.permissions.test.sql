-- Transaction-scoped test rows: never updates or deletes existing records.
BEGIN;
SELECT set_config('request.jwt.claim.sub','aabb0000-0000-4000-8000-000000000001',true);
SET LOCAL ROLE authenticated;
SELECT public.create_organization('Contiva isolated permissions test','business') AS org \gset
SELECT public.create_organization('Contiva isolated hospitality test','hospitality') AS hosp \gset
SELECT public.create_organization('Contiva isolated restaurant test','restaurant') AS rest \gset
SELECT set_config('test.org', :'org', true), set_config('test.hosp', :'hosp', true),set_config('test.rest', :'rest',true);
SELECT public.org_invite_create(:'org','manager') AS manager_token \gset
SELECT public.org_invite_create(:'org','viewer') AS viewer_token \gset
SELECT public.org_invite_create(:'org','operator') AS expired_token \gset
SELECT public.org_invite_create(:'org','operator') AS revoked_token \gset
SELECT set_config('test.expired', :'expired_token',true),set_config('test.revoked', :'revoked_token',true);
RESET ROLE;
UPDATE public.org_invites SET expires_at=now()-interval '1 second' WHERE org_id=:'org' AND token_hash=encode(extensions.digest(:'expired_token','sha256'),'hex');
UPDATE public.org_invites SET revoked_at=now() WHERE org_id=:'org' AND token_hash=encode(extensions.digest(:'revoked_token','sha256'),'hex');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','aabb0000-0000-4000-8000-000000000002',true);
SELECT public.org_invite_accept(:'manager_token');
DO $$ BEGIN
  BEGIN PERFORM public.org_invite_create(current_setting('test.org')::uuid,'manager'); RAISE EXCEPTION 'manager escalation accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'forbidden' THEN RAISE; END IF; END;
  BEGIN PERFORM public.set_member_role(current_setting('test.org')::uuid,'aabb0000-0000-4000-8000-000000000001','viewer'); RAISE EXCEPTION 'manager demoted owner';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'forbidden' THEN RAISE; END IF; END;
END $$;
SELECT set_config('request.jwt.claim.sub','aabb0000-0000-4000-8000-000000000003',true);
DO $$ BEGIN
  BEGIN PERFORM public.org_invite_accept(current_setting('test.expired')); RAISE EXCEPTION 'expired invitation accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'invalid_invite' THEN RAISE; END IF; END;
  BEGIN PERFORM public.org_invite_accept(current_setting('test.revoked')); RAISE EXCEPTION 'revoked invitation accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'invalid_invite' THEN RAISE; END IF; END;
END $$;
SELECT public.org_invite_accept(:'viewer_token');
DO $$ BEGIN
  BEGIN PERFORM public.biz_create_entry(current_setting('test.org')::uuid,null,'payable','Denied',1,current_date); RAISE EXCEPTION 'viewer write accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'forbidden' THEN RAISE; END IF; END;
END $$;
SELECT set_config('request.jwt.claim.sub','aabb0000-0000-4000-8000-000000000001',true);
DO $$ BEGIN
  BEGIN PERFORM public.remove_member(current_setting('test.org')::uuid,'aabb0000-0000-4000-8000-000000000001'); RAISE EXCEPTION 'last owner removed';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'last_owner' THEN RAISE; END IF; END;
END $$;
SELECT public.biz_create_entry(:'org',null,'receivable','Test invoice',123.45,current_date) AS entry \gset
SELECT public.biz_entry_status(:'entry','settled','Pix');
DO $$ BEGIN
  IF NOT EXISTS(SELECT 1 FROM public.biz_entries WHERE org_id=current_setting('test.org')::uuid AND amount=123.45 AND status='settled') THEN RAISE EXCEPTION 'entry did not persist'; END IF;
END $$;
INSERT INTO public.hosp_rooms(org_id,name,number) VALUES(:'hosp','Test room','test') RETURNING id AS room \gset
INSERT INTO public.hosp_guests(org_id,full_name) VALUES(:'hosp','Test guest') RETURNING id AS guest \gset
INSERT INTO public.hosp_reservations(org_id,room_id,guest_id,check_in,check_out,daily_rate) VALUES(:'hosp',:'room',:'guest',current_date+1,current_date+3,100) RETURNING id AS reservation \gset
SELECT set_config('test.room', :'room',true),set_config('test.guest', :'guest',true);
SELECT public.hosp_guest_link_create(:'reservation') AS guest_token \gset
INSERT INTO public.hosp_room_blocks(org_id,room_id,starts_on,ends_on,reason) VALUES(:'hosp',:'room',current_date+3,current_date+5,'Maintenance');
DO $$ BEGIN
  BEGIN INSERT INTO public.hosp_reservations(org_id,room_id,guest_id,check_in,check_out,daily_rate) VALUES(current_setting('test.hosp')::uuid,current_setting('test.room')::uuid,current_setting('test.guest')::uuid,current_date+4,current_date+6,100); RAISE EXCEPTION 'blocked dates reserved';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'room_blocked' THEN RAISE; END IF; END;
  BEGIN INSERT INTO public.hosp_room_blocks(org_id,room_id,starts_on,ends_on,reason) VALUES(current_setting('test.hosp')::uuid,current_setting('test.room')::uuid,current_date+1,current_date+2,'Conflict'); RAISE EXCEPTION 'reservation blocked';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'room_overlap' THEN RAISE; END IF; END;
END $$;
INSERT INTO public.rest_menu_items(org_id,name,price) VALUES(:'rest','Test dish',19.90) RETURNING id AS menu \gset
SELECT public.rest_create_order(:'rest',null,'Test customer','',jsonb_build_array(jsonb_build_object('menu_item_id',:'menu','quantity',2))) AS restaurant_order \gset
DO $$ BEGIN
  IF NOT EXISTS(SELECT 1 FROM public.rest_order_items WHERE org_id=current_setting('test.rest')::uuid AND unit_price=19.90 AND quantity=2) THEN RAISE EXCEPTION 'restaurant not persisted'; END IF;
END $$;
RESET ROLE;
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub','',true);
SELECT public.hosp_guest_link_submit(:'guest_token','{"name":"Test visitor","phone":"123"}');
DO $$ BEGIN
  IF has_table_privilege('anon','public.hosp_guest_links','SELECT') THEN RAISE EXCEPTION 'anonymous guest data grant'; END IF;
  IF has_table_privilege('authenticated','public.biz_entries','UPDATE') THEN RAISE EXCEPTION 'direct ledger updates allowed'; END IF;
END $$;
RESET ROLE;
DO $$ BEGIN
  IF NOT EXISTS(SELECT 1 FROM public.hosp_guest_links WHERE org_id=current_setting('test.hosp')::uuid AND submitted_at IS NOT NULL AND submission->>'name'='Test visitor') THEN RAISE EXCEPTION 'guest submission failed'; END IF;
END $$;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','aabb0000-0000-4000-8000-000000000004',true);
DO $$ BEGIN
  IF EXISTS(SELECT 1 FROM public.biz_entries WHERE org_id=current_setting('test.org')::uuid) OR EXISTS(SELECT 1 FROM public.hosp_guest_links WHERE org_id=current_setting('test.hosp')::uuid) OR EXISTS(SELECT 1 FROM public.rest_orders WHERE org_id=current_setting('test.rest')::uuid) THEN RAISE EXCEPTION 'cross-company data accessible'; END IF;
END $$;
RESET ROLE;
ROLLBACK;