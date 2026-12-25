-- Extend the verified service allowlists, without changing other service rules.
ALTER TABLE public.service_entitlements DROP CONSTRAINT service_entitlements_service_check;
ALTER TABLE public.service_entitlements ADD CONSTRAINT service_entitlements_service_check CHECK(service IN ('finance','restaurant','hospitality','barbershop'));
ALTER TABLE public.terms_acceptances DROP CONSTRAINT terms_acceptances_service_check;
ALTER TABLE public.terms_acceptances ADD CONSTRAINT terms_acceptances_service_check CHECK(service IN ('account','finance','restaurant','hospitality','barbershop'));
DO $$ DECLARE r record; d text; BEGIN
 FOR r IN SELECT oid,proname FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname IN ('admin_extend_trial','admin_list_users','admin_set_access','biz_save_entry','can_create_organization','manage_company','my_business_service_access','org_service_access','org_trial_ends_at','record_signup_terms','record_terms_acceptance','set_company_logo','start_service_trial','set_member_permissions') LOOP
 d:=pg_get_functiondef(r.oid);
 d:=replace(d,'''restaurant'',''hospitality''','''restaurant'',''hospitality'',''barbershop''');
 d:=replace(d,'''finance'',''hospitality'',''restaurant''','''finance'',''hospitality'',''restaurant'',''barbershop''');
 d:=replace(d,'''finance'',''restaurant'',''hospitality''','''finance'',''restaurant'',''hospitality'',''barbershop''');
 IF r.proname='set_member_permissions' THEN d:=replace(d,'''financeiro'',''metas'',''relatorios''','''financeiro'',''metas'',''relatorios'',''agenda'',''clientes'',''servicos'',''profissionais'',''clube'''); END IF;
 EXECUTE d;
 END LOOP;
