-- ============================================================================
-- MIGRATION 001: RBAC Roles, Admin Profiles & Security Helper Functions
-- ============================================================================

create table if not exists public.admin_roles (
  code text primary key check (code in ('super_admin', 'admin', 'editor', 'viewer')),
  label text not null,
  description text not null,
  rank integer not null unique
);

insert into public.admin_roles (code, label, description, rank)
values
  ('super_admin', 'Super Admin', 'Full access to everything including roles, audit logs, and system settings.', 100),
  ('admin', 'Admin', 'Manage bookings, customers, banners, media, and website content.', 75),
  ('editor', 'Editor', 'Manage website content, images, banners, and pages.', 50),
  ('viewer', 'Viewer', 'Read-only dashboard and analytics access.', 25)
on conflict (code) do update
set label = excluded.label,
    description = excluded.description,
    rank = excluded.rank;

alter table public.admin_roles enable row level security;

-- Upgrade existing admin_users table cleanly if created earlier, or create fresh
create table if not exists public.admin_users (
  email text primary key,
  user_id uuid unique,
  full_name text not null default '',
  role text not null default 'viewer' references public.admin_roles(code),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.admin_users add column if not exists user_id uuid;
alter table public.admin_users add column if not exists full_name text not null default '';
alter table public.admin_users add column if not exists is_active boolean not null default true;
alter table public.admin_users add column if not exists updated_at timestamptz not null default now();

-- Normalize legacy 'owner' role to 'super_admin' if present
update public.admin_users set role = 'super_admin' where role = 'owner';

alter table public.admin_users enable row level security;

-- Secure RBAC helpers (SECURITY DEFINER; never trusts client-supplied JWT metadata)
create or replace function public.current_admin_role()
returns text
language sql
security definer
stable
set search_path = public
as $$
  select role
  from public.admin_users
  where is_active = true
    and lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  limit 1;
$$;

create or replace function public.has_admin_role(allowed_roles text[])
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(public.current_admin_role() = any(allowed_roles), false);
$$;

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select public.current_admin_role() is not null;
$$;

-- RLS for admin_roles
drop policy if exists "Admins can read roles" on public.admin_roles;
create policy "Admins can read roles"
  on public.admin_roles
  for select
  to authenticated
  using (public.is_admin());

-- RLS for admin_users: users can read own row; only super_admin can mutate roles
drop policy if exists "Admins can view admin_users" on public.admin_users;
create policy "Admins can view admin_users"
  on public.admin_users
  for select
  to authenticated
  using (
    lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    or public.is_admin()
  );

drop policy if exists "Admins can manage admin_users" on public.admin_users;
drop policy if exists "Super admins can manage admin_users" on public.admin_users;
create policy "Super admins can manage admin_users"
  on public.admin_users
  for all
  to authenticated
  using (public.has_admin_role(array['super_admin']))
  with check (public.has_admin_role(array['super_admin']));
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
-- ============================================================================
-- MIGRATION 003: Banners, Homepage Sections, Pages, Media Library & Settings
-- ============================================================================

-- 1. Hero Banners (with Desktop/Mobile images, Scheduling & Soft Archival)
create table if not exists public.hero_banners (
  id text primary key,
  title text not null,
  subtitle text not null default '',
  cta_hint text not null default 'Learn More',
  image_src text not null,
  mobile_image_src text not null default '',
  image_alt text not null default '',
  action_type text not null default 'enquiry'
    check (action_type in ('enquiry', 'event-modal', 'external-link')),
  enquiry_context text not null default '',
  external_url text not null default '',
  active boolean not null default true,
  sort_order integer not null default 0,
  publish_at timestamptz,
  unpublish_at timestamptz,
  archived_at timestamptz,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.hero_banners add column if not exists subtitle text not null default '';
alter table public.hero_banners add column if not exists mobile_image_src text not null default '';
alter table public.hero_banners add column if not exists publish_at timestamptz;
alter table public.hero_banners add column if not exists unpublish_at timestamptz;
alter table public.hero_banners add column if not exists archived_at timestamptz;
alter table public.hero_banners add column if not exists updated_by uuid;
alter table public.hero_banners add column if not exists created_at timestamptz not null default now();

alter table public.hero_banners enable row level security;

drop policy if exists "Public can read active banners" on public.hero_banners;
create policy "Public can read active banners"
  on public.hero_banners
  for select
  to anon, authenticated
  using (
    public.is_admin()
    or (
      active = true
      and archived_at is null
      and (publish_at is null or publish_at <= now())
      and (unpublish_at is null or unpublish_at > now())
    )
  );

drop policy if exists "Admins can manage banners" on public.hero_banners;
drop policy if exists "Admins and editors can manage banners" on public.hero_banners;
create policy "Admins and editors can manage banners"
  on public.hero_banners
  for all
  to authenticated
  using (public.has_admin_role(array['super_admin', 'admin', 'editor']))
  with check (public.has_admin_role(array['super_admin', 'admin', 'editor']));

-- Seed default Hero Banners idempotently
insert into public.hero_banners (id, title, subtitle, cta_hint, image_src, image_alt, action_type, enquiry_context, active, sort_order)
values
  (
    'empower-club',
    'Empower Club',
    'Learn. Connect. Scale.',
    'Join Empower Club',
    '/images/banner-empower-club.jpg',
    'Empower Club — Exclusive Business Growth Community by AK The Gamechanger',
    'enquiry',
    'Join Empower Club',
    true,
    0
  ),
  (
    'chennai-live-event',
    'Chennai Live Event',
    '26 Jan 2027 · Hotel Green Park, Chennai',
    'View Event Details',
    '/images/banner-chennai-event.jpg',
    'Chennai Live Event — The New Premium Sales Secret Limited Edition',
    'event-modal',
    'Chennai Live Event — 26 Jan 2027',
    true,
    1
  )
on conflict (id) do nothing;

-- 2. Website Sections (Homepage CMS)
create table if not exists public.website_sections (
  section_key text primary key,
  title text not null,
  content jsonb not null default '{}'::jsonb,
  published boolean not null default true,
  sort_order integer not null default 0,
  updated_by uuid,
  updated_at timestamptz not null default now()
);

alter table public.website_sections enable row level security;

drop policy if exists "Public can read published sections" on public.website_sections;
create policy "Public can read published sections"
  on public.website_sections
  for select
  to anon, authenticated
  using (published = true or public.is_admin());

drop policy if exists "Editors can manage website_sections" on public.website_sections;
create policy "Editors can manage website_sections"
  on public.website_sections
  for all
  to authenticated
  using (public.has_admin_role(array['super_admin', 'admin', 'editor']))
  with check (public.has_admin_role(array['super_admin', 'admin', 'editor']));

-- 3. Website Pages (Dynamic CMS Pages)
create table if not exists public.website_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text not null default '',
  body_content text not null default '',
  hero_image text not null default '',
  seo_title text not null default '',
  seo_description text not null default '',
  published boolean not null default false,
  published_at timestamptz,
  archived_at timestamptz,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_website_pages_slug on public.website_pages (slug);

alter table public.website_pages enable row level security;

drop policy if exists "Public can read published pages" on public.website_pages;
create policy "Public can read published pages"
  on public.website_pages
  for select
  to anon, authenticated
  using ((published = true and archived_at is null) or public.is_admin());

drop policy if exists "Editors can manage website_pages" on public.website_pages;
create policy "Editors can manage website_pages"
  on public.website_pages
  for all
  to authenticated
  using (public.has_admin_role(array['super_admin', 'admin', 'editor']))
  with check (public.has_admin_role(array['super_admin', 'admin', 'editor']));

-- 4. Media Library Assets
create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  storage_path text not null unique,
  public_url text not null,
  folder text not null default 'general',
  mime_type text not null,
  file_size bigint not null default 0,
  width integer,
  height integer,
  alt_text text not null default '',
  uploaded_by uuid,
  created_at timestamptz not null default now()
);

create index if not exists idx_media_assets_folder on public.media_assets (folder);

alter table public.media_assets enable row level security;

drop policy if exists "Public can read media metadata" on public.media_assets;
create policy "Public can read media metadata"
  on public.media_assets
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Editors can manage media assets" on public.media_assets;
create policy "Editors can manage media assets"
  on public.media_assets
  for all
  to authenticated
  using (public.has_admin_role(array['super_admin', 'admin', 'editor']))
  with check (public.has_admin_role(array['super_admin', 'admin', 'editor']));

-- 5. Site Settings
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid,
  updated_at timestamptz not null default now()
);

