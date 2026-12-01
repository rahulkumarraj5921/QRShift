require('dotenv').config();
const path = require('path');
const express = require('express');
const helmet = require('helmet');

const apiRoutes = require('./routes/api');
const redirectRoutes = require('./routes/redirect');
const { createRateLimiter } = require('./middleware/rateLimit');
const { verifyDeveloperApiKey } = require('./middleware/auth');

const app = express();

// Hide Express stack fingerprint
app.disable('x-powered-by');

// Trust reverse proxy headers (required for Render, Vercel, etc.)
app.set('trust proxy', 1);

// Strict Security Headers (allow Firebase Google Auth popups via same-origin-allow-popups)
app.use(
  helmet({
    contentSecurityPolicy: false,
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    crossOriginEmbedderPolicy: false,
  })
);

app.use((_req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  next();
});

// 300kb limit allows small compressed base64 center logo images safely
app.use(express.json({ limit: '300kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));

// NoSQL Operator Injection Firewall: recursively strip keys starting with '$' or containing '.'
function stripMongoOperators(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i++) obj[i] = stripMongoOperators(obj[i]);
    return obj;
  }
  for (const key of Object.keys(obj)) {
    if (key.startsWith('$') || key.includes('.')) {
      delete obj[key];
    } else {
      obj[key] = stripMongoOperators(obj[key]);
    }
  }
  return obj;
}

app.use((req, _res, next) => {
  if (req.body && typeof req.body === 'object') stripMongoOperators(req.body);
  if (req.query && typeof req.query === 'object') stripMongoOperators(req.query);
  next();
});

// Strict Cache-Control + Same-Origin CSRF Guard on all /api routes
const globalApiLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 120,
  message: 'Too many API requests. Please wait a moment.',
});

app.use('/api', globalApiLimiter, (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');

  // Same-origin CSRF protection for cookie-authenticated mutating requests
  if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method) && !verifyDeveloperApiKey(req)) {
    const host = (req.headers['x-forwarded-host'] || req.get('host') || '').toLowerCase();
    const origin = req.headers.origin;
    const referer = req.headers.referer;
    const source = origin || referer;
    if (source && host) {
      try {
        const parsed = new URL(source);
        if (parsed.host.toLowerCase() !== host) {
          return res.status(403).json({ error: 'Cross-site request blocked for security.' });
        }
      } catch {
        return res.status(403).json({ error: 'Invalid request origin.' });
      }
    }
  }
  return next();
});

const publicDir = path.join(__dirname, '..', 'public');
app.use(express.static(publicDir));

// Dynamic QR Redirects (/r/:slug)
app.use('/r', redirectRoutes);

// REST API (/api/...)
app.use('/api', apiRoutes);

// Fallback to studio UI
app.get('*', (_req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

module.exports = app;
