BEGIN;
SELECT set_config('test.user',(SELECT id::text FROM public.profiles ORDER BY created_at LIMIT 1),true);
SELECT set_config('request.jwt.claim.sub',current_setting('test.user'),true);
DELETE FROM public.service_entitlements WHERE user_id=current_setting('test.user')::uuid;
UPDATE public.subscriptions SET status='paused' WHERE user_id=current_setting('test.user')::uuid;
DELETE FROM public.households WHERE owner_id=current_setting('test.user')::uuid OR partner_id=current_setting('test.user')::uuid;
DELETE FROM public.organization_members WHERE user_id=current_setting('test.user')::uuid;
UPDATE public.profiles SET trial_ends_at=now()+interval '100 years' WHERE id=current_setting('test.user')::uuid;
DO $$ BEGIN
 IF public.my_service_access('sandbox') <> '{"finance":"expired","restaurant":"expired","hospitality":"expired"}'::jsonb THEN RAISE EXCEPTION 'Legacy global trial granted access'; END IF;
END $$;
DO $$ DECLARE s text; other text; before_end timestamptz; BEGIN
 FOREACH s IN ARRAY ARRAY['finance','restaurant','hospitality'] LOOP
  DELETE FROM public.service_entitlements WHERE user_id=current_setting('test.user')::uuid;
  PERFORM public.start_service_trial(s,true);
  IF public.my_service_access('sandbox')->>s <> 'trial' THEN RAISE EXCEPTION 'Selected trial not active: %',s; END IF;
  FOREACH other IN ARRAY ARRAY['finance','restaurant','hospitality'] LOOP
   IF other<>s AND public.my_service_access('sandbox')->>other <> 'expired' THEN RAISE EXCEPTION 'Trial leaked to %',other; END IF;
  END LOOP;
  SELECT trial_ends_at INTO before_end FROM public.service_entitlements WHERE user_id=auth.uid() AND service=s;
  IF NOT EXISTS(SELECT 1 FROM public.service_entitlements WHERE user_id=auth.uid() AND service=s AND trial_ends_at-trial_started_at=interval '7 days') THEN RAISE EXCEPTION 'Trial must last 7 days'; END IF;
  PERFORM public.start_service_trial(s,true);
  IF (SELECT trial_ends_at FROM public.service_entitlements WHERE user_id=auth.uid() AND service=s)<>before_end THEN RAISE EXCEPTION 'Trial restarted'; END IF;
  UPDATE public.service_entitlements SET trial_started_at=now()-interval '8 days',trial_ends_at=now()-interval '1 day' WHERE user_id=auth.uid() AND service=s;
  IF public.my_service_access('sandbox')->>s <> 'expired' THEN RAISE EXCEPTION 'Expired trial allowed'; END IF;
 END LOOP;
 BEGIN PERFORM public.start_service_trial('finance',false); RAISE EXCEPTION 'Implicit trial allowed'; EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'invalid_trial' THEN RAISE; END IF; END;
 DELETE FROM public.service_entitlements WHERE user_id=auth.uid();
 INSERT INTO public.service_entitlements(user_id,service,permanent) SELECT auth.uid(),x,true FROM unnest(ARRAY['finance','restaurant','hospitality']) x;
 IF public.my_service_access('live') <> '{"finance":"paid","restaurant":"paid","hospitality":"paid"}'::jsonb OR public.my_service_access('sandbox') <> '{"finance":"paid","restaurant":"paid","hospitality":"paid"}'::jsonb THEN RAISE EXCEPTION 'Permanent access missing'; END IF;
 IF NOT public.sub_active(auth.uid(),'sandbox',true) THEN RAISE EXCEPTION 'Permanent finance must cover Casal'; END IF;
END $$;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 BEGIN UPDATE public.service_entitlements SET permanent=true; RAISE EXCEPTION 'Self grant allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 IF EXISTS(SELECT 1 FROM public.service_entitlements WHERE user_id<>auth.uid()) THEN RAISE EXCEPTION 'Other entitlements leaked'; END IF;
END $$;
RESET ROLE;
ROLLBACK;