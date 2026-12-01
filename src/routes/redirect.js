const express = require('express');
const QrCode = require('../models/QrCode');
const { connectDB } = require('../config/db');
const { createRateLimiter } = require('../middleware/rateLimit');
const { createPinUnlockToken, verifyPinUnlockToken } = require('../middleware/auth');
const {
  parseUserAgent,
  verifyPin,
  extractClientIp,
  anonymizeIp,
  hashIpForUnique,
  extractGeoInfo,
  extractPrimaryLanguage,
  isBotUserAgent,
  isSafePublicWebhookUrl,
  appendUtmParams,
} = require('../utils/security');
const {
  renderStatusPage,
  renderPinGatePage,
  renderBioPage,
  renderVcardPage,
  renderFormPage,
  renderSplashPage,
  renderPixelRedirectPage,
} = require('../utils/pages');

const router = express.Router();
const pinLimiter = createRateLimiter({
  windowMs: 10 * 60_000,
  max: 15,
  message: 'Too many attempts. Please wait a few minutes.',
});

function isWithinTimeWindow(tr) {
  if (!tr || !tr.enabled || !tr.activeUrl) return false;
  const istNow = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  const hour = istNow.getUTCHours();
  const start = Number(tr.startHour ?? 0);
  const end = Number(tr.endHour ?? 23);
  return start <= end ? hour >= start && hour <= end : hour >= start || hour <= end;
}

function resolveDestination(qr, os, country, lang) {
  if (country && Array.isArray(qr.countryRules) && qr.countryRules.length) {
    const match = qr.countryRules.find((r) => r.countryCode === country.toUpperCase());
    if (match && match.url) return { url: appendUtmParams(match.url, qr.utm), routedTo: `geo-${match.countryCode}` };
  }
  if (lang && Array.isArray(qr.languageRules) && qr.languageRules.length) {
    const match = qr.languageRules.find((r) => r.langCode === lang.toLowerCase());
    if (match && match.url) return { url: appendUtmParams(match.url, qr.utm), routedTo: `lang-${match.langCode}` };
  }
  if (isWithinTimeWindow(qr.timeRouting)) {
    return { url: appendUtmParams(qr.timeRouting.activeUrl, qr.utm), routedTo: 'time-window' };
  }
  if (os === 'iOS' && qr.iosUrl) return { url: appendUtmParams(qr.iosUrl, qr.utm), routedTo: 'ios' };
  if (os === 'Android' && qr.androidUrl) return { url: appendUtmParams(qr.androidUrl, qr.utm), routedTo: 'android' };
  if (qr.abTestUrl && qr.abSplitPercent > 0) {
    if (Math.random() * 100 < qr.abSplitPercent) {
      return { url: appendUtmParams(qr.abTestUrl, qr.utm), routedTo: 'variant-B' };
    }
    return { url: appendUtmParams(qr.targetUrl, qr.utm), routedTo: 'variant-A' };
  }
  return { url: appendUtmParams(qr.targetUrl, qr.utm), routedTo: 'default' };
}

async function fireWebhook(webhookUrl, payload) {
  if (!webhookUrl || !isSafePublicWebhookUrl(webhookUrl)) return;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'QRShift-Webhook/9.0' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timer);
  } catch {
    // Non-blocking
  }
}

