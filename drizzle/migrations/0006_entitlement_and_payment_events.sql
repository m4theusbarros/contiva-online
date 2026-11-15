create or replace function public.has_access()
returns boolean language sql stable security definer set search_path = public as $$
  select public.my_access('live') in ('paid','trial') or public.my_access('sandbox') in ('paid','trial');
$$;
revoke execute on function public.has_access() from public, anon;
grant execute on function public.has_access() to authenticated;

drop policy if exists "own data select" on public.user_data;
drop policy if exists "own data insert" on public.user_data;
drop policy if exists "own data update" on public.user_data;
create policy "own data select" on public.user_data for select to authenticated using (auth.uid() = user_id and public.has_access());
create policy "own data insert" on public.user_data for insert to authenticated with check (auth.uid() = user_id and public.has_access());
create policy "own data update" on public.user_data for update to authenticated using (auth.uid() = user_id and public.has_access()) with check (auth.uid() = user_id and public.has_access());

drop policy if exists "members read household" on public.households;
drop policy if exists "members update household" on public.households;
create policy "members read household" on public.households for select to authenticated using ((auth.uid() = owner_id or auth.uid() = partner_id) and public.has_access());
create policy "members update household" on public.households for update to authenticated using ((auth.uid() = owner_id or auth.uid() = partner_id) and public.has_access()) with check ((auth.uid() = owner_id or auth.uid() = partner_id) and public.has_access());

create table public.payment_events (
  event_id text primary key,
  event_type text not null,
  subscription_id text,
  occurred_at timestamptz not null,
  environment text not null,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);
grant all on public.payment_events to service_role;
alter table public.payment_events enable row level security;
create index payment_events_sub_idx on public.payment_events (subscription_id, occurred_at desc);