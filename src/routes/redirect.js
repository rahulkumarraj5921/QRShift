const express = require('express');
const QrCode = require('../models/QrCode');
const { connectDB } = require('../config/db');
const { createRateLimiter } = require('../middleware/rateLimit');
const { parseUserAgent, verifyPin } = require('../utils/security');
const { renderStatusPage, renderPinGatePage } = require('../utils/pages');

const router = express.Router();
const pinLimiter = createRateLimiter({
  windowMs: 10 * 60_000,
  max: 15,
  message: 'Too many PIN attempts. Please wait a few minutes.',
});

function resolveDestination(qr, os) {
  if (os === 'iOS' && qr.iosUrl) {
    return { url: qr.iosUrl, routedTo: 'ios' };
  }
  if (os === 'Android' && qr.androidUrl) {
    return { url: qr.androidUrl, routedTo: 'android' };
  }
  return { url: qr.targetUrl, routedTo: 'default' };
}

async function recordScanAndRedirect(req, res, qr) {
  const { device, os, browser } = parseUserAgent(req.headers['user-agent']);
  const { url, routedTo } = resolveDestination(qr, os);
  const todayKey = new Date().toISOString().slice(0, 10);

  // Atomic update with $slice: -50 to keep MongoDB Atlas 512MB free tier lean
  await QrCode.updateOne(
    { _id: qr._id },
    {
      $inc: {
        scanCount: 1,
        [`dailyStats.${todayKey}`]: 1,
      },
      $set: { lastScannedAt: new Date() },
      $push: {
        recentScans: {
          $each: [{ timestamp: new Date(), device, os, browser, routedTo }],
          $slice: -50,
        },
      },
    }
  );

  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  return res.redirect(302, url);
}

function checkAvailability(qr) {
  if (!qr.isActive) {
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

  if (qr.expiresAt && new Date() > new Date(qr.expiresAt)) {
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
    const qr = await QrCode.findOne({ slug });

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

    return await recordScanAndRedirect(req, res, qr);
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
    const qr = await QrCode.findOne({ slug }).select('+pinHash');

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

    return await recordScanAndRedirect(req, res, qr);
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
