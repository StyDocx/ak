import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  escapeHtml,
  sanitizeCsvCell,
  sanitizeSafeUrl,
  sanitizeStorageTarget,
  sanitizeYouTubeId,
  validateImageMagicBytes,
} from '../src/admin/security.js';
import { canPerform, isValidTransition } from '../src/admin/permissions.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('XSS protection: escapeHtml neutralizes HTML and script payloads', () => {
  const payload = `<img src=x onerror="alert('xss')">&`;
  const escaped = escapeHtml(payload);
  assert.equal(escaped.includes('<'), false);
  assert.equal(escaped.includes('>'), false);
  assert.equal(escaped, '&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt;&amp;');
});

test('URL sanitization: blocks javascript:, data:, vbscript:, control chars, and //open-redirects', () => {
  assert.equal(sanitizeSafeUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeSafeUrl('  JaVaScRiPt:alert(1)'), '');
  assert.equal(sanitizeSafeUrl('java\tscript:alert(1)'), '');
  assert.equal(sanitizeSafeUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeSafeUrl('vbscript:msgbox(1)'), '');
  assert.equal(sanitizeSafeUrl('//evil.example.com/phish'), '');
  assert.equal(sanitizeSafeUrl('https://ak-gamma-gilt.vercel.app/admin'), 'https://ak-gamma-gilt.vercel.app/admin');
  assert.equal(sanitizeSafeUrl('/p/franchise-blueprint', { allowRelative: true }), '/p/franchise-blueprint');
  assert.equal(sanitizeSafeUrl('/p/franchise-blueprint', { allowRelative: false }), '');
});

