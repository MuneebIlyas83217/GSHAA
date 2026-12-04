# GSHA Company Directory Platform (MERN Stack)

Official web platform for the **Gujranwala Software Houses Association (GSHA)**, built according to **Product Requirements – Draft v0.3 (Phase 1 MVP)** using **MongoDB, Express.js, React, and Node.js**.

## Implemented Phase 1 Features

- **Accounts & Onboarding (`PL-ACC-01` – `PL-ACC-05`)**:
  - Company registration with business email verification and pending-review hold.
  - Optional buyer registration (browse without login, save shortlists, send inquiries).
  - Secure sign-in with bcrypt + JWT, password reset, and TOTP Multi-Factor Authentication (MFA) for administrators.
  - Association membership status (`member`, `non_member`, `lapsed`).
- **Company & Product Profiles (`PL-PRO-01` – `PL-PRO-05`)**:
  - Basics (logo, tagline, description, founding year, team-size band, Gujranwala locations, contacts, languages, social links).
  - Services mapped to taxonomy with indicative focus share (%).
  - Separate software products with category, pricing model, and demo link.
  - Industries, client types, and controlled-list technologies.
- **Taxonomy & Search (`PL-TAX-01` – `PL-TAX-03`, `PL-SRC-01` – `PL-SRC-05`)**:
  - Hierarchical service & product categories with Admin add/rename/merge/retire tools.
  - Keyword search across companies, services, and products + multi-facet filtering.
  - Indexable clean URLs (`/services/:slug`, `/products/:slug`, `/city/:slug`, `/companies/:slug`), JSON-LD structured data, `/sitemap.xml`, and `/robots.txt`.
- **Neutral Phase 1 Ordering (`PL-RNK-01`)**:
  - Alphabetical by default with optional neutral random rotation, plus explicit on-site Phase 1 neutrality notice (no rankings, ratings, or paid placement).
- **Verification & Trust (`PL-VER-01` – `PL-VER-07`)**:
  - Verification levels: `unverified`, `email_verified`, `business_verified`, `association_member`.
  - Restricted-access document uploads (NTN/SECP/PSEB) with 2-year retention rule and domain match check.
  - Public listing report & takedown/appeal workflow.
- **Inquiries & Company Dashboard (`PL-LEAD-01` – `PL-LEAD-03`, `PL-DSH-01` – `PL-DSH-03`)**:
  - Buyer inquiry form capturing country & preferred contact method, rate-limited with math CAPTCHA.
  - Company inquiry inbox with status (`new`, `contacted`, `won`, `lost`) and internal notes.
- **Association Governance (`PL-ADM-01` – `PL-ADM-09`)**:
  - Role-based access (`super_admin`, `moderator`, `governance_committee`, `membership_officer`, `content_editor`, `auditor`).
  - Conflict-of-interest enforcement (`PL-ADM-04`): committee members/moderators cannot approve, reject, or edit their own or affiliated company's listing.
  - Immutable audit log, bulk CSV import, sector analytics, and editable legal/policy pages.

## Quick Start

1. **Install dependencies**:
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```
2. **Configure environment** (optional — defaults to local MongoDB with automatic in-memory MongoDB fallback for zero-setup dev):
   Copy `server/.env.example` to `server/.env`.
3. **Run backend & frontend**:
   ```bash
   # Terminal 1 (API on http://localhost:5000)
   cd server && npm run dev

   # Terminal 2 (React app on http://localhost:5173)
   cd client && npm run dev
   ```
4. **Demo Accounts** (Password for all: `Gsha@2026`):
   - Super Admin: `admin@gsha.pk`
   - Committee Moderator (affiliated with Growmify): `zain@growmify.com`
   - Company User (Techmentor): `nadeem@techmentor.pk`
   - Membership Officer: `membership@gsha.pk`
   - Content Editor: `editor@gsha.pk`
   - Auditor: `auditor@gsha.pk`
   - Buyer: `buyer@example.com`

## Deploying to Vercel (frontend + backend in one project)

The Express API is exposed as a Vercel Serverless Function through `api/[...path].js`.
Vercel serves both the React build and `/api/*` from the same domain, so the frontend's
default `/api` base URL works without any CORS or URL configuration.

1. In the Vercel project settings, set **Root Directory** to the repository root (leave it
   empty). Do **not** set it to `client` — the API function lives at the repo root and
   would not be deployed otherwise.
2. Add these **Environment Variables** (Project → Settings → Environment Variables):
   - `MONGO_URI` — MongoDB Atlas connection string (required in production).
   - `JWT_SECRET` — a long random secret (required).
   - `CLIENT_URL` — your deployed URL, e.g. `https://gsha-directory.vercel.app`
     (comma-separate multiple domains if needed).
   - `SEED_ON_START` — set to `true` for the first deployment only if you want the demo
     data created automatically; remove it afterwards.
   - Optional: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`,
     `GOOGLE_CLIENT_ID`.
3. Deploy. Verify the API with `https://<your-domain>/api/health`, which should return
   `{"status":"ok",...}` as JSON.

> **Why it was failing before:** Vercel only built the React client, and the catch-all
> rewrite sent every request (including `/api/*`) to `index.html`. The frontend therefore
> received HTML instead of JSON from the API. The new config routes `/api/*` to the
> serverless Express function before the SPA fallback.

### Using a separately hosted backend (optional)

If the API runs on Render/Railway/etc. instead, set `VITE_API_URL` in the Vercel frontend
project to the full API base (including `/api`, e.g. `https://gsha-api.onrender.com/api`),
and set `CLIENT_URL` on the backend to the Vercel frontend URL.

### Upload persistence on Vercel

Vercel's filesystem is read-only except for `/tmp`, which is ephemeral. Logos and
verification documents uploaded in the serverless deployment are written to `/tmp` so the
API works, but they are lost when the function instance recycles. For production uploads,
use durable object storage (S3, Cloudinary, GridFS, etc.).
