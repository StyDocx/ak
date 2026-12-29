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
