-- ===== Permissões por integrante =====
ALTER TABLE public.organization_members
  ADD COLUMN display_name text NOT NULL DEFAULT '' CHECK (length(display_name) <= 120),
  ADD COLUMN phone text NOT NULL DEFAULT '' CHECK (length(phone) <= 40),
  ADD COLUMN active boolean NOT NULL DEFAULT true;

CREATE OR REPLACE FUNCTION public.org_role_of(_org uuid)
 RETURNS public.org_role LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select role from public.organization_members where org_id = _org and user_id = auth.uid() and active;
$function$;

CREATE TABLE public.org_member_permissions (
  org_id uuid NOT NULL,
  user_id uuid NOT NULL,
  area text NOT NULL CHECK (area IN ('reservas','quartos','hospedes','limpeza','pedidos','cardapio','estoque','financeiro','metas','relatorios')),
  can_view boolean NOT NULL DEFAULT true,
  can_create boolean NOT NULL DEFAULT true,
  can_edit boolean NOT NULL DEFAULT true,
  can_delete boolean NOT NULL DEFAULT true,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (org_id, user_id, area),
  FOREIGN KEY (org_id, user_id) REFERENCES public.organization_members(org_id, user_id) ON DELETE CASCADE
);
CREATE INDEX org_member_permissions_user_idx ON public.org_member_permissions (user_id);
GRANT SELECT ON public.org_member_permissions TO authenticated;
GRANT ALL ON public.org_member_permissions TO service_role;
ALTER TABLE public.org_member_permissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY read_own_or_manager ON public.org_member_permissions FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.org_has_role(org_id, ARRAY['owner','manager']::public.org_role[]));

