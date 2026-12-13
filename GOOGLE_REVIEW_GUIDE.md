# Google Search Console & Safe Browsing Review Guide

- **Target Property:** `https://whatsapp-otp-system.vercel.app/`
- **Current Safe Browsing Status:** Pending owner submission and Google review (Safe Browsing clearance is NOT automatic and must be confirmed by Google after review).

---

## Official Google Resources

1. **Google Search Console:** https://search.google.com/search-console/
2. **Google Safe Browsing Site Status:** https://transparencyreport.google.com/safe-browsing/search?url=https%3A%2F%2Fwhatsapp-otp-system.vercel.app
3. **Incorrect Warning Report (only if Search Console shows no active issue):** https://safebrowsing.google.com/safebrowsing/report_error/

---

## Step 1: Verify Ownership in Google Search Console

1. Open [Google Search Console](https://search.google.com/search-console/) and click **Add property** → **URL prefix**.
2. Enter: `https://whatsapp-otp-system.vercel.app/`
3. Select the **HTML tag** verification method and copy the `content="..."` token value (do not copy the whole tag, just the token string).
4. Add the token to Vercel Environment Variables (Production):
   - Variable name: `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`
   - Value: `<your-google-verification-token>`
5. Redeploy the Vercel project (`vercel --prod --yes` or click **Redeploy** in the Vercel dashboard).
   - `web/src/app/layout.tsx` automatically renders `<meta name="google-site-verification" content="..." />` once this variable is set.
6. Return to Google Search Console and click **Verify**.

---

## Step 2: Inspect the Security Issues Report

1. In Google Search Console, open **Security & Manual Actions → Security issues**.
2. Review every listed sample URL and issue category.
3. Confirm that none of the previously flagged paths remain active:
   - `/` (now branded as **ShopVerse Auth** with independent non-affiliation notice and zero WhatsApp QR/pairing UI)
   - `/api/worker-update/download` → returns `410 Gone` (unsigned APK removed)
   - `/api/worker-update` → returns `410 Gone` (update manifest removed)
   - `/api/wa/pair-code` → returns `410 Gone` (unofficial pairing disabled)
   - `/about`, `/security`, `/privacy`, `/terms`, `/data-deletion`, `/contact` → all publicly accessible (`200 OK`)

---

## Step 3: Submit the Reconsideration Review Request

1. Check **"I have fixed these issues"** and click **Request a review**.
2. Paste an accurate, transparent summary of the remediations (template below — edit only if additional owner-specific details are added):

> We audited our developer OTP verification application at `https://whatsapp-otp-system.vercel.app` and remediated the underlying security and branding issues:
>
> 1. **Removed all unsigned binary hosting:** Deleted the previously hosted Android APK (`otp-worker-v2.1.0.apk`), executable bundle (`worker.cjs`), and update manifest (`manifest.json`). The `/api/worker-update` and `/api/worker-update/download` endpoints now return HTTP `410 Gone`.
> 2. **Removed unofficial WhatsApp pairing UI:** Removed the QR code scanner and 8-character phone-number device pairing flow from the web dashboard (`WhatsAppDeviceCard.tsx`) and disabled `/api/wa/pair-code` (`410 Gone`). Messaging now uses official provider APIs (Meta WhatsApp Business Cloud API and carrier SMS APIs) exclusively for our own first-party OTP authentication codes.
> 3. **Clarified brand identity and non-affiliation:** Rebranded the application to **ShopVerse Auth** (by ShopVerseWeb), replaced WhatsApp-styled icons with neutral branding, and added prominent non-affiliation disclosures stating we are independent of WhatsApp LLC and Meta Platforms, Inc.
> 4. **Added public trust and transparency pages:** Published publicly accessible `/about`, `/security`, `/privacy`, `/terms`, `/data-deletion`, and `/contact` pages.
> 5. **Hardened application security:** Enforced HSTS, Content-Security-Policy (`frame-ancestors 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Cache-Control: no-store` on API routes, CSRF Origin validation, auth rate limiting, fail-closed cryptographic secrets, and upgraded dependencies to 0 `npm audit` vulnerabilities.
>
> Please re-evaluate `https://whatsapp-otp-system.vercel.app`.

---

## Step 4: Wait for Google Confirmation

- Reviews typically take **1 to 3 days** (occasionally longer).
- Do **not** rotate domains or deploy copies on new domains to evade the warning.
- Monitor **Security issues** in Search Console and the Safe Browsing Transparency Report until Google confirms the warning has been lifted.
