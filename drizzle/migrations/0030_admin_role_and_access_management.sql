create type public.app_role as enum ('admin');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

insert into public.user_roles(user_id, role)
select id, 'admin' from auth.users where lower(email) = 'm4theusbarros@gmail.com';

create or replace function public.admin_list_users(_search text default '')
returns table(id uuid, name text, email text, created_at timestamptz, services jsonb)
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then raise exception 'not_admin'; end if;
  return query
  select p.id, p.name, coalesce(p.email, u.email::text), p.created_at,
    (select jsonb_object_agg(s.service, jsonb_build_object(
        'permanent', coalesce(e.permanent, false),
        'trial_ends_at', e.trial_ends_at,
        'subscription', (select sub.product_id from public.subscriptions sub
           where sub.user_id = p.id and sub.environment = 'live' and public.subscription_matches_service(sub.product_id, s.service)
             and ((sub.status in ('active','trialing','past_due') and (sub.current_period_end is null or sub.current_period_end > now()))
               or (sub.status = 'canceled' and sub.current_period_end > now()))
           order by sub.created_at desc limit 1)))
     from unnest(array['finance','hospitality','restaurant']) as s(service)
     left join public.service_entitlements e on e.user_id = p.id and e.service = s.service)
  from public.profiles p
  left join auth.users u on u.id = p.id
  where coalesce(btrim(_search), '') = ''
     or p.name ilike '%' || btrim(_search) || '%'
     or coalesce(p.email, u.email::text) ilike '%' || btrim(_search) || '%'
  order by p.created_at desc
  limit 200;
end $$;

create or replace function public.admin_set_access(_user uuid, _service text, _grant boolean)
returns void language plpgsql security definer set search_path = public as $$
declare s text;
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then raise exception 'not_admin'; end if;
  if _grant is null or _service is null or _service not in ('finance','hospitality','restaurant','all') then raise exception 'invalid_input'; end if;
  if not exists (select 1 from public.profiles where id = _user) then raise exception 'user_not_found'; end if;
  foreach s in array (case when _service = 'all' then array['finance','hospitality','restaurant'] else array[_service] end) loop
    if _grant then
      insert into public.service_entitlements(user_id, service, permanent) values (_user, s, true)
      on conflict (user_id, service) do update set permanent = true;
    else
      update public.service_entitlements set permanent = false where user_id = _user and service = s;
    end if;
  end loop;
  insert into public.audit_log(actor_id, action, entity, entity_id, details)
  values (auth.uid(), case when _grant then 'admin.grant_access' else 'admin.revoke_access' end, 'user', _user::text, jsonb_build_object('service', _service));
end $$;

create or replace function public.admin_extend_trial(_user uuid, _service text, _days integer)
returns void language plpgsql security definer set search_path = public as $$
declare _end timestamptz;
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then raise exception 'not_admin'; end if;
  if _service is null or _service not in ('finance','hospitality','restaurant') or _days is null or _days < 1 or _days > 90 then raise exception 'invalid_input'; end if;
  if not exists (select 1 from public.profiles where id = _user) then raise exception 'user_not_found'; end if;
  select greatest(now(), coalesce(trial_ends_at, now())) into _end from public.service_entitlements where user_id = _user and service = _service;
  _end := coalesce(_end, now()) + make_interval(days => _days);
  insert into public.service_entitlements(user_id, service, trial_started_at, trial_ends_at)
  values (_user, _service, _end - interval '7 days', _end)
  on conflict (user_id, service) do update set trial_started_at = excluded.trial_started_at, trial_ends_at = excluded.trial_ends_at;
  insert into public.audit_log(actor_id, action, entity, entity_id, details)
  values (auth.uid(), 'admin.extend_trial', 'user', _user::text, jsonb_build_object('service', _service, 'days', _days, 'until', _end));
end $$;

create or replace function public.admin_history()
returns table(at timestamptz, action text, details jsonb, target_email text, actor_email text)
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then raise exception 'not_admin'; end if;
  return query
  select a.at, a.action, a.details, t.email::text, c.email::text
  from public.audit_log a
  left join auth.users t on t.id::text = a.entity_id
  left join auth.users c on c.id = a.actor_id
  where a.action like 'admin.%'
  order by a.at desc limit 100;
end $$;

revoke execute on function public.admin_list_users(text), public.admin_set_access(uuid, text, boolean), public.admin_extend_trial(uuid, text, integer), public.admin_history() from public, anon;
grant execute on function public.admin_list_users(text), public.admin_set_access(uuid, text, boolean), public.admin_extend_trial(uuid, text, integer), public.admin_history() to authenticated;