CREATE FUNCTION public.org_can(_org uuid, _area text, _action text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select not exists (
    select 1 from public.org_member_permissions p
    where p.org_id = _org and p.user_id = auth.uid() and p.area = _area
      and case _action
            when 'view' then not p.can_view
            when 'create' then not (p.can_view and p.can_create)
            when 'edit' then not (p.can_view and p.can_edit)
            when 'delete' then not (p.can_view and p.can_delete)
            else true end);
$function$;
REVOKE EXECUTE ON FUNCTION public.org_can(uuid, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.org_can(uuid, text, text) TO authenticated, service_role;

CREATE FUNCTION public.org_owner_clears_permissions() RETURNS trigger
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
begin
  if new.role = 'owner' then delete from public.org_member_permissions where org_id = new.org_id and user_id = new.user_id; end if;
  return new;
end; $function$;
CREATE TRIGGER owner_clears_permissions AFTER UPDATE OF role ON public.organization_members
  FOR EACH ROW EXECUTE FUNCTION public.org_owner_clears_permissions();

CREATE FUNCTION public.set_member_permissions(_org uuid, _user uuid, _perms jsonb)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare me public.org_role; old public.org_role; k text; v jsonb; b boolean[];
begin
  perform 1 from public.organizations where id = _org for update;
  me := public.org_role_of(_org);
  select role into old from public.organization_members where org_id = _org and user_id = _user;
  if me is null or me not in ('owner','manager') or old is null or old = 'owner' or _user = auth.uid()
     or (me = 'manager' and old = 'manager') then raise exception 'forbidden'; end if;
  if _perms is null or jsonb_typeof(_perms) <> 'object' then raise exception 'invalid_permissions'; end if;
  delete from public.org_member_permissions where org_id = _org and user_id = _user;
  for k, v in select * from jsonb_each(_perms) loop
    if k not in ('reservas','quartos','hospedes','limpeza','pedidos','cardapio','estoque','financeiro','metas','relatorios')
       or jsonb_typeof(v) <> 'object' then raise exception 'invalid_permissions'; end if;
    b := array[coalesce((v->>'view')::boolean, true), coalesce((v->>'create')::boolean, true), coalesce((v->>'edit')::boolean, true), coalesce((v->>'delete')::boolean, true)];
    if not (b[1] and b[2] and b[3] and b[4]) then
      insert into public.org_member_permissions(org_id, user_id, area, can_view, can_create, can_edit, can_delete, updated_by)
      values (_org, _user, k, b[1], b[1] and b[2], b[1] and b[3], b[1] and b[4], auth.uid());
    end if;
  end loop;
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, details)
  values (_org, auth.uid(), 'set_permissions', 'member', _user::text, _perms);
end; $function$;
REVOKE EXECUTE ON FUNCTION public.set_member_permissions(uuid, uuid, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_member_permissions(uuid, uuid, jsonb) TO authenticated, service_role;

CREATE FUNCTION public.set_member_profile(_org uuid, _user uuid, _name text, _phone text, _active boolean)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare me public.org_role; old public.org_role;
begin
  perform 1 from public.organizations where id = _org for update;
  me := public.org_role_of(_org);
  select role into old from public.organization_members where org_id = _org and user_id = _user;
  if me is null or me not in ('owner','manager') or old is null
     or (me = 'manager' and old in ('owner','manager') and _user <> auth.uid()) then raise exception 'forbidden'; end if;
  if _active is null or (not _active and (old = 'owner' or _user = auth.uid())) then raise exception 'cannot_deactivate'; end if;
  if length(coalesce(_name, '')) > 120 or length(coalesce(_phone, '')) > 40 then raise exception 'invalid_profile'; end if;
  update public.organization_members set display_name = trim(coalesce(_name, '')), phone = trim(coalesce(_phone, '')), active = _active
   where org_id = _org and user_id = _user;
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, details)
  values (_org, auth.uid(), 'set_profile', 'member', _user::text, jsonb_build_object('name', trim(coalesce(_name, '')), 'phone', trim(coalesce(_phone, '')), 'active', _active));
end; $function$;
REVOKE EXECUTE ON FUNCTION public.set_member_profile(uuid, uuid, text, text, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_member_profile(uuid, uuid, text, text, boolean) TO authenticated, service_role;

-- ===== Hóspedes da estadia, café da manhã e documentos =====
CREATE TABLE public.hosp_stay_guests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  reservation_id uuid NOT NULL REFERENCES public.hosp_reservations(id) ON DELETE CASCADE,
  guest_id uuid REFERENCES public.hosp_guests(id) ON DELETE SET NULL,
  full_name text NOT NULL CHECK (length(trim(full_name)) BETWEEN 1 AND 160),
  document text NOT NULL DEFAULT '' CHECK (length(document) <= 80),
  phone text NOT NULL DEFAULT '' CHECK (length(phone) <= 80),
  birth_date date,
  is_child boolean NOT NULL DEFAULT false,
  breakfast boolean NOT NULL DEFAULT true,
  notes text NOT NULL DEFAULT '' CHECK (length(notes) <= 500),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX hosp_stay_guests_org_idx ON public.hosp_stay_guests (org_id);
CREATE INDEX hosp_stay_guests_reservation_idx ON public.hosp_stay_guests (reservation_id);
CREATE UNIQUE INDEX hosp_stay_guests_titular_idx ON public.hosp_stay_guests (reservation_id, guest_id) WHERE guest_id IS NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hosp_stay_guests TO authenticated;
GRANT ALL ON public.hosp_stay_guests TO service_role;
ALTER TABLE public.hosp_stay_guests ENABLE ROW LEVEL SECURITY;
CREATE POLICY r ON public.hosp_stay_guests FOR SELECT TO authenticated
  USING (public.org_has_role(org_id, ARRAY['owner','manager','operator','finance']::public.org_role[]));
CREATE POLICY w ON public.hosp_stay_guests FOR ALL TO authenticated
  USING (public.org_has_role(org_id, ARRAY['owner','manager','operator']::public.org_role[]))
  WITH CHECK (public.org_has_role(org_id, ARRAY['owner','manager','operator']::public.org_role[]));
CREATE POLICY service_entitlement ON public.hosp_stay_guests AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.org_has_service_access(org_id) AND EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = hosp_stay_guests.org_id AND o.kind::text = 'hospitality'))
  WITH CHECK (public.org_has_service_access(org_id) AND EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = hosp_stay_guests.org_id AND o.kind::text = 'hospitality'));

