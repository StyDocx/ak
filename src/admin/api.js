import { siteContent } from '../config/siteContent';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  sanitizeCsvCell,
  sanitizeSafeUrl,
  sanitizeStorageTarget,
  validateImageMagicBytes,
} from './security';

const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_IMAGE_EXT = ['jpg', 'jpeg', 'png', 'webp'];
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

/* ==========================================================================
   DEFAULT FALLBACKS (Used when tables are empty or offline)
   ========================================================================== */

export function getDefaultBanners() {
  return siteContent.hero.featureCards.map((card, idx) => ({
    id: card.id,
    title: card.title,
    subtitle: idx === 0 ? 'Learn. Connect. Scale.' : '26 Jan 2027 · Hotel Green Park, Chennai',
    ctaHint: card.ctaHint,
    imageSrc: card.imageSrc,
    mobileImageSrc: '',
    imageAlt: card.imageAlt,
    actionType: card.actionType,
    enquiryContext: card.enquiryContext,
    externalUrl: '',
    active: true,
    sortOrder: idx,
    publishAt: null,
    unpublishAt: null,
    archivedAt: null,
  }));
}

export function getDefaultGeneralSettings() {
  return {
    siteName: siteContent.brand.name,
    logoUrl: siteContent.brand.logoLight,
    faviconUrl: '/images/ak-logo.png',
    contactEmail: '',
    contactPhone: '',
    businessAddress: 'Chennai, Tamil Nadu, India',
    businessHours: 'Mon – Sat · 9:30 AM – 6:30 PM IST',
    footerTagline: siteContent.brand.tagline,
    footerVision: siteContent.brand.vision,
    copyright: siteContent.brand.copyright,
    youtubeUrl: siteContent.brand.youtubeChannelUrl,
    instagramUrl: '',
    linkedinUrl: '',
    announcementEnabled: false,
    announcementText: '',
    maintenanceMode: false,
    maintenanceMessage:
      'We are performing scheduled upgrades to bring you a better experience. Please check back shortly.',
  };
}

export function getDefaultHeroMeta() {
  return {
    headlineLine1: siteContent.hero.headlineLine1,
    headlineLine2: siteContent.hero.headlineLine2,
    tagline: siteContent.hero.tagline,
    primaryCta: siteContent.hero.primaryCta,
  };
}

export function getDefaultLiveEvent() {
  return { ...siteContent.liveEvent };
}

export function getDefaultHomepageSections() {
  return [
    {
      sectionKey: 'hero',
      title: 'Hero Banner',
      published: true,
      sortOrder: 1,
      content: getDefaultHeroMeta(),
    },
    {
      sectionKey: 'trust_metrics',
      title: 'Trust & Founder Strip',
      published: true,
      sortOrder: 2,
      content: {
        buttonLabel: siteContent.about.buttonLabel,
        metrics: siteContent.trustMetrics,
      },
    },
    {
      sectionKey: 'free_sessions',
      title: 'Free Business Growth Sessions',
      published: true,
      sortOrder: 3,
      content: {
        heading: siteContent.freeSessions.heading,
        ctaLabel: siteContent.freeSessions.ctaLabel,
      },
    },
    {
      sectionKey: 'consultation_banner',
      title: '1:1 Consultation Promo Banner',
      published: true,
      sortOrder: 4,
      content: {
        headline: siteContent.consultationBanner.headline,
        ctaLabel: siteContent.consultationBanner.ctaLabel,
      },
    },
    {
      sectionKey: 'final_cta',
      title: 'Final CTA Banner',
      published: true,
      sortOrder: 5,
      content: {
        headlinePrefix: siteContent.finalCta.headlinePrefix,
        headlineAccent: siteContent.finalCta.headlineAccent,
        ctaLabel: siteContent.finalCta.ctaLabel,
      },
    },
  ];
}

/* ==========================================================================
   AUTH & SESSION MANAGEMENT
   ========================================================================== */

