create extension if not exists btree_gist with schema extensions;

create type public.hosp_room_status as enum ('available','reserved','occupied','cleaning','maintenance','blocked');
create type public.hosp_res_status as enum ('booked','checked_in','checked_out','cancelled');
create type public.hosp_task_kind as enum ('cleaning','maintenance');
create type public.hosp_task_status as enum ('open','in_progress','done');

create table public.hosp_rooms (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  number text not null default '',
  category text not null default 'Quarto',
  beds int not null default 1 check (beds between 0 and 50),
  max_guests int not null default 2 check (max_guests between 1 and 100),
  amenities text[] not null default '{}',
  base_rate numeric(12,2) not null default 0 check (base_rate >= 0),
  photos text[] not null default '{}',
  status public.hosp_room_status not null default 'available',
  notes text not null default '',
  created_at timestamptz not null default now()
);
create table public.hosp_rates (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  room_id uuid not null references public.hosp_rooms(id) on delete cascade,
  starts_on date not null, ends_on date not null,
  rate numeric(12,2) not null check (rate >= 0),
  check (ends_on >= starts_on)
);
create table public.hosp_guests (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  full_name text not null check (length(trim(full_name)) between 1 and 160),
  document text not null default '', phone text not null default '', email text not null default '',
  address text not null default '', birth_date date, preferences text not null default '', notes text not null default '',
  created_at timestamptz not null default now()
);
create table public.hosp_reservations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  room_id uuid not null references public.hosp_rooms(id) on delete restrict,
  guest_id uuid not null references public.hosp_guests(id) on delete restrict,
  check_in date not null, check_out date not null,
  adults int not null default 1 check (adults between 1 and 100),
  children int not null default 0 check (children between 0 and 100),
  daily_rate numeric(12,2) not null check (daily_rate >= 0),
  discount numeric(12,2) not null default 0 check (discount >= 0),
  fees numeric(12,2) not null default 0 check (fees >= 0),
  payment_method text not null default '',
  notes text not null default '',
  status public.hosp_res_status not null default 'booked',
  checked_in_at timestamptz, checked_out_at timestamptz, cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  check (check_out > check_in),
  constraint hosp_no_overlap exclude using gist (room_id with =, daterange(check_in, check_out, '[)') with &&) where (status <> 'cancelled')
);
create table public.hosp_charges (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  reservation_id uuid not null references public.hosp_reservations(id) on delete cascade,
  category text not null default 'Outros', description text not null default '',
  amount numeric(12,2) not null check (amount > 0),
  created_at timestamptz not null default now()
);
create table public.hosp_payments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  reservation_id uuid not null references public.hosp_reservations(id) on delete restrict,
  kind text not null default 'payment' check (kind in ('payment','refund')),
  method text not null default '', amount numeric(12,2) not null check (amount > 0),
  fee numeric(12,2) not null default 0 check (fee >= 0),
  paid_at timestamptz not null default now()
);
create table public.hosp_expenses (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  category text not null default 'Operacional', description text not null default '',
  amount numeric(12,2) not null check (amount > 0), spent_on date not null default current_date
);
create table public.hosp_tasks (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  room_id uuid not null references public.hosp_rooms(id) on delete cascade,
  kind public.hosp_task_kind not null, status public.hosp_task_status not null default 'open',
  assignee text not null default '', description text not null default '',
  opened_at timestamptz not null default now(), closed_at timestamptz
);
create index on public.hosp_rooms(org_id);
create index on public.hosp_guests(org_id, full_name);
create index on public.hosp_reservations(org_id, check_in);
create index on public.hosp_charges(reservation_id);
create index on public.hosp_payments(org_id, paid_at);
create index on public.hosp_expenses(org_id, spent_on);
create index on public.hosp_tasks(org_id, status);

grant select, insert, update, delete on public.hosp_rooms, public.hosp_rates, public.hosp_guests, public.hosp_reservations, public.hosp_charges, public.hosp_payments, public.hosp_expenses, public.hosp_tasks to authenticated;
grant all on public.hosp_rooms, public.hosp_rates, public.hosp_guests, public.hosp_reservations, public.hosp_charges, public.hosp_payments, public.hosp_expenses, public.hosp_tasks to service_role;

