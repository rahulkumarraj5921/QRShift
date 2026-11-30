const crypto = require('crypto');

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
const SLUG_RE = /^[a-z0-9][a-z0-9-_]{1,46}[a-z0-9]$/;

function isValidHttpUrl(raw) {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function sanitizeSlug(input) {
  if (!input || typeof input !== 'string') return '';
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function isValidSlug(slug) {
  return SLUG_RE.test(slug);
}

function generateRandomSlug(length = 7) {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

function sanitizeColor(color, fallback) {
  return typeof color === 'string' && HEX_COLOR_RE.test(color.trim())
    ? color.trim().toUpperCase()
    : fallback;
}

function hashPin(pin) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(pin), salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPin(pin, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derived = crypto.scryptSync(String(pin), salt, 32);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function parseUserAgent(ua = '') {
  const s = String(ua);
  let device = 'Desktop';
  if (/ipad|tablet|playbook|silk/i.test(s)) {
    device = 'Tablet';
  } else if (/mobile|iphone|ipod|android.*mobile|windows phone|blackberry/i.test(s)) {
    device = 'Mobile';
  } else if (!s) {
    device = 'Other';
  }

  let os = 'Other';
  if (/iphone|ipad|ipod/i.test(s)) os = 'iOS';
  else if (/android/i.test(s)) os = 'Android';
  else if (/windows/i.test(s)) os = 'Windows';
  else if (/mac os x|macintosh/i.test(s)) os = 'macOS';
  else if (/linux/i.test(s)) os = 'Linux';

  let browser = 'Other';
  if (/edg\//i.test(s)) browser = 'Edge';
  else if (/chrome|crios/i.test(s) && !/edg\//i.test(s)) browser = 'Chrome';
  else if (/safari/i.test(s) && !/chrome|crios/i.test(s)) browser = 'Safari';
  else if (/firefox|fxios/i.test(s)) browser = 'Firefox';

  return { device, os, browser };
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getBaseUrl(req) {
  if (process.env.BASE_URL) {
    return process.env.BASE_URL.replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
  const host = req.headers['x-forwarded-host'] || req.get('host');
  return `${proto}://${host}`;
}

module.exports = {
  isValidHttpUrl,
  sanitizeSlug,
  isValidSlug,
  generateRandomSlug,
  sanitizeColor,
  hashPin,
  verifyPin,
  parseUserAgent,
  escapeHtml,
  getBaseUrl,
};