alter table public.site_settings add column if not exists updated_by uuid;
alter table public.site_settings enable row level security;

drop policy if exists "Public can read site_settings" on public.site_settings;
create policy "Public can read site_settings"
  on public.site_settings
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage site_settings" on public.site_settings;
create policy "Admins can manage site_settings"
  on public.site_settings
  for all
  to authenticated
  using (public.has_admin_role(array['super_admin', 'admin', 'editor']))
  with check (public.has_admin_role(array['super_admin', 'admin', 'editor']));

-- 6. Storage Buckets (banners & media) with strict MIME & 5MB size limits
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('banners', 'banners', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view banner images" on storage.objects;
create policy "Public can view banner images"
  on storage.objects for select to public
  using (bucket_id in ('banners', 'media'));

drop policy if exists "Admins can upload banner images" on storage.objects;
create policy "Admins can upload banner images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id in ('banners', 'media')
    and public.has_admin_role(array['super_admin', 'admin', 'editor'])
  );

drop policy if exists "Admins can update banner images" on storage.objects;
create policy "Admins can update banner images"
  on storage.objects for update to authenticated
  using (
    bucket_id in ('banners', 'media')
    and public.has_admin_role(array['super_admin', 'admin', 'editor'])
  );

drop policy if exists "Admins can delete banner images" on storage.objects;
create policy "Admins can delete banner images"
  on storage.objects for delete to authenticated
  using (
    bucket_id in ('banners', 'media')
    and public.has_admin_role(array['super_admin', 'admin', 'editor'])
  );

