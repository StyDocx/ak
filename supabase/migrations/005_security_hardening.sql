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