CREATE TABLE public.hosp_breakfast (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  stay_guest_id uuid NOT NULL REFERENCES public.hosp_stay_guests(id) ON DELETE CASCADE,
  day date NOT NULL,
  served_by uuid NOT NULL DEFAULT auth.uid(),
  served_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (stay_guest_id, day)
);
CREATE INDEX hosp_breakfast_org_day_idx ON public.hosp_breakfast (org_id, day);
GRANT SELECT, INSERT, DELETE ON public.hosp_breakfast TO authenticated;
GRANT ALL ON public.hosp_breakfast TO service_role;
ALTER TABLE public.hosp_breakfast ENABLE ROW LEVEL SECURITY;
CREATE POLICY r ON public.hosp_breakfast FOR SELECT TO authenticated
  USING (public.org_has_role(org_id, ARRAY['owner','manager','operator','finance']::public.org_role[]));
CREATE POLICY i ON public.hosp_breakfast FOR INSERT TO authenticated
  WITH CHECK (served_by = auth.uid() AND public.org_has_role(org_id, ARRAY['owner','manager','operator']::public.org_role[]));
CREATE POLICY d ON public.hosp_breakfast FOR DELETE TO authenticated
  USING (public.org_has_role(org_id, ARRAY['owner','manager','operator']::public.org_role[]));
CREATE POLICY service_entitlement ON public.hosp_breakfast AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.org_has_service_access(org_id) AND EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = hosp_breakfast.org_id AND o.kind::text = 'hospitality'))
  WITH CHECK (public.org_has_service_access(org_id) AND EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = hosp_breakfast.org_id AND o.kind::text = 'hospitality'));
CREATE POLICY perm_view ON public.hosp_breakfast AS RESTRICTIVE FOR SELECT TO authenticated USING (public.org_can(org_id, 'reservas', 'view'));
CREATE POLICY perm_mark ON public.hosp_breakfast AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (public.org_can(org_id, 'reservas', 'edit'));
CREATE POLICY perm_unmark ON public.hosp_breakfast AS RESTRICTIVE FOR DELETE TO authenticated USING (public.org_can(org_id, 'reservas', 'edit'));

