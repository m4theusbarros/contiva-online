-- Real database regression checks; every fixture and change is rolled back.
BEGIN;
SELECT set_config('test.user',(SELECT id::text FROM public.profiles ORDER BY created_at LIMIT 1),true);
DO $$ BEGIN IF current_setting('test.user',true) IS NULL OR current_setting('test.user')='' THEN RAISE EXCEPTION 'A profile is required'; END IF; END $$;
SELECT set_config('request.jwt.claim.sub',current_setting('test.user'),true);
UPDATE public.profiles SET trial_ends_at=now()-interval '1 day' WHERE id=current_setting('test.user')::uuid;
INSERT INTO public.organizations(id,name,kind,created_by) VALUES
('fa000000-0000-4000-8000-000000000001','Isolated hospitality access test','hospitality',current_setting('test.user')::uuid),
('fa000000-0000-4000-8000-000000000002','Isolated restaurant access test','restaurant',current_setting('test.user')::uuid);
INSERT INTO public.organization_members(org_id,user_id,role) VALUES
('fa000000-0000-4000-8000-000000000001',current_setting('test.user')::uuid,'owner'),
('fa000000-0000-4000-8000-000000000002',current_setting('test.user')::uuid,'owner');
INSERT INTO public.hosp_rooms(org_id,name,number) VALUES('fa000000-0000-4000-8000-000000000001','Access fixture','access-test');
INSERT INTO public.rest_menu_items(org_id,name,price) VALUES('fa000000-0000-4000-8000-000000000002','Access fixture',10);
INSERT INTO public.subscriptions(user_id,paddle_subscription_id,paddle_customer_id,product_id,price_id,status,environment,current_period_end)
VALUES(current_setting('test.user')::uuid,'sub_access_regression','ctm_access_regression','hospitality_plan','hospitality_monthly','active','service_regression',now()+interval '30 days');
DO $$ BEGIN
 IF public.my_access('service_regression')<>'expired' THEN RAISE EXCEPTION 'Hospitality unlocked finance'; END IF;
 IF public.my_business_service_access('restaurant','service_regression')<>'expired' THEN RAISE EXCEPTION 'Hospitality unlocked restaurant'; END IF;
 IF public.org_service_access('fa000000-0000-4000-8000-000000000001','service_regression')<>'paid' THEN RAISE EXCEPTION 'Hospitality not unlocked'; END IF;
END $$;
UPDATE public.subscriptions SET product_id='restaurant_plan' WHERE paddle_subscription_id='sub_access_regression';
DO $$ BEGIN
 IF public.my_access('service_regression')<>'expired' THEN RAISE EXCEPTION 'Restaurant unlocked finance'; END IF;
 IF public.org_service_access('fa000000-0000-4000-8000-000000000001','service_regression')<>'expired' THEN RAISE EXCEPTION 'Restaurant unlocked hospitality'; END IF;
 IF public.org_service_access('fa000000-0000-4000-8000-000000000002','service_regression')<>'paid' THEN RAISE EXCEPTION 'Restaurant not unlocked'; END IF;
END $$;
UPDATE public.subscriptions SET product_id='individual_plan' WHERE paddle_subscription_id='sub_access_regression';
DO $$ BEGIN
 IF public.my_access('service_regression')<>'paid' THEN RAISE EXCEPTION 'Individual not unlocked'; END IF;
 IF public.my_business_service_access('hospitality','service_regression')<>'expired' OR public.my_business_service_access('restaurant','service_regression')<>'expired' THEN RAISE EXCEPTION 'Individual unlocked business'; END IF;
END $$;
UPDATE public.subscriptions SET product_id='casal_plan' WHERE paddle_subscription_id='sub_access_regression';
DO $$ BEGIN
 IF public.my_access('service_regression')<>'paid' THEN RAISE EXCEPTION 'Casal not unlocked'; END IF;
 IF public.my_business_service_access('hospitality','service_regression')<>'expired' OR public.my_business_service_access('restaurant','service_regression')<>'expired' THEN RAISE EXCEPTION 'Casal unlocked business'; END IF;
END $$;
-- Every supported product matches exactly its service (including Casal).
DO $$ DECLARE p text; s text; BEGIN
 FOREACH p IN ARRAY ARRAY['hospitality_plan','restaurant_plan','individual_plan','casal_plan','unknown'] LOOP
 FOREACH s IN ARRAY ARRAY['hospitality','restaurant','finance'] LOOP
 IF public.subscription_matches_service(p,s) IS DISTINCT FROM ((p='hospitality_plan' AND s='hospitality') OR (p='restaurant_plan' AND s='restaurant') OR (p IN ('individual_plan','casal_plan') AND s='finance')) THEN RAISE EXCEPTION 'Service matching failed: % %',p,s; END IF;
 END LOOP; END LOOP;
END $$;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM public.hosp_rooms WHERE org_id='fa000000-0000-4000-8000-000000000001') THEN RAISE EXCEPTION 'Expired hospitality RLS read allowed'; END IF;
 IF EXISTS(SELECT 1 FROM public.rest_menu_items WHERE org_id='fa000000-0000-4000-8000-000000000002') THEN RAISE EXCEPTION 'Expired restaurant RLS read allowed'; END IF;
 IF public.org_has_role('fa000000-0000-4000-8000-000000000001',ARRAY['owner']::public.org_role[]) THEN RAISE EXCEPTION 'Expired hospitality RPC permitted'; END IF;
END $$;
RESET ROLE;
UPDATE public.profiles SET trial_ends_at=now()+interval '7 days' WHERE id=current_setting('test.user')::uuid;
DO $$ BEGIN
 IF public.my_access('service_regression')<>'paid' OR public.my_business_service_access('hospitality','service_regression')<>'trial' OR public.my_business_service_access('restaurant','service_regression')<>'trial' THEN RAISE EXCEPTION 'Independent free trials failed'; END IF;
END $$;
ROLLBACK;