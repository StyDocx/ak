/**
 * Frontend Security Utilities
 * - HTML escaping for non-React sinks (e.g. print slips)
 * - Strict URL scheme allowlist (blocks javascript:, data:, vbscript:, //protocol-relative)
 * - CSV formula injection neutralization
 * - Binary magic-byte inspection for image uploads
 */

const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

export function sanitizeSafeUrl(raw, { allowRelative = true } = {}) {
  const val = String(raw || '').trim();
  if (!val) return '';

  // Reject control characters / whitespace obfuscation (e.g. "java\tscript:")
  if (/[\u0000-\u001F\u007F]/.test(val)) return '';

  // Allow safe internal paths like "/images/..." or "/p/slug", but block protocol-relative "//evil.com"
  if (allowRelative && val.startsWith('/') && !val.startsWith('//')) {
    return val;
  }

  try {
    const parsed = new URL(val);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return '';
  }

  return '';
}

export function sanitizeCsvCell(value) {
  let str = String(value ?? '');
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')
    ? `"${str.replace(/"/g, '""')}"`
    : str;
}

export const ALLOWED_STORAGE_BUCKETS = ['banners', 'media'];
export const ALLOWED_STORAGE_FOLDERS = [
  'banners',
  'desktop',
  'mobile',
  'homepage',
  'pages',
  'events',
  'general',
];

export function sanitizeStorageTarget(bucket = 'media', folder = 'general') {
  const safeBucket = ALLOWED_STORAGE_BUCKETS.includes(bucket) ? bucket : 'media';
  const safeFolder = ALLOWED_STORAGE_FOLDERS.includes(folder) ? folder : 'general';
  return { bucket: safeBucket, folder: safeFolder };
}

export function sanitizeYouTubeId(id) {
  const val = String(id || '').trim();
  return /^[a-zA-Z0-9_-]{11}$/.test(val) ? val : '';
}

/**
 * Inspects actual file magic bytes so renamed scripts/HTML/executables
 * cannot bypass extension + MIME checks.
 */
export async function validateImageMagicBytes(file) {
  if (!file || typeof file.slice !== 'function') {
    throw new Error('Invalid image file.');
  }
  const buf = await file.slice(0, 12).arrayBuffer();
  const b = new Uint8Array(buf);

  const isJpeg = b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const isPng =
    b.length >= 8 &&
    b[0] === 0x89 &&
    b[1] === 0x50 &&
    b[2] === 0x4e &&
    b[3] === 0x47 &&
    b[4] === 0x0d &&
    b[5] === 0x0a &&
    b[6] === 0x1a &&
    b[7] === 0x0a;
  const isWebp =
    b.length >= 12 &&
    b[0] === 0x52 &&
    b[1] === 0x49 &&
    b[2] === 0x46 &&
    b[3] === 0x46 &&
    b[8] === 0x57 &&
    b[9] === 0x45 &&
    b[10] === 0x42 &&
    b[11] === 0x50;

  if (!isJpeg && !isPng && !isWebp) {
    throw new Error(
      'File signature does not match a valid JPG, PNG, or WebP image. Upload blocked.'
    );
  }
}
