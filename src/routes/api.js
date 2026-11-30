const express = require('express');
const QRCode = require('qrcode');
const QrCode = require('../models/QrCode');
const { connectDB } = require('../config/db');
const {
  isAuthEnabled,
  isRequestAuthenticated,
  verifyAdminPasscode,
  createSessionToken,
  setSessionCookie,
  clearSessionCookie,
  requireAdmin,
} = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/rateLimit');
const {
  isValidHttpUrl,
  isValidTargetUrl,
  sanitizeSlug,
  isValidSlug,
  generateRandomSlug,
  sanitizeColor,
  hashPin,
  escapeCsvCell,
  getBaseUrl,
} = require('../utils/security');

const router = express.Router();

const authLimiter = createRateLimiter({ windowMs: 15 * 60_000, max: 20, message: 'Too many login attempts. Try again later.' });
const writeLimiter = createRateLimiter({ windowMs: 60_000, max: 50 });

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
    qrMode: obj.qrMode || 'redirect',
    targetUrl: obj.targetUrl || '',
    bioSubtitle: obj.bioSubtitle || '',
    bioLinks: obj.bioLinks || [],
    iosUrl: obj.iosUrl || '',
    androidUrl: obj.androidUrl || '',
    abTestUrl: obj.abTestUrl || '',
    abSplitPercent: obj.abSplitPercent || 0,
    utm: obj.utm || { source: '', medium: '', campaign: '' },
    isActive: obj.isActive,
    startsAt: obj.startsAt || null,
    expiresAt: obj.expiresAt || null,
    fallbackUrl: obj.fallbackUrl || '',
    maxScans: obj.maxScans || null,
    hasPin: Boolean(obj.hasPin),
    style: {
      fgColor: obj.style?.fgColor || '#141413',
      bgColor: obj.style?.bgColor || '#FFFFFF',
      ctaText: obj.style?.ctaText || 'SCAN ME',
      accentColor: obj.style?.accentColor || '#0D9488',
      logoText: obj.style?.logoText || '',
    },
    scanCount: obj.scanCount || 0,
    uniqueScans: obj.uniqueScans || 0,
    lastScannedAt: obj.lastScannedAt,
    dailyStats: dailyStatsObj,
    recentScans: obj.recentScans || [],
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

function sanitizeBioLinks(rawLinks) {
  if (!Array.isArray(rawLinks)) return [];
  const cleaned = [];
  for (const item of rawLinks.slice(0, 6)) {
    const label = String(item?.label || '').trim().slice(0, 50);
    const url = String(item?.url || '').trim();
    if (label && isValidTargetUrl(url)) {
      cleaned.push({ label, url });
    }
  }
  return cleaned;
}

// Health check
router.get('/health', async (_req, res) => {
  try {
    await connectDB();
    res.json({ status: 'ok', database: 'connected', timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(503).json({ status: 'degraded', database: 'disconnected', error: err.message });
  }
});

// Auth status
router.get('/auth/status', (req, res) => {
  res.json({
    authEnabled: isAuthEnabled(),
    authenticated: isRequestAuthenticated(req),
  });
});

// Admin login
router.post('/auth/login', authLimiter, (req, res) => {
  const { passcode } = req.body || {};
  if (!verifyAdminPasscode(passcode)) {
    return res.status(401).json({ error: 'Invalid admin passcode.' });
  }
  const token = createSessionToken();
  setSessionCookie(res, token);
  return res.json({ authenticated: true });
});

// Admin logout
router.post('/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ authenticated: false });
});

// Live QR SVG preview
router.get('/preview', async (req, res) => {
  try {
    const text = String(req.query.text || 'https://qrshift.app').slice(0, 500);
    const fg = sanitizeColor(req.query.fg, '#141413');
    const bg = sanitizeColor(req.query.bg, '#FFFFFF');

    const svg = await QRCode.toString(text, {
      type: 'svg',
      width: 320,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: { dark: fg, light: bg },
    });

    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Cache-Control', 'no-store');
    return res.send(svg);
  } catch {
    return res.status(400).json({ error: 'Could not generate preview QR.' });
  }
});

// List all dynamic QR codes + summary KPIs
router.get('/qrs', requireAdmin, async (req, res) => {
  try {
    await connectDB();
    const baseUrl = getBaseUrl(req);
    const search = String(req.query.q || '').trim();
    const category = String(req.query.category || '').trim();

    const filter = {};
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { slug: { $regex: search, $options: 'i' } },
        { targetUrl: { $regex: search, $options: 'i' } },
      ];
    }
    if (category && category !== 'All') {
      filter.category = category;
    }

    const docs = await QrCode.find(filter).sort({ createdAt: -1 }).limit(200);
    const items = docs.map((d) => formatQrResponse(d, baseUrl));

    const summary = {
      totalCodes: items.length,
      activeCodes: items.filter((x) => x.isActive).length,
      totalScans: items.reduce((sum, x) => sum + (x.scanCount || 0), 0),
      uniqueScanners: items.reduce((sum, x) => sum + (x.uniqueScans || 0), 0),
    };

    return res.json({ baseUrl, summary, items });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load QR codes.', details: err.message });
  }
});

