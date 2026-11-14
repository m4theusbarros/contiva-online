create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  paddle_subscription_id text not null unique,
  paddle_customer_id text not null,
  product_id text not null,
  price_id text not null,
  status text not null default 'active',
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean default false,
  environment text not null default 'sandbox',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index idx_subscriptions_user_id on public.subscriptions(user_id);
alter table public.subscriptions enable row level security;
grant select on public.subscriptions to authenticated;
grant all on public.subscriptions to service_role;
create policy "Users can view own subscription" on public.subscriptions for select to authenticated using (auth.uid() = user_id);

create or replace function public.sub_active(_uid uuid, _env text, _casal_only boolean)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.subscriptions s
    where s.user_id = _uid and s.environment = _env
      and (not _casal_only or s.product_id = 'casal_plan')
      and ((s.status in ('active','trialing','past_due') and (s.current_period_end is null or s.current_period_end > now()))
        or (s.status = 'canceled' and s.current_period_end > now()))
  );
$$;
revoke execute on function public.sub_active(uuid, text, boolean) from public, anon, authenticated;

create or replace function public.my_access(check_env text default 'live')
returns text language plpgsql stable security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _mate uuid;
begin
  if _uid is null then return 'none'; end if;
  if public.sub_active(_uid, check_env, false) then return 'paid'; end if;
  select case when owner_id = _uid then partner_id else owner_id end into _mate
    from public.households where owner_id = _uid or partner_id = _uid limit 1;
  if _mate is not null and public.sub_active(_mate, check_env, true) then return 'paid'; end if;
  if exists (select 1 from public.profiles where id = _uid and trial_ends_at > now()) then return 'trial'; end if;
  return 'expired';
end; $$;
revoke execute on function public.my_access(text) from public, anon;
grant execute on function public.my_access(text) to authenticated;