async function logScan(req, qr, routedTo) {
  const { device, os, browser } = parseUserAgent(req.headers['user-agent']);
  const rawIp = extractClientIp(req);
  const storedIp = qr.anonymizeIp ? anonymizeIp(rawIp) : rawIp;
  const uniqueKey = qr.anonymizeIp ? hashIpForUnique(rawIp, qr._id) : rawIp;
  const { city, country } = extractGeoInfo(req);
  const referrer = String(req.headers.referer || '').slice(0, 120);
  const todayKey = new Date().toISOString().slice(0, 10);

  const isNewIp = rawIp !== 'Unknown' && !(qr.uniqueIps || []).includes(uniqueKey);
  const scanEntry = { timestamp: new Date(), ip: storedIp, city, country, device, os, browser, routedTo, referrer };

  await QrCode.updateOne(
    { _id: qr._id },
    {
      $inc: {
        scanCount: 1,
        [`dailyStats.${todayKey}`]: 1,
        ...(isNewIp ? { uniqueScans: 1 } : {}),
      },
      $set: { lastScannedAt: new Date() },
      $push: {
        recentScans: { $each: [scanEntry], $slice: -100 },
        ...(isNewIp ? { uniqueIps: { $each: [uniqueKey], $slice: -500 } } : {}),
      },
    }
  );

  if (qr.webhookUrl) {
    await fireWebhook(qr.webhookUrl, { event: 'qr.scanned', slug: qr.slug, title: qr.title, ...scanEntry });
  }
}

async function serveQrDestination(req, res, qr, unlockToken = '') {
  const { os } = parseUserAgent(req.headers['user-agent']);
  const { country } = extractGeoInfo(req);
  const lang = extractPrimaryLanguage(req);

  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  if (qr.qrMode === 'biolinks') {
    await logScan(req, qr, 'bio-page');
    return res.status(200).send(
      renderBioPage({
        title: qr.title,
        subtitle: qr.bioSubtitle,
        category: qr.category,
        links: qr.bioLinks,
        customCss: qr.bioCustomCss || '',
        accent: qr.style?.accentColor || '#0D9488',
      })
    );
  }

  if (qr.qrMode === 'vcard') {
    await logScan(req, qr, 'vcard');
    return res.status(200).send(
      renderVcardPage({ slug: qr.slug, vcard: qr.vcard || {}, accent: qr.style?.accentColor || '#0D9488', unlockToken })
    );
  }

  if (qr.qrMode === 'form') {
    await logScan(req, qr, 'form-view');
    return res.status(200).send(
      renderFormPage({ slug: qr.slug, title: qr.title, formConfig: qr.formConfig || {}, accent: qr.style?.accentColor || '#0D9488', unlockToken })
    );
  }

  const { url, routedTo } = resolveDestination(qr, os, country, lang);
  await logScan(req, qr, routedTo);

  if (qr.splashPage?.enabled) {
    return res.status(200).send(
      renderSplashPage({
        targetUrl: url,
        headline: qr.splashPage.headline || qr.title,
        message: qr.splashPage.message,
        delaySec: qr.splashPage.delaySec,
        accent: qr.style?.accentColor || '#0D9488',
        ga4Id: qr.trackingPixel?.ga4Id || '',
        metaPixelId: qr.trackingPixel?.metaPixelId || '',
      })
    );
  }

  if (qr.trackingPixel?.ga4Id || qr.trackingPixel?.metaPixelId) {
    return res.status(200).send(
      renderPixelRedirectPage({
        targetUrl: url,
        ga4Id: qr.trackingPixel.ga4Id,
        metaPixelId: qr.trackingPixel.metaPixelId,
      })
    );
  }

  return res.redirect(302, url);
}

function checkAvailability(qr) {
  const now = new Date();
  if (!qr.isActive) {
    if (qr.fallbackUrl) return { ok: false, fallback: qr.fallbackUrl };
    return {
      ok: false,
      status: 410,
      html: renderStatusPage({ badge: 'Paused', title: 'This QR Code is Currently Paused', message: 'The owner has temporarily disabled this dynamic link.', accent: qr.style?.accentColor || '#D97706' }),
    };
  }
  if (qr.startsAt && now < new Date(qr.startsAt)) {
    if (qr.fallbackUrl) return { ok: false, fallback: qr.fallbackUrl };
    return {
      ok: false,
      status: 200,
      html: renderStatusPage({ badge: 'Scheduled', title: 'This QR Code Opens Soon', message: `Scheduled activation: ${new Date(qr.startsAt).toLocaleString()}.`, accent: qr.style?.accentColor || '#0D9488' }),
    };
  }
  if (qr.expiresAt && now > new Date(qr.expiresAt)) {
    if (qr.fallbackUrl) return { ok: false, fallback: qr.fallbackUrl };
    return {
      ok: false,
      status: 410,
      html: renderStatusPage({ badge: 'Expired', title: 'This QR Code Has Expired', message: 'The validity window for this dynamic QR code has ended.', accent: '#DC2626' }),
    };
  }
  if (qr.maxScans && qr.scanCount >= qr.maxScans) {
    if (qr.fallbackUrl) return { ok: false, fallback: qr.fallbackUrl };
    return {
      ok: false,
      status: 410,
      html: renderStatusPage({ badge: 'Limit Reached', title: 'Scan Limit Reached', message: 'This dynamic QR code has reached its maximum allowed scans.', accent: '#DC2626' }),
    };
  }
  return { ok: true };
}