// Create a new dynamic QR code
router.post('/qrs', requireAdmin, writeLimiter, async (req, res) => {
  try {
    await connectDB();
    const body = req.body || {};

    const title = String(body.title || '').trim();
    if (!title || title.length > 80) {
      return res.status(400).json({ error: 'Title is required (max 80 characters).' });
    }

    const qrMode = body.qrMode === 'biolinks' ? 'biolinks' : 'redirect';
    const bioLinks = sanitizeBioLinks(body.bioLinks);

    if (qrMode === 'redirect' && !isValidTargetUrl(body.targetUrl)) {
      return res.status(400).json({
        error: 'Valid destination link (https://, http://, tel:, mailto:, or upi:) is required.',
      });
    }
    if (qrMode === 'biolinks' && bioLinks.length === 0) {
      return res.status(400).json({ error: 'Add at least 1 valid button link for Multi-Link Bio mode.' });
    }

    const iosUrl = body.iosUrl ? String(body.iosUrl).trim() : '';
    const androidUrl = body.androidUrl ? String(body.androidUrl).trim() : '';
    const abTestUrl = body.abTestUrl ? String(body.abTestUrl).trim() : '';
    const fallbackUrl = body.fallbackUrl ? String(body.fallbackUrl).trim() : '';

    if (iosUrl && !isValidTargetUrl(iosUrl)) return res.status(400).json({ error: 'Invalid iOS URL.' });
    if (androidUrl && !isValidTargetUrl(androidUrl)) return res.status(400).json({ error: 'Invalid Android URL.' });
    if (abTestUrl && !isValidHttpUrl(abTestUrl)) return res.status(400).json({ error: 'A/B Test URL must start with http:// or https://.' });
    if (fallbackUrl && !isValidHttpUrl(fallbackUrl)) return res.status(400).json({ error: 'Fallback URL must start with http:// or https://.' });

    const slug = body.slug ? sanitizeSlug(body.slug) : generateRandomSlug(7);
    if (!isValidSlug(slug)) {
      return res.status(400).json({
        error: 'Custom slug must be 3–48 characters using lowercase letters, numbers, hyphens, or underscores.',
      });
    }

    const existing = await QrCode.findOne({ slug });
    if (existing) {
      return res.status(409).json({ error: `Slug "${slug}" is already taken. Try another one.` });
    }

    const parseDateOrNull = (val, label) => {
      if (!val) return null;
      const d = new Date(val);
      if (Number.isNaN(d.getTime())) throw new Error(`Invalid ${label} date.`);
      return d;
    };

    let startsAt = null;
    let expiresAt = null;
    try {
      startsAt = parseDateOrNull(body.startsAt, 'start');
      expiresAt = parseDateOrNull(body.expiresAt, 'expiration');
    } catch (e) {
      return res.status(400).json({ error: e.message });
    }

    let maxScans = null;
    if (body.maxScans !== undefined && body.maxScans !== null && body.maxScans !== '') {
      const n = Number(body.maxScans);
      if (!Number.isInteger(n) || n < 1) {
        return res.status(400).json({ error: 'Max scans must be a positive whole number.' });
      }
      maxScans = n;
    }

    const abSplitPercent = abTestUrl ? Math.min(100, Math.max(0, Number(body.abSplitPercent) || 50)) : 0;

    const rawPin = body.pin ? String(body.pin).trim() : '';
    if (rawPin && (rawPin.length < 4 || rawPin.length > 12)) {
      return res.status(400).json({ error: 'PIN must be between 4 and 12 characters.' });
    }

    const doc = await QrCode.create({
      slug,
      title,
      category: body.category || 'General',
      qrMode,
      targetUrl: qrMode === 'redirect' ? body.targetUrl.trim() : '',
      bioSubtitle: String(body.bioSubtitle || '').trim().slice(0, 160),
      bioLinks,
      iosUrl,
      androidUrl,
      abTestUrl,
      abSplitPercent,
      utm: {
        source: String(body.utm?.source || '').trim().slice(0, 60),
        medium: String(body.utm?.medium || '').trim().slice(0, 60),
        campaign: String(body.utm?.campaign || '').trim().slice(0, 80),
      },
      isActive: body.isActive !== false,
      startsAt,
      expiresAt,
      fallbackUrl,
      maxScans,
      pinHash: rawPin ? hashPin(rawPin) : null,
      hasPin: Boolean(rawPin),
      style: {
        fgColor: sanitizeColor(body.style?.fgColor, '#141413'),
        bgColor: sanitizeColor(body.style?.bgColor, '#FFFFFF'),
        accentColor: sanitizeColor(body.style?.accentColor, '#0D9488'),
        ctaText: String(body.style?.ctaText || 'SCAN ME').trim().slice(0, 28) || 'SCAN ME',
        logoText: String(body.style?.logoText || '').trim().slice(0, 6),
      },
    });

    return res.status(201).json(formatQrResponse(doc, getBaseUrl(req)));
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create dynamic QR code.', details: err.message });
  }
});

