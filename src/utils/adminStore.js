import { siteContent } from '../config/siteContent';

const STORAGE_KEYS = {
  bookings: 'ak_admin_bookings_v1',
  banners: 'ak_admin_banners_v1',
  heroMeta: 'ak_admin_hero_meta_v1',
  liveEvent: 'ak_admin_live_event_v1',
  passcode: 'ak_admin_passcode_v1',
  session: 'ak_admin_session_v1',
};

const STORE_EVENT = 'ak-admin-store-updated';

export const LEAD_STATUSES = ['New', 'Contacted', 'Qualified', 'Booked', 'Closed'];

function safeParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function notifyStoreUpdate() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(STORE_EVENT));
  }
}

export function subscribeAdminStore(listener) {
  if (typeof window === 'undefined') return () => {};
  const onUpdate = () => listener();
  window.addEventListener(STORE_EVENT, onUpdate);
  window.addEventListener('storage', onUpdate);
  return () => {
    window.removeEventListener(STORE_EVENT, onUpdate);
    window.removeEventListener('storage', onUpdate);
  };
}

/* ==========================================================================
   ADMIN AUTH (Passcode Gate)
   ========================================================================== */

export function getAdminPasscode() {
  if (typeof window === 'undefined') {
    return import.meta.env.VITE_ADMIN_PASSCODE || 'AK2027';
  }
  return (
    window.localStorage.getItem(STORAGE_KEYS.passcode) ||
    import.meta.env.VITE_ADMIN_PASSCODE ||
    'AK2027'
  );
}

export function setAdminPasscode(nextCode) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEYS.passcode, nextCode.trim());
}

export function isAdminAuthenticated() {
  if (typeof window === 'undefined') return false;
  return window.sessionStorage.getItem(STORAGE_KEYS.session) === 'authenticated';
}

export function authenticateAdmin(code) {
  if (code.trim() === getAdminPasscode()) {
    window.sessionStorage.setItem(STORAGE_KEYS.session, 'authenticated');
    return true;
  }
  return false;
}

export function signOutAdmin() {
  if (typeof window === 'undefined') return;
  window.sessionStorage.removeItem(STORAGE_KEYS.session);
}

/* ==========================================================================
   BOOKINGS / LEADS CRM
   ========================================================================== */

export function getBookings() {
  if (typeof window === 'undefined') return [];
  const list = safeParse(window.localStorage.getItem(STORAGE_KEYS.bookings), []);
  return Array.isArray(list) ? list : [];
}

function saveBookings(list) {
  window.localStorage.setItem(STORAGE_KEYS.bookings, JSON.stringify(list));
  notifyStoreUpdate();
}

export function addBooking(payload) {
  const existing = getBookings();
  const serial = 1001 + existing.length;
  const entry = {
    id: `AK-${new Date().getFullYear()}-${serial}`,
    fullName: (payload.fullName || '').trim(),
    mobile: (payload.mobile || '').trim(),
    email: (payload.email || '').trim(),
    businessName: (payload.businessName || '').trim(),
    businessType: payload.businessType || 'Not specified',
    businessArea: payload.businessArea || 'Not specified',
    monthlyTurnover: payload.monthlyTurnover || 'Not specified',
    source: payload.source || 'Book a Call',
    status: payload.status || 'New',
    notes: payload.notes || '',
    createdAt: new Date().toISOString(),
  };
  saveBookings([entry, ...existing]);
  return entry;
}

export function updateBooking(id, patch) {
  const updated = getBookings().map((b) => (b.id === id ? { ...b, ...patch } : b));
  saveBookings(updated);
  return updated;
}

export function deleteBooking(id) {
  const filtered = getBookings().filter((b) => b.id !== id);
  saveBookings(filtered);
  return filtered;
}

export function exportBookingsCsv(bookings) {
  const headers = [
    'Lead ID',
    'Date & Time',
    'Status',
    'Full Name',
    'Mobile Number',
    'Email',
    'Business Name',
    'Type of Business',
    'Business Area',
    'Monthly Turnover',
    'Enquiry Source',
    'Notes',
  ];

  const escapeCell = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = bookings.map((b) => [
    b.id,
    new Date(b.createdAt).toLocaleString('en-IN'),
    b.status,
    b.fullName,
    b.mobile,
    b.email,
    b.businessName,
    b.businessType,
    b.businessArea,
    b.monthlyTurnover,
    b.source,
    b.notes,
  ]);

  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ak-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/* ==========================================================================
   HERO BANNERS STUDIO
   ========================================================================== */

export function getDefaultBanners() {
  return siteContent.hero.featureCards.map((card) => ({
    ...card,
    active: true,
    externalUrl: '',
  }));
}

export function getBanners() {
  if (typeof window === 'undefined') return getDefaultBanners();
  const stored = safeParse(window.localStorage.getItem(STORAGE_KEYS.banners), null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  return getDefaultBanners();
}

export function saveBanners(banners) {
  window.localStorage.setItem(STORAGE_KEYS.banners, JSON.stringify(banners));
  notifyStoreUpdate();
}

export function resetBannersToDefault() {
  window.localStorage.removeItem(STORAGE_KEYS.banners);
  notifyStoreUpdate();
  return getDefaultBanners();
}

/**
 * Resize & compress uploaded banner images cleanly to JPEG data URL
 * so multiple high-res banners fit comfortably inside localStorage.
 */
export function compressBannerFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxW = 1600;
        const maxH = 960;
        let { width, height } = img;
        if (width > maxW || height > maxH) {
          const ratio = Math.min(maxW / width, maxH / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/* ==========================================================================
   HERO HEADLINE & LIVE EVENT SETTINGS
   ========================================================================== */

export function getHeroMeta() {
  const defaults = {
    headlineLine1: siteContent.hero.headlineLine1,
    headlineLine2: siteContent.hero.headlineLine2,
    tagline: siteContent.hero.tagline,
    primaryCta: siteContent.hero.primaryCta,
  };
  if (typeof window === 'undefined') return defaults;
  const stored = safeParse(window.localStorage.getItem(STORAGE_KEYS.heroMeta), null);
  return stored ? { ...defaults, ...stored } : defaults;
}

export function saveHeroMeta(meta) {
  window.localStorage.setItem(STORAGE_KEYS.heroMeta, JSON.stringify(meta));
  notifyStoreUpdate();
}

export function getLiveEventSettings() {
  const defaults = { ...siteContent.liveEvent };
  if (typeof window === 'undefined') return defaults;
  const stored = safeParse(window.localStorage.getItem(STORAGE_KEYS.liveEvent), null);
  return stored ? { ...defaults, ...stored } : defaults;
}

export function saveLiveEventSettings(nextEvent) {
  window.localStorage.setItem(STORAGE_KEYS.liveEvent, JSON.stringify(nextEvent));
  notifyStoreUpdate();
}