test('CSV formula injection: neutralizes =, +, -, @, and tab-prefixed cells', () => {
  assert.equal(sanitizeCsvCell('=CMD|\' /C calc\'!A0'), `"'=CMD|' /C calc'!A0"`.replace(/"/g, '') ? `'=CMD|' /C calc'!A0` : '');
  assert.ok(sanitizeCsvCell('=1+1').startsWith("'="));
  assert.ok(sanitizeCsvCell('+1+1').startsWith("'+"));
  assert.ok(sanitizeCsvCell('-2+3').startsWith("'-"));
  assert.ok(sanitizeCsvCell('@SUM(A1:A2)').startsWith("'@"));
  assert.ok(sanitizeCsvCell('\t=1').startsWith("'\t"));
  assert.equal(sanitizeCsvCell('Ajith Kumar'), 'Ajith Kumar');
});

test('Storage path traversal: strictly allowlists buckets and folders', () => {
  assert.deepEqual(sanitizeStorageTarget('banners', 'desktop'), { bucket: 'banners', folder: 'desktop' });
  assert.deepEqual(sanitizeStorageTarget('../secrets', '../../etc/passwd'), {
    bucket: 'media',
    folder: 'general',
  });
});

test('YouTube embed ID validation: allows 11-char IDs and rejects URL/query injection', () => {
  assert.equal(sanitizeYouTubeId('Kwr22dscBwY'), 'Kwr22dscBwY');
  assert.equal(sanitizeYouTubeId('Kwr22dscBwY?evil=1'), '');
  assert.equal(sanitizeYouTubeId('../../etc/passwd'), '');
});

test('File upload magic-byte guard: accepts valid JPEG/PNG/WebP and rejects spoofed scripts', async () => {
  const makeFakeFile = (bytes) => ({
    slice: (start, end) => ({
      arrayBuffer: async () => new Uint8Array(bytes.slice(start, end)).buffer,
    }),
  });

  await assert.doesNotReject(() => validateImageMagicBytes(makeFakeFile([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])));
  await assert.doesNotReject(() =>
    validateImageMagicBytes(makeFakeFile([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]))
  );
  await assert.doesNotReject(() =>
    validateImageMagicBytes(makeFakeFile([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]))
  );

  // Spoofed HTML/script pretending to be a JPG
  const htmlBytes = Array.from(Buffer.from('<html><script>alert(1)</script></html>'));
  await assert.rejects(() => validateImageMagicBytes(makeFakeFile(htmlBytes)));
});

test('RBAC matrix: enforces strict least-privilege separation across all 4 roles', () => {
  assert.equal(canPerform(null, 'bookings.read'), false);
  assert.equal(canPerform('unknown', 'cms.read'), false);

  // Viewer is strictly read-only
  assert.equal(canPerform('viewer', 'bookings.read'), true);
  assert.equal(canPerform('viewer', 'bookings.write'), false);
  assert.equal(canPerform('viewer', 'cms.write'), false);
  assert.equal(canPerform('viewer', 'settings.write'), false);
  assert.equal(canPerform('viewer', 'roles.manage'), false);

  // Editor can edit CMS/banners/pages/media, but cannot read/modify bookings, customers, settings, or roles
  assert.equal(canPerform('editor', 'banners.write'), true);
  assert.equal(canPerform('editor', 'pages.write'), true);
  assert.equal(canPerform('editor', 'bookings.read'), false);
  assert.equal(canPerform('editor', 'customers.read'), false);
  assert.equal(canPerform('editor', 'settings.write'), false);
  assert.equal(canPerform('editor', 'roles.manage'), false);

  // Admin manages bookings/customers/settings, but cannot escalate roles
  assert.equal(canPerform('admin', 'bookings.write'), true);
  assert.equal(canPerform('admin', 'settings.write'), true);
  assert.equal(canPerform('admin', 'roles.manage'), false);

  // Super Admin has full access
  assert.equal(canPerform('super_admin', 'roles.manage'), true);
});

test('Booking workflow transitions: prevents invalid or finalized state changes', () => {
  assert.equal(isValidTransition('Pending', 'Confirmed'), true);
  assert.equal(isValidTransition('Pending', 'Pending'), false);
  assert.equal(isValidTransition('Completed', 'Pending'), false);
  assert.equal(isValidTransition('Completed', 'Cancelled'), false);
});

test('Deployment security headers: vercel.json enforces CSP, HSTS, XFO, XCTO, and admin no-store', () => {
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  const globalHeaders = Object.fromEntries(cfg.headers[0].headers.map((h) => [h.key, h.value]));
  const adminHeaders = Object.fromEntries(cfg.headers[1].headers.map((h) => [h.key, h.value]));

  assert.ok(globalHeaders['Content-Security-Policy'].includes("frame-ancestors 'none'"));
  assert.ok(globalHeaders['Content-Security-Policy'].includes("object-src 'none'"));
  assert.equal(globalHeaders['X-Frame-Options'], 'DENY');
  assert.equal(globalHeaders['X-Content-Type-Options'], 'nosniff');
  assert.ok(globalHeaders['Strict-Transport-Security'].includes('max-age=31536000'));
  assert.ok(adminHeaders['Cache-Control'].includes('no-store'));
  assert.ok(adminHeaders['X-Robots-Tag'].includes('noindex'));
});

test('Supabase schema: RLS enabled on all 12 tables, immutable audit_logs, and no editor settings write', () => {
  const schema = fs.readFileSync(path.join(ROOT, 'supabase/schema.sql'), 'utf8');
  const tables = [
    'admin_roles',
    'admin_users',
    'customers',
    'bookings',
    'booking_status_history',
    'hero_banners',
    'website_sections',
    'website_pages',
    'media_assets',
    'site_settings',
    'admin_notifications',
    'audit_logs',
  ];
  for (const t of tables) {
    assert.ok(
      schema.includes(`alter table public.${t} enable row level security;`),
      `RLS must be enabled on ${t}`
    );
  }
  assert.equal(schema.includes('for update\n  on public.audit_logs'), false);
  assert.equal(schema.includes('for delete\n  on public.audit_logs'), false);
  assert.ok(schema.includes('grant select, insert on public.audit_logs to authenticated;'));
  assert.ok(schema.includes('revoke select on public.media_assets from anon;'));
  assert.ok(schema.includes('log_unauthorized_admin_attempt'));
});

test('Source code hygiene: zero service_role keys, client_secret strings, or dangerouslySetInnerHTML in src/', () => {
  const walk = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? walk(full) : [full];
    });

  const srcFiles = walk(path.join(ROOT, 'src'));
  for (const file of srcFiles) {
    const text = fs.readFileSync(file, 'utf8');
    assert.equal(/service_role|SUPABASE_SERVICE|client_secret|dangerouslySetInnerHTML/.test(text), false, `Forbidden pattern in ${file}`);
  }
});
