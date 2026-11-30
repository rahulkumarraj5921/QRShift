const mongoose = require('mongoose');

const scanLogSchema = new mongoose.Schema(
  {
    timestamp: { type: Date, default: Date.now },
    ip: { type: String, default: 'Unknown' },
    city: { type: String, default: '' },
    country: { type: String, default: '' },
    device: { type: String, enum: ['Mobile', 'Tablet', 'Desktop', 'Other'], default: 'Other' },
    os: { type: String, default: 'Unknown' },
    browser: { type: String, default: 'Unknown' },
    routedTo: { type: String, default: 'default' },
    referrer: { type: String, default: '' },
  },
  { _id: false }
);

const bioLinkSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 50 },
    url: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { _id: false }
);

const qrCodeSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
      minlength: 2,
      maxlength: 48,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    category: {
      type: String,
      enum: ['General', 'Business', 'Event', 'Education', 'Social', 'Menu', 'App', 'Payment'],
      default: 'General',
    },
    // Premium Mode: 'redirect' (URL/WhatsApp/UPI/Phone) or 'biolinks' (Multi-Link Mini Page)
    qrMode: {
      type: String,
      enum: ['redirect', 'biolinks'],
      default: 'redirect',
    },
    targetUrl: {
      type: String,
      default: '',
      trim: true,
    },
    // Multi-Link Bio Page fields
    bioSubtitle: {
      type: String,
      default: '',
      trim: true,
      maxlength: 160,
    },
    bioLinks: {
      type: [bioLinkSchema],
      default: [],
    },
    // Optional smart device-based routing
    iosUrl: {
      type: String,
      default: '',
      trim: true,
    },
    androidUrl: {
      type: String,
      default: '',
      trim: true,
    },
    // Premium A/B Split Testing
    abTestUrl: {
      type: String,
      default: '',
      trim: true,
    },
    abSplitPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    // Premium Auto-UTM Tracking
    utm: {
      source: { type: String, default: '', trim: true, maxlength: 60 },
      medium: { type: String, default: '', trim: true, maxlength: 60 },
      campaign: { type: String, default: '', trim: true, maxlength: 80 },
    },
    // Dynamic Schedule & Fallback Controls
    isActive: {
      type: Boolean,
      default: true,
    },
    startsAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    fallbackUrl: {
      type: String,
      default: '',
      trim: true,
    },
    maxScans: {
      type: Number,
      default: null,
      min: 1,
    },
    // Optional PIN lock (stored as salted scrypt hash)
    pinHash: {
      type: String,
      default: null,
      select: false,
    },
    hasPin: {
      type: Boolean,
      default: false,
    },
    // Custom QR visual styling + Center Logo Badge
    style: {
      fgColor: { type: String, default: '#141413' },
      bgColor: { type: String, default: '#FFFFFF' },
      ctaText: { type: String, default: 'SCAN ME', maxlength: 28 },
      accentColor: { type: String, default: '#0D9488' },
      logoText: { type: String, default: '', maxlength: 6 },
    },
    // Lightweight analytics optimized for MongoDB Atlas M0 (512 MB free tier)
    scanCount: {
      type: Number,
      default: 0,
    },
    uniqueScans: {
      type: Number,
      default: 0,
    },
    // Stores up to 500 unique IPs per QR to compute unique scanner counts cleanly
    uniqueIps: {
      type: [String],
      default: [],
      select: false,
    },
    lastScannedAt: {
      type: Date,
      default: null,
    },
    dailyStats: {
      type: Map,
      of: Number,
      default: {},
    },
    // Capped at last 100 scans via $slice to keep MongoDB Atlas M0 lean
    recentScans: {
      type: [scanLogSchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.models.QrCode || mongoose.model('QrCode', qrCodeSchema);