alter table public.hosp_rooms enable row level security;
alter table public.hosp_rates enable row level security;
alter table public.hosp_guests enable row level security;
alter table public.hosp_reservations enable row level security;
alter table public.hosp_charges enable row level security;
alter table public.hosp_payments enable row level security;
alter table public.hosp_expenses enable row level security;
alter table public.hosp_tasks enable row level security;

-- read: any member; ops write: owner/manager/operator; money: owner/manager/finance (+operator for charges)
create policy r on public.hosp_rooms for select to authenticated using (public.org_role_of(org_id) is not null);
create policy w on public.hosp_rooms for all to authenticated using (public.org_has_role(org_id, array['owner','manager','operator']::public.org_role[])) with check (public.org_has_role(org_id, array['owner','manager']::public.org_role[]) or (public.org_has_role(org_id, array['operator']::public.org_role[])));
create policy r on public.hosp_rates for select to authenticated using (public.org_role_of(org_id) is not null);
create policy w on public.hosp_rates for all to authenticated using (public.org_has_role(org_id, array['owner','manager']::public.org_role[])) with check (public.org_has_role(org_id, array['owner','manager']::public.org_role[]));
create policy r on public.hosp_guests for select to authenticated using (public.org_has_role(org_id, array['owner','manager','operator','finance']::public.org_role[]));
create policy w on public.hosp_guests for all to authenticated using (public.org_has_role(org_id, array['owner','manager','operator']::public.org_role[])) with check (public.org_has_role(org_id, array['owner','manager','operator']::public.org_role[]));
create policy r on public.hosp_reservations for select to authenticated using (public.org_role_of(org_id) is not null);
create policy w on public.hosp_reservations for all to authenticated using (public.org_has_role(org_id, array['owner','manager','operator']::public.org_role[])) with check (public.org_has_role(org_id, array['owner','manager','operator']::public.org_role[]));
create policy r on public.hosp_charges for select to authenticated using (public.org_role_of(org_id) is not null);
create policy w on public.hosp_charges for all to authenticated using (public.org_has_role(org_id, array['owner','manager','operator','finance']::public.org_role[])) with check (public.org_has_role(org_id, array['owner','manager','operator','finance']::public.org_role[]));
create policy r on public.hosp_payments for select to authenticated using (public.org_role_of(org_id) is not null);
create policy i on public.hosp_payments for insert to authenticated with check (public.org_has_role(org_id, array['owner','manager','operator','finance']::public.org_role[]));
create policy r on public.hosp_expenses for select to authenticated using (public.org_role_of(org_id) is not null);
create policy w on public.hosp_expenses for all to authenticated using (public.org_has_role(org_id, array['owner','manager','finance']::public.org_role[])) with check (public.org_has_role(org_id, array['owner','manager','finance']::public.org_role[]));
create policy r on public.hosp_tasks for select to authenticated using (public.org_role_of(org_id) is not null);
create policy w on public.hosp_tasks for all to authenticated using (public.org_has_role(org_id, array['owner','manager','operator']::public.org_role[])) with check (public.org_has_role(org_id, array['owner','manager','operator']::public.org_role[]));

-- child rows must belong to same org as parent
create or replace function public.hosp_same_org() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'hosp_reservations' then
    if not exists (select 1 from hosp_rooms where id=new.room_id and org_id=new.org_id)
       or not exists (select 1 from hosp_guests where id=new.guest_id and org_id=new.org_id) then raise exception 'org_mismatch'; end if;
  elsif tg_table_name in ('hosp_charges','hosp_payments') then
    if not exists (select 1 from hosp_reservations where id=new.reservation_id and org_id=new.org_id) then raise exception 'org_mismatch'; end if;
  elsif tg_table_name in ('hosp_tasks','hosp_rates') then
    if not exists (select 1 from hosp_rooms where id=new.room_id and org_id=new.org_id) then raise exception 'org_mismatch'; end if;
  end if;
  return new;
