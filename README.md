# QRShift Cloud — Multi-User Dynamic QR Studio (Firebase Auth + MongoDB Atlas + Vercel)

**QRShift Cloud (v7)** is a full-stack, multi-user **Dynamic QR Code Generator, Link Shortener, Bio-Link Builder, Digital Business Card (vCard), WiFi QR Studio, Lead Form Collector, and Real-Time Scanner IP Analytics** platform.

Every user signs in with **Google** or **Email & Password** via **Firebase Authentication (Free Spark Plan)** and gets their own private workspace — each email ONLY sees, edits, and tracks the QR codes they created.

---

## Firebase Free Plan (Spark) Setup Guide

1. Go to [Firebase Console](https://console.firebase.google.com/) and create a new project on the **Spark (No-Cost) Plan** ([free up to 50,000 monthly active users for Email/Password & Google Sign-In](https://firebase.google.com/pricing), no credit card needed).
2. Open **Build → Authentication → Get started** and enable:
   - **Email/Password**
   - **Google** (choose your support email and save)
3. Under **Authentication → Settings → Authorized domains**, click **Add domain** and add your Vercel domain (e.g. `qr-shift-ashy.vercel.app`).
4. Go to **Project Settings (gear icon) → Your apps → Add Web App (`</>`)**, register the app, and copy these 4 values from `firebaseConfig`:
   - `FIREBASE_API_KEY` (`apiKey`)
   - `FIREBASE_AUTH_DOMAIN` (`authDomain`)
   - `FIREBASE_PROJECT_ID` (`projectId`)
   - `FIREBASE_APP_ID` (`appId`)
5. Add those 4 variables in **Vercel → Settings → Environment Variables** (alongside `MONGODB_URI`, `BASE_URL`, `SESSION_SECRET`, `NODE_ENV=production`, and optional `ADMIN_EMAIL` for viewing legacy pre-Firebase QRs), then **Redeploy**.

---

## Complete Feature Highlights

- **Multi-User Per-Email Isolation:** Verified via Google Identity Toolkit + HMAC-signed HttpOnly cookies (zero heavy `firebase-admin` package needed).
- **7 QR Modes:** Dynamic URL, WhatsApp, UPI Pay, WiFi, Multi-Link Bio (+ Custom CSS), Digital Business Card (vCard + `.vcf`), and Built-In QR Lead Form (+ Leads CSV).
- **Luxury QR Designer:** 8 Dot Patterns, 6 Corner Eye Styles, 2-Color Gradients (4 directions), Center Logo Image Upload (Rounded/Circle + Small/Medium/Large), Live WCAG Scanability Contrast Meter, Dark/Light Studio Theme, 4 White-Label Print Card Frames, and 12-Up A4 Sticker Sheet Printer.
- **Enterprise Routing & Analytics:** Geo-Targeting, Language Targeting, Dayparting (IST), Android/iOS Routing, A/B Split Testing, Branded Splash Page, Block Bots, Schedule/Expiry/Max Scans/Burn-After-Scan, PIN Lock, Scan Webhooks, GA4/Meta Pixels, Auto-UTM, Bulk Generator (50 QRs), Folders & Tags, and Scanner IP + City/Country + CSV Exports.