// Update destination URL, Bio links, rules, PIN, or style (without changing QR slug!)
router.patch('/qrs/:id', requireAdmin, writeLimiter, async (req, res) => {
  try {
    await connectDB();
    const doc = await QrCode.findById(req.params.id).select('+pinHash');
    if (!doc) return res.status(404).json({ error: 'QR code not found.' });

    const body = req.body || {};

    if (body.title !== undefined) {
      const title = String(body.title).trim();
      if (!title || title.length > 80) return res.status(400).json({ error: 'Title must be 1–80 characters.' });
      doc.title = title;
    }
    if (body.category !== undefined) doc.category = body.category;
    if (body.qrMode !== undefined) doc.qrMode = body.qrMode === 'biolinks' ? 'biolinks' : 'redirect';

    if (body.targetUrl !== undefined) {
      const t = String(body.targetUrl || '').trim();
      if (doc.qrMode === 'redirect' && !isValidTargetUrl(t)) {
        return res.status(400).json({ error: 'Invalid destination URL.' });
      }
      doc.targetUrl = t;
    }

    if (body.bioSubtitle !== undefined) doc.bioSubtitle = String(body.bioSubtitle || '').trim().slice(0, 160);
    if (body.bioLinks !== undefined) {
      const cleaned = sanitizeBioLinks(body.bioLinks);
      if (doc.qrMode === 'biolinks' && cleaned.length === 0) {
        return res.status(400).json({ error: 'Add at least 1 valid button link for Bio mode.' });
      }
      doc.bioLinks = cleaned;
    }

    if (body.iosUrl !== undefined) {
      const v = String(body.iosUrl || '').trim();
      if (v && !isValidTargetUrl(v)) return res.status(400).json({ error: 'Invalid iOS URL.' });
      doc.iosUrl = v;
    }
    if (body.androidUrl !== undefined) {
      const v = String(body.androidUrl || '').trim();
      if (v && !isValidTargetUrl(v)) return res.status(400).json({ error: 'Invalid Android URL.' });
      doc.androidUrl = v;
    }
    if (body.abTestUrl !== undefined) {
      const v = String(body.abTestUrl || '').trim();
      if (v && !isValidHttpUrl(v)) return res.status(400).json({ error: 'Invalid A/B Test URL.' });
      doc.abTestUrl = v;
    }
    if (body.abSplitPercent !== undefined) {
      doc.abSplitPercent = doc.abTestUrl ? Math.min(100, Math.max(0, Number(body.abSplitPercent) || 0)) : 0;
    }
    if (body.fallbackUrl !== undefined) {
      const v = String(body.fallbackUrl || '').trim();
      if (v && !isValidHttpUrl(v)) return res.status(400).json({ error: 'Invalid Fallback URL.' });
      doc.fallbackUrl = v;
    }
    if (body.utm !== undefined) {
      doc.utm = {
        source: String(body.utm?.source || '').trim().slice(0, 60),
        medium: String(body.utm?.medium || '').trim().slice(0, 60),
        campaign: String(body.utm?.campaign || '').trim().slice(0, 80),
      };
    }

    if (body.isActive !== undefined) doc.isActive = Boolean(body.isActive);
    if (body.startsAt !== undefined) doc.startsAt = body.startsAt ? new Date(body.startsAt) : null;
    if (body.expiresAt !== undefined) doc.expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;

    if (body.maxScans !== undefined) {
      if (body.maxScans === null || body.maxScans === '') {
        doc.maxScans = null;
      } else {
        const n = Number(body.maxScans);
        if (!Number.isInteger(n) || n < 1) return res.status(400).json({ error: 'Invalid max scans.' });
        doc.maxScans = n;
      }
    }

    if (body.removePin === true) {
      doc.pinHash = null;
      doc.hasPin = false;
    } else if (body.pin && String(body.pin).trim().length > 0) {
      const rawPin = String(body.pin).trim();
      if (rawPin.length < 4 || rawPin.length > 12) return res.status(400).json({ error: 'PIN must be 4–12 characters.' });
      doc.pinHash = hashPin(rawPin);
      doc.hasPin = true;
    }

    if (body.style) {
      doc.style = {
        fgColor: sanitizeColor(body.style.fgColor, doc.style?.fgColor || '#141413'),
        bgColor: sanitizeColor(body.style.bgColor, doc.style?.bgColor || '#FFFFFF'),
        accentColor: sanitizeColor(body.style.accentColor, doc.style?.accentColor || '#0D9488'),
        ctaText: String(body.style.ctaText || doc.style?.ctaText || 'SCAN ME').trim().slice(0, 28) || 'SCAN ME',
        logoText: String(body.style.logoText ?? doc.style?.logoText ?? '').trim().slice(0, 6),
      };
    }

    await doc.save();
    return res.json(formatQrResponse(doc, getBaseUrl(req)));
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update QR code.', details: err.message });
  }
});

