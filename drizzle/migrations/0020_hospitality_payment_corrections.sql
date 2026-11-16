CREATE TABLE public.hosp_payment_corrections (original_id uuid PRIMARY KEY REFERENCES public.hosp_payments(id), reversal_id uuid NOT NULL UNIQUE REFERENCES public.hosp_payments(id), replacement_id uuid NOT NULL UNIQUE REFERENCES public.hosp_payments(id), org_id uuid NOT NULL REFERENCES public.organizations(id), actor_id uuid NOT NULL, at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.hosp_payment_corrections TO authenticated;
GRANT ALL ON public.hosp_payment_corrections TO service_role;
ALTER TABLE public.hosp_payment_corrections ENABLE ROW LEVEL SECURITY;
CREATE POLICY read_corrections ON public.hosp_payment_corrections FOR SELECT TO authenticated USING(public.org_has_role(org_id, ARRAY['owner','manager','finance','operator','viewer']::public.org_role[]));
CREATE FUNCTION public.hosp_correct_payment(_payment uuid, _method text, _amount numeric, _fee numeric, _paid_at timestamptz) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE p public.hosp_payments; rev uuid; replacement uuid;
BEGIN
SELECT * INTO p FROM public.hosp_payments WHERE id=_payment FOR UPDATE;
IF p.id IS NULL OR NOT public.org_has_role(p.org_id,ARRAY['owner','manager','finance','operator']::public.org_role[]) OR NOT EXISTS(SELECT 1 FROM public.organizations WHERE id=p.org_id AND kind='hospitality' AND archived_at IS NULL) THEN RAISE EXCEPTION 'forbidden'; END IF;
IF EXISTS(SELECT 1 FROM public.hosp_payment_corrections WHERE original_id=p.id OR reversal_id=p.id) THEN RAISE EXCEPTION 'already_corrected'; END IF;
IF _amount IS NULL OR _amount<=0 OR _amount::text IN ('NaN','Infinity','-Infinity') OR _fee IS NULL OR _fee<0 OR _fee::text IN ('NaN','Infinity','-Infinity') OR _paid_at IS NULL OR nullif(trim(_method),'') IS NULL THEN RAISE EXCEPTION 'invalid_payment'; END IF;
INSERT INTO public.hosp_payments(org_id,reservation_id,kind,method,amount,fee,paid_at) VALUES(p.org_id,p.reservation_id,CASE WHEN p.kind='payment' THEN 'refund' ELSE 'payment' END,p.method,p.amount,0,p.paid_at) RETURNING id INTO rev;
INSERT INTO public.hosp_payments(org_id,reservation_id,kind,method,amount,fee,paid_at) VALUES(p.org_id,p.reservation_id,p.kind,trim(_method),_amount,_fee,_paid_at) RETURNING id INTO replacement;
INSERT INTO public.hosp_payment_corrections(original_id,reversal_id,replacement_id,org_id,actor_id) VALUES(p.id,rev,replacement,p.org_id,auth.uid());
INSERT INTO public.audit_log(org_id,actor_id,action,entity,entity_id,details) VALUES(p.org_id,auth.uid(),'correct','hosp_payments',p.id::text,jsonb_build_object('original',to_jsonb(p),'replacement_id',replacement,'reversal_id',rev));
RETURN replacement;
END $$;
REVOKE ALL ON FUNCTION public.hosp_correct_payment(uuid,text,numeric,numeric,timestamptz) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.hosp_correct_payment(uuid,text,numeric,numeric,timestamptz) TO authenticated,service_role;