const express = require('express');
const mongoose = require('mongoose');
const QrCode = require('../models/QrCode');
const { connectDB } = require('../config/db');
const {
  getAuthMode,
  getPublicFirebaseConfig,
  createSessionToken,
  verifyFirebaseIdToken,
  verifyAdminPasscode,
  getAuthenticatedUser,
  requireAuth,
  setSessionCookie,
  clearSessionCookie,
  buildOwnerFilter,
} = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/rateLimit');
const {
  isValidHttpUrl,
  isSafePublicWebhookUrl,
  isValidTargetUrl,
  escapeRegex,
  sanitizeCustomCss,
  sanitizeSlug,
  isValidSlug,
  generateRandomSlug,
  sanitizeColor,
  hashPin,
  escapeCsvCell,
  buildWifiPayload,
  getBaseUrl,
} = require('../utils/security');
const { renderStyledQrSvg } = require('../utils/qrRenderer');

const router = express.Router();

const authLimiter = createRateLimiter({ windowMs: 15 * 60_000, max: 30, message: 'Too many login attempts. Try again later.' });
const writeLimiter = createRateLimiter({ windowMs: 60_000, max: 60 });
const previewLimiter = createRateLimiter({ windowMs: 60_000, max: 45, message: 'Preview rate limit reached. Slow down slightly.' });

const VALID_DOTS = new Set(['square', 'rounded', 'dots', 'fluid', 'bars', 'diamond', 'star', 'classy']);
const VALID_EYES = new Set(['square', 'rounded', 'circle', 'leaf', 'cushion', 'dot-in-square']);
const VALID_FRAMES = new Set(['clean', 'banner', 'dark', 'minimal']);
const VALID_GRADS = new Set(['diagonal', 'horizontal', 'vertical', 'radial']);
const VALID_ZONES = new Set(['compact', 'normal', 'wide']);
const VALID_LOGO_SHAPES = new Set(['rounded', 'circle']);
const VALID_LOGO_SIZES = new Set(['small', 'medium', 'large']);
const VALID_CATEGORIES = new Set(['General', 'Business', 'Event', 'Education', 'Social', 'Menu', 'App', 'Payment', 'WiFi', 'Form']);

function sanitizeLogoImage(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) return '';
  if (trimmed.length > 85_000) return '';
  return trimmed;
}

function sanitizeStyle(input = {}, existing = {}) {
  const fg = sanitizeColor(input.fgColor, existing.fgColor || '#141413');
  return {
    fgColor: fg,
    fgColor2: sanitizeColor(input.fgColor2, existing.fgColor2 || '#0D9488'),
    gradientEnabled: input.gradientEnabled !== undefined ? Boolean(input.gradientEnabled) : Boolean(existing.gradientEnabled),
    gradientDirection: VALID_GRADS.has(input.gradientDirection) ? input.gradientDirection : existing.gradientDirection || 'diagonal',
    bgColor: sanitizeColor(input.bgColor, existing.bgColor || '#FFFFFF'),
    eyeColor: sanitizeColor(input.eyeColor, existing.eyeColor || fg),
    dotStyle: VALID_DOTS.has(input.dotStyle) ? input.dotStyle : existing.dotStyle || 'rounded',
    eyeStyle: VALID_EYES.has(input.eyeStyle) ? input.eyeStyle : existing.eyeStyle || 'rounded',
    frameStyle: VALID_FRAMES.has(input.frameStyle) ? input.frameStyle : existing.frameStyle || 'clean',
    quietZone: VALID_ZONES.has(input.quietZone) ? input.quietZone : existing.quietZone || 'normal',
    accentColor: sanitizeColor(input.accentColor, existing.accentColor || '#0D9488'),
    ctaText: String(input.ctaText ?? existing.ctaText ?? 'SCAN ME').trim().slice(0, 28) || 'SCAN ME',
    logoText: String(input.logoText ?? existing.logoText ?? '').trim().slice(0, 6),
    logoImage: input.logoImage !== undefined ? sanitizeLogoImage(input.logoImage) : existing.logoImage || '',
    logoShape: VALID_LOGO_SHAPES.has(input.logoShape) ? input.logoShape : existing.logoShape || 'rounded',
    logoSize: VALID_LOGO_SIZES.has(input.logoSize) ? input.logoSize : existing.logoSize || 'medium',
  };
}