// Protected vCard download — cannot bypass PIN lock or paused/expired status via direct URL!
router.get('/:slug/vcard.vcf', async (req, res) => {
  try {
    await connectDB();
    const slug = String(req.params.slug || '').toLowerCase().trim();
    const qr = await QrCode.findOne({ slug });
    if (!qr || qr.qrMode !== 'vcard') return res.status(404).send('Not found');

    const avail = checkAvailability(qr);
    if (!avail.ok) return res.status(avail.status || 410).send('This contact card is unavailable.');

    if (qr.hasPin && !verifyPinUnlockToken(req.query.t, qr.slug)) {
      return res.status(403).send(renderPinGatePage({ slug: qr.slug, title: qr.title, accent: qr.style?.accentColor || '#0D9488', error: 'Enter the access PIN first to download this contact.' }));
    }

    const v = qr.vcard || {};
    const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${(v.fullName || qr.title).replace(/\r?\n/g, ' ')}`,
      v.company ? `ORG:${v.company.replace(/\r?\n/g, ' ')}` : '',
      v.role ? `TITLE:${v.role.replace(/\r?\n/g, ' ')}` : '',
      v.phone ? `TEL;TYPE=CELL:${v.phone.replace(/\r?\n/g, '')}` : '',
      v.email ? `EMAIL:${v.email.replace(/\r?\n/g, '')}` : '',
      v.website ? `URL:${v.website.replace(/\r?\n/g, '')}` : '',
      v.address ? `ADR:;;${v.address.replace(/\r?\n/g, ' ')};;;;` : '',
      'END:VCARD',
    ].filter(Boolean);

    res.setHeader('Content-Type', 'text/vcard; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${qr.slug}.vcf"`);
    res.setHeader('Cache-Control', 'no-store');
    return res.send(lines.join('\r\n'));
  } catch {
    return res.status(500).send('Could not generate vCard');
  }
});