end; $$;
create trigger same_org before insert or update on public.hosp_reservations for each row execute function public.hosp_same_org();
create trigger same_org before insert or update on public.hosp_charges for each row execute function public.hosp_same_org();
create trigger same_org before insert or update on public.hosp_payments for each row execute function public.hosp_same_org();
create trigger same_org before insert or update on public.hosp_tasks for each row execute function public.hosp_same_org();
create trigger same_org before insert or update on public.hosp_rates for each row execute function public.hosp_same_org();

create or replace function public.hosp_audit() returns trigger language plpgsql security definer set search_path = public as $$
declare _r record := coalesce(new, old);
begin
  insert into audit_log(org_id, actor_id, action, entity, entity_id, details)
  values (_r.org_id, auth.uid(), lower(tg_op), tg_table_name, _r.id::text,
          case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end);
  return _r;
end; $$;
do $$ declare t text; begin
  foreach t in array array['hosp_rooms','hosp_rates','hosp_guests','hosp_reservations','hosp_charges','hosp_payments','hosp_expenses','hosp_tasks'] loop
    execute format('create trigger audit after insert or update or delete on public.%I for each row execute function public.hosp_audit()', t);
  end loop; end $$;

create or replace function public.hosp_total(_res uuid) returns numeric language sql stable security definer set search_path = public as $$
  select (r.check_out - r.check_in) * r.daily_rate - r.discount + r.fees
         + coalesce((select sum(amount) from hosp_charges c where c.reservation_id = r.id), 0)
  from hosp_reservations r where r.id = _res and public.org_role_of(r.org_id) is not null;
$$;

create or replace function public.hosp_check_in(_res uuid) returns void language plpgsql security definer set search_path = public as $$
declare r hosp_reservations;
begin
  select * into r from hosp_reservations where id=_res for update;
  if r.id is null or not public.org_has_role(r.org_id, array['owner','manager','operator']::public.org_role[]) then raise exception 'forbidden'; end if;
  if r.status <> 'booked' then raise exception 'invalid_status'; end if;
  update hosp_reservations set status='checked_in', checked_in_at=now() where id=_res;
  update hosp_rooms set status='occupied' where id=r.room_id;
end; $$;

create or replace function public.hosp_check_out(_res uuid) returns void language plpgsql security definer set search_path = public as $$
declare r hosp_reservations;
begin
  select * into r from hosp_reservations where id=_res for update;
  if r.id is null or not public.org_has_role(r.org_id, array['owner','manager','operator']::public.org_role[]) then raise exception 'forbidden'; end if;
  if r.status <> 'checked_in' then raise exception 'invalid_status'; end if;
  update hosp_reservations set status='checked_out', checked_out_at=now() where id=_res;
  update hosp_rooms set status='cleaning' where id=r.room_id;
  insert into hosp_tasks(org_id, room_id, kind, description) values (r.org_id, r.room_id, 'cleaning', 'Limpeza após saída');
end; $$;

create or replace function public.hosp_finish_task(_task uuid) returns void language plpgsql security definer set search_path = public as $$
declare t hosp_tasks;
begin
  select * into t from hosp_tasks where id=_task for update;
  if t.id is null or not public.org_has_role(t.org_id, array['owner','manager','operator']::public.org_role[]) then raise exception 'forbidden'; end if;
  update hosp_tasks set status='done', closed_at=now() where id=_task;
  if not exists (select 1 from hosp_tasks where room_id=t.room_id and status<>'done') then
    update hosp_rooms set status = case when exists (select 1 from hosp_reservations where room_id=t.room_id and status='checked_in') then 'occupied'::hosp_room_status else 'available'::hosp_room_status end where id=t.room_id;
  end if;
end; $$;

revoke execute on function public.hosp_total(uuid), public.hosp_check_in(uuid), public.hosp_check_out(uuid), public.hosp_finish_task(uuid), public.hosp_same_org(), public.hosp_audit() from public, anon;
grant execute on function public.hosp_total(uuid), public.hosp_check_in(uuid), public.hosp_check_out(uuid), public.hosp_finish_task(uuid) to authenticated;