END $$;
CREATE OR REPLACE FUNCTION public.subscription_matches_service(_product text,_service text) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT coalesce(CASE _service WHEN 'finance' THEN _product IN ('individual_plan','casal_plan') WHEN 'restaurant' THEN _product='restaurant_plan' WHEN 'hospitality' THEN _product='hospitality_plan' WHEN 'barbershop' THEN _product='barbershop_plan' ELSE false END,false) $$;
CREATE OR REPLACE FUNCTION public.my_service_access(check_env text DEFAULT 'live') RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT jsonb_build_object('finance',public.my_access(check_env),'restaurant',public.my_business_service_access('restaurant',check_env),'hospitality',public.my_business_service_access('hospitality',check_env),'barbershop',public.my_business_service_access('barbershop',check_env)) $$;
-- New service uses the shared membership, archive and entitlement checks.
CREATE FUNCTION public.bs_allowed(_org uuid,_area text,_action text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT auth.uid() IS NOT NULL AND EXISTS(SELECT 1 FROM public.organizations WHERE id=_org AND kind='barbershop' AND archived_at IS NULL)
 AND public.org_has_service_access(_org) AND public.org_role_of(_org) IS NOT NULL AND public.org_can(_org,_area,_action)
 AND CASE WHEN _area='financeiro' THEN public.org_role_of(_org) IN ('owner','manager','finance') WHEN _action='view' THEN true WHEN _area IN ('servicos','profissionais','clube','metas') OR _action='delete' THEN public.org_role_of(_org) IN ('owner','manager') ELSE public.org_role_of(_org) IN ('owner','manager','operator') END;
$$;
REVOKE EXECUTE ON FUNCTION public.bs_allowed(uuid,text,text) FROM public,anon; GRANT EXECUTE ON FUNCTION public.bs_allowed(uuid,text,text) TO authenticated,service_role;
CREATE TABLE public.bs_clients(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),org_id uuid NOT NULL REFERENCES public.organizations(id),name text NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 120),phone text NOT NULL DEFAULT '' CHECK(length(phone)<=40),email text NOT NULL DEFAULT '' CHECK(length(email)<=200),notes text NOT NULL DEFAULT '' CHECK(length(notes)<=2000),active boolean NOT NULL DEFAULT true,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(org_id,id));
CREATE TABLE public.bs_professionals(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),org_id uuid NOT NULL REFERENCES public.organizations(id),name text NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 120),specialty text NOT NULL DEFAULT '' CHECK(length(specialty)<=240),active boolean NOT NULL DEFAULT true,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(org_id,id));
CREATE TABLE public.bs_commission_rates(org_id uuid NOT NULL,professional_id uuid PRIMARY KEY,rate numeric(5,2) NOT NULL CHECK(rate BETWEEN 0 AND 100),FOREIGN KEY(org_id,professional_id) REFERENCES public.bs_professionals(org_id,id));
CREATE TABLE public.bs_catalog(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),org_id uuid NOT NULL REFERENCES public.organizations(id),name text NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 120),kind text NOT NULL DEFAULT 'service' CHECK(kind IN ('service','product')),price numeric(12,2) NOT NULL CHECK(price>=0 AND price<1000000),duration integer NOT NULL DEFAULT 30 CHECK(duration BETWEEN 0 AND 480),stock integer NOT NULL DEFAULT 0 CHECK(stock>=0),active boolean NOT NULL DEFAULT true,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(org_id,id));
CREATE TABLE public.bs_appointments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),org_id uuid NOT NULL REFERENCES public.organizations(id),client_id uuid NOT NULL,professional_id uuid NOT NULL,starts_at timestamptz NOT NULL,ends_at timestamptz NOT NULL,status text NOT NULL DEFAULT 'waiting' CHECK(status IN ('waiting','in_progress','completed','cancelled','no_show')),notes text NOT NULL DEFAULT '' CHECK(length(notes)<=2000),created_at timestamptz NOT NULL DEFAULT now(),completed_at timestamptz,UNIQUE(org_id,id),CHECK(ends_at>starts_at),FOREIGN KEY(org_id,client_id) REFERENCES public.bs_clients(org_id,id),FOREIGN KEY(org_id,professional_id) REFERENCES public.bs_professionals(org_id,id));
CREATE TABLE public.bs_appointment_items(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),org_id uuid NOT NULL,appointment_id uuid NOT NULL,catalog_id uuid NOT NULL,name text NOT NULL,kind text NOT NULL,price numeric(12,2) NOT NULL,quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 100),duration integer NOT NULL,FOREIGN KEY(org_id,appointment_id) REFERENCES public.bs_appointments(org_id,id),FOREIGN KEY(org_id,catalog_id) REFERENCES public.bs_catalog(org_id,id));
CREATE TABLE public.bs_blocks(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),org_id uuid NOT NULL REFERENCES public.organizations(id),professional_id uuid NOT NULL,starts_at timestamptz NOT NULL,ends_at timestamptz NOT NULL,reason text NOT NULL CHECK(length(reason) BETWEEN 1 AND 240),active boolean NOT NULL DEFAULT true,CHECK(ends_at>starts_at),FOREIGN KEY(org_id,professional_id) REFERENCES public.bs_professionals(org_id,id));
CREATE TABLE public.bs_sales(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),org_id uuid NOT NULL,appointment_id uuid NOT NULL UNIQUE,amount numeric(12,2) NOT NULL,commission numeric(12,2) NOT NULL,commission_rate numeric(5,2) NOT NULL,method text NOT NULL,paid_at timestamptz NOT NULL DEFAULT now(),reversed_at timestamptz,FOREIGN KEY(org_id,appointment_id) REFERENCES public.bs_appointments(org_id,id));
CREATE TABLE public.bs_expenses(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),org_id uuid NOT NULL REFERENCES public.organizations(id),description text NOT NULL CHECK(length(trim(description)) BETWEEN 1 AND 240),amount numeric(12,2) NOT NULL CHECK(amount>0 AND amount<1000000),spent_on date NOT NULL,category text NOT NULL DEFAULT 'Outros' CHECK(length(category)<=80),method text NOT NULL DEFAULT 'Pix' CHECK(length(method)<=80),created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.bs_club_plans(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),org_id uuid NOT NULL REFERENCES public.organizations(id),name text NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 120),amount numeric(12,2) NOT NULL CHECK(amount>0 AND amount<1000000),benefits text NOT NULL DEFAULT '' CHECK(length(benefits)<=2000),active boolean NOT NULL DEFAULT true,UNIQUE(org_id,id));
CREATE TABLE public.bs_club_members(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),org_id uuid NOT NULL,client_id uuid NOT NULL,plan_id uuid NOT NULL,starts_on date NOT NULL,ends_on date NOT NULL,status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','active','cancelled')),CHECK(ends_on>=starts_on),FOREIGN KEY(org_id,client_id) REFERENCES public.bs_clients(org_id,id),FOREIGN KEY(org_id,plan_id) REFERENCES public.bs_club_plans(org_id,id),UNIQUE(org_id,id));
CREATE TABLE public.bs_club_payments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),org_id uuid NOT NULL,member_id uuid NOT NULL UNIQUE,amount numeric(12,2) NOT NULL,method text NOT NULL,paid_at timestamptz NOT NULL DEFAULT now(),FOREIGN KEY(org_id,member_id) REFERENCES public.bs_club_members(org_id,id));
CREATE TABLE public.bs_settings(org_id uuid PRIMARY KEY REFERENCES public.organizations(id),phone text NOT NULL DEFAULT '' CHECK(length(phone)<=40),address text NOT NULL DEFAULT '' CHECK(length(address)<=500),opening_time time NOT NULL DEFAULT '08:00',closing_time time NOT NULL DEFAULT '18:00',working_days integer[] NOT NULL DEFAULT ARRAY[1,2,3,4,5,6],CHECK(opening_time<closing_time));
-- Guard direct editable records against tenant reassignment and audit all changes.
CREATE FUNCTION public.bs_record_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN IF TG_OP='UPDATE' AND NEW.org_id<>OLD.org_id THEN RAISE EXCEPTION 'forbidden'; END IF; RETURN NEW; END $$;
DO $$ DECLARE t text; area text; spec text; a text; BEGIN
 FOREACH t IN ARRAY ARRAY['bs_clients','bs_professionals','bs_commission_rates','bs_catalog','bs_appointments','bs_appointment_items','bs_blocks','bs_sales','bs_expenses','bs_club_plans','bs_club_members','bs_club_payments','bs_settings'] LOOP
 area:=CASE WHEN t IN ('bs_clients') THEN 'clientes' WHEN t IN ('bs_professionals') THEN 'profissionais' WHEN t IN ('bs_catalog') THEN 'servicos' WHEN t IN ('bs_appointments','bs_appointment_items','bs_blocks') THEN 'agenda' WHEN t IN ('bs_club_plans','bs_club_members') THEN 'clube' ELSE 'financeiro' END;
 EXECUTE format('GRANT SELECT ON public.%I TO authenticated',t); EXECUTE format('GRANT ALL ON public.%I TO service_role',t); EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('CREATE INDEX %I ON public.%I(org_id)',t||'_org_idx',t);
 EXECUTE format('CREATE POLICY read ON public.%I FOR SELECT TO authenticated USING(public.bs_allowed(org_id,%L,''view''))',t,area);
 IF t IN ('bs_clients','bs_professionals','bs_catalog','bs_expenses','bs_club_plans','bs_settings') THEN
 EXECUTE format('GRANT INSERT,UPDATE ON public.%I TO authenticated',t);
 FOREACH a IN ARRAY ARRAY['insert','update'] LOOP
 spec:=CASE WHEN a='insert' THEN format('WITH CHECK(public.bs_allowed(org_id,%L,''create''))',area) ELSE format('USING(public.bs_allowed(org_id,%L,''edit'')) WITH CHECK(public.bs_allowed(org_id,%L,''edit''))',area,area) END;
 EXECUTE format('CREATE POLICY %I ON public.%I FOR %s TO authenticated %s',a,t,a,spec);
 END LOOP;
 EXECUTE format('CREATE TRIGGER guard BEFORE INSERT OR UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.bs_record_guard()',t);
 END IF;
 IF t NOT IN ('bs_settings','bs_commission_rates') THEN EXECUTE format('CREATE TRIGGER audit AFTER INSERT OR UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.hosp_audit()',t); END IF;
 END LOOP;