CREATE TABLE public.hosp_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  reservation_id uuid NOT NULL REFERENCES public.hosp_reservations(id) ON DELETE CASCADE,
  stay_guest_id uuid REFERENCES public.hosp_stay_guests(id) ON DELETE SET NULL,
  guest_link_id uuid REFERENCES public.hosp_guest_links(id) ON DELETE SET NULL,
  path text NOT NULL UNIQUE,
  file_name text NOT NULL CHECK (length(file_name) BETWEEN 1 AND 200),
  label text NOT NULL DEFAULT '' CHECK (length(label) <= 60),
  mime text NOT NULL CHECK (mime IN ('image/jpeg','image/png','image/webp','application/pdf')),
  size integer NOT NULL CHECK (size BETWEEN 1 AND 5242880),
  uploaded_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (path LIKE org_id::text || '/' || reservation_id::text || '/%' AND length(path) <= 200)
);
CREATE INDEX hosp_documents_org_idx ON public.hosp_documents (org_id);
CREATE INDEX hosp_documents_reservation_idx ON public.hosp_documents (reservation_id);
CREATE INDEX hosp_documents_stay_guest_idx ON public.hosp_documents (stay_guest_id);
CREATE INDEX hosp_documents_link_idx ON public.hosp_documents (guest_link_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hosp_documents TO authenticated;
GRANT ALL ON public.hosp_documents TO service_role;
ALTER TABLE public.hosp_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY r ON public.hosp_documents FOR SELECT TO authenticated
  USING (public.org_has_role(org_id, ARRAY['owner','manager','operator']::public.org_role[]));
CREATE POLICY i ON public.hosp_documents FOR INSERT TO authenticated
  WITH CHECK (uploaded_by = auth.uid() AND guest_link_id IS NULL AND public.org_has_role(org_id, ARRAY['owner','manager','operator']::public.org_role[]));
CREATE POLICY u ON public.hosp_documents FOR UPDATE TO authenticated
  USING (public.org_has_role(org_id, ARRAY['owner','manager','operator']::public.org_role[]))
  WITH CHECK (public.org_has_role(org_id, ARRAY['owner','manager','operator']::public.org_role[]));
CREATE POLICY d ON public.hosp_documents FOR DELETE TO authenticated
  USING (public.org_has_role(org_id, ARRAY['owner','manager','operator']::public.org_role[]));
CREATE POLICY service_entitlement ON public.hosp_documents AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.org_has_service_access(org_id) AND EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = hosp_documents.org_id AND o.kind::text = 'hospitality'))
  WITH CHECK (public.org_has_service_access(org_id) AND EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = hosp_documents.org_id AND o.kind::text = 'hospitality'));

CREATE FUNCTION public.hosp_stay_same_org() RETURNS trigger
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
begin
  if tg_table_name = 'hosp_stay_guests' then
    if not exists (select 1 from hosp_reservations where id = new.reservation_id and org_id = new.org_id)
       or (new.guest_id is not null and not exists (select 1 from hosp_guests where id = new.guest_id and org_id = new.org_id)) then raise exception 'org_mismatch'; end if;
    if tg_op = 'UPDATE' and (new.org_id <> old.org_id or new.reservation_id <> old.reservation_id) then raise exception 'org_mismatch'; end if;
  elsif tg_table_name = 'hosp_breakfast' then
    if not exists (select 1 from hosp_stay_guests where id = new.stay_guest_id and org_id = new.org_id) then raise exception 'org_mismatch'; end if;
  elsif tg_table_name = 'hosp_documents' then
    if not exists (select 1 from hosp_reservations where id = new.reservation_id and org_id = new.org_id)
       or (new.stay_guest_id is not null and not exists (select 1 from hosp_stay_guests where id = new.stay_guest_id and reservation_id = new.reservation_id))
       or (new.guest_link_id is not null and not exists (select 1 from hosp_guest_links where id = new.guest_link_id and reservation_id = new.reservation_id)) then raise exception 'org_mismatch'; end if;
    if tg_op = 'UPDATE' and (new.org_id <> old.org_id or new.reservation_id <> old.reservation_id or new.path <> old.path or new.mime <> old.mime or new.size <> old.size) then raise exception 'org_mismatch'; end if;
  end if;
  return new;
end; $function$;

CREATE FUNCTION public.hosp_stay_titular() RETURNS trigger
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
begin
  insert into public.hosp_stay_guests(org_id, reservation_id, guest_id, full_name, document, phone, birth_date)
  select new.org_id, new.id, g.id, left(trim(g.full_name), 160), left(g.document, 80), left(g.phone, 80), g.birth_date
    from public.hosp_guests g where g.id = new.guest_id and g.org_id = new.org_id and length(trim(g.full_name)) > 0
  on conflict do nothing;
  return new;
end; $function$;
CREATE TRIGGER stay_titular AFTER INSERT ON public.hosp_reservations FOR EACH ROW EXECUTE FUNCTION public.hosp_stay_titular();