function sanitizeTags(raw) {
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : String(raw).split(',');
  return [...new Set(arr.map((t) => String(t).trim().replace(/^#/, '').slice(0, 24)).filter(Boolean))].slice(0, 8);
}

function sanitizeBioLinks(rawLinks) {
  if (!Array.isArray(rawLinks)) return [];
  const cleaned = [];
  for (const item of rawLinks.slice(0, 6)) {
    const label = String(item?.label || '').trim().slice(0, 50);
    const url = String(item?.url || '').trim();
    if (label && isValidTargetUrl(url)) cleaned.push({ label, url });
  }
  return cleaned;
}

function sanitizeCountryRules(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const r of raw.slice(0, 8)) {
    const code = String(r?.countryCode || '').trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);
    const url = String(r?.url || '').trim();
    if (code.length === 2 && isValidHttpUrl(url)) out.push({ countryCode: code, url });
  }
  return out;
}

function sanitizeLanguageRules(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const r of raw.slice(0, 8)) {
    const code = String(r?.langCode || '').trim().toLowerCase().replace(/[^a-z]/g, '').slice(0, 5);
    const url = String(r?.url || '').trim();
    if (code.length >= 2 && isValidHttpUrl(url)) out.push({ langCode: code, url });
  }
  return out;
}

function sanitizeVcard(raw = {}) {
  return {
    fullName: String(raw.fullName || '').trim().slice(0, 80),
    role: String(raw.role || '').trim().slice(0, 80),
    company: String(raw.company || '').trim().slice(0, 80),
    phone: String(raw.phone || '').trim().slice(0, 30),
    email: String(raw.email || '').trim().slice(0, 100),
    website: isValidHttpUrl(raw.website) ? raw.website.trim() : '',
    address: String(raw.address || '').trim().slice(0, 160),
  };
}

function sanitizeWifi(raw = {}) {
  const enc = ['WPA', 'WEP', 'nopass'].includes(raw.encryption) ? raw.encryption : 'WPA';
  return {
    ssid: String(raw.ssid || '').trim().slice(0, 64),
    password: enc === 'nopass' ? '' : String(raw.password || '').trim().slice(0, 64),
    encryption: enc,
  };
}

function sanitizeFormConfig(raw = {}) {
  return {
    subtitle: String(raw.subtitle || '').trim().slice(0, 200),
    askPhone: raw.askPhone !== false,
    askEmail: raw.askEmail !== false,
    customFieldLabel: String(raw.customFieldLabel || 'Message / Query').trim().slice(0, 60) || 'Message / Query',
    thankYouMessage: String(raw.thankYouMessage || 'Thank you! Your response has been recorded.').trim().slice(0, 200),
  };
}

function formatQrResponse(doc, baseUrl) {
  const obj = doc.toObject ? doc.toObject() : doc;
  const dailyStatsObj =
    obj.dailyStats instanceof Map ? Object.fromEntries(obj.dailyStats) : obj.dailyStats || {};

  return {
    id: obj._id,
    slug: obj.slug,
    shortUrl: `${baseUrl}/r/${obj.slug}`,
    title: obj.title,
    category: obj.category,
    folder: obj.folder || 'Default',
    tags: obj.tags || [],
    qrMode: obj.qrMode || 'redirect',
    targetUrl: obj.targetUrl || '',
    wifi: obj.wifi || { ssid: '', password: '', encryption: 'WPA' },
    bioSubtitle: obj.bioSubtitle || '',
    bioLinks: obj.bioLinks || [],
    bioCustomCss: obj.bioCustomCss || '',
    vcard: obj.vcard || {},
    formConfig: obj.formConfig || { subtitle: '', askPhone: true, askEmail: true, customFieldLabel: 'Message / Query', thankYouMessage: 'Thank you!' },
    formResponses: obj.formResponses || [],
    iosUrl: obj.iosUrl || '',
    androidUrl: obj.androidUrl || '',
    countryRules: obj.countryRules || [],
    languageRules: obj.languageRules || [],
    timeRouting: obj.timeRouting || { enabled: false, startHour: 9, endHour: 18, activeUrl: '' },
    abTestUrl: obj.abTestUrl || '',
    abSplitPercent: obj.abSplitPercent || 0,
    splashPage: obj.splashPage || { enabled: false, headline: '', message: '', delaySec: 3 },
    blockBots: Boolean(obj.blockBots),
    anonymizeIp: Boolean(obj.anonymizeIp),
    webhookUrl: obj.webhookUrl || '',
    utm: obj.utm || { source: '', medium: '', campaign: '' },
    trackingPixel: obj.trackingPixel || { ga4Id: '', metaPixelId: '' },
    isActive: obj.isActive,
    startsAt: obj.startsAt || null,
    expiresAt: obj.expiresAt || null,
    fallbackUrl: obj.fallbackUrl || '',
    maxScans: obj.maxScans || null,
    hasPin: Boolean(obj.hasPin),
    style: sanitizeStyle(obj.style || {}),
    scanCount: obj.scanCount || 0,
    uniqueScans: obj.uniqueScans || 0,
    lastScannedAt: obj.lastScannedAt,
    dailyStats: dailyStatsObj,
    recentScans: obj.recentScans || [],
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

// Health check (never leaks raw DB connection strings or internal error stack)
router.get('/health', async (_req, res) => {
  try {
    await connectDB();
    res.json({ status: 'ok', database: 'connected', authMode: getAuthMode(), timestamp: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: 'degraded', database: 'disconnected' });
  }
});

// Auth status + public Firebase config (no secrets exposed!)
router.get('/auth/status', (req, res) => {
  const mode = getAuthMode();
  const user = getAuthenticatedUser(req);
  res.json({
    authMode: mode,
    authEnabled: mode !== 'open',
    authenticated: Boolean(user),
    user: user && mode !== 'open' ? { uid: user.uid, email: user.email, name: user.name } : null,
    firebaseConfig: getPublicFirebaseConfig(),
  });
});

// Firebase Login Session Exchange (verifies Firebase ID token with Google, sets HttpOnly cookie)
router.post('/auth/firebase-session', authLimiter, async (req, res) => {
  try {
    const idToken = String(req.body?.idToken || '').trim();
    if (!idToken) return res.status(400).json({ error: 'Missing Firebase ID token.' });

    const verifiedUser = await verifyFirebaseIdToken(idToken);
    if (!verifiedUser) {
      return res.status(401).json({ error: 'Invalid or expired Firebase login token.' });
    }

    setSessionCookie(req, res, createSessionToken(verifiedUser));
    return res.json({ authenticated: true, user: verifiedUser });
  } catch {
    return res.status(500).json({ error: 'Firebase verification failed.' });
  }
});

// Passcode fallback login (when Firebase is not configured)
router.post('/auth/login', authLimiter, (req, res) => {
  if (!verifyAdminPasscode(req.body?.passcode)) return res.status(401).json({ error: 'Invalid admin passcode.' });
  setSessionCookie(req, res, createSessionToken({ uid: 'admin', email: 'admin@local', name: 'Admin' }));
  return res.json({ authenticated: true });
});

router.post('/auth/logout', (req, res) => {
  clearSessionCookie(req, res);
  res.json({ authenticated: false });
});

router.post('/preview', previewLimiter, (req, res) => {
  try {
    const text = String(req.body?.text || 'https://qrshift.app').slice(0, 500);
    const style = sanitizeStyle(req.body?.style || {});
    const svg = renderStyledQrSvg(text, style, 420);
    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Cache-Control', 'no-store');
    return res.send(svg);
  } catch {
    return res.status(400).json({ error: 'Could not generate styled preview.' });
  }
});

// --- Privacy & Personal Data Controls (Strictly Scoped to Logged-In User) ---
router.get('/account/export', requireAuth, async (req, res) => {
  try {
    await connectDB();
    const baseUrl = getBaseUrl(req);
    const ownerFilter = buildOwnerFilter(req.user);
    const docs = await QrCode.find(ownerFilter).sort({ createdAt: -1 }).limit(500);
    const payload = {
      exportedAt: new Date().toISOString(),
      account: { email: req.user.email, name: req.user.name },
      totalQrCodes: docs.length,
      qrCodes: docs.map((d) => formatQrResponse(d, baseUrl)),
    };
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="qrshift-my-data-backup.json"');
    return res.send(JSON.stringify(payload, null, 2));
  } catch {
    return res.status(500).json({ error: 'Failed to export personal data.' });
  }
});

router.post('/account/clear-logs', requireAuth, writeLimiter, async (req, res) => {
  try {
    await connectDB();
    const ownerFilter = buildOwnerFilter(req.user);
    const result = await QrCode.updateMany(ownerFilter, {
      $set: { scanCount: 0, uniqueScans: 0, uniqueIps: [], lastScannedAt: null, dailyStats: {}, recentScans: [] },
    });
    return res.json({ cleared: true, modifiedCount: result.modifiedCount || 0 });
  } catch {
    return res.status(500).json({ error: 'Failed to clear scan logs.' });
  }
});

router.delete('/account/data', requireAuth, writeLimiter, async (req, res) => {
  try {
    await connectDB();
    const ownerFilter = buildOwnerFilter(req.user);
    const result = await QrCode.deleteMany(ownerFilter);
    return res.json({ deleted: true, deletedCount: result.deletedCount || 0 });
  } catch {
    return res.status(500).json({ error: 'Failed to delete account data.' });
  }
});

// Master Export of Logged-in User's QRs as CSV
router.get('/qrs/export-all.csv', requireAuth, async (req, res) => {
  try {
    await connectDB();
    const baseUrl = getBaseUrl(req);
    const ownerFilter = buildOwnerFilter(req.user);
    const docs = await QrCode.find(ownerFilter).sort({ createdAt: -1 }).limit(500);
    const header = ['Title', 'Slug', 'Short URL', 'Mode', 'Folder', 'Category', 'Status', 'Privacy Mode', 'Total Scans', 'Unique IPs', 'Form Responses', 'Destination'];
    const rows = docs.map((d) =>
      [
        d.title, d.slug, `${baseUrl}/r/${d.slug}`, d.qrMode, d.folder || 'Default', d.category,
        d.isActive ? 'Active' : 'Paused', d.anonymizeIp ? 'Anonymized IP' : 'Standard', d.scanCount || 0, d.uniqueScans || 0, (d.formResponses || []).length, d.targetUrl || '',
      ]
        .map(escapeCsvCell).join(',')
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="qrshift-my-qrs.csv"');
    return res.send([header.join(','), ...rows].join('\n'));
  } catch {
    return res.status(500).json({ error: 'Failed to export master CSV.' });
  }
});

// List ONLY the logged-in user's QR codes
router.get('/qrs', requireAuth, async (req, res) => {
  try {
    await connectDB();
    const baseUrl = getBaseUrl(req);
    const search = String(req.query.q || '').trim().slice(0, 80);
    const category = String(req.query.category || '').trim();
    const folder = String(req.query.folder || '').trim();

    const ownerFilter = buildOwnerFilter(req.user);
    const conditions = [];
    if (Object.keys(ownerFilter).length) conditions.push(ownerFilter);

    if (search) {
      const safeSearch = escapeRegex(search);
      conditions.push({
        $or: [
          { title: { $regex: safeSearch, $options: 'i' } },
          { slug: { $regex: safeSearch, $options: 'i' } },
          { targetUrl: { $regex: safeSearch, $options: 'i' } },
          { tags: { $regex: safeSearch, $options: 'i' } },
        ],
      });
    }
    if (category && category !== 'All' && VALID_CATEGORIES.has(category)) conditions.push({ category });
    if (folder && folder !== 'All') conditions.push({ folder: folder.slice(0, 40) });

    const finalFilter = conditions.length > 1 ? { $and: conditions } : conditions[0] || {};

    const [docs, allFolders] = await Promise.all([
      QrCode.find(finalFilter).sort({ createdAt: -1 }).limit(250),
      QrCode.distinct('folder', ownerFilter),
    ]);

    const items = docs.map((d) => formatQrResponse(d, baseUrl));
    const summary = {
      totalCodes: items.length,
      activeCodes: items.filter((x) => x.isActive).length,
      totalScans: items.reduce((sum, x) => sum + (x.scanCount || 0), 0),
      uniqueScanners: items.reduce((sum, x) => sum + (x.uniqueScans || 0), 0),
    };

    return res.json({
      baseUrl,
      folders: ['Default', ...allFolders.filter((f) => f && f !== 'Default')].sort(),
      summary,
      items,
    });
  } catch {
    return res.status(500).json({ error: 'Failed to load QR codes.' });
  }
});

// Bulk Create (stamped with logged-in user's uid & email)
router.post('/qrs/bulk', requireAuth, writeLimiter, async (req, res) => {
  try {
    await connectDB();
    const entries = Array.isArray(req.body?.entries) ? req.body.entries.slice(0, 50) : [];
    const folder = String(req.body?.folder || 'Bulk').trim().slice(0, 40) || 'Bulk';
    const style = sanitizeStyle(req.body?.style || {});
    if (!entries.length) return res.status(400).json({ error: 'Provide at least 1 valid row (Title, URL).' });

    const created = [];
    const errors = [];
    for (let i = 0; i < entries.length; i++) {
      const row = entries[i] || {};
      const title = String(row.title || '').trim().slice(0, 80);
      const targetUrl = String(row.targetUrl || '').trim();
      if (!title || !isValidTargetUrl(targetUrl)) {
        errors.push(`Row ${i + 1}: invalid title or URL`);
        continue;
      }
      let slug = row.slug ? sanitizeSlug(row.slug) : generateRandomSlug(7);
      if (!isValidSlug(slug) || (await QrCode.findOne({ slug }))) slug = generateRandomSlug(7);

      const cat = VALID_CATEGORIES.has(row.category) ? row.category : 'General';
      const doc = await QrCode.create({
        ownerUid: req.user.uid || '',
        ownerEmail: req.user.email || '',
        slug, title, category: cat, folder, tags: sanitizeTags(row.tags),
        qrMode: 'redirect', targetUrl, style,
      });
      created.push(formatQrResponse(doc, getBaseUrl(req)));
    }
    return res.status(201).json({ createdCount: created.length, errors, items: created });
  } catch {
    return res.status(500).json({ error: 'Bulk generation failed.' });
  }
});

// Create Dynamic QR (stamped with logged-in user's uid & email)
router.post('/qrs', requireAuth, writeLimiter, async (req, res) => {
  try {
    await connectDB();
    const body = req.body || {};

    const title = String(body.title || '').trim();
    if (!title || title.length > 80) return res.status(400).json({ error: 'Title is required (max 80 chars).' });

    const qrMode = ['redirect', 'biolinks', 'vcard', 'wifi', 'form'].includes(body.qrMode) ? body.qrMode : 'redirect';
    const bioLinks = sanitizeBioLinks(body.bioLinks);
    const vcard = sanitizeVcard(body.vcard);
    const wifi = sanitizeWifi(body.wifi);
    const formConfig = sanitizeFormConfig(body.formConfig);

    if (qrMode === 'redirect' && !isValidTargetUrl(body.targetUrl)) {
      return res.status(400).json({ error: 'Valid destination URL (https://, http://, tel:, mailto:, or upi:) is required.' });
    }
    if (qrMode === 'biolinks' && bioLinks.length === 0) return res.status(400).json({ error: 'Add at least 1 valid button link for Bio Links mode.' });
    if (qrMode === 'vcard' && !vcard.fullName) return res.status(400).json({ error: 'Full Name is required for vCard mode.' });
    if (qrMode === 'wifi' && !wifi.ssid) return res.status(400).json({ error: 'WiFi Network Name (SSID) is required.' });

    const iosUrl = body.iosUrl ? String(body.iosUrl).trim() : '';
    const androidUrl = body.androidUrl ? String(body.androidUrl).trim() : '';
    const abTestUrl = body.abTestUrl ? String(body.abTestUrl).trim() : '';
    const fallbackUrl = body.fallbackUrl ? String(body.fallbackUrl).trim() : '';
    const webhookUrl = body.webhookUrl ? String(body.webhookUrl).trim() : '';
    const timeActiveUrl = body.timeRouting?.activeUrl ? String(body.timeRouting.activeUrl).trim() : '';

    if (iosUrl && !isValidTargetUrl(iosUrl)) return res.status(400).json({ error: 'Invalid iOS URL.' });
    if (androidUrl && !isValidTargetUrl(androidUrl)) return res.status(400).json({ error: 'Invalid Android URL.' });
    if (abTestUrl && !isValidHttpUrl(abTestUrl)) return res.status(400).json({ error: 'Invalid A/B Test URL.' });
    if (fallbackUrl && !isValidHttpUrl(fallbackUrl)) return res.status(400).json({ error: 'Invalid Fallback URL.' });
    if (webhookUrl && !isSafePublicWebhookUrl(webhookUrl)) return res.status(400).json({ error: 'Invalid or private Webhook URL blocked for security.' });
    if (timeActiveUrl && !isValidHttpUrl(timeActiveUrl)) return res.status(400).json({ error: 'Invalid Dayparting URL.' });

    const slug = body.slug ? sanitizeSlug(body.slug) : generateRandomSlug(7);
    if (!isValidSlug(slug)) return res.status(400).json({ error: 'Custom slug must be 3–48 chars.' });
    if (await QrCode.findOne({ slug })) return res.status(409).json({ error: `Slug "${slug}" is already taken.` });

    const rawPin = body.pin ? String(body.pin).trim() : '';
    if (rawPin && (rawPin.length < 4 || rawPin.length > 12)) return res.status(400).json({ error: 'PIN must be 4–12 characters.' });

    const category = VALID_CATEGORIES.has(body.category) ? body.category : 'General';

    const doc = await QrCode.create({
      ownerUid: req.user.uid || '',
      ownerEmail: req.user.email || '',
      slug,
      title,
      category,
      folder: String(body.folder || 'Default').trim().slice(0, 40) || 'Default',
      tags: sanitizeTags(body.tags),
      qrMode,
      targetUrl: qrMode === 'redirect' ? body.targetUrl.trim() : '',
      wifi,
      bioSubtitle: String(body.bioSubtitle || '').trim().slice(0, 160),
      bioLinks,
      bioCustomCss: sanitizeCustomCss(body.bioCustomCss || ''),
      vcard,
      formConfig,
      iosUrl,
      androidUrl,
      countryRules: sanitizeCountryRules(body.countryRules),
      languageRules: sanitizeLanguageRules(body.languageRules),
      timeRouting: {
        enabled: Boolean(timeActiveUrl),
        startHour: Math.min(23, Math.max(0, Number(body.timeRouting?.startHour ?? 9))),
        endHour: Math.min(23, Math.max(0, Number(body.timeRouting?.endHour ?? 18))),
        activeUrl: timeActiveUrl,
      },
      abTestUrl,
      abSplitPercent: abTestUrl ? Math.min(100, Math.max(0, Number(body.abSplitPercent) || 50)) : 0,
      splashPage: {
        enabled: Boolean(body.splashPage?.enabled),
        headline: String(body.splashPage?.headline || '').trim().slice(0, 90),
        message: String(body.splashPage?.message || '').trim().slice(0, 240),
        delaySec: Math.min(10, Math.max(1, Number(body.splashPage?.delaySec) || 3)),
      },
      blockBots: Boolean(body.blockBots),
      anonymizeIp: Boolean(body.anonymizeIp),
      webhookUrl,
      utm: {
        source: String(body.utm?.source || '').trim().slice(0, 60),
        medium: String(body.utm?.medium || '').trim().slice(0, 60),
        campaign: String(body.utm?.campaign || '').trim().slice(0, 80),
      },
      trackingPixel: {
        ga4Id: String(body.trackingPixel?.ga4Id || '').trim().slice(0, 30),
        metaPixelId: String(body.trackingPixel?.metaPixelId || '').trim().slice(0, 30),
      },
      isActive: body.isActive !== false,
      startsAt: body.startsAt ? new Date(body.startsAt) : null,
      expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
      fallbackUrl,
      maxScans: body.maxScans ? Number(body.maxScans) : null,
      pinHash: rawPin ? hashPin(rawPin) : null,
      hasPin: Boolean(rawPin),
      style: sanitizeStyle(body.style || {}),
    });

    return res.status(201).json(formatQrResponse(doc, getBaseUrl(req)));
  } catch {
    return res.status(500).json({ error: 'Failed to create dynamic QR.' });
  }
});

// Strict IDOR-proof helper: validates ObjectId AND ownership together so changing URL IDs NEVER leaks another user's data
async function findOwnedQr(id, user, selectExtra = '') {
  if (!mongoose.Types.ObjectId.isValid(String(id || ''))) return null;
  const ownerFilter = buildOwnerFilter(user);
  const query = Object.keys(ownerFilter).length ? { $and: [{ _id: id }, ownerFilter] } : { _id: id };
  const q = QrCode.findOne(query);
  if (selectExtra) q.select(selectExtra);
  return q;
}

// Single QR lookup (strictly returns 404 if someone tries to open another user's ID via URL)
router.get('/qrs/:id', requireAuth, async (req, res) => {
  try {
    await connectDB();
    const doc = await findOwnedQr(req.params.id, req.user);
    if (!doc) return res.status(404).json({ error: 'QR code not found.' });
    return res.json(formatQrResponse(doc, getBaseUrl(req)));
  } catch {
    return res.status(500).json({ error: 'Failed to load QR code.' });
  }
});

router.patch('/qrs/:id', requireAuth, writeLimiter, async (req, res) => {
  try {
    await connectDB();
    const doc = await findOwnedQr(req.params.id, req.user, '+pinHash');
    if (!doc) return res.status(404).json({ error: 'QR code not found.' });

    const body = req.body || {};

    if (body.title !== undefined) {
      const t = String(body.title).trim().slice(0, 80);
      if (!t) return res.status(400).json({ error: 'Title cannot be empty.' });
      doc.title = t;
    }
    if (body.category !== undefined && VALID_CATEGORIES.has(body.category)) doc.category = body.category;
    if (body.folder !== undefined) doc.folder = String(body.folder || 'Default').trim().slice(0, 40) || 'Default';
    if (body.tags !== undefined) doc.tags = sanitizeTags(body.tags);
    if (body.qrMode !== undefined && ['redirect', 'biolinks', 'vcard', 'wifi', 'form'].includes(body.qrMode)) doc.qrMode = body.qrMode;

    if (body.targetUrl !== undefined) {
      const tu = String(body.targetUrl || '').trim();
      if (tu && !isValidTargetUrl(tu)) return res.status(400).json({ error: 'Invalid destination URL.' });
      doc.targetUrl = tu;
    }

    if (body.wifi !== undefined) doc.wifi = sanitizeWifi(body.wifi);
    if (body.bioSubtitle !== undefined) doc.bioSubtitle = String(body.bioSubtitle || '').trim().slice(0, 160);
    if (body.bioLinks !== undefined) doc.bioLinks = sanitizeBioLinks(body.bioLinks);
    if (body.bioCustomCss !== undefined) doc.bioCustomCss = sanitizeCustomCss(body.bioCustomCss || '');
    if (body.vcard !== undefined) doc.vcard = sanitizeVcard(body.vcard);
    if (body.formConfig !== undefined) doc.formConfig = sanitizeFormConfig(body.formConfig);
    if (body.countryRules !== undefined) doc.countryRules = sanitizeCountryRules(body.countryRules);
    if (body.languageRules !== undefined) doc.languageRules = sanitizeLanguageRules(body.languageRules);

    if (body.timeRouting !== undefined) {
      const activeUrl = String(body.timeRouting?.activeUrl || '').trim();
      if (activeUrl && !isValidHttpUrl(activeUrl)) return res.status(400).json({ error: 'Invalid Dayparting URL.' });
      doc.timeRouting = {
        enabled: Boolean(activeUrl),
        startHour: Math.min(23, Math.max(0, Number(body.timeRouting?.startHour ?? 9))),
        endHour: Math.min(23, Math.max(0, Number(body.timeRouting?.endHour ?? 18))),
        activeUrl,
      };
    }

    if (body.splashPage !== undefined) {
      doc.splashPage = {
        enabled: Boolean(body.splashPage?.enabled),
        headline: String(body.splashPage?.headline || '').trim().slice(0, 90),
        message: String(body.splashPage?.message || '').trim().slice(0, 240),
        delaySec: Math.min(10, Math.max(1, Number(body.splashPage?.delaySec) || 3)),
      };
    }

    if (body.blockBots !== undefined) doc.blockBots = Boolean(body.blockBots);
    if (body.anonymizeIp !== undefined) doc.anonymizeIp = Boolean(body.anonymizeIp);
    if (body.webhookUrl !== undefined) {
      const wh = String(body.webhookUrl || '').trim();
      if (wh && !isSafePublicWebhookUrl(wh)) return res.status(400).json({ error: 'Invalid or private Webhook URL blocked for security.' });
      doc.webhookUrl = wh;
    }

    if (body.iosUrl !== undefined) {
      const u = String(body.iosUrl || '').trim();
      if (u && !isValidTargetUrl(u)) return res.status(400).json({ error: 'Invalid iOS URL.' });
      doc.iosUrl = u;
    }
    if (body.androidUrl !== undefined) {
      const u = String(body.androidUrl || '').trim();
      if (u && !isValidTargetUrl(u)) return res.status(400).json({ error: 'Invalid Android URL.' });
      doc.androidUrl = u;
    }
    if (body.abTestUrl !== undefined) {
      const u = String(body.abTestUrl || '').trim();
      if (u && !isValidHttpUrl(u)) return res.status(400).json({ error: 'Invalid A/B Test URL.' });
      doc.abTestUrl = u;
    }
    if (body.abSplitPercent !== undefined) doc.abSplitPercent = doc.abTestUrl ? Math.min(100, Math.max(0, Number(body.abSplitPercent) || 0)) : 0;
    if (body.fallbackUrl !== undefined) {
      const u = String(body.fallbackUrl || '').trim();
      if (u && !isValidHttpUrl(u)) return res.status(400).json({ error: 'Invalid Fallback URL.' });
      doc.fallbackUrl = u;
    }

    if (body.utm !== undefined) {
      doc.utm = {
        source: String(body.utm?.source || '').trim().slice(0, 60),
        medium: String(body.utm?.medium || '').trim().slice(0, 60),
        campaign: String(body.utm?.campaign || '').trim().slice(0, 80),
      };
    }
    if (body.trackingPixel !== undefined) {
      doc.trackingPixel = {
        ga4Id: String(body.trackingPixel?.ga4Id || '').trim().slice(0, 30),
        metaPixelId: String(body.trackingPixel?.metaPixelId || '').trim().slice(0, 30),
      };
    }

    if (body.isActive !== undefined) doc.isActive = Boolean(body.isActive);
    if (body.startsAt !== undefined) doc.startsAt = body.startsAt ? new Date(body.startsAt) : null;
    if (body.expiresAt !== undefined) doc.expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;
    if (body.maxScans !== undefined) doc.maxScans = body.maxScans ? Number(body.maxScans) : null;

    if (body.removePin === true) {
      doc.pinHash = null;
      doc.hasPin = false;
    } else if (body.pin && String(body.pin).trim()) {
      const rawPin = String(body.pin).trim();
      if (rawPin.length < 4 || rawPin.length > 12) return res.status(400).json({ error: 'PIN must be 4–12 characters.' });
      doc.pinHash = hashPin(rawPin);
      doc.hasPin = true;
    }

    if (body.style) doc.style = sanitizeStyle(body.style, doc.style || {});

    await doc.save();
    return res.json(formatQrResponse(doc, getBaseUrl(req)));
  } catch {
    return res.status(500).json({ error: 'Failed to update QR code.' });
  }
});

router.post('/qrs/:id/clone', requireAuth, writeLimiter, async (req, res) => {
  try {
    await connectDB();
    const src = await findOwnedQr(req.params.id, req.user);
    if (!src) return res.status(404).json({ error: 'QR code not found.' });

    const cloned = await QrCode.create({
      ownerUid: req.user.uid || '',
      ownerEmail: req.user.email || '',
      slug: generateRandomSlug(7),
      title: `${src.title} (Copy)`.slice(0, 80),
      category: src.category,
      folder: src.folder,
      tags: src.tags,
      qrMode: src.qrMode,
      targetUrl: src.targetUrl,
      wifi: src.wifi,
      bioSubtitle: src.bioSubtitle,
      bioLinks: src.bioLinks,
      bioCustomCss: src.bioCustomCss,
      vcard: src.vcard,
      formConfig: src.formConfig,
      iosUrl: src.iosUrl,
      androidUrl: src.androidUrl,
      countryRules: src.countryRules,
      languageRules: src.languageRules,
      timeRouting: src.timeRouting,
      abTestUrl: src.abTestUrl,
      abSplitPercent: src.abSplitPercent,
      splashPage: src.splashPage,
      blockBots: src.blockBots,
      anonymizeIp: src.anonymizeIp,
      webhookUrl: src.webhookUrl,
      utm: src.utm,
      trackingPixel: src.trackingPixel,
      fallbackUrl: src.fallbackUrl,
      style: src.style,
      isActive: true,
    });
    return res.status(201).json(formatQrResponse(cloned, getBaseUrl(req)));
  } catch {
    return res.status(500).json({ error: 'Failed to clone QR code.' });
  }
});

router.post('/qrs/:id/reset-stats', requireAuth, writeLimiter, async (req, res) => {
  try {
    await connectDB();
    const doc = await findOwnedQr(req.params.id, req.user);
    if (!doc) return res.status(404).json({ error: 'QR code not found.' });

    const updated = await QrCode.findByIdAndUpdate(
      doc._id,
      { $set: { scanCount: 0, uniqueScans: 0, uniqueIps: [], lastScannedAt: null, dailyStats: {}, recentScans: [] } },
      { new: true }
    );
    return res.json(formatQrResponse(updated, getBaseUrl(req)));
  } catch {
    return res.status(500).json({ error: 'Failed to reset analytics.' });
  }
});

router.get('/qrs/:id/export.csv', requireAuth, async (req, res) => {
  try {
    await connectDB();
    const doc = await findOwnedQr(req.params.id, req.user);
    if (!doc) return res.status(404).json({ error: 'QR code not found.' });

    const header = ['Timestamp', 'IP Address', 'City', 'Country', 'Device', 'OS', 'Browser', 'Routed To', 'Referrer'];
    const rows = (doc.recentScans || []).slice().reverse().map((s) =>
      [new Date(s.timestamp).toISOString(), s.ip || 'Unknown', s.city || '', s.country || '', s.device || '', s.os || '', s.browser || '', s.routedTo || '', s.referrer || '']
        .map(escapeCsvCell).join(',')
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="qrshift-scans-${doc.slug}.csv"`);
    return res.send([header.join(','), ...rows].join('\n'));
  } catch {
    return res.status(500).json({ error: 'Failed to export CSV.' });
  }
});

router.get('/qrs/:id/responses.csv', requireAuth, async (req, res) => {
  try {
    await connectDB();
    const doc = await findOwnedQr(req.params.id, req.user);
    if (!doc) return res.status(404).json({ error: 'QR code not found.' });

    const header = ['Submitted At', 'Name', 'Phone', 'Email', 'Message', 'IP Address'];
    const rows = (doc.formResponses || []).slice().reverse().map((r) =>
      [new Date(r.submittedAt).toISOString(), r.name || '', r.phone || '', r.email || '', r.message || '', r.ip || '']
        .map(escapeCsvCell).join(',')
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="qrshift-leads-${doc.slug}.csv"`);
    return res.send([header.join(','), ...rows].join('\n'));
  } catch {
    return res.status(500).json({ error: 'Failed to export responses CSV.' });
  }
});

router.delete('/qrs/:id', requireAuth, writeLimiter, async (req, res) => {
  try {
    await connectDB();
    const doc = await findOwnedQr(req.params.id, req.user);
    if (!doc) return res.status(404).json({ error: 'QR code not found.' });
    await QrCode.findByIdAndDelete(doc._id);
    return res.json({ deleted: true, id: req.params.id });
  } catch {
    return res.status(500).json({ error: 'Failed to delete QR code.' });
  }
});

router.get('/qrs/:id/image', requireAuth, async (req, res) => {
  try {
    await connectDB();
    const doc = await findOwnedQr(req.params.id, req.user);
    if (!doc) return res.status(404).json({ error: 'QR code not found.' });

    const qrContent = doc.qrMode === 'wifi' ? buildWifiPayload(doc.wifi) : `${getBaseUrl(req)}/r/${doc.slug}`;
    const svg = renderStyledQrSvg(qrContent, doc.style || {}, 640);
    res.setHeader('Content-Type', 'image/svg+xml');
    if (req.query.download === '1') {
      res.setHeader('Content-Disposition', `attachment; filename="qrshift-${doc.slug}.svg"`);
    }
    return res.send(svg);
  } catch {
    return res.status(500).json({ error: 'Failed to render QR image.' });
  }
});

module.exports = router;
