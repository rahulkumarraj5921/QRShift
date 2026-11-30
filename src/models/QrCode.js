const mongoose = require('mongoose');

const scanLogSchema = new mongoose.Schema(
  {
    timestamp: { type: Date, default: Date.now },
    device: { type: String, enum: ['Mobile', 'Tablet', 'Desktop', 'Other'], default: 'Other' },
    os: { type: String, default: 'Unknown' },
    browser: { type: String, default: 'Unknown' },
    routedTo: { type: String, default: 'default' },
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
      enum: ['General', 'Business', 'Event', 'Education', 'Social', 'Menu', 'App'],
      default: 'General',
    },
    targetUrl: {
      type: String,
      required: true,
      trim: true,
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
    // Dynamic controls
    isActive: {
      type: Boolean,
      default: true,
    },
    expiresAt: {
      type: Date,
      default: null,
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
    // Custom QR visual styling
    style: {
      fgColor: { type: String, default: '#141413' },
      bgColor: { type: String, default: '#FFFFFF' },
      ctaText: { type: String, default: 'SCAN ME', maxlength: 28 },
      accentColor: { type: String, default: '#0D9488' },
    },
    // Lightweight analytics optimized for MongoDB Atlas M0 (512 MB free tier)
    scanCount: {
      type: Number,
      default: 0,
    },
    lastScannedAt: {
      type: Date,
      default: null,
    },
    // Map of YYYY-MM-DD -> count
    dailyStats: {
      type: Map,
      of: Number,
      default: {},
    },
    // Capped at last 50 scans on update via $slice to keep storage tiny
    recentScans: {
      type: [scanLogSchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.models.QrCode || mongoose.model('QrCode', qrCodeSchema);
