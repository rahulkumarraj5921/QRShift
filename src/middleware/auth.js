const crypto = require('crypto');

const COOKIE_NAME = 'qrshift_session';

function getSessionSecret() {
  return process.env.SESSION_SECRET || process.env.ADMIN_PASSCODE || process.env.FIREBASE_API_KEY || 'qrshift-dev-secret-key';
}

function isFirebaseAuthEnabled() {
  return Boolean(
    process.env.FIREBASE_API_KEY &&
      process.env.FIREBASE_AUTH_DOMAIN &&
      process.env.FIREBASE_PROJECT_ID
  );
}

function isPasscodeAuthEnabled() {
  return !isFirebaseAuthEnabled() && Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
}

function getAuthMode() {
  if (isFirebaseAuthEnabled()) return 'firebase';
  if (isPasscodeAuthEnabled()) return 'passcode';
  return 'open';
}

function getPublicFirebaseConfig() {
  if (!isFirebaseAuthEnabled()) return null;
  return {
    apiKey: process.env.FIREBASE_API_KEY.trim(),
    authDomain: process.env.FIREBASE_AUTH_DOMAIN.trim(),
    projectId: process.env.FIREBASE_PROJECT_ID.trim(),
    appId: (process.env.FIREBASE_APP_ID || '').trim(),
  };
}

// Signed JSON session payload (supports multi-user uid/email/name)
function createSessionToken(user = { uid: 'admin', email: 'admin@local', name: 'Admin' }) {
  const data = Buffer.from(
    JSON.stringify({
      uid: user.uid,
      email: (user.email || '').toLowerCase(),
      name: user.name || '',
      iat: Date.now(),
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(data).digest('hex');
  return `${data}.${sig}`;
}

function parseAndVerifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  if (!/^[0-9a-f]+$/i.test(sig)) return null;
  const expected = crypto.createHmac('sha256', getSessionSecret()).update(data).digest('hex');
  const sigBuf = Buffer.from(sig, 'hex');
  const expBuf = Buffer.from(expected, 'hex');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    const ageMs = Date.now() - Number(parsed.iat || 0);
    if (ageMs < 0 || ageMs > 7 * 24 * 60 * 60 * 1000) return null;
    if (!parsed.uid) return null;
    return {
      uid: String(parsed.uid || ''),
      email: String(parsed.email || '').toLowerCase(),
      name: String(parsed.name || ''),
    };
  } catch {
    return null;
  }
}

// Short-lived signed token (15 min) proving a scanner unlocked a PIN-protected QR
function createPinUnlockToken(slug) {
  const data = Buffer.from(
    JSON.stringify({ s: String(slug || '').toLowerCase(), exp: Date.now() + 15 * 60 * 1000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(`pin:${data}`).digest('hex');
  return `${data}.${sig}`;
}

function verifyPinUnlockToken(token, slug) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [data, sig] = parts;
  if (!/^[0-9a-f]+$/i.test(sig)) return false;
  const expected = crypto.createHmac('sha256', getSessionSecret()).update(`pin:${data}`).digest('hex');
  const sigBuf = Buffer.from(sig, 'hex');
  const expBuf = Buffer.from(expected, 'hex');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    return parsed.s === String(slug || '').toLowerCase() && Date.now() <= Number(parsed.exp || 0);
  } catch {
    return false;
  }
}

// Verify Firebase ID Token directly via Google Identity Toolkit REST API (zero firebase-admin bundle!)
async function verifyFirebaseIdToken(idToken) {
  const apiKey = (process.env.FIREBASE_API_KEY || '').trim();
  if (!apiKey || !idToken || typeof idToken !== 'string') return null;

  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  if (!res.ok) return null;

  const json = await res.json().catch(() => ({}));
  const fbUser = Array.isArray(json.users) ? json.users[0] : null;
  if (!fbUser || !fbUser.localId || !fbUser.email || fbUser.disabled) return null;

  return {
    uid: fbUser.localId,
    email: String(fbUser.email).toLowerCase(),
    name: fbUser.displayName || fbUser.email.split('@')[0],
  };
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const cookies = {};
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      try {
        cookies[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        // Ignore malformed cookie values
      }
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
  return safeEqual(bearer || xKey, configuredKey);
}

function getAuthenticatedUser(req) {
  const mode = getAuthMode();
  if (mode === 'open') {
    return { uid: 'public', email: 'public@local', name: 'Guest', isApi: false };
  }
  if (verifyDeveloperApiKey(req)) {
    return { uid: 'api', email: (process.env.ADMIN_EMAIL || 'api@local').toLowerCase(), name: 'API', isApi: true };
  }
  const cookies = parseCookies(req);
  return parseAndVerifySessionToken(cookies[COOKIE_NAME]);
}

function requireAuth(req, res, next) {
  const user = getAuthenticatedUser(req);
  if (user) {
    req.user = user;
    return next();
  }
  return res.status(401).json({ error: 'Please sign in to continue.' });
}

function setSessionCookie(req, res, token) {
  const isSecure =
    process.env.NODE_ENV === 'production' ||
    String(req.headers['x-forwarded-proto'] || '').includes('https');
  const flags = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${7 * 24 * 60 * 60}`,
  ];
  if (isSecure) flags.push('Secure');
  res.setHeader('Set-Cookie', flags.join('; '));
}

function clearSessionCookie(req, res) {
  const isSecure =
    process.env.NODE_ENV === 'production' ||
    String(req.headers['x-forwarded-proto'] || '').includes('https');
  const flags = [`${COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (isSecure) flags.push('Secure');
  res.setHeader('Set-Cookie', flags.join('; '));
}

// Build MongoDB ownership filter so each logged-in email ONLY sees its own QR codes
function buildOwnerFilter(user) {
  const mode = getAuthMode();
  if (mode !== 'firebase' || !user || user.isApi) {
    return {};
  }
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  if (adminEmail && user.email === adminEmail) {
    return {
      $or: [
        { ownerEmail: user.email },
        { ownerUid: user.uid },
        { ownerEmail: { $in: ['', null] } },
      ],
    };
  }
  return {
    $or: [{ ownerEmail: user.email }, { ownerUid: user.uid }],
  };
}

module.exports = {
  getAuthMode,
  isFirebaseAuthEnabled,
  getPublicFirebaseConfig,
  createSessionToken,
  createPinUnlockToken,
  verifyPinUnlockToken,
  verifyFirebaseIdToken,
  verifyAdminPasscode,
  verifyDeveloperApiKey,
  getAuthenticatedUser,
  requireAuth,
  setSessionCookie,
  clearSessionCookie,
  buildOwnerFilter,
};
