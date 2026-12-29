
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