export async function getAdminSession() {
  if (!isSupabaseConfigured || !supabase) {
    return { configured: false, user: null, profile: null, role: null, error: '' };
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.user) {
    return {
      configured: true,
      user: null,
      profile: null,
      role: null,
      error: sessionError?.message || '',
    };
  }

  const user = session.user;
  const email = (user.email || '').toLowerCase().trim();

  const { data, error } = await supabase
    .from('admin_users')
    .select('email, full_name, role, is_active')
    .ilike('email', email)
    .maybeSingle();

  if (error) {
    return { configured: true, user, profile: null, role: null, error: error.message };
  }

  if (!data || data.is_active === false) {
    return { configured: true, user, profile: null, role: null, error: '' };
  }

  const normalizedRole = data.role === 'owner' ? 'super_admin' : data.role;

  return {
    configured: true,
    user,
    profile: {
      email: data.email,
      fullName: data.full_name || user.user_metadata?.full_name || data.email,
      avatarUrl: user.user_metadata?.avatar_url || '',
      role: normalizedRole,
      isActive: data.is_active !== false,
    },
    role: normalizedRole,
    error: '',
  };
}

export async function signInWithGoogle() {
  if (!supabase) throw new Error('Supabase is not configured.');
  try {
    window.sessionStorage.setItem('ak_oauth_return', '/admin');
  } catch {
    // Ignore storage restriction
  }
  const redirectTo = `${window.location.origin}/admin`;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: {
        prompt: 'select_account',
      },
    },
  });
  if (error) throw new Error(error.message || 'Google sign-in failed.');
}

export async function signOutAdmin() {
  if (!supabase) return;
  try {
    window.sessionStorage.removeItem('ak_oauth_return');
  } catch {
    // Ignore
  }
  await supabase.auth.signOut();
}

export async function logUnauthorizedAccessAttempt() {
  if (!supabase) return;
  try {
    await supabase.rpc('log_unauthorized_admin_attempt');
  } catch {
    // Non-blocking security telemetry
  }
}

export function subscribeAuthState(callback) {
  if (!supabase) return () => {};
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((event, session) => {
    if (
      event === 'INITIAL_SESSION' ||
      event === 'SIGNED_IN' ||
      event === 'SIGNED_OUT' ||
      event === 'TOKEN_REFRESHED' ||
      event === 'USER_UPDATED'
    ) {
      window.setTimeout(() => callback(event, session), 0);
    }
  });
  return () => subscription.unsubscribe();
}

/* ==========================================================================
   IMMUTABLE AUDIT LOG & NOTIFICATIONS HELPERS
   ========================================================================== */

export async function recordAuditLog({
  action,
  entityType,
  entityId = '',
  previousValue = null,
  newValue = null,
  notify = null,
}) {
  if (!supabase) return;
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user?.id || !user?.email) return;

    await supabase.from('audit_logs').insert({
      admin_user_id: user.id,
      admin_email: user.email,
      action,
      entity_type: entityType,
      entity_id: String(entityId || ''),
      previous_value: previousValue,
      new_value: newValue,
      metadata: {
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
        path: typeof window !== 'undefined' ? window.location.pathname : '',
      },
    });

    if (notify) {
      await supabase.from('admin_notifications').insert({
        type: notify.type || 'cms_update',
        title: notify.title,
        message: notify.message,
        entity_type: entityType,
        entity_id: String(entityId || ''),
      });
    }
  } catch {
    // Do not block primary operation if optional audit insert fails
  }
}

/* ==========================================================================
   BOOKINGS MANAGEMENT
   ========================================================================== */

function mapBooking(row) {
  return {
    id: row.id,
    refCode: row.ref_code,
    customerId: row.customer_id || null,
    fullName: row.full_name,
    mobile: row.mobile,
    email: row.email || '',
    businessName: row.business_name || '',
    businessType: row.business_type || 'Not specified',
    businessArea: row.business_area || 'Not specified',
    monthlyTurnover: row.monthly_turnover || 'Not specified',
    serviceBooked: row.service_booked || row.source || 'Book a Call',
    bookingDate: row.booking_date || '',
    bookingTime: row.booking_time || '',
    partySize: row.party_size || 1,
    amount: Number(row.amount || 0),
    paymentStatus: row.payment_status || 'Unpaid',
    source: row.source || 'Book a Call',
    status: row.status || 'Pending',
    notes: row.notes || '',
    archivedAt: row.archived_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at || row.created_at,
  };
}