-- ============================================================================
-- MIGRATION 004: Admin Notifications, Immutable Audit Logs & Secure RPCs
-- ============================================================================

create table if not exists public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  type text not null default 'info'
    check (type in ('booking_new', 'booking_status', 'booking_cancelled', 'customer_new', 'cms_update', 'error', 'info')),
  title text not null,
  message text not null,
  entity_type text not null default '',
  entity_id text not null default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_created_at on public.admin_notifications (created_at desc);
create index if not exists idx_notifications_unread on public.admin_notifications (is_read) where is_read = false;

alter table public.admin_notifications enable row level security;

drop policy if exists "Admins can read notifications" on public.admin_notifications;
create policy "Admins can read notifications"
  on public.admin_notifications
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins can mark notifications read" on public.admin_notifications;
create policy "Admins can mark notifications read"
  on public.admin_notifications
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can insert notifications" on public.admin_notifications;
create policy "Admins can insert notifications"
  on public.admin_notifications
  for insert
  to authenticated
  with check (public.has_admin_role(array['super_admin', 'admin', 'editor']));

-- Immutable Audit Logs (NO update or delete policies allowed!)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid,
  admin_email text not null default '',
  action text not null,
  entity_type text not null,
  entity_id text not null default '',
  previous_value jsonb,
  new_value jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created_at on public.audit_logs (created_at desc);
create index if not exists idx_audit_logs_entity on public.audit_logs (entity_type, entity_id);

alter table public.audit_logs enable row level security;

drop policy if exists "Admins can read audit logs" on public.audit_logs;
create policy "Admins can read audit logs"
  on public.audit_logs
  for select
  to authenticated
  using (public.has_admin_role(array['super_admin', 'admin', 'viewer']));

drop policy if exists "Admins can append audit logs" on public.audit_logs;
create policy "Admins can append audit logs"
  on public.audit_logs
  for insert
  to authenticated
  with check (public.has_admin_role(array['super_admin', 'admin', 'editor']));

