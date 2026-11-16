-- Transactional regression: all fixtures and entitlement changes are rolled back.
BEGIN;
SELECT set_config('test.user',(SELECT id::text FROM public.profiles ORDER BY created_at LIMIT 1),true);
SELECT set_config('request.jwt.claim.sub',current_setting('test.user'),true);
DELETE FROM public.service_entitlements WHERE user_id=current_setting('test.user')::uuid;
DELETE FROM public.subscriptions WHERE user_id=current_setting('test.user')::uuid;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 IF public.can_create_organization('restaurant','sandbox') THEN RAISE EXCEPTION 'Restaurant without access allowed'; END IF;
 BEGIN PERFORM public.create_organization('Must not exist','restaurant','sandbox'); RAISE EXCEPTION 'RPC without access allowed'; EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'service_access_required' THEN RAISE; END IF; END;
 IF public.can_create_organization('hospitality','sandbox') THEN RAISE EXCEPTION 'Hospitality without access allowed'; END IF;
END $$;
RESET ROLE;
INSERT INTO public.service_entitlements(user_id,service,permanent,trial_started_at,trial_ends_at) VALUES(current_setting('test.user')::uuid,'restaurant',false,now(),now()+interval '7 days');
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 IF NOT public.can_create_organization('restaurant','sandbox') THEN RAISE EXCEPTION 'Active Restaurant trial blocked'; END IF;
 PERFORM public.create_organization('Restaurant trial fixture','restaurant','sandbox');
 IF public.can_create_organization('hospitality','sandbox') THEN RAISE EXCEPTION 'Restaurant trial unlocked Hospitality'; END IF;
END $$;
RESET ROLE;
UPDATE public.service_entitlements SET trial_ends_at=now()-interval '1 day' WHERE user_id=current_setting('test.user')::uuid AND service='restaurant';
SET LOCAL ROLE authenticated;
DO $$ BEGIN IF public.can_create_organization('restaurant','sandbox') THEN RAISE EXCEPTION 'Expired trial allowed'; END IF; END $$;
RESET ROLE;
INSERT INTO public.subscriptions(user_id,paddle_subscription_id,paddle_customer_id,product_id,price_id,status,environment,current_period_end) VALUES(current_setting('test.user')::uuid,'test_creation_'||gen_random_uuid()::text,'test_customer','hospitality_plan','hospitality_yearly','active','sandbox',now()+interval '1 year');
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 IF NOT public.can_create_organization('hospitality','sandbox') THEN RAISE EXCEPTION 'Hospitality subscription blocked'; END IF;
 PERFORM public.create_organization('Hospitality paid fixture','hospitality','sandbox');
 IF public.can_create_organization('restaurant','sandbox') THEN RAISE EXCEPTION 'Hospitality subscription unlocked Restaurant'; END IF;
 IF public.can_create_organization('hospitality','live') THEN RAISE EXCEPTION 'Test subscription unlocked live creation'; END IF;
 BEGIN PERFORM public.create_organization('Legacy must not exist','hospitality'); RAISE EXCEPTION 'Legacy RPC bypassed live guard'; EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'service_access_required' THEN RAISE; END IF; END;
END $$;
RESET ROLE;
ROLLBACK;