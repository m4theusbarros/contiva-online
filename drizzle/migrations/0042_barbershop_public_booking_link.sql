ALTER TABLE public.bs_settings ADD COLUMN booking_code text UNIQUE CHECK(booking_code ~ '^[a-z0-9]{10}$'), ADD COLUMN booking_enabled boolean NOT NULL DEFAULT false;

CREATE FUNCTION public.bs_public_org(_code text) RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT s.org_id FROM public.bs_settings s JOIN public.organizations o ON o.id=s.org_id
 WHERE _code ~ '^[a-z0-9]{10}$' AND s.booking_code=_code AND s.booking_enabled AND o.kind='barbershop' AND o.archived_at IS NULL
 AND EXISTS(SELECT 1 FROM public.organization_members m WHERE m.org_id=o.id AND m.role='owner' AND m.active
  AND (public.service_subscription_active(m.user_id,'live','barbershop') OR public.service_subscription_active(m.user_id,'sandbox','barbershop')
   OR EXISTS(SELECT 1 FROM public.service_entitlements e WHERE e.user_id=m.user_id AND e.service='barbershop' AND e.trial_ends_at>now())))
$$;
REVOKE EXECUTE ON FUNCTION public.bs_public_org(text) FROM public,anon,authenticated;

CREATE FUNCTION public.bs_booking_link(_org uuid,_enabled boolean) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE code text;
BEGIN
 PERFORM 1 FROM public.organizations WHERE id=_org FOR UPDATE;
 IF _enabled IS NULL OR NOT public.bs_allowed(_org,'agenda','view') OR public.org_role_of(_org) NOT IN ('owner','manager') THEN RAISE EXCEPTION 'forbidden'; END IF;
 INSERT INTO public.bs_settings(org_id) VALUES(_org) ON CONFLICT (org_id) DO NOTHING;
 UPDATE public.bs_settings SET booking_enabled=_enabled, booking_code=coalesce(booking_code,substr(replace(gen_random_uuid()::text,'-',''),1,10)) WHERE org_id=_org RETURNING booking_code INTO code;
 INSERT INTO public.audit_log(org_id,actor_id,action,entity,entity_id,details) VALUES(_org,auth.uid(),'booking_link','bs_settings',_org::text,jsonb_build_object('enabled',_enabled));
 RETURN code;
END $$;
REVOKE EXECUTE ON FUNCTION public.bs_booking_link(uuid,boolean) FROM public,anon; GRANT EXECUTE ON FUNCTION public.bs_booking_link(uuid,boolean) TO authenticated,service_role;

CREATE FUNCTION public.bs_public_info(_code text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE o uuid;
BEGIN
 o:=public.bs_public_org(_code);
 IF o IS NULL THEN RETURN NULL; END IF;
 RETURN (SELECT jsonb_build_object('name',g.name,'phone',s.phone,'address',s.address,'opening_time',to_char(s.opening_time,'HH24:MI'),'closing_time',to_char(s.closing_time,'HH24:MI'),'working_days',to_jsonb(s.working_days),
  'services',coalesce((SELECT jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'price',c.price,'duration',c.duration) ORDER BY c.name,c.id) FROM public.bs_catalog c WHERE c.org_id=o AND c.active AND c.kind='service' AND c.duration>0),'[]'::jsonb),
  'professionals',coalesce((SELECT jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'specialty',p.specialty) ORDER BY p.name,p.id) FROM public.bs_professionals p WHERE p.org_id=o AND p.active),'[]'::jsonb))
  FROM public.organizations g JOIN public.bs_settings s ON s.org_id=g.id WHERE g.id=o);
END $$;