export async function submitPublicBooking(payload) {
  if (!supabase) {
    const fallbackRef = `AK-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    return { refCode: fallbackRef, bookingId: fallbackRef, storedInCloud: false };
  }

  // Primary: atomic SECURITY DEFINER RPC (creates/links customer + booking + notification)
  const { data, error } = await supabase.rpc('submit_public_booking', {
    p_full_name: payload.fullName,
    p_mobile: payload.mobile,
    p_email: payload.email || '',
    p_business_name: payload.businessName || '',
    p_business_type: payload.businessType || 'Not specified',
    p_business_area: payload.businessArea || 'Not specified',
    p_monthly_turnover: payload.monthlyTurnover || 'Not specified',
    p_service_booked: payload.serviceBooked || payload.source || 'Book a Call',
    p_source: payload.source || 'Book a Call',
    p_booking_date: payload.bookingDate || null,
    p_booking_time: payload.bookingTime || '',
    p_party_size: Number(payload.partySize || 1),
    p_amount: Number(payload.amount || 0),
  });

  if (!error && data?.ref_code) {
    return {
      refCode: data.ref_code,
      bookingId: data.booking_id,
      customerId: data.customer_id,
      storedInCloud: true,
    };
  }

  // Fallback direct insert if RPC hasn't been migrated yet
  const refCode = `AK-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const { error: insertErr } = await supabase.from('bookings').insert({
    ref_code: refCode,
    full_name: payload.fullName.trim(),
    mobile: payload.mobile.trim(),
    email: (payload.email || '').trim(),
    business_name: (payload.businessName || '').trim(),
    business_type: payload.businessType || 'Not specified',
    business_area: payload.businessArea || 'Not specified',
    monthly_turnover: payload.monthlyTurnover || 'Not specified',
    service_booked: payload.serviceBooked || payload.source || 'Book a Call',
    source: payload.source || 'Book a Call',
    status: 'Pending',
  });

  if (insertErr) throw new Error(insertErr.message);
  return { refCode, bookingId: refCode, storedInCloud: true };
}

export async function fetchBookings({ includeArchived = false } = {}) {
  if (!supabase) return [];
  let query = supabase
    .from('bookings')
    .select('*')
    .order('created_at', { ascending: false });

  if (!includeArchived) {
    query = query.is('archived_at', null);
  }
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data || []).map(mapBooking);
}

export async function createAdminBooking(payload) {
  const result = await submitPublicBooking(payload);
  if (supabase && result.bookingId && payload.status && payload.status !== 'Pending') {
    await transitionBookingStatus(result.bookingId, payload.status, 'Set on manual entry');
  }
  if (
    supabase &&
    result.bookingId &&
    (payload.paymentStatus || payload.notes)
  ) {
    await updateBookingDetails(result.bookingId, {
      paymentStatus: payload.paymentStatus,
      notes: payload.notes,
      amount: payload.amount,
      bookingDate: payload.bookingDate || null,
      bookingTime: payload.bookingTime || '',
      partySize: payload.partySize || 1,
    });
  }
  return result;
}

