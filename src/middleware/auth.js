const crypto = require('crypto');

const COOKIE_NAME = 'qrshift_session';

function getSessionSecret() {
  return process.env.SESSION_SECRET || process.env.ADMIN_PASSCODE || 'qrshift-dev-secret-key';
}

function isAuthEnabled() {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
}

function createSessionToken() {
  const payload = `${Date.now()}.${crypto.randomBytes(12).toString('hex')}`;
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [ts, nonce, sig] = parts;
  const payload = `${ts}.${nonce}`;
  const expected = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('hex');
  const sigBuf = Buffer.from(sig, 'hex');
  const expBuf = Buffer.from(expected, 'hex');
  if (sigBuf.length !== expBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return false;

  const ageMs = Date.now() - Number(ts);
  return ageMs >= 0 && ageMs < 7 * 24 * 60 * 60 * 1000;
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const cookies = {};
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      cookies[k] = v;
    }
  });
  return cookies;
}

function safeEqual(aStr, bStr) {
  const a = Buffer.from(String(aStr || ''));
  const b = Buffer.from(String(bStr || ''));
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
}

function verifyAdminPasscode(input) {
  const expected = process.env.ADMIN_PASSCODE || '';
  if (!expected) return true;
  return safeEqual(input, expected);
}

function verifyDeveloperApiKey(req) {
  const configuredKey = (process.env.API_KEY || '').trim();
  if (!configuredKey) return false;
  const authHeader = String(req.headers.authorization || '');
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const xKey = String(req.headers['x-api-key'] || '').trim();
  const candidate = bearer || xKey;
  if (!candidate) return false;
  return safeEqual(candidate, configuredKey);
}

function isRequestAuthenticated(req) {
  if (!isAuthEnabled()) return true;
  if (verifyDeveloperApiKey(req)) return true;
  const cookies = parseCookies(req);
  return verifySessionToken(cookies[COOKIE_NAME]);
}

function requireAdmin(req, res, next) {
  if (isRequestAuthenticated(req)) return next();
  return res.status(401).json({ error: 'Admin authentication or valid API key required.' });
}

function setSessionCookie(res, token) {
  const isProd = process.env.NODE_ENV === 'production';
  const flags = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${7 * 24 * 60 * 60}`,
  ];
  if (isProd) flags.push('Secure');
  res.setHeader('Set-Cookie', flags.join('; '));
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

module.exports = {
  isAuthEnabled,
  createSessionToken,
  verifyAdminPasscode,
  isRequestAuthenticated,
  requireAdmin,
  setSessionCookie,
  clearSessionCookie,
};
