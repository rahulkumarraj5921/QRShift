# QRShift — Dynamic QR Code Generator & Analytics Studio

A full-stack **Dynamic QR Code Generator** built with **Node.js, Express, and MongoDB Atlas (M0 Free Tier)** — designed to be safely hosted as a **public GitHub repository** and deployed for free on **Vercel** or **Render**.

## Why QRShift is Unique

- **True Dynamic Routing**: Every QR encodes `https://your-domain.com/r/<slug>`. Change the destination URL anytime from the dashboard without reprinting the QR code.
- **Smart Device-Aware Redirects**: Optionally route **Android** and **iOS** users to different URLs (e.g., Play Store vs. App Store) with a universal fallback link.
- **PIN-Protected QR Codes**: Lock private links with a salted `scrypt`-hashed PIN; scanners see a branded unlock screen before redirecting.
- **Expiry Date, Scan Limits & Instant Pause**: Schedule automatic expiration, cap maximum scans, or pause/resume any QR with one click.
- **Branded Print Poster Card Export**: Customize QR colors, accent bar, and CTA badge, then download as **PNG**, **SVG**, or a **Print-Ready Branded Card**.
- **MongoDB Atlas M0 (512 MB) Optimized Analytics**: Tracks total scans, 7-day daily trends, device/OS breakdown, and caps recent scan logs to the latest 50 entries via `$slice` so your free database stays lean.
- **Public-GitHub Safe**: Zero hardcoded secrets, `.env` ignored via `.gitignore`, and optional `ADMIN_PASSCODE` dashboard protection.

---

## Step 1: Set Up MongoDB Atlas (Free Forever M0 Plan)

1. Create a free account at [MongoDB Atlas](https://www.mongodb.com/pricing) and deploy an **M0 Free Cluster** (512 MB storage, $0 forever, no credit card required — see [MongoDB Atlas Free Cluster Docs](https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/)).
2. Under **Database Access**, create a database user with a strong password.
3. Under **Network Access**, add IP address `0.0.0.0/0` (required so cloud servers like Vercel or Render can connect).
4. Click **Connect → Drivers** and copy your connection string (`MONGODB_URI`).

---

## Step 2: Run Locally

```bash
npm install
cp .env.example .env
# Edit .env with your MONGODB_URI and ADMIN_PASSCODE
npm run dev
```

Open `http://localhost:3000`.

---

## Step 3: Push Safely to a Public GitHub Repository

1. Verify `.env` is **not** tracked (`git status` should never list `.env` — `.gitignore` already excludes it).
2. Push to your public GitHub repo:

```bash
git init
git add .
git commit -m "Initial commit: QRShift Dynamic QR Studio"
git branch -M main
git remote add origin https://github.com/<your-username>/qrshift.git
git push -u origin main
```

---

## Step 4: Deploy Free Server (Vercel Recommended or Render)

### Option A: Vercel (Recommended for Fast QR Redirects)
- **Why**: [Vercel's Hobby plan](https://vercel.com/docs/plans/hobby) is free for personal/non-commercial projects, requires no credit card, and uses serverless functions so QR scans redirect quickly without a 30–60 second sleep delay.
- **Steps**:
  1. Go to [Vercel](https://vercel.com/) and import your public GitHub repository.
  2. Add Environment Variables: `MONGODB_URI`, `BASE_URL` (your `https://your-app.vercel.app` URL), `ADMIN_PASSCODE`, `SESSION_SECRET`, and `NODE_ENV=production`.
  3. Click **Deploy** (`vercel.json` is already configured).

### Option B: Render (Familiar Express Web Service)
- **Why**: [Render's Free tier](https://render.com/docs/free) provides 750 free instance-hours/month with no credit card required (note: free web services spin down after 15 minutes of inactivity and take ~30–60 seconds to wake on the first scan).
- **Steps**:
  1. Go to [Render](https://render.com/) → **New → Web Service** (or **Blueprint** using `render.yaml`) and connect your public GitHub repo.
  2. Set **Build Command**: `npm install` and **Start Command**: `npm start`.
  3. Add Environment Variables: `MONGODB_URI`, `BASE_URL` (your `https://your-app.onrender.com` URL), `ADMIN_PASSCODE`, `SESSION_SECRET`, and `NODE_ENV=production`.
  4. Click **Create Web Service**.