INSERT INTO public.hosp_stay_guests(org_id, reservation_id, guest_id, full_name, document, phone, birth_date)
SELECT r.org_id, r.id, g.id, left(trim(g.full_name), 160), left(g.document, 80), left(g.phone, 80), g.birth_date
  FROM public.hosp_reservations r JOIN public.hosp_guests g ON g.id = r.guest_id AND g.org_id = r.org_id
 WHERE r.status IN ('booked','checked_in') AND length(trim(g.full_name)) > 0;

CREATE TRIGGER same_org BEFORE INSERT OR UPDATE ON public.hosp_stay_guests FOR EACH ROW EXECUTE FUNCTION public.hosp_stay_same_org();
CREATE TRIGGER same_org BEFORE INSERT OR UPDATE ON public.hosp_breakfast FOR EACH ROW EXECUTE FUNCTION public.hosp_stay_same_org();
CREATE TRIGGER same_org BEFORE INSERT OR UPDATE ON public.hosp_documents FOR EACH ROW EXECUTE FUNCTION public.hosp_stay_same_org();
CREATE TRIGGER audit AFTER INSERT OR UPDATE OR DELETE ON public.hosp_stay_guests FOR EACH ROW EXECUTE FUNCTION public.hosp_audit();
CREATE TRIGGER audit AFTER INSERT OR UPDATE OR DELETE ON public.hosp_breakfast FOR EACH ROW EXECUTE FUNCTION public.hosp_audit();
CREATE TRIGGER audit AFTER INSERT OR UPDATE OR DELETE ON public.hosp_documents FOR EACH ROW EXECUTE FUNCTION public.hosp_audit();