-- ============================================================================
-- SECURE RPC 1: Public Booking Submission (Atomic Customer + Booking + Alert)
-- ============================================================================
create or replace function public.submit_public_booking(
  p_full_name text,
  p_mobile text,
  p_email text default '',
  p_business_name text default '',
  p_business_type text default 'Not specified',
  p_business_area text default 'Not specified',
  p_monthly_turnover text default 'Not specified',
  p_service_booked text default 'Book a Call',
  p_source text default 'Book a Call',
  p_booking_date date default null,
  p_booking_time text default '',
  p_party_size integer default 1,
  p_amount numeric default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer_id uuid;
  v_is_new_customer boolean := false;
  v_booking_id uuid;
  v_ref_code text;
  v_cust_code text;
  v_clean_name text := trim(coalesce(p_full_name, ''));
  v_clean_phone text := trim(coalesce(p_mobile, ''));
  v_clean_email text := lower(trim(coalesce(p_email, '')));
begin
  if length(v_clean_name) < 2 then
    raise exception 'Full name must be at least 2 characters.';
  end if;
  if length(regexp_replace(v_clean_phone, '\D', '', 'g')) < 7 then
    raise exception 'Valid mobile number is required.';
  end if;

  -- Reuse existing customer by phone or email if present
  select id into v_customer_id
  from public.customers
  where phone = v_clean_phone
     or (v_clean_email <> '' and lower(email) = v_clean_email)
  limit 1;

  if v_customer_id is null then
    v_is_new_customer := true;
    v_cust_code := 'CUST-' || to_char(now(), 'YY') || '-' || lpad((floor(random() * 90000 + 10000))::text, 5, '0');
    insert into public.customers (
      customer_code, full_name, email, phone, business_name,
      business_type, business_area, monthly_turnover
    )
    values (
      v_cust_code, v_clean_name, v_clean_email, v_clean_phone,
      trim(coalesce(p_business_name, '')),
      coalesce(nullif(trim(p_business_type), ''), 'Not specified'),
      coalesce(nullif(trim(p_business_area), ''), 'Not specified'),
      coalesce(nullif(trim(p_monthly_turnover), ''), 'Not specified')
    )
    returning id into v_customer_id;
  else
    update public.customers
    set full_name = v_clean_name,
        email = case when v_clean_email <> '' then v_clean_email else email end,
        business_name = case when trim(coalesce(p_business_name, '')) <> '' then trim(p_business_name) else business_name end,
        updated_at = now()
    where id = v_customer_id;
  end if;

  v_ref_code := 'AK-' || to_char(now(), 'YYYY') || '-' || lpad((floor(random() * 9000 + 1000))::text, 4, '0');

  insert into public.bookings (
    ref_code, customer_id, full_name, mobile, email, business_name,
    business_type, business_area, monthly_turnover, service_booked,
    booking_date, booking_time, party_size, amount, payment_status,
    source, status
  )
  values (
    v_ref_code, v_customer_id, v_clean_name, v_clean_phone, v_clean_email,
    trim(coalesce(p_business_name, '')),
    coalesce(nullif(trim(p_business_type), ''), 'Not specified'),
    coalesce(nullif(trim(p_business_area), ''), 'Not specified'),
    coalesce(nullif(trim(p_monthly_turnover), ''), 'Not specified'),
    coalesce(nullif(trim(p_service_booked), ''), 'Book a Call'),
    p_booking_date,
    coalesce(trim(p_booking_time), ''),
    greatest(coalesce(p_party_size, 1), 1),
    greatest(coalesce(p_amount, 0), 0),
    'Unpaid',
    coalesce(nullif(trim(p_source), ''), 'Book a Call'),
    'Pending'
  )
  returning id into v_booking_id;

  insert into public.booking_status_history (booking_id, previous_status, new_status, changed_by_email, note)
  values (v_booking_id, null, 'Pending', 'website-visitor', 'Submitted via public website');

  insert into public.admin_notifications (type, title, message, entity_type, entity_id)
  values (
    'booking_new',
    'New Booking: ' || v_clean_name,
    v_clean_name || ' booked ' || coalesce(nullif(trim(p_service_booked), ''), 'Book a Call') || ' (' || v_ref_code || ')',
    'booking',
    v_booking_id::text
  );

  if v_is_new_customer then
    insert into public.admin_notifications (type, title, message, entity_type, entity_id)
    values (
      'customer_new',
      'New Customer Registered',
      v_clean_name || ' (' || v_clean_phone || ') added to Customers CRM.',
      'customer',
      v_customer_id::text
    );
  end if;

  return jsonb_build_object(
    'booking_id', v_booking_id,
    'ref_code', v_ref_code,
    'customer_id', v_customer_id
  );
end;
$$;

grant execute on function public.submit_public_booking to anon, authenticated;

-- ============================================================================
-- SECURE RPC 2: Validated Booking Status Transition + History + Audit Log
-- ============================================================================
create or replace function public.transition_booking_status(
  p_booking_id uuid,
  p_new_status text,
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prev_status text;
  v_ref_code text;
  v_full_name text;
  v_actor_id uuid := auth.uid();
  v_actor_email text := coalesce(auth.jwt() ->> 'email', 'admin');
begin
  if not public.has_admin_role(array['super_admin', 'admin']) then
    raise exception 'Insufficient permissions to change booking status.';
  end if;

  if p_new_status not in ('Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rejected') then
    raise exception 'Invalid booking status: %', p_new_status;
  end if;

  select status, ref_code, full_name
  into v_prev_status, v_ref_code, v_full_name
  from public.bookings
  where id = p_booking_id;

  if not found then
    raise exception 'Booking not found.';
  end if;

  if v_prev_status = p_new_status then
    return jsonb_build_object('status', p_new_status, 'unchanged', true);
  end if;

  -- Enforce valid workflow transitions
  if v_prev_status = 'Completed' and p_new_status not in ('Completed') then
    raise exception 'Completed bookings cannot be transitioned back to %.', p_new_status;
  end if;
  if v_prev_status = 'Rejected' and p_new_status not in ('Pending', 'Confirmed') then
    raise exception 'Rejected bookings can only be reopened to Pending or Confirmed.';
  end if;

  update public.bookings
  set status = p_new_status,
      updated_by = v_actor_id,
      updated_at = now()
  where id = p_booking_id;

  insert into public.booking_status_history (
    booking_id, previous_status, new_status, changed_by, changed_by_email, note
  )
  values (
    p_booking_id, v_prev_status, p_new_status, v_actor_id, v_actor_email, coalesce(p_note, '')
  );

  insert into public.audit_logs (
    admin_user_id, admin_email, action, entity_type, entity_id, previous_value, new_value
  )
  values (
    v_actor_id,
    v_actor_email,
    'booking.status_changed',
    'booking',
    p_booking_id::text,
    jsonb_build_object('status', v_prev_status, 'ref_code', v_ref_code),
    jsonb_build_object('status', p_new_status, 'note', coalesce(p_note, ''))
  );

  insert into public.admin_notifications (type, title, message, entity_type, entity_id)
  values (
    case when p_new_status = 'Cancelled' then 'booking_cancelled' else 'booking_status' end,
    'Booking ' || p_new_status || ': ' || v_ref_code,
    v_full_name || ' moved from ' || v_prev_status || ' to ' || p_new_status || ' by ' || v_actor_email,
    'booking',
    p_booking_id::text
  );

  return jsonb_build_object('booking_id', p_booking_id, 'previous_status', v_prev_status, 'new_status', p_new_status);
end;
$$;

grant execute on function public.transition_booking_status to authenticated;
-- ============================================================================
-- MIGRATION 005: Security Hardening Patch (Idempotent — Safe to Re-Run)
-- Fixes:
--   1. Verified-email check inside current_admin_role()
--   2. Restrict admin_users enumeration to super_admin & admin
--   3. Remove editor write privilege escalation on site_settings
--   4. Prevent anonymous spoofing of amount/payment_status/notes on bookings
--   5. Prevent CRM poisoning & add rate limiting in submit_public_booking()
--   6. Prevent actor identity spoofing on audit_logs INSERT
--   7. Safe URL scheme constraint on hero_banners.external_url
--   8. Strict RPC execute grants (revoke public)
-- ============================================================================

-- 1. Verify authenticated caller with a valid JWT email before granting admin role
create or replace function public.current_admin_role()
returns text
language sql
security definer
stable
set search_path = public
as $$
  select a.role
  from public.admin_users a
  where auth.uid() is not null
    and a.is_active = true
    and coalesce((auth.jwt() ->> 'email_verified')::boolean, true) = true
    and lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  limit 1;
$$;

-- 2. Restrict admin_users enumeration (non-admins/editors/viewers only see own row)
drop policy if exists "Admins can view admin_users" on public.admin_users;
create policy "Admins can view admin_users"
  on public.admin_users
  for select
  to authenticated
  using (
    lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    or public.has_admin_role(array['super_admin', 'admin'])
  );

-- 3. Fix privilege escalation: Editors cannot modify site_settings (e.g. maintenance mode)
drop policy if exists "Admins can manage site_settings" on public.site_settings;
create policy "Admins can manage site_settings"
  on public.site_settings
  for all
  to authenticated
  using (public.has_admin_role(array['super_admin', 'admin']))
  with check (public.has_admin_role(array['super_admin', 'admin']));

-- 4. Lock down direct anonymous INSERT on bookings (prevent spoofing Paid/amount/notes/customer_id)
drop policy if exists "Anyone can submit a booking" on public.bookings;
create policy "Anyone can submit a booking"
  on public.bookings
  for insert
  to anon, authenticated
  with check (
    public.has_admin_role(array['super_admin', 'admin'])
    or (
      length(trim(full_name)) between 2 and 150
      and length(trim(mobile)) between 7 and 30
      and length(coalesce(email, '')) <= 180
      and status = 'Pending'
      and payment_status = 'Unpaid'
      and amount = 0
      and coalesce(notes, '') = ''
      and archived_at is null
      and customer_id is null
    )
  );

-- 5. Enforce safe URL scheme on hero_banners.external_url (blocks javascript:/data: XSS)
alter table public.hero_banners drop constraint if exists hero_banners_safe_external_url;
alter table public.hero_banners add constraint hero_banners_safe_external_url
  check (external_url = '' or external_url ~* '^(https?://|/[^/])');

-- 6. Prevent forging another admin's identity when appending to audit_logs
drop policy if exists "Admins can append audit logs" on public.audit_logs;
create policy "Admins can append audit logs"
  on public.audit_logs
  for insert
  to authenticated
  with check (
    public.has_admin_role(array['super_admin', 'admin', 'editor'])
    and admin_user_id = auth.uid()
    and lower(admin_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

-- 7. Harden submit_public_booking RPC:
--    - Rate limit anonymous floods (max 5 submissions / 10 mins per phone)
--    - Ignore untrusted p_amount from non-admin callers
--    - Never overwrite existing customer CRM fields on anonymous collision
--    - Cap input lengths cleanly
create or replace function public.submit_public_booking(
  p_full_name text,
  p_mobile text,
  p_email text default '',
  p_business_name text default '',
  p_business_type text default 'Not specified',
  p_business_area text default 'Not specified',
  p_monthly_turnover text default 'Not specified',
  p_service_booked text default 'Book a Call',
  p_source text default 'Book a Call',
  p_booking_date date default null,
  p_booking_time text default '',
  p_party_size integer default 1,
  p_amount numeric default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer_id uuid;
  v_is_new_customer boolean := false;
  v_is_privileged boolean := public.has_admin_role(array['super_admin', 'admin']);
  v_recent_count integer := 0;
  v_booking_id uuid;
  v_ref_code text;
  v_cust_code text;
  v_clean_name text := left(trim(coalesce(p_full_name, '')), 150);
  v_clean_phone text := left(trim(coalesce(p_mobile, '')), 30);
  v_clean_email text := left(lower(trim(coalesce(p_email, ''))), 180);
  v_clean_biz text := left(trim(coalesce(p_business_name, '')), 160);
  v_clean_service text := left(coalesce(nullif(trim(p_service_booked), ''), 'Book a Call'), 160);
  v_clean_source text := left(coalesce(nullif(trim(p_source), ''), 'Book a Call'), 160);
  v_safe_party integer := least(greatest(coalesce(p_party_size, 1), 1), 50);
  v_safe_amount numeric := case when v_is_privileged then greatest(coalesce(p_amount, 0), 0) else 0 end;
begin
  if length(v_clean_name) < 2 then
    raise exception 'Full name must be at least 2 characters.';
  end if;
  if length(regexp_replace(v_clean_phone, '\D', '', 'g')) < 7 then
    raise exception 'Valid mobile number is required.';
  end if;

  -- Rate-limit public spam floods per phone number (5 requests per 10 minutes)
  if not v_is_privileged then
    select count(*) into v_recent_count
    from public.bookings
    where mobile = v_clean_phone
      and created_at >= now() - interval '10 minutes';
    if v_recent_count >= 5 then
      raise exception 'Too many booking requests. Please wait a few minutes before trying again.';
    end if;
  end if;

  -- Reuse existing customer by phone or email without allowing anonymous overwrite of existing data
  select id into v_customer_id
  from public.customers
  where phone = v_clean_phone
     or (v_clean_email <> '' and lower(email) = v_clean_email)
  limit 1;

  if v_customer_id is null then
    v_is_new_customer := true;
    v_cust_code := 'CUST-' || to_char(now(), 'YY') || '-' || lpad((floor(random() * 90000 + 10000))::text, 5, '0');
    insert into public.customers (
      customer_code, full_name, email, phone, business_name,
      business_type, business_area, monthly_turnover
    )
    values (
      v_cust_code, v_clean_name, v_clean_email, v_clean_phone, v_clean_biz,
      left(coalesce(nullif(trim(p_business_type), ''), 'Not specified'), 120),
      left(coalesce(nullif(trim(p_business_area), ''), 'Not specified'), 120),
      left(coalesce(nullif(trim(p_monthly_turnover), ''), 'Not specified'), 120)
    )
    returning id into v_customer_id;
  else
    -- Only fill previously blank CRM fields; never overwrite existing verified customer details from anon
    update public.customers
    set email = case when email = '' and v_clean_email <> '' then v_clean_email else email end,
        business_name = case when business_name = '' and v_clean_biz <> '' then v_clean_biz else business_name end,
        updated_at = now()
    where id = v_customer_id;
  end if;

  v_ref_code := 'AK-' || to_char(now(), 'YYYY') || '-' || lpad((floor(random() * 9000 + 1000))::text, 4, '0');

  insert into public.bookings (
    ref_code, customer_id, full_name, mobile, email, business_name,
    business_type, business_area, monthly_turnover, service_booked,
    booking_date, booking_time, party_size, amount, payment_status,
    source, status
  )
  values (
    v_ref_code, v_customer_id, v_clean_name, v_clean_phone, v_clean_email, v_clean_biz,
    left(coalesce(nullif(trim(p_business_type), ''), 'Not specified'), 120),
    left(coalesce(nullif(trim(p_business_area), ''), 'Not specified'), 120),
    left(coalesce(nullif(trim(p_monthly_turnover), ''), 'Not specified'), 120),
    v_clean_service,
    p_booking_date,
    left(coalesce(trim(p_booking_time), ''), 40),
    v_safe_party,
    v_safe_amount,
    'Unpaid',
    v_clean_source,
    'Pending'
  )
  returning id into v_booking_id;

  insert into public.booking_status_history (booking_id, previous_status, new_status, changed_by_email, note)
  values (
    v_booking_id,
    null,
    'Pending',
    case when v_is_privileged then coalesce(auth.jwt() ->> 'email', 'admin') else 'website-visitor' end,
    case when v_is_privileged then 'Created manually in Admin Console' else 'Submitted via public website' end
  );

  insert into public.admin_notifications (type, title, message, entity_type, entity_id)
  values (
    'booking_new',
    'New Booking: ' || v_clean_name,
    v_clean_name || ' booked ' || v_clean_service || ' (' || v_ref_code || ')',
    'booking',
    v_booking_id::text
  );

  if v_is_new_customer then
    insert into public.admin_notifications (type, title, message, entity_type, entity_id)
    values (
      'customer_new',
      'New Customer Registered',
      v_clean_name || ' (' || v_clean_phone || ') added to Customers CRM.',
      'customer',
      v_customer_id::text
    );
  end if;

  return jsonb_build_object(
    'booking_id', v_booking_id,
    'ref_code', v_ref_code,
    'customer_id', v_customer_id
  );
end;
$$;

-- 8. Restrict media_assets metadata & site_settings public keys
drop policy if exists "Public can read media metadata" on public.media_assets;
create policy "Public can read media metadata"
  on public.media_assets
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Public can read site_settings" on public.site_settings;
create policy "Public can read site_settings"
  on public.site_settings
  for select
  to anon, authenticated
  using (
    public.is_admin()
    or key in ('general_settings', 'live_event')
  );

-- 9. Unauthorized Admin Access Telemetry (rate-limited: 1 entry per user per 5 mins)
create or replace function public.log_unauthorized_admin_attempt()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_recent integer := 0;
begin
  if v_uid is null or v_email = '' then
    return;
  end if;
  if public.is_admin() then
    return;
  end if;

  select count(*) into v_recent
  from public.audit_logs
  where action = 'auth.unauthorized_admin_attempt'
    and admin_user_id = v_uid
    and created_at >= now() - interval '5 minutes';

  if v_recent > 0 then
    return;
  end if;

  insert into public.audit_logs (
    admin_user_id, admin_email, action, entity_type, entity_id, new_value
  )
  values (
    v_uid,
    v_email,
    'auth.unauthorized_admin_attempt',
    'admin_auth',
    v_email,
    jsonb_build_object('outcome', 'denied')
  );

  insert into public.admin_notifications (type, title, message, entity_type, entity_id)
  values (
    'error',
    'Unauthorized Admin Access Attempt',
    'Non-admin account (' || v_email || ') attempted to access /admin and was blocked.',
    'admin_auth',
    v_email
  );
end;
$$;

-- 10. Explicit least-privilege schema, table & RPC grants (RLS enforces row/role checks on top)
grant usage on schema public to anon, authenticated;

-- Public (anon) read-only access to public CMS tables + restricted booking insert
revoke select on public.media_assets from anon;
grant select on public.hero_banners, public.website_sections, public.website_pages, public.site_settings to anon;
grant insert on public.bookings to anon;

-- Authenticated role grants (strictly gated by PostgreSQL RLS policies per RBAC role)
grant select on public.admin_roles to authenticated;
grant select, insert, update, delete on public.admin_users to authenticated;
grant select, insert, update, delete on public.customers, public.bookings, public.hero_banners, public.website_sections, public.website_pages, public.media_assets, public.site_settings to authenticated;
grant select, insert on public.booking_status_history to authenticated;
grant select, insert, update on public.admin_notifications to authenticated;
-- Immutable audit_logs: intentionally NO update/delete grant at privilege level
grant select, insert on public.audit_logs to authenticated;

grant execute on function public.current_admin_role() to anon, authenticated;
grant execute on function public.has_admin_role(text[]) to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

revoke all on function public.submit_public_booking from public;
grant execute on function public.submit_public_booking to anon, authenticated;

revoke all on function public.transition_booking_status from public;
grant execute on function public.transition_booking_status to authenticated;

revoke all on function public.log_unauthorized_admin_attempt from public;
grant execute on function public.log_unauthorized_admin_attempt to authenticated;