export async function transitionBookingStatus(bookingId, newStatus, note = '') {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('transition_booking_status', {
    p_booking_id: bookingId,
    p_new_status: newStatus,
    p_note: note,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function updateBookingDetails(bookingId, patch, previous = null) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const dbPatch = { updated_at: new Date().toISOString() };
  if (patch.notes !== undefined) dbPatch.notes = patch.notes;
  if (patch.paymentStatus !== undefined) dbPatch.payment_status = patch.paymentStatus;
  if (patch.amount !== undefined) dbPatch.amount = Number(patch.amount || 0);
  if (patch.bookingDate !== undefined) dbPatch.booking_date = patch.bookingDate || null;
  if (patch.bookingTime !== undefined) dbPatch.booking_time = patch.bookingTime;
  if (patch.partySize !== undefined) dbPatch.party_size = Number(patch.partySize || 1);
  if (patch.archivedAt !== undefined) dbPatch.archived_at = patch.archivedAt;

  const { error } = await supabase.from('bookings').update(dbPatch).eq('id', bookingId);
  if (error) throw new Error(error.message);

  await recordAuditLog({
    action: patch.archivedAt ? 'booking.archived' : 'booking.updated',
    entityType: 'booking',
    entityId: bookingId,
    previousValue: previous,
    newValue: patch,
  });
}

export async function fetchBookingHistory(bookingId) {
  if (!supabase || !bookingId) return [];
  const { data, error } = await supabase
    .from('booking_status_history')
    .select('*')
    .eq('booking_id', bookingId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data || [];
}

/* ==========================================================================
   CUSTOMERS CRM
   ========================================================================== */

function mapCustomer(row) {
  return {
    id: row.id,
    customerCode: row.customer_code,
    fullName: row.full_name,
    email: row.email || '',
    phone: row.phone,
    businessName: row.business_name || '',
    businessType: row.business_type || 'Not specified',
    businessArea: row.business_area || 'Not specified',
    monthlyTurnover: row.monthly_turnover || 'Not specified',
    status: row.status || 'Active',
    notes: row.notes || '',
    archivedAt: row.archived_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at || row.created_at,
  };
}

export async function fetchCustomers() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []).map(mapCustomer);
}

export async function updateCustomer(customerId, patch, previous = null) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const dbPatch = { updated_at: new Date().toISOString() };
  if (patch.status !== undefined) dbPatch.status = patch.status;
  if (patch.notes !== undefined) dbPatch.notes = patch.notes;
  if (patch.fullName !== undefined) dbPatch.full_name = patch.fullName;
  if (patch.businessName !== undefined) dbPatch.business_name = patch.businessName;

  const { error } = await supabase.from('customers').update(dbPatch).eq('id', customerId);
  if (error) throw new Error(error.message);

  await recordAuditLog({
    action: 'customer.updated',
    entityType: 'customer',
    entityId: customerId,
    previousValue: previous,
    newValue: patch,
  });
}

/* ==========================================================================
   BANNERS CMS
   ========================================================================== */

function mapBanner(row) {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle || '',
    ctaHint: row.cta_hint || 'Learn More',
    imageSrc: row.image_src,
    mobileImageSrc: row.mobile_image_src || '',
    imageAlt: row.image_alt || row.title,
    actionType: row.action_type || 'enquiry',
    enquiryContext: row.enquiry_context || row.title,
    externalUrl: row.external_url || '',
    active: row.active !== false,
    sortOrder: typeof row.sort_order === 'number' ? row.sort_order : 0,
    publishAt: row.publish_at || '',
    unpublishAt: row.unpublish_at || '',
    archivedAt: row.archived_at || null,
    updatedAt: row.updated_at || row.created_at,
  };
}

export async function fetchBanners({ activeOnly = false, includeArchived = false } = {}) {
  if (!supabase) return getDefaultBanners();
  let query = supabase
    .from('hero_banners')
    .select('*')
    .order('sort_order', { ascending: true });

  if (!includeArchived) {
    query = query.is('archived_at', null);
  }
  if (activeOnly) {
    query = query.eq('active', true);
  }

  const { data, error } = await query;
  if (error || !data) {
    return activeOnly ? getDefaultBanners() : [];
  }

  const mapped = data.map(mapBanner);
  if (activeOnly) {
    const now = Date.now();
    const scheduled = mapped.filter((b) => {
      if (b.publishAt && new Date(b.publishAt).getTime() > now) return false;
      if (b.unpublishAt && new Date(b.unpublishAt).getTime() <= now) return false;
      return true;
    });
    return scheduled.length > 0 ? scheduled : getDefaultBanners();
  }
  return mapped;
}

