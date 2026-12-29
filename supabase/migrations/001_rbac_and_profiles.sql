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
