ALTER TABLE public.biz_entries ADD COLUMN category text NOT NULL DEFAULT '' CHECK (length(category)<=80), ADD COLUMN expense_type text NOT NULL DEFAULT 'unclassified' CHECK (expense_type IN ('unclassified','fixed','variable')), ADD COLUMN planned_method text NOT NULL DEFAULT '' CHECK (length(planned_method)<=120);
ALTER TABLE public.hosp_expenses ADD COLUMN expense_type text NOT NULL DEFAULT 'unclassified' CHECK (expense_type IN ('unclassified','fixed','variable')), ADD COLUMN method text NOT NULL DEFAULT '' CHECK (length(method)<=120);
CREATE TABLE public.biz_categories (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), org_id uuid NOT NULL REFERENCES public.organizations(id), kind text NOT NULL CHECK (kind IN ('payable','receivable')), name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 80), active boolean NOT NULL DEFAULT true, UNIQUE(org_id,kind,name));
GRANT SELECT,INSERT,UPDATE ON public.biz_categories TO authenticated;
GRANT ALL ON public.biz_categories TO service_role;
ALTER TABLE public.biz_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY read_categories ON public.biz_categories FOR SELECT TO authenticated USING (public.org_has_role(org_id,ARRAY['owner','manager','finance','viewer']::public.org_role[]));
CREATE POLICY insert_categories ON public.biz_categories FOR INSERT TO authenticated WITH CHECK (public.org_has_role(org_id,ARRAY['owner','manager','finance']::public.org_role[]));
CREATE POLICY update_categories ON public.biz_categories FOR UPDATE TO authenticated USING (public.org_has_role(org_id,ARRAY['owner','manager','finance']::public.org_role[])) WITH CHECK (public.org_has_role(org_id,ARRAY['owner','manager','finance']::public.org_role[]));
CREATE TRIGGER audit AFTER INSERT OR UPDATE ON public.biz_categories FOR EACH ROW EXECUTE FUNCTION public.hosp_audit();
CREATE OR REPLACE FUNCTION public.biz_save_entry(_org uuid,_id uuid,_contact uuid,_kind text,_description text,_amount numeric,_due date,_category text,_expense_type text,_planned_method text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE i uuid; e public.biz_entries;
BEGIN
IF NOT public.org_has_role(_org,ARRAY['owner','manager','finance']::public.org_role[]) OR NOT EXISTS(SELECT 1 FROM public.organizations WHERE id=_org AND kind IN ('restaurant','hospitality') AND archived_at IS NULL) THEN RAISE EXCEPTION 'forbidden'; END IF;
IF _kind IS NULL OR _kind NOT IN ('payable','receivable') OR _amount IS NULL OR _amount<=0 OR _amount::text IN ('NaN','Infinity','-Infinity') OR _description IS NULL OR length(trim(_description)) NOT BETWEEN 1 AND 240 OR _due IS NULL OR _category IS NULL OR length(trim(_category))>80 OR _expense_type IS NULL OR _expense_type NOT IN ('unclassified','fixed','variable') OR (_kind='receivable' AND _expense_type<>'unclassified') OR _planned_method IS NULL OR length(trim(_planned_method))>120 THEN RAISE EXCEPTION 'invalid_input'; END IF;
IF _contact IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.biz_contacts WHERE id=_contact AND org_id=_org) THEN RAISE EXCEPTION 'invalid_contact'; END IF;
IF _id IS NULL THEN i:=public.biz_create_entry(_org,_contact,_kind,_description,_amount,_due);
ELSE SELECT * INTO e FROM public.biz_entries WHERE id=_id FOR UPDATE; IF e.id IS NULL OR e.org_id<>_org THEN RAISE EXCEPTION 'forbidden'; END IF; IF e.kind<>_kind THEN RAISE EXCEPTION 'invalid_input'; END IF; PERFORM public.biz_update_entry(_id,_description,_amount,_due,_contact); i:=_id; END IF;
UPDATE public.biz_entries SET category=trim(_category),expense_type=_expense_type,planned_method=trim(_planned_method) WHERE id=i;
INSERT INTO public.audit_log(org_id,actor_id,action,entity,entity_id,details) VALUES(_org,auth.uid(),'classification','biz_entry',i::text,jsonb_build_object('category',trim(_category),'expense_type',_expense_type,'planned_method',trim(_planned_method)));
RETURN i;
END $$;
REVOKE ALL ON FUNCTION public.biz_save_entry(uuid,uuid,uuid,text,text,numeric,date,text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.biz_save_entry(uuid,uuid,uuid,text,text,numeric,date,text,text,text) TO authenticated;