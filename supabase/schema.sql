-- Supabase Schema for Virtual Number App (Auth, Profiles, Auth Events, Orders & Admin RLS)
-- Applied to project: huwuvpwzgjwvmetwzkus

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- 1. User profiles table (Phone Number is required)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null,
  phone text not null default '',
  last_login_at timestamptz not null default now(),
  login_count integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
revoke all on table public.profiles from anon;
grant select, insert, update on table public.profiles to authenticated;

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles
  for select
  to authenticated
  using (
    (select auth.uid()) = id
    or (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  );

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles
  for insert
  to authenticated
  with check ( (select auth.uid()) = id );

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using (
    (select auth.uid()) = id
    or (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  )
  with check (
    (select auth.uid()) = id
    or (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  );

-- 2. Auth events log (tracks every signup and login for /admin)
create table if not exists public.auth_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text not null default '',
  event_type text not null check (event_type in ('signup', 'login')),
  created_at timestamptz not null default now()
);

create index if not exists auth_events_user_id_idx on public.auth_events (user_id);
create index if not exists auth_events_created_at_idx on public.auth_events (created_at desc);

alter table public.auth_events enable row level security;
revoke all on table public.auth_events from anon;
grant select, insert on table public.auth_events to authenticated;

drop policy if exists "Users can insert their own auth events" on public.auth_events;
create policy "Users can insert their own auth events"
  on public.auth_events
  for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

drop policy if exists "Users and admins can view auth events" on public.auth_events;
create policy "Users and admins can view auth events"
  on public.auth_events
  for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  );

-- 3. Virtual number orders & UPI QR payment submissions
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  user_name text not null default '',
  user_email text not null,
  user_phone text not null default '',
  virtual_number text not null,
  country text not null check (country in ('IN', 'US')),
  price_display text not null,
  amount_numeric integer not null check (amount_numeric > 0),
  payment_method text not null default 'UPI',
  utr_number text not null,
  status text not null default 'pending' check (status in ('pending', 'active', 'rejected', 'expired')),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists orders_user_id_idx on public.orders (user_id);
create index if not exists orders_created_at_idx on public.orders (created_at desc);

alter table public.orders enable row level security;
revoke all on table public.orders from anon;
grant select, insert, update on table public.orders to authenticated;

drop policy if exists "Users and admins can view orders" on public.orders;
create policy "Users and admins can view orders"
  on public.orders
  for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  );

drop policy if exists "Users can create pending orders" on public.orders;
create policy "Users can create pending orders"
  on public.orders
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and status = 'pending'
  );

drop policy if exists "Admins can update order status" on public.orders;
create policy "Admins can update order status"
  on public.orders
  for update
  to authenticated
  using ( (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') )
  with check ( (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') );

-- 4. Triggers
create or replace function private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function private.set_updated_at();

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
  before update on public.orders
  for each row
  execute function private.set_updated_at();

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := coalesce(new.raw_user_meta_data ->> 'full_name', '');
  v_email text := coalesce(new.email, '');
  v_phone text := trim(coalesce(new.raw_user_meta_data ->> 'phone', ''));
begin
  insert into public.profiles (id, full_name, email, phone, last_login_at, login_count)
  values (new.id, v_name, v_email, v_phone, now(), 1)
  on conflict (id) do update
  set
    full_name = excluded.full_name,
    email = excluded.email,
    phone = case when excluded.phone <> '' then excluded.phone else public.profiles.phone end,
    updated_at = now();

  insert into public.auth_events (user_id, email, full_name, phone, event_type)
  values (new.id, v_email, v_name, v_phone, 'signup');

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function private.handle_new_user();