export async function saveBanner(banner, sortOrder = 0) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const safeImageSrc = sanitizeSafeUrl(banner.imageSrc, { allowRelative: true });
  if (!safeImageSrc) throw new Error('Desktop banner image must be a valid http(s) or relative URL.');
  const safeMobileSrc = banner.mobileImageSrc
    ? sanitizeSafeUrl(banner.mobileImageSrc, { allowRelative: true })
    : '';
  if (banner.mobileImageSrc && !safeMobileSrc) {
    throw new Error('Mobile banner image must be a valid http(s) or relative URL.');
  }
  const normalizedAction =
    banner.actionType === 'event'
      ? 'event-modal'
      : banner.actionType === 'external'
      ? 'external-link'
      : banner.actionType || 'enquiry';
  const safeExternalUrl = banner.externalUrl
    ? sanitizeSafeUrl(banner.externalUrl, { allowRelative: true })
    : '';
  if (normalizedAction === 'external-link' && !safeExternalUrl) {
    throw new Error('External CTA URL must start with https://, http://, or /.');
  }

  const row = {
    id: banner.id,
    title: banner.title.trim(),
    subtitle: (banner.subtitle || '').trim(),
    cta_hint: (banner.ctaHint || 'Learn More').trim(),
    image_src: safeImageSrc,
    mobile_image_src: safeMobileSrc,
    image_alt: (banner.imageAlt || banner.title).trim(),
    action_type: normalizedAction,
    enquiry_context: (banner.enquiryContext || '').trim(),
    external_url: safeExternalUrl,
    active: banner.active !== false,
    sort_order: typeof banner.sortOrder === 'number' ? banner.sortOrder : sortOrder,
    publish_at: banner.publishAt ? new Date(banner.publishAt).toISOString() : null,
    unpublish_at: banner.unpublishAt ? new Date(banner.unpublishAt).toISOString() : null,
    archived_at: banner.archivedAt || null,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase
    .from('hero_banners')
    .upsert(row, { onConflict: 'id' });
  if (error) throw new Error(error.message);

  await recordAuditLog({
    action: 'banner.saved',
    entityType: 'hero_banner',
    entityId: banner.id,
    newValue: { title: row.title, active: row.active, sort_order: row.sort_order },
    notify: {
      type: 'cms_update',
      title: `Banner Updated: ${row.title}`,
      message: `Hero banner "${row.title}" was saved (${row.active ? 'Active' : 'Disabled'}).`,
    },
  });
}

export async function saveBannerListOrder(banners) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const rows = banners.map((b, idx) => ({
    id: b.id,
    title: b.title,
    subtitle: b.subtitle || '',
    cta_hint: b.ctaHint || 'Learn More',
    image_src: b.imageSrc,
    mobile_image_src: b.mobileImageSrc || '',
    image_alt: b.imageAlt || b.title,
    action_type: b.actionType || 'enquiry',
    enquiry_context: b.enquiryContext || '',
    external_url: b.externalUrl || '',
    active: b.active !== false,
    sort_order: idx,
    publish_at: b.publishAt || null,
    unpublish_at: b.unpublishAt || null,
    archived_at: b.archivedAt || null,
    updated_at: new Date().toISOString(),
  }));

  const { error } = await supabase.from('hero_banners').upsert(rows, { onConflict: 'id' });
  if (error) throw new Error(error.message);

  await recordAuditLog({
    action: 'banner.reordered',
    entityType: 'hero_banner',
    entityId: 'order',
    newValue: rows.map((r) => ({ id: r.id, sort_order: r.sort_order })),
  });
}

/* ==========================================================================
   SECURE IMAGE UPLOAD & MEDIA LIBRARY
   ========================================================================== */

function readImageDimensions(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const dims = { width: img.naturalWidth, height: img.naturalHeight };
      URL.revokeObjectURL(url);
      resolve(dims);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ width: null, height: null });
    };
    img.src = url;
  });
}

