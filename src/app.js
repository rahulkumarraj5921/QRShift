require('dotenv').config();
const path = require('path');
const express = require('express');
const helmet = require('helmet');

const apiRoutes = require('./routes/api');
const redirectRoutes = require('./routes/redirect');

const app = express();

// Trust reverse proxy headers (required for Render, Vercel, etc.)
app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);

// 300kb limit allows small compressed base64 center logo images safely
app.use(express.json({ limit: '300kb' }));
app.use(express.urlencoded({ extended: false }));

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
