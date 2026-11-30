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
  sanitizeSlug,
  isValidSlug,
  generateRandomSlug,
  sanitizeColor,
  hashPin,
  getBaseUrl,
} = require('../utils/security');

const router = express.Router();

const authLimiter = createRateLimiter({ windowMs: 15 * 60_000, max: 20, message: 'Too many login attempts. Try again later.' });
const writeLimiter = createRateLimiter({ windowMs: 60_000, max: 40 });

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
    targetUrl: obj.targetUrl,
    iosUrl: obj.iosUrl || '',
    androidUrl: obj.androidUrl || '',
    isActive: obj.isActive,
    expiresAt: obj.expiresAt,
    maxScans: obj.maxScans,
    hasPin: Boolean(obj.hasPin),
    style: obj.style || {
      fgColor: '#141413',
      bgColor: '#FFFFFF',
      ctaText: 'SCAN ME',
      accentColor: '#0D9488',
    },
    scanCount: obj.scanCount || 0,
    lastScannedAt: obj.lastScannedAt,
    dailyStats: dailyStatsObj,
    recentScans: obj.recentScans || [],
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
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

// Live QR SVG preview (used by Studio designer before saving)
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
  } catch (err) {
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
      protectedCodes: items.filter((x) => x.hasPin).length,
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

    if (!isValidHttpUrl(body.targetUrl)) {
      return res.status(400).json({ error: 'Valid destination URL starting with http:// or https:// is required.' });
    }

    const iosUrl = body.iosUrl ? String(body.iosUrl).trim() : '';
    const androidUrl = body.androidUrl ? String(body.androidUrl).trim() : '';
    if (iosUrl && !isValidHttpUrl(iosUrl)) {
      return res.status(400).json({ error: 'iOS URL must be a valid http:// or https:// link.' });
    }
    if (androidUrl && !isValidHttpUrl(androidUrl)) {
      return res.status(400).json({ error: 'Android URL must be a valid http:// or https:// link.' });
    }

    let slug = body.slug ? sanitizeSlug(body.slug) : generateRandomSlug(7);
    if (!isValidSlug(slug)) {
      return res.status(400).json({
        error: 'Custom slug must be 3–48 characters using lowercase letters, numbers, hyphens, or underscores.',
      });
    }

    // Ensure uniqueness
    const existing = await QrCode.findOne({ slug });
    if (existing) {
      return res.status(409).json({ error: `Slug "${slug}" is already taken. Try another one.` });
    }

    let expiresAt = null;
    if (body.expiresAt) {
      const parsedDate = new Date(body.expiresAt);
      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({ error: 'Invalid expiration date.' });
      }
      expiresAt = parsedDate;
    }

    let maxScans = null;
    if (body.maxScans !== undefined && body.maxScans !== null && body.maxScans !== '') {
      const n = Number(body.maxScans);
      if (!Number.isInteger(n) || n < 1) {
        return res.status(400).json({ error: 'Max scans must be a positive whole number.' });
      }
      maxScans = n;
    }

    const rawPin = body.pin ? String(body.pin).trim() : '';
    if (rawPin && (rawPin.length < 4 || rawPin.length > 12)) {
      return res.status(400).json({ error: 'PIN must be between 4 and 12 characters.' });
    }

    const style = {
      fgColor: sanitizeColor(body.style?.fgColor, '#141413'),
      bgColor: sanitizeColor(body.style?.bgColor, '#FFFFFF'),
      accentColor: sanitizeColor(body.style?.accentColor, '#0D9488'),
      ctaText: String(body.style?.ctaText || 'SCAN ME').trim().slice(0, 28) || 'SCAN ME',
    };

    const doc = await QrCode.create({
      slug,
      title,
      category: body.category || 'General',
      targetUrl: body.targetUrl.trim(),
      iosUrl,
      androidUrl,
      isActive: body.isActive !== false,
      expiresAt,
      maxScans,
      pinHash: rawPin ? hashPin(rawPin) : null,
      hasPin: Boolean(rawPin),
      style,
    });

    return res.status(201).json(formatQrResponse(doc, getBaseUrl(req)));
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create dynamic QR code.', details: err.message });
  }
});

