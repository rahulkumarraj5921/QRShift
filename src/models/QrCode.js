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

const formResponseSchema = new mongoose.Schema(
  {
    submittedAt: { type: Date, default: Date.now },
    name: { type: String, default: '', trim: true, maxlength: 100 },
    phone: { type: String, default: '', trim: true, maxlength: 40 },
    email: { type: String, default: '', trim: true, maxlength: 120 },
    message: { type: String, default: '', trim: true, maxlength: 500 },
    ip: { type: String, default: 'Unknown' },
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

const countryRuleSchema = new mongoose.Schema(
  {
    countryCode: { type: String, required: true, uppercase: true, trim: true, maxlength: 3 },
    url: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { _id: false }
);

const languageRuleSchema = new mongoose.Schema(
  {
    langCode: { type: String, required: true, lowercase: true, trim: true, maxlength: 5 },
    url: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { _id: false }
);

const qrCodeSchema = new mongoose.Schema(
  {
    // Multi-User Ownership (Firebase Auth UID & Email)
    ownerUid: { type: String, default: '', index: true, trim: true },
    ownerEmail: { type: String, default: '', lowercase: true, index: true, trim: true },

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
    title: { type: String, required: true, trim: true, maxlength: 80 },
    category: {
      type: String,
      enum: ['General', 'Business', 'Event', 'Education', 'Social', 'Menu', 'App', 'Payment', 'WiFi', 'Form'],
      default: 'General',
    },
    folder: { type: String, default: 'Default', trim: true, maxlength: 40 },
    tags: { type: [String], default: [] },
    qrMode: {
      type: String,
      enum: ['redirect', 'biolinks', 'vcard', 'wifi', 'form'],
      default: 'redirect',
    },
    targetUrl: { type: String, default: '', trim: true },
    wifi: {
      ssid: { type: String, default: '', trim: true, maxlength: 64 },
      password: { type: String, default: '', trim: true, maxlength: 64 },
      encryption: { type: String, enum: ['WPA', 'WEP', 'nopass'], default: 'WPA' },
    },
    bioSubtitle: { type: String, default: '', trim: true, maxlength: 160 },
    bioLinks: { type: [bioLinkSchema], default: [] },
    bioCustomCss: { type: String, default: '', maxlength: 1500 },
    vcard: {
      fullName: { type: String, default: '', trim: true, maxlength: 80 },
      role: { type: String, default: '', trim: true, maxlength: 80 },
      company: { type: String, default: '', trim: true, maxlength: 80 },
      phone: { type: String, default: '', trim: true, maxlength: 30 },
      email: { type: String, default: '', trim: true, maxlength: 100 },
      website: { type: String, default: '', trim: true, maxlength: 300 },
      address: { type: String, default: '', trim: true, maxlength: 160 },
    },
    formConfig: {
      subtitle: { type: String, default: '', trim: true, maxlength: 200 },
      askPhone: { type: Boolean, default: true },
      askEmail: { type: Boolean, default: true },
      customFieldLabel: { type: String, default: 'Message / Query', trim: true, maxlength: 60 },
      thankYouMessage: { type: String, default: 'Thank you! Your response has been recorded.', trim: true, maxlength: 200 },
    },
    formResponses: { type: [formResponseSchema], default: [] },
    iosUrl: { type: String, default: '', trim: true },
    androidUrl: { type: String, default: '', trim: true },
    countryRules: { type: [countryRuleSchema], default: [] },
    languageRules: { type: [languageRuleSchema], default: [] },
    timeRouting: {
      enabled: { type: Boolean, default: false },
      startHour: { type: Number, default: 9, min: 0, max: 23 },
      endHour: { type: Number, default: 18, min: 0, max: 23 },
      activeUrl: { type: String, default: '', trim: true },
    },
    abTestUrl: { type: String, default: '', trim: true },
    abSplitPercent: { type: Number, default: 0, min: 0, max: 100 },
    splashPage: {
      enabled: { type: Boolean, default: false },
      headline: { type: String, default: '', trim: true, maxlength: 90 },
      message: { type: String, default: '', trim: true, maxlength: 240 },
      delaySec: { type: Number, default: 3, min: 1, max: 10 },
    },
    blockBots: { type: Boolean, default: false },
    anonymizeIp: { type: Boolean, default: false },
    webhookUrl: { type: String, default: '', trim: true, maxlength: 400 },
    utm: {
      source: { type: String, default: '', trim: true, maxlength: 60 },
      medium: { type: String, default: '', trim: true, maxlength: 60 },
      campaign: { type: String, default: '', trim: true, maxlength: 80 },
    },
    trackingPixel: {
      ga4Id: { type: String, default: '', trim: true, maxlength: 30 },
      metaPixelId: { type: String, default: '', trim: true, maxlength: 30 },
    },
    isActive: { type: Boolean, default: true },
    startsAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
    fallbackUrl: { type: String, default: '', trim: true },
    maxScans: { type: Number, default: null, min: 1 },
    pinHash: { type: String, default: null, select: false },
    hasPin: { type: Boolean, default: false },
    style: {
      fgColor: { type: String, default: '#141413' },
      fgColor2: { type: String, default: '#0D9488' },
      gradientEnabled: { type: Boolean, default: false },
      gradientDirection: { type: String, enum: ['diagonal', 'horizontal', 'vertical', 'radial'], default: 'diagonal' },
      bgColor: { type: String, default: '#FFFFFF' },
      eyeColor: { type: String, default: '#141413' },
      dotStyle: { type: String, enum: ['square', 'rounded', 'dots', 'fluid', 'bars', 'diamond', 'star', 'classy'], default: 'rounded' },
      eyeStyle: { type: String, enum: ['square', 'rounded', 'circle', 'leaf', 'cushion', 'dot-in-square'], default: 'rounded' },
      frameStyle: { type: String, enum: ['clean', 'banner', 'dark', 'minimal'], default: 'clean' },
      quietZone: { type: String, enum: ['compact', 'normal', 'wide'], default: 'normal' },
      ctaText: { type: String, default: 'SCAN ME', maxlength: 28 },
      accentColor: { type: String, default: '#0D9488' },
      logoText: { type: String, default: '', maxlength: 6 },
      logoImage: { type: String, default: '' },
      logoShape: { type: String, enum: ['rounded', 'circle'], default: 'rounded' },
      logoSize: { type: String, enum: ['small', 'medium', 'large'], default: 'medium' },
    },
    scanCount: { type: Number, default: 0 },
    uniqueScans: { type: Number, default: 0 },
    uniqueIps: { type: [String], default: [], select: false },
    lastScannedAt: { type: Date, default: null },
    dailyStats: { type: Map, of: Number, default: {} },
    recentScans: { type: [scanLogSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.models.QrCode || mongoose.model('QrCode', qrCodeSchema);
