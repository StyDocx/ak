-- ============================================================================
-- MIGRATION 002: Customers, Bookings, Status History & Secure Booking RPCs
-- ============================================================================

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  customer_code text not null unique,
  full_name text not null,
  email text not null default '',
  phone text not null,
  business_name text not null default '',
  business_type text not null default 'Not specified',
  business_area text not null default 'Not specified',
  monthly_turnover text not null default 'Not specified',
  status text not null default 'Active'
    check (status in ('Active', 'VIP', 'Inactive', 'Archived')),
  notes text not null default '',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customers_phone on public.customers (phone);
create index if not exists idx_customers_email on public.customers (lower(email));
create index if not exists idx_customers_created_at on public.customers (created_at desc);

alter table public.customers enable row level security;

drop policy if exists "Authorized roles can read customers" on public.customers;
create policy "Authorized roles can read customers"
  on public.customers
  for select
  to authenticated
  using (public.has_admin_role(array['super_admin', 'admin', 'viewer']));

drop policy if exists "Admins can manage customers" on public.customers;
create policy "Admins can manage customers"
  on public.customers
  for all
  to authenticated
  using (public.has_admin_role(array['super_admin', 'admin']))
  with check (public.has_admin_role(array['super_admin', 'admin']));

-- Bookings table (reuses & upgrades existing bookings table safely)
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  ref_code text not null unique,
  customer_id uuid references public.customers(id) on delete set null,
  full_name text not null,
  mobile text not null,
  email text not null default '',
  business_name text not null default '',
  business_type text not null default 'Not specified',
  business_area text not null default 'Not specified',
  monthly_turnover text not null default 'Not specified',
  service_booked text not null default 'Book a Call',
  booking_date date,
  booking_time text not null default '',
  party_size integer not null default 1 check (party_size >= 1),
  amount numeric(12, 2) not null default 0 check (amount >= 0),
  payment_status text not null default 'Unpaid'
    check (payment_status in ('Unpaid', 'Pending', 'Paid', 'Refunded', 'Failed')),
  source text not null default 'Book a Call',
  status text not null default 'Pending',
  notes text not null default '',
  archived_at timestamptz,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safely add new columns if migrating from an earlier schema
alter table public.bookings add column if not exists customer_id uuid references public.customers(id) on delete set null;
alter table public.bookings add column if not exists service_booked text not null default 'Book a Call';
alter table public.bookings add column if not exists booking_date date;
alter table public.bookings add column if not exists booking_time text not null default '';
alter table public.bookings add column if not exists party_size integer not null default 1;
alter table public.bookings add column if not exists amount numeric(12, 2) not null default 0;
alter table public.bookings add column if not exists payment_status text not null default 'Unpaid';
alter table public.bookings add column if not exists archived_at timestamptz;
alter table public.bookings add column if not exists updated_by uuid;
alter table public.bookings add column if not exists updated_at timestamptz not null default now();

-- Normalize any legacy statuses before enforcing constraint
update public.bookings set status = 'Pending' where status in ('New', 'Contacted', 'Qualified');
update public.bookings set status = 'Confirmed' where status = 'Booked';
update public.bookings set status = 'Completed' where status = 'Closed';

alter table public.bookings drop constraint if exists bookings_status_check;
alter table public.bookings add constraint bookings_status_check
  check (status in ('Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rejected'));

alter table public.bookings drop constraint if exists bookings_payment_status_check;
alter table public.bookings add constraint bookings_payment_status_check
  check (payment_status in ('Unpaid', 'Pending', 'Paid', 'Refunded', 'Failed'));

create index if not exists idx_bookings_created_at on public.bookings (created_at desc);
create index if not exists idx_bookings_status on public.bookings (status);
create index if not exists idx_bookings_payment_status on public.bookings (payment_status);
create index if not exists idx_bookings_customer_id on public.bookings (customer_id);
create index if not exists idx_bookings_booking_date on public.bookings (booking_date);

alter table public.bookings enable row level security;

-- Public visitors can insert bookings ONLY via validated RLS or submit_public_booking RPC
drop policy if exists "Anyone can submit a booking" on public.bookings;
create policy "Anyone can submit a booking"
  on public.bookings
  for insert
  to anon, authenticated
  with check (
    length(trim(full_name)) >= 2
    and length(trim(mobile)) >= 7
    and status = 'Pending'
  );

drop policy if exists "Admins can read bookings" on public.bookings;
create policy "Admins can read bookings"
  on public.bookings
  for select
  to authenticated
  using (public.has_admin_role(array['super_admin', 'admin', 'viewer']));

drop policy if exists "Admins can update bookings" on public.bookings;
create policy "Admins can update bookings"
  on public.bookings
  for update
  to authenticated
  using (public.has_admin_role(array['super_admin', 'admin']))
  with check (public.has_admin_role(array['super_admin', 'admin']));

-- Hard delete disabled for non-super-admins (use soft archival via archived_at)
drop policy if exists "Admins can delete bookings" on public.bookings;
drop policy if exists "Only super_admin can hard delete bookings" on public.bookings;
create policy "Only super_admin can hard delete bookings"
  on public.bookings
  for delete
  to authenticated
  using (public.has_admin_role(array['super_admin']));

-- Booking status transition history
create table if not exists public.booking_status_history (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  previous_status text,
  new_status text not null,
  changed_by uuid,
  changed_by_email text not null default '',
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_bsh_booking_id on public.booking_status_history (booking_id, created_at desc);

alter table public.booking_status_history enable row level security;

drop policy if exists "Authorized roles can read booking history" on public.booking_status_history;
create policy "Authorized roles can read booking history"
  on public.booking_status_history
  for select
  to authenticated
  using (public.has_admin_role(array['super_admin', 'admin', 'viewer']));

drop policy if exists "Admins can insert booking history" on public.booking_status_history;
create policy "Admins can insert booking history"
  on public.booking_status_history
  for insert
  to authenticated
  with check (public.has_admin_role(array['super_admin', 'admin']));