// Update destination URL, rules, PIN, or style (without changing QR slug!)
router.patch('/qrs/:id', requireAdmin, writeLimiter, async (req, res) => {
  try {
    await connectDB();
    const doc = await QrCode.findById(req.params.id).select('+pinHash');
    if (!doc) {
      return res.status(404).json({ error: 'QR code not found.' });
    }

    const body = req.body || {};

    if (body.title !== undefined) {
      const title = String(body.title).trim();
      if (!title || title.length > 80) {
        return res.status(400).json({ error: 'Title must be 1–80 characters.' });
      }
      doc.title = title;
    }

    if (body.category !== undefined) {
      doc.category = body.category;
    }

    if (body.targetUrl !== undefined) {
      if (!isValidHttpUrl(body.targetUrl)) {
        return res.status(400).json({ error: 'Destination URL must start with http:// or https://.' });
      }
      doc.targetUrl = body.targetUrl.trim();
    }

    if (body.iosUrl !== undefined) {
      const iosUrl = String(body.iosUrl || '').trim();
      if (iosUrl && !isValidHttpUrl(iosUrl)) {
        return res.status(400).json({ error: 'iOS URL must be a valid http:// or https:// link.' });
      }
      doc.iosUrl = iosUrl;
    }

    if (body.androidUrl !== undefined) {
      const androidUrl = String(body.androidUrl || '').trim();
      if (androidUrl && !isValidHttpUrl(androidUrl)) {
        return res.status(400).json({ error: 'Android URL must be a valid http:// or https:// link.' });
      }
      doc.androidUrl = androidUrl;
    }

    if (body.isActive !== undefined) {
      doc.isActive = Boolean(body.isActive);
    }

    if (body.expiresAt !== undefined) {
      if (!body.expiresAt) {
        doc.expiresAt = null;
      } else {
        const parsed = new Date(body.expiresAt);
        if (Number.isNaN(parsed.getTime())) {
          return res.status(400).json({ error: 'Invalid expiration date.' });
        }
        doc.expiresAt = parsed;
      }
    }

    if (body.maxScans !== undefined) {
      if (body.maxScans === null || body.maxScans === '') {
        doc.maxScans = null;
      } else {
        const n = Number(body.maxScans);
        if (!Number.isInteger(n) || n < 1) {
          return res.status(400).json({ error: 'Max scans must be a positive whole number.' });
        }
        doc.maxScans = n;
      }
    }

    if (body.removePin === true) {
      doc.pinHash = null;
      doc.hasPin = false;
    } else if (body.pin && String(body.pin).trim().length > 0) {
      const rawPin = String(body.pin).trim();
      if (rawPin.length < 4 || rawPin.length > 12) {
        return res.status(400).json({ error: 'PIN must be 4–12 characters.' });
      }
      doc.pinHash = hashPin(rawPin);
      doc.hasPin = true;
    }

    if (body.style) {
      doc.style = {
        fgColor: sanitizeColor(body.style.fgColor, doc.style?.fgColor || '#141413'),
        bgColor: sanitizeColor(body.style.bgColor, doc.style?.bgColor || '#FFFFFF'),
        accentColor: sanitizeColor(body.style.accentColor, doc.style?.accentColor || '#0D9488'),
        ctaText: String(body.style.ctaText || doc.style?.ctaText || 'SCAN ME').trim().slice(0, 28) || 'SCAN ME',
      };
    }

    await doc.save();
    return res.json(formatQrResponse(doc, getBaseUrl(req)));
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update QR code.', details: err.message });
  }
});

// Delete a dynamic QR code
router.delete('/qrs/:id', requireAdmin, writeLimiter, async (req, res) => {
  try {
    await connectDB();
    const deleted = await QrCode.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'QR code not found.' });
    }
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
    if (!doc) {
      return res.status(404).json({ error: 'QR code not found.' });
    }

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
  } catch (err) {
    return res.status(500).json({ error: 'Failed to render QR image.' });
  }
});

module.exports = router;