// QR Form Submission Endpoint — enforces availability + PIN unlock token!
router.post('/:slug/submit', pinLimiter, async (req, res) => {
  try {
    await connectDB();
    const slug = String(req.params.slug || '').toLowerCase().trim();
    const qr = await QrCode.findOne({ slug });
    if (!qr || qr.qrMode !== 'form') {
      return res.status(404).send(renderStatusPage({ badge: '404', title: 'Form Not Found', message: 'This QR form does not exist.' }));
    }

    const avail = checkAvailability(qr);
    if (!avail.ok) {
      return res.status(avail.status || 410).send(avail.html || renderStatusPage({ badge: 'Closed', title: 'Form Closed', message: 'This form is no longer accepting responses.' }));
    }

    if (qr.hasPin && !verifyPinUnlockToken(req.body?.unlockToken, qr.slug)) {
      return res.status(403).send(renderPinGatePage({ slug: qr.slug, title: qr.title, accent: qr.style?.accentColor || '#0D9488', error: 'Please unlock this form with the PIN first.' }));
    }

    const name = String(req.body?.name || '').trim().slice(0, 100);
    if (!name) {
      return res.status(400).send(
        renderFormPage({ slug: qr.slug, title: qr.title, formConfig: qr.formConfig || {}, accent: qr.style?.accentColor || '#0D9488', error: 'Please enter your name.', unlockToken: String(req.body?.unlockToken || '') })
      );
    }

    const rawIp = extractClientIp(req);
    const entry = {
      submittedAt: new Date(),
      name,
      phone: String(req.body?.phone || '').trim().slice(0, 40),
      email: String(req.body?.email || '').trim().slice(0, 120),
      message: String(req.body?.message || '').trim().slice(0, 500),
      ip: qr.anonymizeIp ? anonymizeIp(rawIp) : rawIp,
    };

    await QrCode.updateOne(
      { _id: qr._id },
      { $push: { formResponses: { $each: [entry], $slice: -100 } } }
    );

    if (qr.webhookUrl) {
      await fireWebhook(qr.webhookUrl, { event: 'qr.form_submitted', slug: qr.slug, title: qr.title, ...entry });
    }

    return res.status(200).send(
      renderStatusPage({
        badge: 'Submitted',
        title: 'Response Received!',
        message: qr.formConfig?.thankYouMessage || 'Thank you! Your response has been recorded.',
        accent: qr.style?.accentColor || '#0D9488',
      })
    );
  } catch {
    return res.status(500).send(renderStatusPage({ badge: 'Error', title: 'Submission Failed', message: 'Please try again.', accent: '#DC2626' }));
  }
});

router.get('/:slug', async (req, res) => {
  try {
    await connectDB();
    const slug = String(req.params.slug || '').toLowerCase().trim();
    const qr = await QrCode.findOne({ slug }).select('+uniqueIps');
    if (!qr) return res.status(404).send(renderStatusPage({ badge: '404 Not Found', title: 'QR Code Not Found', message: 'This dynamic QR link does not exist.', accent: '#141413' }));

    if (qr.blockBots && isBotUserAgent(req.headers['user-agent'])) {
      return res.status(403).send('Automated bot access is disabled for this QR code.');
    }

    const avail = checkAvailability(qr);
    if (!avail.ok) {
      if (avail.fallback) {
        await logScan(req, qr, 'fallback');
        return res.redirect(302, avail.fallback);
      }
      return res.status(avail.status).send(avail.html);
    }

    if (qr.hasPin) {
      return res.status(200).send(renderPinGatePage({ slug: qr.slug, title: qr.title, accent: qr.style?.accentColor || '#0D9488' }));
    }

    return await serveQrDestination(req, res, qr);
  } catch {
    return res.status(500).send(renderStatusPage({ badge: 'Temporary Error', title: 'Unable to Redirect Right Now', message: 'Please try again in a moment.', accent: '#DC2626' }));
  }
});

router.post('/:slug/unlock', pinLimiter, async (req, res) => {
  try {
    await connectDB();
    const slug = String(req.params.slug || '').toLowerCase().trim();
    const qr = await QrCode.findOne({ slug }).select('+pinHash +uniqueIps');
    if (!qr) return res.status(404).send(renderStatusPage({ badge: '404 Not Found', title: 'QR Code Not Found', message: 'Link not found.' }));

    const avail = checkAvailability(qr);
    if (!avail.ok) {
      if (avail.fallback) {
        await logScan(req, qr, 'fallback');
        return res.redirect(302, avail.fallback);
      }
      return res.status(avail.status).send(avail.html);
    }

    const submittedPin = String(req.body?.pin || '').trim();
    if (!qr.pinHash || !verifyPin(submittedPin, qr.pinHash)) {
      return res.status(401).send(renderPinGatePage({ slug: qr.slug, title: qr.title, accent: qr.style?.accentColor || '#0D9488', error: 'Incorrect PIN. Please try again.' }));
    }

    const unlockToken = createPinUnlockToken(qr.slug);
    return await serveQrDestination(req, res, qr, unlockToken);
  } catch {
    return res.status(500).send(renderStatusPage({ badge: 'Temporary Error', title: 'Verification Failed', message: 'Please try again.', accent: '#DC2626' }));
  }
});

module.exports = router;
