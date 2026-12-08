-- Supabase Schema for Virtual Number App (Auth, Profiles, Auth Events, Orders, Assigned Numbers & Messages)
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
grant select, insert, update, delete on table public.profiles to authenticated;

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

drop policy if exists "Admins can delete profiles" on public.profiles;
create policy "Admins can delete profiles"
  on public.profiles
  for delete
  to authenticated
  using (
    (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
    and id <> (select auth.uid())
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
grant select, insert, delete on table public.auth_events to authenticated;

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

drop policy if exists "Admins can delete auth events" on public.auth_events;
create policy "Admins can delete auth events"
  on public.auth_events
  for delete
  to authenticated
  using ( (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') );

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
grant select, insert, update, delete on table public.orders to authenticated;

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

drop policy if exists "Admins can delete orders" on public.orders;
create policy "Admins can delete orders"
  on public.orders
  for delete
  to authenticated
  using ( (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') );

-- 4. Assigned Active Numbers pushed by Admin to user dashboard (e.g., 7011039707)
create table if not exists public.assigned_numbers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  phone_number text not null,
  country text not null default 'IN' check (country in ('IN', 'US')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, phone_number)
);

create index if not exists assigned_numbers_user_id_idx on public.assigned_numbers (user_id);

alter table public.assigned_numbers enable row level security;
revoke all on table public.assigned_numbers from anon;
grant select, insert, update, delete on table public.assigned_numbers to authenticated;

drop policy if exists "Users and admins can view assigned numbers" on public.assigned_numbers;
create policy "Users and admins can view assigned numbers"
  on public.assigned_numbers
  for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  );

drop policy if exists "Admins can insert assigned numbers" on public.assigned_numbers;
create policy "Admins can insert assigned numbers"
  on public.assigned_numbers
  for insert
  to authenticated
  with check ( (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') );

drop policy if exists "Admins can update assigned numbers" on public.assigned_numbers;
create policy "Admins can update assigned numbers"
  on public.assigned_numbers
  for update
  to authenticated
  using ( (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') )
  with check ( (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') );

drop policy if exists "Admins can delete assigned numbers" on public.assigned_numbers;
create policy "Admins can delete assigned numbers"
  on public.assigned_numbers
  for delete
  to authenticated
  using ( (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') );

-- 4b. Default active numbers auto-assigned on signup (7011039707)
create table if not exists public.default_active_numbers (
  id uuid primary key default gen_random_uuid(),
  phone_number text unique not null,
  country text not null default 'IN' check (country in ('IN', 'US')),
  auto_assign_on_signup boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.default_active_numbers enable row level security;
revoke all on table public.default_active_numbers from anon;
grant select, insert, update, delete on table public.default_active_numbers to authenticated;

drop policy if exists "Admins manage default active numbers" on public.default_active_numbers;
create policy "Admins manage default active numbers"
  on public.default_active_numbers
  for all
  to authenticated
  using ( (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') )
  with check ( (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') );

-- 5. Messages sent by Admin for an active number
create table if not exists public.number_messages (
  id uuid primary key default gen_random_uuid(),
  assigned_number_id uuid not null references public.assigned_numbers (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  sender_label text not null default 'SMS / OTP',
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists number_messages_assigned_idx on public.number_messages (assigned_number_id, created_at desc);
create index if not exists number_messages_user_idx on public.number_messages (user_id, created_at desc);

alter table public.number_messages enable row level security;
revoke all on table public.number_messages from anon;
grant select, insert, update, delete on table public.number_messages to authenticated;

drop policy if exists "Users and admins can view number messages" on public.number_messages;
create policy "Users and admins can view number messages"
  on public.number_messages
  for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  );

drop policy if exists "Admins can insert number messages" on public.number_messages;
create policy "Admins can insert number messages"
  on public.number_messages
  for insert
  to authenticated
  with check ( (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') );

drop policy if exists "Admins can delete number messages" on public.number_messages;
create policy "Admins can delete number messages"
  on public.number_messages
  for delete
  to authenticated
  using ( (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin') );

-- 6. Triggers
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

drop trigger if exists assigned_numbers_set_updated_at on public.assigned_numbers;
create trigger assigned_numbers_set_updated_at
  before update on public.assigned_numbers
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

  insert into public.assigned_numbers (user_id, phone_number, country, is_active)
  select new.id, d.phone_number, d.country, true
  from public.default_active_numbers d
  where d.auto_assign_on_signup = true
  on conflict (user_id, phone_number) do nothing;

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function private.handle_new_user();

create or replace function private.handle_profile_deleted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from auth.users where id = old.id;
  return old;
end;
$$;

revoke all on function private.handle_profile_deleted() from public, anon, authenticated;

drop trigger if exists on_profile_deleted on public.profiles;
create trigger on_profile_deleted
  after delete on public.profiles
  for each row
  execute function private.handle_profile_deleted();
