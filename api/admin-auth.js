import crypto from 'node:crypto';

const COOKIE_NAME = 'ak_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest();
}

function constantTimeEquals(a, b) {
  return crypto.timingSafeEqual(sha256(a), sha256(b));
}

function getSigningKey(adminPassword) {
  const secret = process.env.ADMIN_SESSION_SECRET || `ak-session::${adminPassword}`;
  return crypto.createHash('sha256').update(secret).digest();
}

function signToken(expEpochSec, adminPassword) {
  const payload = Buffer.from(JSON.stringify({ exp: expEpochSec })).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningKey(adminPassword))
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token, adminPassword) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', getSigningKey(adminPassword))
    .update(payload)
    .digest('base64url');

  if (!constantTimeEquals(sig, expectedSig)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.exp !== 'number') return false;
    return parsed.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

function parseCookies(cookieHeader = '') {
  return cookieHeader.split(';').reduce((acc, pair) => {
    const idx = pair.indexOf('=');
    if (idx === -1) return acc;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (key) acc[key] = decodeURIComponent(val);
    return acc;
  }, {});
}

function buildCookieHeader(value, maxAgeSeconds, isHttps) {
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  Object.entries(extraHeaders).forEach(([k, v]) => res.setHeader(k, v));
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 10_000) raw = raw.slice(0, 10_000);
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

export default async function handler(req, res) {
  const adminPassword = process.env.ADMIN_PASSWORD || '';
  const proto = req.headers['x-forwarded-proto'] || '';
  const isHttps = proto === 'https' || process.env.VERCEL === '1';

  if (req.method === 'GET') {
    if (!adminPassword) {
      return sendJson(res, 200, { authenticated: false, configured: false });
    }
    const cookies = parseCookies(req.headers.cookie || '');
    const authenticated = verifyToken(cookies[COOKIE_NAME], adminPassword);
    return sendJson(res, 200, { authenticated, configured: true });
  }

  if (req.method === 'POST') {
    if (!adminPassword) {
      return sendJson(res, 503, {
        authenticated: false,
        configured: false,
        error:
          'ADMIN_PASSWORD is not configured on the server. Add ADMIN_PASSWORD in Vercel Project Settings → Environment Variables and redeploy.',
      });
    }

    const body = await readJsonBody(req);
    const submitted = typeof body.password === 'string' ? body.password : '';

    if (!submitted || !constantTimeEquals(submitted, adminPassword)) {
      return sendJson(res, 401, {
        authenticated: false,
        configured: true,
        error: 'Invalid admin password. Please try again.',
      });
    }

    const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
    const token = signToken(exp, adminPassword);

    return sendJson(
      res,
      200,
      { authenticated: true, configured: true },
      { 'Set-Cookie': buildCookieHeader(token, SESSION_TTL_SECONDS, isHttps) }
    );
  }

  if (req.method === 'DELETE') {
    return sendJson(
      res,
      200,
      { authenticated: false },
      { 'Set-Cookie': buildCookieHeader('', 0, isHttps) }
    );
  }

  res.setHeader('Allow', 'GET, POST, DELETE');
  return sendJson(res, 405, { error: 'Method not allowed' });
}

