const crypto = require('crypto');

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
const SLUG_RE = /^[a-z0-9][a-z0-9-_]{1,46}[a-z0-9]$/;
const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'tel:', 'mailto:', 'upi:']);
const BOT_UA_RE = /bot|crawl|spider|slurp|mediapartners|facebookexternalhit|curl|wget|python-requests|go-http-client|headless|puppeteer|playwright|scrapy|ahrefs|semrush/i;

function isValidHttpUrl(raw) {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

// SSRF protection for outbound webhooks (blocks localhost, private LAN & cloud metadata IPs)
function isSafePublicWebhookUrl(raw) {
  if (!isValidHttpUrl(raw)) return false;
  try {
    const parsed = new URL(raw.trim());
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (
      host === 'localhost' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.endsWith('.localhost')
    ) {
      return false;
    }
    if (
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      /^(fc|fd|fe80):/i.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function isValidTargetUrl(raw) {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw.trim());
    return ALLOWED_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

function escapeRegex(str = '') {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeCustomCss(raw = '') {
  return String(raw || '')
    .slice(0, 1500)
    .replace(/<\/?style/gi, '')
    .replace(/<\/?script/gi, '')
    .replace(/@import\b[^;\n]*;?/gi, '')
    .replace(/expression\s*\(/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/vbscript\s*:/gi, '')
    .replace(/behavior\s*:/gi, '')
    .replace(/-moz-binding\s*:/gi, '')
    .replace(/url\s*\(\s*['"]?\s*data:/gi, 'url(blocked:');
}

function isBotUserAgent(ua = '') {
  const s = String(ua || '').trim();
  if (!s) return true;
  return BOT_UA_RE.test(s);
}

function extractPrimaryLanguage(req) {
  const header = String(req.headers['accept-language'] || '').trim().toLowerCase();
  if (!header) return '';
  const primary = header.split(',')[0].split(';')[0].trim();
  return primary.split('-')[0].slice(0, 5);
}

function appendUtmParams(rawUrl, utm) {
  if (!utm || (!utm.source && !utm.medium && !utm.campaign)) return rawUrl;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return rawUrl;
    if (utm.source && !parsed.searchParams.has('utm_source')) parsed.searchParams.set('utm_source', utm.source);
    if (utm.medium && !parsed.searchParams.has('utm_medium')) parsed.searchParams.set('utm_medium', utm.medium);
    if (utm.campaign && !parsed.searchParams.has('utm_campaign')) parsed.searchParams.set('utm_campaign', utm.campaign);
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function extractClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  let ip = '';
  if (typeof forwarded === 'string' && forwarded.trim()) {
    ip = forwarded.split(',')[0].trim();
  } else if (req.headers['x-real-ip']) {
    ip = String(req.headers['x-real-ip']).trim();
  } else if (req.socket && req.socket.remoteAddress) {
    ip = String(req.socket.remoteAddress).trim();
  }
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  return ip || 'Unknown';
}

function anonymizeIp(ip = '') {
  const raw = String(ip || '').trim();
  if (!raw || raw === 'Unknown') return 'Anonymous';
  if (raw.includes('.')) {
    const parts = raw.split('.');
    if (parts.length === 4) return `${parts[0]}.${parts[1]}.${parts[2]}.xxx`;
  }
  if (raw.includes(':')) {
    const parts = raw.split(':');
    return `${parts.slice(0, 3).join(':')}::xxxx`;
  }
  return 'Anonymous';
}

function hashIpForUnique(ip = '', scopeId = '') {
  const secret = process.env.SESSION_SECRET || process.env.FIREBASE_API_KEY || 'qrshift-privacy-salt';
  return crypto.createHmac('sha256', secret).update(`${scopeId}:${ip}`).digest('hex').slice(0, 24);
}

function extractGeoInfo(req) {
  const rawCity = req.headers['x-vercel-ip-city'] || '';
  const country = String(req.headers['x-vercel-ip-country'] || '').trim();
  let city = '';
  if (rawCity) {
    try {
      city = decodeURIComponent(String(rawCity)).trim();
    } catch {
      city = String(rawCity).trim();
    }
  }
  return { city, country };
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
  for (let i = 0; i < length; i++) out += alphabet[bytes[i] % alphabet.length];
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
  if (/ipad|tablet|playbook|silk/i.test(s)) device = 'Tablet';
  else if (/mobile|iphone|ipod|android.*mobile|windows phone|blackberry/i.test(s)) device = 'Mobile';
  else if (!s) device = 'Other';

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

function escapeCsvCell(val = '') {
  const str = String(val ?? '');
  // Prevent CSV formula injection (=, +, -, @) when opened in Excel
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

function buildWifiPayload(wifi = {}) {
  const esc = (s = '') => String(s).replace(/([\\;,:"])/g, '\\$1');
  const enc = wifi.encryption || 'WPA';
  const ssid = esc(wifi.ssid || '');
  const pass = enc === 'nopass' ? '' : esc(wifi.password || '');
  return `WIFI:T:${enc};S:${ssid};P:${pass};;`;
}

function getBaseUrl(req) {
  if (process.env.BASE_URL) return process.env.BASE_URL.replace(/\/+$/, '');
  const proto = (req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
  const host = req.headers['x-forwarded-host'] || req.get('host');
  return `${proto}://${host}`;
}

module.exports = {
  isValidHttpUrl,
  isSafePublicWebhookUrl,
  isValidTargetUrl,
  escapeRegex,
  sanitizeCustomCss,
  isBotUserAgent,
  extractPrimaryLanguage,
  appendUtmParams,
  extractClientIp,
  anonymizeIp,
  hashIpForUnique,
  extractGeoInfo,
  sanitizeSlug,
  isValidSlug,
  generateRandomSlug,
  sanitizeColor,
  hashPin,
  verifyPin,
  parseUserAgent,
  escapeHtml,
  escapeCsvCell,
  buildWifiPayload,
  getBaseUrl,
};