END $$;
CREATE INDEX bs_appointments_prof_time ON public.bs_appointments(org_id,professional_id,starts_at,id);
CREATE INDEX bs_appointments_client ON public.bs_appointments(client_id);
CREATE INDEX bs_items_appointment ON public.bs_appointment_items(appointment_id);
CREATE INDEX bs_items_catalog ON public.bs_appointment_items(catalog_id);
CREATE INDEX bs_blocks_prof ON public.bs_blocks(professional_id,starts_at);
CREATE INDEX bs_sales_time ON public.bs_sales(org_id,paid_at,id);
CREATE INDEX bs_club_members_client ON public.bs_club_members(client_id);
CREATE INDEX bs_club_members_plan ON public.bs_club_members(plan_id);
CREATE INDEX bs_club_payments_time ON public.bs_club_payments(org_id,paid_at,id);
CREATE INDEX bs_expenses_date ON public.bs_expenses(org_id,spent_on,id);
CREATE FUNCTION public.bs_save_appointment(_org uuid,_id uuid,_client uuid,_professional uuid,_starts timestamptz,_items jsonb,_notes text DEFAULT '') RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a public.bs_appointments; v jsonb; c public.bs_catalog; i uuid; mins integer:=0; e timestamptz; qty integer; settings public.bs_settings;
BEGIN
 PERFORM 1 FROM public.organizations WHERE id=_org FOR UPDATE;
 IF NOT public.bs_allowed(_org,'agenda',CASE WHEN _id IS NULL THEN 'create' ELSE 'edit' END) THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF _starts IS NULL OR jsonb_typeof(_items)<>'array' OR jsonb_array_length(_items) NOT BETWEEN 1 AND 30 OR _notes IS NULL OR length(_notes)>2000 THEN RAISE EXCEPTION 'invalid_input'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.bs_clients WHERE org_id=_org AND id=_client AND active) OR NOT EXISTS(SELECT 1 FROM public.bs_professionals WHERE org_id=_org AND id=_professional AND active) THEN RAISE EXCEPTION 'invalid_reference'; END IF;
 SELECT * INTO a FROM public.bs_appointments WHERE id=_id FOR UPDATE;
 IF _id IS NOT NULL AND (a.id IS NULL OR a.org_id<>_org OR a.status NOT IN ('waiting','in_progress')) THEN RAISE EXCEPTION 'invalid_status'; END IF;
 FOR v IN SELECT value FROM jsonb_array_elements(_items) LOOP
 SELECT * INTO c FROM public.bs_catalog WHERE id=(v->>'id')::uuid AND org_id=_org AND active;
 qty:=(v->>'quantity')::integer;
 IF c.id IS NULL OR qty IS NULL OR qty NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'invalid_items'; END IF;
 IF c.kind='service' THEN mins:=mins+c.duration*qty; END IF;
 END LOOP;
 IF mins NOT BETWEEN 1 AND 480 THEN RAISE EXCEPTION 'invalid_duration'; END IF;
 e:=_starts+make_interval(mins=>mins);
 SELECT * INTO settings FROM public.bs_settings WHERE org_id=_org;
 IF settings.org_id IS NOT NULL AND (NOT(extract(dow FROM _starts AT TIME ZONE 'America/Sao_Paulo')::integer=ANY(settings.working_days)) OR (_starts AT TIME ZONE 'America/Sao_Paulo')::time<settings.opening_time OR (e AT TIME ZONE 'America/Sao_Paulo')::time>settings.closing_time OR (e AT TIME ZONE 'America/Sao_Paulo')::date<>(_starts AT TIME ZONE 'America/Sao_Paulo')::date) THEN RAISE EXCEPTION 'outside_hours'; END IF;
 IF EXISTS(SELECT 1 FROM public.bs_appointments WHERE org_id=_org AND professional_id=_professional AND status IN ('waiting','in_progress','completed') AND id IS DISTINCT FROM _id AND starts_at<e AND ends_at>_starts) OR EXISTS(SELECT 1 FROM public.bs_blocks WHERE org_id=_org AND professional_id=_professional AND active AND starts_at<e AND ends_at>_starts) THEN RAISE EXCEPTION 'schedule_conflict'; END IF;
 IF _id IS NULL THEN INSERT INTO public.bs_appointments(org_id,client_id,professional_id,starts_at,ends_at,notes) VALUES(_org,_client,_professional,_starts,e,_notes) RETURNING id INTO i;
 ELSE i:=_id; UPDATE public.bs_appointments SET client_id=_client,professional_id=_professional,starts_at=_starts,ends_at=e,notes=_notes WHERE id=i; DELETE FROM public.bs_appointment_items WHERE appointment_id=i; END IF;
 FOR v IN SELECT value FROM jsonb_array_elements(_items) LOOP
 SELECT * INTO c FROM public.bs_catalog WHERE id=(v->>'id')::uuid AND org_id=_org;
 INSERT INTO public.bs_appointment_items(org_id,appointment_id,catalog_id,name,kind,price,quantity,duration) VALUES(_org,i,c.id,c.name,c.kind,c.price,(v->>'quantity')::integer,c.duration);
 END LOOP;
 RETURN i;
