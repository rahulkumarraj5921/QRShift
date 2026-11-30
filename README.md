# QRShift Enterprise — Open-Source Dynamic QR Code, Forms & IP Analytics Studio

**QRShift Enterprise (v6)** is a full-stack, white-label **Dynamic QR Code Generator, Link Shortener, Bio-Link Builder, Digital Business Card (vCard), WiFi QR Studio, Lead Form Collector, and Real-Time Scanner IP Analytics** platform built with **Node.js, Express, and MongoDB Atlas (M0 Free Tier)**.

---

## Complete Feature List

### 1. 7 Multi-Type QR Modes
- **Dynamic Website URL:** Edit destination anytime without reprinting.
- **WhatsApp Direct Chat:** Pre-filled `wa.me` chat links.
- **UPI Payment QR:** Instant `upi://pay` links with payee name & optional amount.
- **WiFi QR:** One-scan WiFi connect (`WPA/WPA2`, `WEP`, or Open).
- **Multi-Link Bio Page:** Mobile landing page with up to 6 buttons + **Custom CSS**.
- **Digital Business Card (vCard):** Hosted contact profile + 1-click **Save Contact (`.vcf`)**.
- **Built-In QR Form / Lead Collector:** Collect leads, registrations, or feedback directly from a QR scan, view responses in the dashboard, and download **Leads CSV**.

### 2. Luxury QR Visual Designer & Print Exports
- **8 Dot Patterns:** `Fluid Liquid`, `Rounded`, `Circular Dots`, `Vertical Pill Bars`, `4-Point Sparkle Star`, `Luxury Diamond`, `Classy Leaf`, `Classic Square`.
- **6 Corner Finder Eye Styles:** `Asymmetric Leaf`, `Rounded`, `Circle`, `Squircle Cushion`, `Square + Circle Pupil`, `Sharp Square` + independent **Eye Color**.
- **2-Color Gradient Ink + 4 Directions:** `Diagonal`, `Horizontal`, `Vertical`, `Radial Glow`.
- **Center Logo Studio:** Upload **PNG/JPG/WebP** image (auto-compressed to 140×140) or text/emoji, with **Logo Shape** (`Rounded Square` / `Perfect Circle`) and **Logo Size** (`Small` / `Medium` / `Large`).
- **Live Scanability Contrast Meter:** Real-time WCAG contrast checker warning if colors are too light for phones to scan.
- **4 Print Card Frames & A4 Sticker Sheet:** `Clean Editorial`, `Bold Header Banner`, `Dark Luxury`, `Minimal Clean` — export **Styled PNG (1024×1024)**, **Vector SVG**, **Clean Print Card PNG** (no URL under `SCAN ME`, no watermark), or **A4 12-Up Printable Sticker Sheet**.
- **Dark / Light Studio Theme** + **Reusable Design Templates** + **Custom Browser Favicon (`favicon.svg`)**.

### 3. Enterprise Smart Routing, Security & Automation
- **Geo-Targeting (Country Routing)** & **Language Targeting (`Accept-Language`)**
- **Time-of-Day Routing (Dayparting, IST)** & **Device/OS Targeting (Android / iOS)**
- **A/B Split Testing**, **Branded Splash Page**, & **Block Automated Bots**
- **Schedule (`startsAt` / `expiresAt`), Max Scans, Burn-After-Scan (1-use), Fallback URL & PIN Lock**
- **Scanner IP Address + City/Country + Unique Scanners + Per-QR & Master CSV Exports**
- **Bulk Dynamic QR Generator (up to 50 QRs at once)**, **Folders & `#Tags`**, **Real-Time Scan Webhooks**, **Auto-UTM**, **GA4/Meta Pixels**, & **Developer API Key**.

---

## Folder Structure

```text
qrshift/
├── api/index.js              # Vercel Serverless entry point
├── public/
│   ├── favicon.svg           # Custom vector browser tab logo
│   ├── index.html            # Enterprise Studio UI
│   ├── css/styles.css        # Light & Dark mode theme + Print Card styles
│   └── js/app.js             # Designer, Contrast Meter, Form Leads, A4 Printer
├── src/
│   ├── app.js                # Express app & Helmet security
│   ├── server.js             # Local & Render server entry point
│   ├── config/db.js          # Cached MongoDB Atlas connector
│   ├── middleware/
│   │   ├── auth.js           # Signed Admin Passcode cookies + Developer API Key
│   │   └── rateLimit.js      # In-memory rate limiter
│   ├── models/QrCode.js      # Mongoose schema (Atlas M0 512MB optimized)
│   ├── routes/
│   │   ├── api.js            # REST API (CRUD, Bulk, CSV Exports, Styled SVG)
│   │   └── redirect.js       # Smart Redirect, Form Submit, vCard & Webhooks
│   └── utils/
│       ├── pages.js          # Bio, vCard, Form, Splash, PIN & Status templates
│       ├── qrRenderer.js     # Vector QR SVG renderer (8 dots, 6 eyes, 4 grads)
│       └── security.js       # Validation, Bot blocker, IP/Geo/Lang, scrypt PIN
├── .env.example
├── .gitignore
├── package.json
├── render.yaml
├── vercel.json
└── README.md
```

---

## Free Deployment (Vercel + MongoDB Atlas M0)

1. Create a free **MongoDB Atlas M0 Cluster** (512 MB permanent free storage) and whitelist `0.0.0.0/0` in **Network Access**.
2. Push this project to a **public GitHub repository** (never commit `.env`).
3. Import into **[Vercel](https://vercel.com/)** (Free Hobby Plan) and set Environment Variables:
   - `MONGODB_URI`, `BASE_URL` (e.g. `https://qr-shift-ashy.vercel.app`), `ADMIN_PASSCODE`, `SESSION_SECRET`, `NODE_ENV=production` (and optional `API_KEY`).
4. Click **Deploy**.
