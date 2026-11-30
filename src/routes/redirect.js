const express = require('express');
const QrCode = require('../models/QrCode');
const { connectDB } = require('../config/db');
const { createRateLimiter } = require('../middleware/rateLimit');
const {
  parseUserAgent,
  verifyPin,
  extractClientIp,
  extractGeoInfo,
  appendUtmParams,
} = require('../utils/security');
const { renderStatusPage, renderPinGatePage, renderBioPage } = require('../utils/pages');

const router = express.Router();
const pinLimiter = createRateLimiter({
  windowMs: 10 * 60_000,
  max: 15,
  message: 'Too many PIN attempts. Please wait a few minutes.',
});

function resolveDestination(qr, os) {
  // 1. OS-specific routing takes priority
  if (os === 'iOS' && qr.iosUrl) {
    return { url: appendUtmParams(qr.iosUrl, qr.utm), routedTo: 'ios' };
  }
  if (os === 'Android' && qr.androidUrl) {
    return { url: appendUtmParams(qr.androidUrl, qr.utm), routedTo: 'android' };
  }

  // 2. A/B Split Testing
  if (qr.abTestUrl && qr.abSplitPercent > 0) {
    const roll = Math.random() * 100;
    if (roll < qr.abSplitPercent) {
      return { url: appendUtmParams(qr.abTestUrl, qr.utm), routedTo: 'variant-B' };
    }
    return { url: appendUtmParams(qr.targetUrl, qr.utm), routedTo: 'variant-A' };
  }

  // 3. Default destination
  return { url: appendUtmParams(qr.targetUrl, qr.utm), routedTo: 'default' };
}

async function logScan(req, qr, routedTo) {
  const { device, os, browser } = parseUserAgent(req.headers['user-agent']);
  const ip = extractClientIp(req);
  const { city, country } = extractGeoInfo(req);
  const referrer = String(req.headers.referer || '').slice(0, 120);
  const todayKey = new Date().toISOString().slice(0, 10);

  // Check if this IP is new for this QR code (to track unique scanners accurately)
  const isNewIp = ip !== 'Unknown' && !(qr.uniqueIps || []).includes(ip);

  const updateOps = {
    $inc: {
      scanCount: 1,
      [`dailyStats.${todayKey}`]: 1,
      ...(isNewIp ? { uniqueScans: 1 } : {}),
    },
    $set: { lastScannedAt: new Date() },
    $push: {
      recentScans: {
        $each: [{ timestamp: new Date(), ip, city, country, device, os, browser, routedTo, referrer }],
        $slice: -100,
      },
      ...(isNewIp
        ? {
            uniqueIps: {
              $each: [ip],
              $slice: -500,
            },
          }
        : {}),
    },
  };

  await QrCode.updateOne({ _id: qr._id }, updateOps);
}

async function serveQrDestination(req, res, qr) {
  const { os } = parseUserAgent(req.headers['user-agent']);

  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  if (qr.qrMode === 'biolinks') {
    await logScan(req, qr, 'bio-page');
    return res.status(200).send(
      renderBioPage({
        title: qr.title,
        subtitle: qr.bioSubtitle,
        category: qr.category,
        links: qr.bioLinks,
        accent: qr.style?.accentColor || '#0D9488',
      })
    );
  }

  const { url, routedTo } = resolveDestination(qr, os);
  await logScan(req, qr, routedTo);
  return res.redirect(302, url);
}

function checkAvailability(qr) {
  const now = new Date();

  if (!qr.isActive) {
    if (qr.fallbackUrl) return { ok: false, fallback: qr.fallbackUrl };
    return {
      ok: false,
      status: 410,
      html: renderStatusPage({
        badge: 'Paused',
        title: 'This QR Code is Currently Paused',
        message: 'The owner has temporarily disabled this dynamic link. Please check back later.',
        accent: qr.style?.accentColor || '#D97706',
      }),
    };
  }

  if (qr.startsAt && now < new Date(qr.startsAt)) {
    if (qr.fallbackUrl) return { ok: false, fallback: qr.fallbackUrl };
    return {
      ok: false,
      status: 200,
      html: renderStatusPage({
        badge: 'Scheduled',
        title: 'This QR Code Opens Soon',
        message: `Scheduled activation: ${new Date(qr.startsAt).toLocaleString()}. Please scan again once active.`,
        accent: qr.style?.accentColor || '#0D9488',
      }),
    };
  }

  if (qr.expiresAt && now > new Date(qr.expiresAt)) {
    if (qr.fallbackUrl) return { ok: false, fallback: qr.fallbackUrl };
    return {
      ok: false,
      status: 410,
      html: renderStatusPage({
        badge: 'Expired',
        title: 'This QR Code Has Expired',
        message: 'The scheduled validity window for this dynamic QR code has ended.',
        accent: '#DC2626',
      }),
    };
  }

  if (qr.maxScans && qr.scanCount >= qr.maxScans) {
    if (qr.fallbackUrl) return { ok: false, fallback: qr.fallbackUrl };
    return {
      ok: false,
      status: 410,
      html: renderStatusPage({
        badge: 'Limit Reached',
        title: 'Scan Limit Reached',
        message: 'This dynamic QR code has reached its maximum allowed number of scans.',
        accent: '#DC2626',
      }),
    };
  }

  return { ok: true };
}

// Dynamic QR Redirect Entry Point: /r/:slug
router.get('/:slug', async (req, res) => {
  try {
    await connectDB();
    const slug = String(req.params.slug || '').toLowerCase().trim();
    const qr = await QrCode.findOne({ slug }).select('+uniqueIps');

    if (!qr) {
      return res.status(404).send(
        renderStatusPage({
          badge: '404 Not Found',
          title: 'QR Code Not Found',
          message: 'This dynamic QR link does not exist or may have been removed.',
          accent: '#141413',
        })
      );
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
      return res.status(200).send(
        renderPinGatePage({
          slug: qr.slug,
          title: qr.title,
          accent: qr.style?.accentColor || '#0D9488',
        })
      );
    }

    return await serveQrDestination(req, res, qr);
  } catch (err) {
    return res.status(500).send(
      renderStatusPage({
        badge: 'Temporary Error',
        title: 'Unable to Redirect Right Now',
        message: 'Please try scanning again in a moment.',
        accent: '#DC2626',
      })
    );
  }
});

// PIN Verification Endpoint: POST /r/:slug/unlock
router.post('/:slug/unlock', pinLimiter, async (req, res) => {
  try {
    await connectDB();
    const slug = String(req.params.slug || '').toLowerCase().trim();
    const qr = await QrCode.findOne({ slug }).select('+pinHash +uniqueIps');

    if (!qr) {
      return res.status(404).send(
        renderStatusPage({
          badge: '404 Not Found',
          title: 'QR Code Not Found',
          message: 'This dynamic QR link does not exist.',
        })
      );
    }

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
      return res.status(401).send(
        renderPinGatePage({
          slug: qr.slug,
          title: qr.title,
          accent: qr.style?.accentColor || '#0D9488',
          error: 'Incorrect PIN. Please try again.',
        })
      );
    }

    return await serveQrDestination(req, res, qr);
  } catch (err) {
    return res.status(500).send(
      renderStatusPage({
        badge: 'Temporary Error',
        title: 'Verification Failed',
        message: 'Please try again in a moment.',
        accent: '#DC2626',
      })
    );
  }
});

module.exports = router;
