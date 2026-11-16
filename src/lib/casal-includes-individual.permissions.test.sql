-- Run only with the temporary test account id supplied through psql -v test_uid.
-- Fixtures are rolled back; no customer subscription is edited.
BEGIN;
SELECT set_config('test.uid', :'test_uid', true);
SELECT set_config('request.jwt.claim.sub', :'test_uid', true);
INSERT INTO public.subscriptions(user_id,paddle_subscription_id,paddle_customer_id,product_id,price_id,status,environment,current_period_end)
VALUES(current_setting('test.uid')::uuid,'sub_casal_includes_individual_fixture','ctm_fixture','casal_plan','casal_monthly','active','sandbox',now()+interval '30 days');
DO $$ BEGIN
 IF NOT public.sub_active(current_setting('test.uid')::uuid,'sandbox',false) THEN RAISE EXCEPTION 'Casal must include Individual'; END IF;
 IF NOT public.sub_active(current_setting('test.uid')::uuid,'sandbox',true) THEN RAISE EXCEPTION 'Casal sharing must be enabled'; END IF;
 IF public.my_access('sandbox') <> 'paid' THEN RAISE EXCEPTION 'Casal must release Finances'; END IF;
 IF public.my_business_service_access('restaurant','sandbox') <> 'expired' THEN RAISE EXCEPTION 'Casal cannot release Restaurant'; END IF;
 IF public.my_business_service_access('hospitality','sandbox') <> 'expired' THEN RAISE EXCEPTION 'Casal cannot release Hospitality'; END IF;
 IF public.my_access('live') <> 'expired' THEN RAISE EXCEPTION 'Sandbox must not release live access'; END IF;
END $$;
ROLLBACK;