CREATE FUNCTION public.bs_public_slots(_code text,_professional uuid,_day date,_services uuid[]) RETURNS TABLE(starts_at timestamptz) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE o uuid; s public.bs_settings; mins integer; found integer; today date:=(now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
 o:=public.bs_public_org(_code);
 IF o IS NULL OR _day IS NULL OR _day<today OR _day>today+60 OR _services IS NULL OR cardinality(_services) NOT BETWEEN 1 AND 5 THEN RETURN; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.bs_professionals p WHERE p.org_id=o AND p.id=_professional AND p.active) THEN RETURN; END IF;
 SELECT coalesce(sum(c.duration),0)::integer,count(*)::integer INTO mins,found FROM public.bs_catalog c WHERE c.org_id=o AND c.active AND c.kind='service' AND c.id=ANY(_services);
 IF found<>(SELECT count(DISTINCT x) FROM unnest(_services) x) OR found<>cardinality(_services) OR mins NOT BETWEEN 1 AND 480 THEN RETURN; END IF;
 SELECT * INTO s FROM public.bs_settings WHERE org_id=o;
 IF NOT(extract(dow FROM _day)::integer=ANY(s.working_days)) THEN RETURN; END IF;
 RETURN QUERY SELECT g.t FROM generate_series((_day+s.opening_time) AT TIME ZONE 'America/Sao_Paulo',((_day+s.closing_time) AT TIME ZONE 'America/Sao_Paulo')-make_interval(mins=>mins),interval '30 minutes') g(t)
  WHERE g.t>now()+interval '30 minutes'
  AND NOT EXISTS(SELECT 1 FROM public.bs_appointments a WHERE a.org_id=o AND a.professional_id=_professional AND a.status IN ('waiting','in_progress','completed') AND a.starts_at<g.t+make_interval(mins=>mins) AND a.ends_at>g.t)
  AND NOT EXISTS(SELECT 1 FROM public.bs_blocks b WHERE b.org_id=o AND b.professional_id=_professional AND b.active AND b.starts_at<g.t+make_interval(mins=>mins) AND b.ends_at>g.t)
  ORDER BY 1;
END $$;

CREATE FUNCTION public.bs_public_book(_code text,_professional uuid,_starts timestamptz,_services uuid[],_name text,_phone text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o uuid; c uuid; i uuid; e timestamptz; mins integer; digits text:=regexp_replace(coalesce(_phone,''),'\D','','g'); nm text:=trim(coalesce(_name,''));
BEGIN
 o:=public.bs_public_org(_code);
 IF o IS NULL THEN RAISE EXCEPTION 'unavailable'; END IF;
 PERFORM 1 FROM public.organizations WHERE id=o FOR UPDATE;
 IF length(nm) NOT BETWEEN 2 AND 120 OR length(digits) NOT BETWEEN 10 AND 13 OR _starts IS NULL OR _services IS NULL THEN RAISE EXCEPTION 'invalid_input'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.bs_public_slots(_code,_professional,(_starts AT TIME ZONE 'America/Sao_Paulo')::date,_services) x WHERE x.starts_at=_starts) THEN RAISE EXCEPTION 'slot_taken'; END IF;
 IF (SELECT count(*) FROM public.bs_appointments a JOIN public.bs_clients k ON k.id=a.client_id WHERE a.org_id=o AND a.status='waiting' AND a.starts_at>now() AND regexp_replace(k.phone,'\D','','g')=digits)>=3 THEN RAISE EXCEPTION 'too_many'; END IF;
 SELECT sum(duration)::integer INTO mins FROM public.bs_catalog WHERE org_id=o AND id=ANY(_services);
 e:=_starts+make_interval(mins=>mins);
 SELECT id INTO c FROM public.bs_clients WHERE org_id=o AND active AND regexp_replace(phone,'\D','','g')=digits ORDER BY created_at,id LIMIT 1;
 IF c IS NULL THEN INSERT INTO public.bs_clients(org_id,name,phone,notes) VALUES(o,nm,digits,'Cadastro pelo agendamento online') RETURNING id INTO c; END IF;
 INSERT INTO public.bs_appointments(org_id,client_id,professional_id,starts_at,ends_at,notes) VALUES(o,c,_professional,_starts,e,'Agendado pelo link público') RETURNING id INTO i;
 INSERT INTO public.bs_appointment_items(org_id,appointment_id,catalog_id,name,kind,price,quantity,duration) SELECT o,i,k.id,k.name,k.kind,k.price,1,k.duration FROM public.bs_catalog k WHERE k.org_id=o AND k.id=ANY(_services);
 RETURN jsonb_build_object('starts_at',_starts,'ends_at',e);
END $$;

REVOKE EXECUTE ON FUNCTION public.bs_public_info(text),public.bs_public_slots(text,uuid,date,uuid[]),public.bs_public_book(text,uuid,timestamptz,uuid[],text,text) FROM public;
GRANT EXECUTE ON FUNCTION public.bs_public_info(text),public.bs_public_slots(text,uuid,date,uuid[]),public.bs_public_book(text,uuid,timestamptz,uuid[],text,text) TO anon,authenticated,service_role;