END $$;
CREATE FUNCTION public.bs_appointment_status(_id uuid,_status text,_method text DEFAULT 'Pix') RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a public.bs_appointments; total numeric; services numeric; rate numeric:=0; line record;
BEGIN
 SELECT * INTO a FROM public.bs_appointments WHERE id=_id;
 PERFORM 1 FROM public.organizations WHERE id=a.org_id FOR UPDATE;
 SELECT * INTO a FROM public.bs_appointments WHERE id=_id FOR UPDATE;
 IF a.id IS NULL OR NOT public.bs_allowed(a.org_id,'agenda',CASE WHEN _status='cancelled' AND a.status='completed' THEN 'delete' ELSE 'edit' END) THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF _status IS NULL OR _status NOT IN ('in_progress','completed','cancelled','no_show') OR _method IS NULL OR _method NOT IN ('Pix','Dinheiro','Cartão de crédito','Cartão de débito','Outro') THEN RAISE EXCEPTION 'invalid_input'; END IF;
 IF a.status=_status THEN RETURN; END IF;
 IF a.status IN ('cancelled','no_show') OR (a.status='completed' AND _status<>'cancelled') OR (a.status='in_progress' AND _status='no_show') THEN RAISE EXCEPTION 'invalid_status'; END IF;
 IF _status='completed' THEN
 IF NOT public.bs_allowed(a.org_id,'financeiro','edit') THEN RAISE EXCEPTION 'forbidden'; END IF;
 SELECT coalesce(sum(price*quantity),0),coalesce(sum(price*quantity) FILTER(WHERE kind='service'),0) INTO total,services FROM public.bs_appointment_items WHERE appointment_id=a.id;
 SELECT r.rate INTO rate FROM public.bs_commission_rates r WHERE r.professional_id=a.professional_id;
 FOR line IN SELECT catalog_id,sum(quantity)::integer qty FROM public.bs_appointment_items WHERE appointment_id=a.id AND kind='product' GROUP BY catalog_id LOOP
 UPDATE public.bs_catalog SET stock=stock-line.qty WHERE id=line.catalog_id AND stock>=line.qty;
 IF NOT FOUND THEN RAISE EXCEPTION 'insufficient_stock'; END IF;
 END LOOP;
 INSERT INTO public.bs_sales(org_id,appointment_id,amount,commission,commission_rate,method) VALUES(a.org_id,a.id,total,round(services*coalesce(rate,0)/100,2),coalesce(rate,0),_method);
 ELSIF a.status='completed' AND _status='cancelled' THEN
 IF NOT public.bs_allowed(a.org_id,'financeiro','delete') THEN RAISE EXCEPTION 'forbidden'; END IF;
 UPDATE public.bs_sales SET reversed_at=now() WHERE appointment_id=a.id;
 FOR line IN SELECT catalog_id,sum(quantity)::integer qty FROM public.bs_appointment_items WHERE appointment_id=a.id AND kind='product' GROUP BY catalog_id LOOP UPDATE public.bs_catalog SET stock=stock+line.qty WHERE id=line.catalog_id; END LOOP;
 END IF;
 UPDATE public.bs_appointments SET status=_status,completed_at=CASE WHEN _status='completed' THEN now() ELSE completed_at END WHERE id=a.id;
