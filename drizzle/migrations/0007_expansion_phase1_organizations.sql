create type public.org_role as enum ('owner','manager','finance','operator','viewer');
create type public.org_kind as enum ('hospitality','restaurant','business');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  kind public.org_kind not null,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.organization_members (
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null,
  role public.org_role not null,
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);
create table public.audit_log (
  id bigint generated always as identity primary key,
  org_id uuid references public.organizations(id) on delete cascade,
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  at timestamptz not null default now()
);
create index on public.organization_members (user_id);
create index on public.audit_log (org_id, at desc);

grant select, update on public.organizations to authenticated;
grant select on public.organization_members to authenticated;
grant select on public.audit_log to authenticated;
grant all on public.organizations, public.organization_members, public.audit_log to service_role;

alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.audit_log enable row level security;

create or replace function public.org_role_of(_org uuid)
returns public.org_role language sql stable security definer set search_path = public as $$
  select role from public.organization_members where org_id = _org and user_id = auth.uid();
$$;
create or replace function public.org_has_role(_org uuid, _roles public.org_role[])
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.org_role_of(_org) = any(_roles), false);
$$;
revoke execute on function public.org_role_of(uuid), public.org_has_role(uuid, public.org_role[]) from public, anon;
grant execute on function public.org_role_of(uuid), public.org_has_role(uuid, public.org_role[]) to authenticated;

create policy "members read org" on public.organizations for select to authenticated using (public.org_role_of(id) is not null);
create policy "managers update org" on public.organizations for update to authenticated
  using (public.org_has_role(id, array['owner','manager']::public.org_role[]))
  with check (public.org_has_role(id, array['owner','manager']::public.org_role[]));
create policy "members read members" on public.organization_members for select to authenticated using (public.org_role_of(org_id) is not null);
create policy "managers read audit" on public.audit_log for select to authenticated using (public.org_has_role(org_id, array['owner','manager']::public.org_role[]));

create or replace function public.create_organization(_name text, _kind public.org_kind)
returns uuid language plpgsql security definer set search_path = public as $$
declare _id uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  insert into public.organizations(name, kind, created_by) values (trim(_name), _kind, auth.uid()) returning id into _id;
  insert into public.organization_members(org_id, user_id, role) values (_id, auth.uid(), 'owner');
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id) values (_id, auth.uid(), 'create', 'organization', _id::text);
  return _id;
end; $$;

create or replace function public.set_member_role(_org uuid, _user uuid, _role public.org_role)
returns void language plpgsql security definer set search_path = public as $$
declare _me public.org_role := public.org_role_of(_org);
begin
  if _me is null or _me not in ('owner','manager') then raise exception 'forbidden'; end if;
  if _role = 'owner' and _me <> 'owner' then raise exception 'forbidden'; end if;
  if exists (select 1 from public.organization_members where org_id=_org and user_id=_user and role='owner') and _me <> 'owner' then raise exception 'forbidden'; end if;
  insert into public.organization_members(org_id,user_id,role) values (_org,_user,_role)
    on conflict (org_id,user_id) do update set role = excluded.role;
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, details)
    values (_org, auth.uid(), 'set_role', 'member', _user::text, jsonb_build_object('role', _role));
end; $$;

create or replace function public.remove_member(_org uuid, _user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare _me public.org_role := public.org_role_of(_org);
begin
  if _me is null or _me not in ('owner','manager') then raise exception 'forbidden'; end if;
  if exists (select 1 from public.organization_members where org_id=_org and user_id=_user and role='owner') then raise exception 'cannot_remove_owner'; end if;
  delete from public.organization_members where org_id=_org and user_id=_user;
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id) values (_org, auth.uid(), 'remove', 'member', _user::text);
end; $$;

revoke execute on function public.create_organization(text, public.org_kind), public.set_member_role(uuid, uuid, public.org_role), public.remove_member(uuid, uuid) from public, anon;
grant execute on function public.create_organization(text, public.org_kind), public.set_member_role(uuid, uuid, public.org_role), public.remove_member(uuid, uuid) to authenticated;