create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  role text not null default 'customer'
    check (role in ('customer', 'owner', 'superadmin')),
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (id) on delete cascade,
  service_name text not null,
  scheduled_at timestamptz not null,
  address text not null,
  notes text not null default '',
  payment_method text not null default 'cash' check (payment_method = 'cash'),
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists bookings_scheduled_at_idx on public.bookings (scheduled_at);
create index if not exists bookings_customer_id_idx on public.bookings (customer_id);

create or replace function public.is_houserefix_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role in ('owner', 'superadmin')
  );
$$;

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', '')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

alter table public.profiles enable row level security;
alter table public.bookings enable row level security;

drop policy if exists "Profiles can be read by account owner or staff" on public.profiles;
create policy "Profiles can be read by account owner or staff"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_houserefix_staff()));

drop policy if exists "Customers can create their own bookings" on public.bookings;
create policy "Customers can create their own bookings"
  on public.bookings for insert to authenticated
  with check (
    customer_id = (select auth.uid())
    and (select role from public.profiles where id = (select auth.uid())) = 'customer'
  );

drop policy if exists "Customers and staff can read bookings" on public.bookings;
create policy "Customers and staff can read bookings"
  on public.bookings for select to authenticated
  using (customer_id = (select auth.uid()) or (select public.is_houserefix_staff()));

drop policy if exists "Staff can update bookings" on public.bookings;
create policy "Staff can update bookings"
  on public.bookings for update to authenticated
  using ((select public.is_houserefix_staff()))
  with check ((select public.is_houserefix_staff()));

drop policy if exists "Customers can cancel their own pending bookings" on public.bookings;
create policy "Customers can cancel their own pending bookings"
  on public.bookings for update to authenticated
  using (customer_id = (select auth.uid()) and status = 'pending')
  with check (customer_id = (select auth.uid()) and status = 'cancelled');

revoke update on public.bookings from authenticated;
grant update (status) on public.bookings to authenticated;

grant select on public.profiles to authenticated;
grant select, insert, update on public.bookings to authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_publication
    where pubname = 'supabase_realtime'
  ) then
    create publication supabase_realtime with (publish = 'insert, update, delete');
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'bookings'
  ) then
    alter publication supabase_realtime add table public.bookings;
  end if;
end;
$$;