// Premium: Clone / Duplicate a Dynamic QR
router.post('/qrs/:id/clone', requireAdmin, writeLimiter, async (req, res) => {
  try {
    await connectDB();
    const src = await QrCode.findById(req.params.id);
    if (!src) return res.status(404).json({ error: 'QR code not found.' });

    const newSlug = generateRandomSlug(7);
    const cloned = await QrCode.create({
      slug: newSlug,
      title: `${src.title} (Copy)`.slice(0, 80),
      category: src.category,
      qrMode: src.qrMode,
      targetUrl: src.targetUrl,
      bioSubtitle: src.bioSubtitle,
      bioLinks: src.bioLinks,
      iosUrl: src.iosUrl,
      androidUrl: src.androidUrl,
      abTestUrl: src.abTestUrl,
      abSplitPercent: src.abSplitPercent,
      utm: src.utm,
      fallbackUrl: src.fallbackUrl,
      style: src.style,
      isActive: true,
    });

    return res.status(201).json(formatQrResponse(cloned, getBaseUrl(req)));
  } catch (err) {
    return res.status(500).json({ error: 'Failed to clone QR code.' });
  }
});

// Premium: Reset Analytics for a QR
router.post('/qrs/:id/reset-stats', requireAdmin, writeLimiter, async (req, res) => {
  try {
    await connectDB();
    const updated = await QrCode.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          scanCount: 0,
          uniqueScans: 0,
          uniqueIps: [],
          lastScannedAt: null,
          dailyStats: {},
          recentScans: [],
        },
      },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'QR code not found.' });
    return res.json(formatQrResponse(updated, getBaseUrl(req)));
  } catch {
    return res.status(500).json({ error: 'Failed to reset analytics.' });
  }
});

// Premium: Export Scan Logs (including IP Address & Geo Location) as CSV
router.get('/qrs/:id/export.csv', requireAdmin, async (req, res) => {
  try {
    await connectDB();
    const doc = await QrCode.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: 'QR code not found.' });

    const header = ['Timestamp', 'IP Address', 'City', 'Country', 'Device', 'OS', 'Browser', 'Routed To', 'Referrer'];
    const rows = (doc.recentScans || [])
      .slice()
      .reverse()
      .map((s) =>
        [
          new Date(s.timestamp).toISOString(),
          s.ip || 'Unknown',
          s.city || '',
          s.country || '',
          s.device || '',
          s.os || '',
          s.browser || '',
          s.routedTo || '',
          s.referrer || '',
        ]
          .map(escapeCsvCell)
          .join(',')
      );

    const csv = [header.join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="qrshift-scans-${doc.slug}.csv"`);
    return res.send(csv);
  } catch {
    return res.status(500).json({ error: 'Failed to export CSV.' });
  }
});

// Delete a dynamic QR code
router.delete('/qrs/:id', requireAdmin, writeLimiter, async (req, res) => {
  try {
    await connectDB();
    const deleted = await QrCode.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'QR code not found.' });
    return res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete QR code.', details: err.message });
  }
});

// Download or render QR code image (SVG or PNG)
router.get('/qrs/:id/image', requireAdmin, async (req, res) => {
  try {
    await connectDB();
    const doc = await QrCode.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: 'QR code not found.' });

    const shortUrl = `${getBaseUrl(req)}/r/${doc.slug}`;
    const format = String(req.query.format || 'svg').toLowerCase();
    const fg = doc.style?.fgColor || '#141413';
    const bg = doc.style?.bgColor || '#FFFFFF';

    if (format === 'png') {
      const buffer = await QRCode.toBuffer(shortUrl, {
        type: 'png',
        width: 1024,
        margin: 2,
        errorCorrectionLevel: 'H',
        color: { dark: fg, light: bg },
      });
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Content-Disposition', `attachment; filename="qrshift-${doc.slug}.png"`);
      return res.send(buffer);
    }

    const svg = await QRCode.toString(shortUrl, {
      type: 'svg',
      width: 512,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: { dark: fg, light: bg },
    });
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