END $$;
CREATE FUNCTION public.bs_save_block(_org uuid,_professional uuid,_starts timestamptz,_ends timestamptz,_reason text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE i uuid; BEGIN
 PERFORM 1 FROM public.organizations WHERE id=_org FOR UPDATE;
 IF NOT public.bs_allowed(_org,'agenda','delete') THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF _ends<=_starts OR _starts IS NULL OR _ends IS NULL OR length(trim(_reason)) NOT BETWEEN 1 AND 240 OR NOT EXISTS(SELECT 1 FROM public.bs_professionals WHERE id=_professional AND org_id=_org AND active) THEN RAISE EXCEPTION 'invalid_input'; END IF;
 IF EXISTS(SELECT 1 FROM public.bs_appointments WHERE org_id=_org AND professional_id=_professional AND status IN ('waiting','in_progress','completed') AND starts_at<_ends AND ends_at>_starts) THEN RAISE EXCEPTION 'schedule_conflict'; END IF;
 INSERT INTO public.bs_blocks(org_id,professional_id,starts_at,ends_at,reason) VALUES(_org,_professional,_starts,_ends,trim(_reason)) RETURNING id INTO i; RETURN i; END $$;
CREATE FUNCTION public.bs_remove_block(_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE o uuid; BEGIN SELECT org_id INTO o FROM public.bs_blocks WHERE id=_id; PERFORM 1 FROM public.organizations WHERE id=o FOR UPDATE; IF o IS NULL OR NOT public.bs_allowed(o,'agenda','delete') THEN RAISE EXCEPTION 'forbidden'; END IF; UPDATE public.bs_blocks SET active=false WHERE id=_id; END $$;
CREATE FUNCTION public.bs_set_commission(_org uuid,_professional uuid,_rate numeric) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF NOT public.bs_allowed(_org,'profissionais','edit') OR NOT public.bs_allowed(_org,'financeiro','edit') OR NOT EXISTS(SELECT 1 FROM public.bs_professionals WHERE org_id=_org AND id=_professional) THEN RAISE EXCEPTION 'forbidden'; END IF; INSERT INTO public.bs_commission_rates(org_id,professional_id,rate) VALUES(_org,_professional,_rate) ON CONFLICT(professional_id) DO UPDATE SET rate=excluded.rate; END $$;
CREATE FUNCTION public.bs_join_club(_org uuid,_client uuid,_plan uuid,_start date,_end date) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE i uuid; BEGIN
 IF NOT public.bs_allowed(_org,'clube','create') THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.bs_clients WHERE org_id=_org AND id=_client AND active) OR NOT EXISTS(SELECT 1 FROM public.bs_club_plans WHERE org_id=_org AND id=_plan AND active) THEN RAISE EXCEPTION 'invalid_reference'; END IF;
 INSERT INTO public.bs_club_members(org_id,client_id,plan_id,starts_on,ends_on) VALUES(_org,_client,_plan,_start,_end) RETURNING id INTO i; RETURN i; END $$;
CREATE FUNCTION public.bs_club_payment(_id uuid,_method text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE m public.bs_club_members; amount numeric; BEGIN
 SELECT * INTO m FROM public.bs_club_members WHERE id=_id FOR UPDATE;
 IF m.id IS NULL OR NOT public.bs_allowed(m.org_id,'financeiro','edit') OR NOT public.bs_allowed(m.org_id,'clube','edit') THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF _method IS NULL OR _method NOT IN ('Pix','Dinheiro','Cartão de crédito','Cartão de débito','Outro') OR m.status='cancelled' THEN RAISE EXCEPTION 'invalid_input'; END IF;
 IF EXISTS(SELECT 1 FROM public.bs_club_payments WHERE member_id=m.id) THEN RETURN; END IF;
 SELECT p.amount INTO amount FROM public.bs_club_plans p WHERE p.id=m.plan_id;
 INSERT INTO public.bs_club_payments(org_id,member_id,amount,method) VALUES(m.org_id,m.id,amount,_method); UPDATE public.bs_club_members SET status='active' WHERE id=m.id;
END $$;
CREATE FUNCTION public.bs_cancel_club(_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE o uuid; BEGIN SELECT org_id INTO o FROM public.bs_club_members WHERE id=_id; IF o IS NULL OR NOT public.bs_allowed(o,'clube','delete') THEN RAISE EXCEPTION 'forbidden'; END IF; UPDATE public.bs_club_members SET status='cancelled' WHERE id=_id; END $$;
CREATE FUNCTION public.bs_summary(_org uuid,_from date,_to date) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$ DECLARE sales numeric; commission numeric; expenses numeric; club numeric; attended integer; BEGIN
 IF NOT public.bs_allowed(_org,'financeiro','view') THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF _from IS NULL OR _to IS NULL OR _to<_from OR _to-_from>366 THEN RAISE EXCEPTION 'invalid_period'; END IF;
 SELECT coalesce(sum(amount),0),coalesce(sum(s.commission),0),count(*) INTO sales,commission,attended FROM public.bs_sales s WHERE org_id=_org AND reversed_at IS NULL AND (paid_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _from AND _to;
 SELECT coalesce(sum(amount),0) INTO expenses FROM public.bs_expenses WHERE org_id=_org AND spent_on BETWEEN _from AND _to;
 SELECT coalesce(sum(amount),0) INTO club FROM public.bs_club_payments WHERE org_id=_org AND (paid_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _from AND _to;
 RETURN jsonb_build_object('revenue',sales+club,'sales',sales,'club',club,'commission',commission,'expenses',expenses,'net',sales+club-commission-expenses,'attended',attended,'ticket',CASE WHEN attended>0 THEN round(sales/attended,2) ELSE 0 END,
 'daily',(SELECT coalesce(jsonb_agg(d ORDER BY d.day),'[]'::jsonb) FROM (SELECT (paid_at AT TIME ZONE 'America/Sao_Paulo')::date AS day,sum(amount) revenue,sum(s.commission) commission FROM public.bs_sales s WHERE org_id=_org AND reversed_at IS NULL AND (paid_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _from AND _to GROUP BY 1) d)); END $$;
DO $$ DECLARE r record; BEGIN FOR r IN SELECT oid FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname LIKE 'bs_%' LOOP EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM public,anon',r.oid::regprocedure); EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated,service_role',r.oid::regprocedure); END LOOP; END $$;