export function validateImageFile(file) {
  if (!file) throw new Error('No file selected.');
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!ALLOWED_IMAGE_MIME.includes(file.type) || !ALLOWED_IMAGE_EXT.includes(ext)) {
    throw new Error('Only JPG, PNG, and WebP images are allowed.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('File exceeds the 5 MB maximum upload limit.');
  }
}

export async function uploadValidatedImage(file, { bucket = 'media', folder = 'general', altText = '' } = {}) {
  if (!supabase) throw new Error('Supabase is not configured.');
  validateImageFile(file);
  await validateImageMagicBytes(file);

  const target = sanitizeStorageTarget(bucket, folder);
  const dims = await readImageDimensions(file);
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const safeBase = file.name
    .replace(/\.[^/.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .slice(0, 40);
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safeBase || 'image'}.${ext}`;
  const storagePath = `${target.folder}/${uniqueName}`;

  const { error: uploadErr } = await supabase.storage
    .from(target.bucket)
    .upload(storagePath, file, {
      contentType: file.type,
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadErr) throw new Error(uploadErr.message);

  const { data: urlData } = supabase.storage.from(target.bucket).getPublicUrl(storagePath);
  const publicUrl = urlData.publicUrl;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: assetRow } = await supabase
    .from('media_assets')
    .insert({
      file_name: file.name,
      storage_path: `${target.bucket}/${storagePath}`,
      public_url: publicUrl,
      folder: target.folder,
      mime_type: file.type,
      file_size: file.size,
      width: dims.width,
      height: dims.height,
      alt_text: altText || safeBase,
      uploaded_by: user?.id || null,
    })
    .select()
    .maybeSingle();

  await recordAuditLog({
    action: 'media.uploaded',
    entityType: 'media_asset',
    entityId: assetRow?.id || storagePath,
    newValue: { file_name: file.name, folder: target.folder, size: file.size, public_url: publicUrl },
  });

  return { publicUrl, asset: assetRow };
}

export async function fetchMediaAssets() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('media_assets')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data || [];
}

export async function deleteMediaAsset(asset) {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (asset.storage_path && asset.storage_path.includes('/')) {
    const [bucket, ...rest] = asset.storage_path.split('/');
    const objectPath = rest.join('/');
    if (bucket && objectPath) {
      await supabase.storage.from(bucket).remove([objectPath]);
    }
  }
  const { error } = await supabase.from('media_assets').delete().eq('id', asset.id);
  if (error) throw new Error(error.message);

  await recordAuditLog({
    action: 'media.deleted',
    entityType: 'media_asset',
    entityId: asset.id,
    previousValue: { file_name: asset.file_name, public_url: asset.public_url },
  });
}

/* ==========================================================================
   HOMEPAGE SECTIONS CMS & PAGES CMS
   ========================================================================== */

export async function fetchWebsiteSections() {
  const defaults = getDefaultHomepageSections();
  if (!supabase) return defaults;
  const { data, error } = await supabase
    .from('website_sections')
    .select('*')
    .order('sort_order', { ascending: true });
  if (error || !data || data.length === 0) return defaults;

  const byKey = new Map(data.map((r) => [r.section_key, r]));
  return defaults.map((def) => {
    const hit = byKey.get(def.sectionKey);
    if (!hit) return def;
    return {
      sectionKey: hit.section_key,
      title: hit.title,
      published: hit.published !== false,
      sortOrder: hit.sort_order,
      content: { ...def.content, ...(hit.content || {}) },
      updatedAt: hit.updated_at,
    };
  });
}

export async function saveWebsiteSection(section) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('website_sections').upsert(
    {
      section_key: section.sectionKey,
      title: section.title,
      content: section.content,
      published: section.published !== false,
      sort_order: section.sortOrder || 0,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'section_key' }
  );
  if (error) throw new Error(error.message);

  await recordAuditLog({
    action: 'section.updated',
    entityType: 'website_section',
    entityId: section.sectionKey,
    newValue: { title: section.title, published: section.published },
    notify: {
      type: 'cms_update',
      title: `Homepage Updated: ${section.title}`,
      message: `Changes to "${section.title}" were published to the live website.`,
    },
  });
}

export async function fetchWebsitePages({ publishedOnly = false } = {}) {
  if (!supabase) return [];
  let query = supabase
    .from('website_pages')
    .select('*')
    .is('archived_at', null)
    .order('updated_at', { ascending: false });
  if (publishedOnly) {
    query = query.eq('published', true);
  }
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data || [];
}

export async function fetchPublishedPageBySlug(slug) {
  if (!supabase || !slug) return null;
  const { data, error } = await supabase
    .from('website_pages')
    .select('*')
    .eq('slug', slug)
    .eq('published', true)
    .is('archived_at', null)
    .maybeSingle();
  if (error) return null;
  return data || null;
}

export async function saveWebsitePage(page) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const cleanSlug = page.slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!cleanSlug) throw new Error('Page slug is required.');

  const safeHeroImage = page.hero_image
    ? sanitizeSafeUrl(page.hero_image, { allowRelative: true })
    : '';
  if (page.hero_image && !safeHeroImage) {
    throw new Error('Hero cover image must be a valid http(s) or relative URL.');
  }

  const payload = {
    slug: cleanSlug,
    title: page.title.trim(),
    subtitle: (page.subtitle || '').trim(),
    body_content: page.body_content || '',
    hero_image: safeHeroImage,
    seo_title: (page.seo_title || page.title).trim(),
    seo_description: (page.seo_description || page.subtitle || '').trim(),
    published: Boolean(page.published),
    published_at: page.published ? page.published_at || new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };

  let res;
  if (page.id) {
    res = await supabase
      .from('website_pages')
      .update(payload)
      .eq('id', page.id)
      .select()
      .single();
  } else {
    res = await supabase.from('website_pages').insert(payload).select().single();
  }
  if (res.error) throw new Error(res.error.message);

  await recordAuditLog({
    action: page.id ? 'page.updated' : 'page.created',
    entityType: 'website_page',
    entityId: res.data.id,
    newValue: { slug: cleanSlug, title: payload.title, published: payload.published },
    notify: {
      type: 'cms_update',
      title: `Page ${payload.published ? 'Published' : 'Saved'}: ${payload.title}`,
      message: `Page "/p/${cleanSlug}" was updated.`,
    },
  });

  return res.data;
}

export async function archiveWebsitePage(page) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase
    .from('website_pages')
    .update({ archived_at: new Date().toISOString(), published: false })
    .eq('id', page.id);
  if (error) throw new Error(error.message);

  await recordAuditLog({
    action: 'page.archived',
    entityType: 'website_page',
    entityId: page.id,
    previousValue: { slug: page.slug, title: page.title },
  });
}

/* ==========================================================================
   SITE SETTINGS, NOTIFICATIONS, AUDIT LOGS & ADMIN ROLES
   ========================================================================== */

export async function fetchSiteSetting(key, fallback) {
  if (!supabase) return fallback;
  const { data, error } = await supabase
    .from('site_settings')
    .select('value')
    .eq('key', key)
    .maybeSingle();
  if (error || !data?.value) return fallback;
  return { ...fallback, ...data.value };
}

export async function saveSiteSetting(key, value, label = key) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const sanitizedValue =
    key === 'general_settings' && value && typeof value === 'object'
      ? {
          ...value,
          logoUrl: sanitizeSafeUrl(value.logoUrl, { allowRelative: true }),
          faviconUrl: sanitizeSafeUrl(value.faviconUrl, { allowRelative: true }),
          youtubeUrl: sanitizeSafeUrl(value.youtubeUrl, { allowRelative: false }),
          instagramUrl: sanitizeSafeUrl(value.instagramUrl, { allowRelative: false }),
          linkedinUrl: sanitizeSafeUrl(value.linkedinUrl, { allowRelative: false }),
        }
      : value;
  const { error } = await supabase.from('site_settings').upsert(
    {
      key,
      value: sanitizedValue,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' }
  );
  if (error) throw new Error(error.message);

  await recordAuditLog({
    action: 'settings.updated',
    entityType: 'site_settings',
    entityId: key,
    newValue: value,
    notify: {
      type: 'cms_update',
      title: `Settings Updated: ${label}`,
      message: `Website settings "${label}" were updated live.`,
    },
  });
}

export async function fetchNotifications() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('admin_notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(60);
  if (error) throw new Error(error.message);
  return data || [];
}

export async function markNotificationRead(id) {
  if (!supabase) return;
  await supabase.from('admin_notifications').update({ is_read: true }).eq('id', id);
}

export async function markAllNotificationsRead() {
  if (!supabase) return;
  await supabase.from('admin_notifications').update({ is_read: true }).eq('is_read', false);
}

export async function fetchAuditLogs() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(120);
  if (error) throw new Error(error.message);
  return data || [];
}

export async function fetchAdminUsers() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('admin_users')
    .select('email, full_name, role, is_active, created_at')
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  return data || [];
}

export async function upsertAdminUser({ email, fullName, role, isActive = true }) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const cleanEmail = email.trim().toLowerCase();
  const { error } = await supabase.from('admin_users').upsert(
    {
      email: cleanEmail,
      full_name: (fullName || '').trim(),
      role,
      is_active: isActive,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'email' }
  );
  if (error) throw new Error(error.message);

  await recordAuditLog({
    action: 'admin_role.updated',
    entityType: 'admin_users',
    entityId: cleanEmail,
    newValue: { email: cleanEmail, role, is_active: isActive },
  });
}

export async function removeAdminUser(email) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('admin_users').delete().ilike('email', email.trim());
  if (error) throw new Error(error.message);

  await recordAuditLog({
    action: 'admin_role.removed',
    entityType: 'admin_users',
    entityId: email.trim().toLowerCase(),
  });
}

/* ==========================================================================
   CSV EXPORTS
   ========================================================================== */

function downloadCsv(filename, headers, rows) {
  const csv = [
    headers.map(sanitizeCsvCell).join(','),
    ...rows.map((r) => r.map(sanitizeCsvCell).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportBookingsCsv(bookings) {
  downloadCsv(
    `ak-bookings-${new Date().toISOString().slice(0, 10)}.csv`,
    [
      'Booking ID',
      'Customer Name',
      'Email',
      'Phone',
      'Business Name',
      'Service / Event',
      'Booking Date',
      'Booking Time',
      'Party Size',
      'Amount (INR)',
      'Payment Status',
      'Booking Status',
      'Source',
      'Created At',
      'Notes',
    ],
    bookings.map((b) => [
      b.refCode,
      b.fullName,
      b.email,
      b.mobile,
      b.businessName,
      b.serviceBooked,
      b.bookingDate,
      b.bookingTime,
      b.partySize,
      b.amount,
      b.paymentStatus,
      b.status,
      b.source,
      new Date(b.createdAt).toLocaleString('en-IN'),
      b.notes,
    ])
  );
}

export function exportCustomersCsv(customers, bookingStatsMap) {
  downloadCsv(
    `ak-customers-${new Date().toISOString().slice(0, 10)}.csv`,
    [
      'Customer ID',
      'Full Name',
      'Email',
      'Phone',
      'Business Name',
      'Type',
      'Area',
      'Turnover',
      'Total Bookings',
      'Last Booking',
      'Status',
      'Registered',
      'Notes',
    ],
    customers.map((c) => {
      const stats = bookingStatsMap.get(c.id) || { count: 0, lastDate: '' };
      return [
        c.customerCode,
        c.fullName,
        c.email,
        c.phone,
        c.businessName,
        c.businessType,
        c.businessArea,
        c.monthlyTurnover,
        stats.count,
        stats.lastDate ? new Date(stats.lastDate).toLocaleDateString('en-IN') : '—',
        c.status,
        new Date(c.createdAt).toLocaleDateString('en-IN'),
        c.notes,
      ];
    })
  );
}
