-- Test only transaction-owned rows; rollback preserves all customer data.
BEGIN;
SELECT set_config('request.jwt.claim.sub','be000000-0000-4000-8000-000000000001',true);
SET LOCAL ROLE authenticated;
SELECT public.create_organization('Company permission test','restaurant') AS org \gset
SELECT set_config('test.org', :'org',true);
SELECT public.manage_company(:'org','rename','Renamed test');
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.organizations WHERE id=current_setting('test.org')::uuid AND name='Renamed test') THEN RAISE EXCEPTION 'owner rename failed'; END IF;
END $$;
RESET ROLE;
INSERT INTO public.organization_members(org_id,user_id,role) VALUES(:'org','be000000-0000-4000-8000-000000000002','manager'),(:'org','be000000-0000-4000-8000-000000000003','viewer');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','be000000-0000-4000-8000-000000000002',true);
SELECT public.manage_company(:'org','rename','Manager renamed');
DO $$ BEGIN
 BEGIN PERFORM public.manage_company(current_setting('test.org')::uuid,'archive'); RAISE EXCEPTION 'manager archive accepted'; EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'forbidden' THEN RAISE; END IF; END;
END $$;
SELECT set_config('request.jwt.claim.sub','be000000-0000-4000-8000-000000000003',true);
DO $$ BEGIN
 BEGIN PERFORM public.manage_company(current_setting('test.org')::uuid,'rename','Viewer renamed'); RAISE EXCEPTION 'viewer rename accepted'; EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'forbidden' THEN RAISE; END IF; END;
END $$;
SELECT set_config('request.jwt.claim.sub','be000000-0000-4000-8000-000000000004',true);
DO $$ BEGIN
 BEGIN PERFORM public.manage_company(current_setting('test.org')::uuid,'archive'); RAISE EXCEPTION 'outsider archive accepted'; EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'forbidden' THEN RAISE; END IF; END;
END $$;
SELECT set_config('request.jwt.claim.sub','be000000-0000-4000-8000-000000000001',true);
SELECT public.manage_company(:'org','archive');
DO $$ BEGIN
 IF public.org_service_access(current_setting('test.org')::uuid,'live')<>'none' THEN RAISE EXCEPTION 'archive access allowed'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.organizations WHERE id=current_setting('test.org')::uuid AND name='Manager renamed' AND archived_at IS NOT NULL) THEN RAISE EXCEPTION 'archive failed or deleted history'; END IF;
 BEGIN PERFORM public.manage_company(current_setting('test.org')::uuid,'rename','Archived rename'); RAISE EXCEPTION 'archived rename allowed'; EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'forbidden' THEN RAISE; END IF; END;
END $$;
RESET ROLE;
ROLLBACK;