-- ===== Pré-check-in: acompanhantes e anexos =====
CREATE OR REPLACE FUNCTION public.hosp_guest_link_submit(_token text, _data jsonb)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions'
AS $function$
declare l public.hosp_guest_links; c jsonb; comp jsonb;
begin
  if length(_token) <> 64 or jsonb_typeof(_data) <> 'object' or length(_data::text) > 8000
     or length(trim(coalesce(_data->>'name',''))) not between 1 and 160 or length(coalesce(_data->>'document','')) > 80
     or length(coalesce(_data->>'phone','')) > 80 or length(coalesce(_data->>'address','')) > 500
     or length(coalesce(_data->>'email','')) > 254 then raise exception 'invalid_data'; end if;
  c := coalesce(_data->'companions', '[]'::jsonb);
  if jsonb_typeof(c) <> 'array' then raise exception 'invalid_data'; end if;
  if jsonb_array_length(c) > 10 then raise exception 'invalid_data'; end if;
  if exists (select 1 from jsonb_array_elements(c) e where jsonb_typeof(e) <> 'object'
       or length(trim(coalesce(e->>'name',''))) not between 1 and 160 or length(coalesce(e->>'document','')) > 80
       or (coalesce(e->>'birth_date','') <> '' and (e->>'birth_date') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')) then raise exception 'invalid_data'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('name', trim(e->>'name'), 'document', coalesce(e->>'document',''), 'birth_date', coalesce(e->>'birth_date',''))), '[]'::jsonb)
    into comp from jsonb_array_elements(c) e;
  select * into l from public.hosp_guest_links where token_hash = encode(extensions.digest(_token, 'sha256'), 'hex') for update;
  if l.id is null or l.revoked_at is not null or l.expires_at <= now() or l.submitted_at is not null
     or not exists (select 1 from public.hosp_reservations where id = l.reservation_id and status = 'booked') then raise exception 'invalid_link'; end if;
  update public.hosp_guest_links set submitted_at = now(),
    submission = jsonb_build_object('name', trim(_data->>'name'), 'document', _data->>'document', 'phone', _data->>'phone', 'address', _data->>'address', 'email', _data->>'email', 'companions', comp)
   where id = l.id;
end; $function$;

CREATE FUNCTION public.hosp_guest_link_target(_token text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions'
AS $function$
declare l public.hosp_guest_links;
begin
  if _token is null or length(_token) <> 64 then return null; end if;
  select * into l from public.hosp_guest_links where token_hash = encode(extensions.digest(_token, 'sha256'), 'hex')
     and revoked_at is null and expires_at > now() and submitted_at is null;
  if l.id is null or not exists (select 1 from public.hosp_reservations where id = l.reservation_id and status = 'booked') then return null; end if;
  if (select count(*) from public.hosp_documents where guest_link_id = l.id) >= 6 then return null; end if;
  return jsonb_build_object('org_id', l.org_id, 'reservation_id', l.reservation_id);
end; $function$;
REVOKE EXECUTE ON FUNCTION public.hosp_guest_link_target(text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.hosp_guest_link_target(text) TO service_role;

CREATE FUNCTION public.hosp_guest_link_add_document(_token text, _path text, _file_name text, _mime text, _size integer)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions'
AS $function$
declare l public.hosp_guest_links; _id uuid;
begin
  if _token is null or length(_token) <> 64 then raise exception 'invalid_link'; end if;
  select * into l from public.hosp_guest_links where token_hash = encode(extensions.digest(_token, 'sha256'), 'hex') for update;
  if l.id is null or l.revoked_at is not null or l.expires_at <= now() or l.submitted_at is not null
     or not exists (select 1 from public.hosp_reservations where id = l.reservation_id and status = 'booked') then raise exception 'invalid_link'; end if;
  if (select count(*) from public.hosp_documents where guest_link_id = l.id) >= 6 then raise exception 'document_limit'; end if;
  insert into public.hosp_documents(org_id, reservation_id, guest_link_id, path, file_name, label, mime, size)
  values (l.org_id, l.reservation_id, l.id, _path, left(_file_name, 200), 'Pré-check-in', _mime, _size) returning id into _id;
  return _id;
end; $function$;
REVOKE EXECUTE ON FUNCTION public.hosp_guest_link_add_document(text, text, text, text, integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.hosp_guest_link_add_document(text, text, text, text, integer) TO service_role;

-- ===== Aplicação das permissões por área =====
CREATE FUNCTION public.org_perm_guard() RETURNS trigger
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare _org uuid; _area text := tg_argv[0]; _child boolean := coalesce(tg_argv[1], '') = 'child'; _ok boolean;
begin
  if auth.uid() is null or pg_trigger_depth() > 1 then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;
  if tg_op = 'DELETE' then _org := old.org_id; else _org := new.org_id; end if;
  if tg_op = 'INSERT' and _child then _ok := public.org_can(_org, _area, 'create') or public.org_can(_org, _area, 'edit');
  elsif tg_op = 'INSERT' then _ok := public.org_can(_org, _area, 'create');
  elsif tg_op = 'DELETE' and not _child then _ok := public.org_can(_org, _area, 'delete');
  else _ok := public.org_can(_org, _area, 'edit');
  end if;
  if not _ok then raise exception 'forbidden' using errcode = '42501'; end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end; $function$;

CREATE FUNCTION public.org_stock_guard() RETURNS trigger
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null or pg_trigger_depth() > 1 then return new; end if;
  if tg_table_name = 'rest_stock_moves' then
    if new.order_id is null and new.order_item_id is null and new.kind not in ('sale','sale_return')
       and not public.org_can(new.org_id, 'estoque', 'create') then raise exception 'forbidden' using errcode = '42501'; end if;
  elsif tg_op = 'INSERT' then
    if not public.org_can(new.org_id, 'estoque', 'create') then raise exception 'forbidden' using errcode = '42501'; end if;
  elsif (new.name, new.unit, new.minimum, new.supplier_id, new.active) is distinct from (old.name, old.unit, old.minimum, old.supplier_id, old.active)
       and not public.org_can(new.org_id, 'estoque', 'edit') then raise exception 'forbidden' using errcode = '42501';
  end if;
  return new;
end; $function$;
CREATE TRIGGER perm_guard BEFORE INSERT ON public.rest_stock_moves FOR EACH ROW EXECUTE FUNCTION public.org_stock_guard();
CREATE TRIGGER perm_guard BEFORE INSERT OR UPDATE ON public.rest_ingredients FOR EACH ROW EXECUTE FUNCTION public.org_stock_guard();

DO $do$
declare m record;
begin
  for m in select * from (values
    ('hosp_reservations','reservas','trg'), ('hosp_charges','reservas','rls'), ('hosp_room_blocks','reservas','rls'), ('hosp_guest_links','reservas','view'),
    ('hosp_rooms','quartos','rls'), ('hosp_rates','quartos','rls'),
    ('hosp_guests','hospedes','rls'), ('hosp_stay_guests','hospedes','rls'), ('hosp_documents','hospedes','rls'),
    ('hosp_tasks','limpeza','rls'),
    ('hosp_payments','financeiro','rls'), ('hosp_expenses','financeiro','rls'),
    ('biz_entries','financeiro','trg'), ('biz_contacts','financeiro','rls'), ('biz_categories','financeiro','rls'), ('biz_employees','financeiro','rls'),
    ('rest_sale_costs','financeiro','view'),
    ('biz_goals','metas','rls'),
    ('rest_orders','pedidos','trg'), ('rest_order_items','pedidos','child'),
    ('rest_menu_items','cardapio','rls'), ('rest_tables','cardapio','rls'), ('rest_recipes','cardapio','child'), ('rest_recipe_lines','cardapio','child'),
    ('rest_ingredients','estoque','view'), ('rest_stock_moves','estoque','view'), ('rest_suppliers','estoque','rls')
  ) as x(t, area, mode) loop
    execute format('create policy perm_view on public.%I as restrictive for select to authenticated using (public.org_can(org_id, %L, ''view''))', m.t, m.area);
    if m.mode = 'rls' then
      execute format('create policy perm_create on public.%I as restrictive for insert to authenticated with check (public.org_can(org_id, %L, ''create''))', m.t, m.area);
      execute format('create policy perm_edit on public.%I as restrictive for update to authenticated using (public.org_can(org_id, %L, ''edit'')) with check (public.org_can(org_id, %L, ''edit''))', m.t, m.area, m.area);
      execute format('create policy perm_delete on public.%I as restrictive for delete to authenticated using (public.org_can(org_id, %L, ''delete''))', m.t, m.area);
    elsif m.mode in ('trg', 'child') then
      execute format('create trigger perm_guard before insert or update or delete on public.%I for each row execute function public.org_perm_guard(%L, %L)', m.t, m.area, m.mode);
    end if;
  end loop;
end $do$;

-- ===== Arquivos privados dos hóspedes =====
CREATE FUNCTION public.hosp_doc_org(_name text) RETURNS uuid
 LANGUAGE plpgsql IMMUTABLE SET search_path TO 'public'
AS $function$
begin
  return split_part(_name, '/', 1)::uuid;
exception when others then return null;
end; $function$;
GRANT EXECUTE ON FUNCTION public.hosp_doc_org(text) TO authenticated, service_role;

CREATE POLICY hosp_documents_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'hosp-documents' AND public.org_has_role(public.hosp_doc_org(name), ARRAY['owner','manager','operator']::public.org_role[]) AND public.org_can(public.hosp_doc_org(name), 'hospedes', 'view'));
CREATE POLICY hosp_documents_upload ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'hosp-documents' AND public.org_has_role(public.hosp_doc_org(name), ARRAY['owner','manager','operator']::public.org_role[]) AND public.org_can(public.hosp_doc_org(name), 'hospedes', 'create'));
CREATE POLICY hosp_documents_remove ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'hosp-documents' AND public.org_has_role(public.hosp_doc_org(name), ARRAY['owner','manager','operator']::public.org_role[]) AND public.org_can(public.hosp_doc_org(name), 'hospedes', 'delete'));