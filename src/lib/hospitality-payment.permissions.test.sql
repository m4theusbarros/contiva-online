-- Run against an isolated fixture with the actual payment correction migration.
BEGIN;
INSERT INTO organizations(id,name,kind) VALUES('10000000-0000-0000-0000-000000000001','Payment fixture','hospitality');
INSERT INTO organization_members(org_id,user_id,role) VALUES('10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','owner');
INSERT INTO hosp_payments(id,org_id,reservation_id,kind,method,amount,fee) VALUES('30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001','payment','Pix',100,3);
SELECT set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000001',true);
DO $$ DECLARE new_id uuid; total numeric; fees numeric; BEGIN
 new_id := hosp_correct_payment('30000000-0000-0000-0000-000000000001','Dinheiro',150,2,'2026-11-16T12:00:00Z');
 SELECT sum(amount) INTO total FROM hosp_payments p WHERE NOT EXISTS(SELECT 1 FROM hosp_payment_corrections c WHERE c.original_id=p.id OR c.reversal_id=p.id);
 SELECT sum(fee) INTO fees FROM hosp_payments p WHERE NOT EXISTS(SELECT 1 FROM hosp_payment_corrections c WHERE c.original_id=p.id OR c.reversal_id=p.id);
 IF total<>150 OR fees<>2 THEN RAISE EXCEPTION 'Incorrect effective totals: %, %',total,fees; END IF;
 IF (SELECT amount FROM hosp_payments WHERE id='30000000-0000-0000-0000-000000000001')<>100 THEN RAISE EXCEPTION 'Original changed'; END IF;
 BEGIN PERFORM hosp_correct_payment('30000000-0000-0000-0000-000000000001','Pix',170,0,now()); RAISE EXCEPTION 'Duplicate accepted'; EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'already_corrected' THEN RAISE; END IF; END;
 BEGIN PERFORM hosp_correct_payment(new_id,'Pix',0,0,now()); RAISE EXCEPTION 'Zero accepted'; EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'invalid_payment' THEN RAISE; END IF; END;
 BEGIN PERFORM hosp_correct_payment(new_id,'Pix',150,-1,now()); RAISE EXCEPTION 'Negative fee accepted'; EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'invalid_payment' THEN RAISE; END IF; END;
 PERFORM set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000002',true);
 BEGIN PERFORM hosp_correct_payment(new_id,'Pix',150,0,now()); RAISE EXCEPTION 'Other tenant accepted'; EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'forbidden' THEN RAISE; END IF; END;
 PERFORM set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000001',true);
 UPDATE organization_members SET role='viewer';
 BEGIN PERFORM hosp_correct_payment(new_id,'Pix',150,0,now()); RAISE EXCEPTION 'Viewer accepted'; EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'forbidden' THEN RAISE; END IF; END;
 UPDATE organization_members SET role='owner'; UPDATE organizations SET archived_at=now();
 BEGIN PERFORM hosp_correct_payment(new_id,'Pix',150,0,now()); RAISE EXCEPTION 'Archived accepted'; EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'forbidden' THEN RAISE; END IF; END;
END $$;
ROLLBACK;