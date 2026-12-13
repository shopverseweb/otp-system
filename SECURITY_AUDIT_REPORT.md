# Security Audit Report — `whatsapp-otp-system.vercel.app` (ShopVerse Auth)

- **Audit Date:** 2026-12-13
- **Target Production URL:** `https://whatsapp-otp-system.vercel.app`
- **Hosting Platform:** Vercel (`shopverseweb/whatsapp-otp-system`, Root Directory: `web`)
- **Framework Stack:** Next.js 15.5.29 (App Router), React 19, TypeScript, Tailwind CSS, PostgreSQL (`pg` via Supabase Transaction Pooler)
- **Git Recovery Checkpoint:** `backup/pre-security-recovery` (`3bc407e`)

---

## 1. Executive Summary & Root Cause Analysis

Google Chrome displayed a red **"Dangerous Site"** (Google Safe Browsing) warning on `https://whatsapp-otp-system.vercel.app`.

### Confirmed Causes Identified in the Codebase
1. **CRITICAL — Unofficial WhatsApp QR & Phone-Number Device Pairing UI (Phishing Signal):**
   - `web/src/components/overview/WhatsAppDeviceCard.tsx` displayed a WhatsApp QR code scanner and an 8-character `"Link with phone number instead"` form instructing users to open WhatsApp → Linked Devices → Link a Device on a non-Meta domain.
   - `web/src/app/api/wa/pair-code/route.ts` proxied unofficial WhatsApp pairing codes.
   - Non-Meta sites presenting WhatsApp linked-device QR or phone-number pairing flows are a primary trigger for automated Safe Browsing social-engineering/phishing classifiers.
2. **CRITICAL — Public Hosting of Unsigned Android APK & Executable Bundle (Malware/Unwanted Software Signal):**
   - `web/public/updates/otp-worker-v2.1.0.apk` (~65 MB unsigned APK) and `web/public/updates/worker.cjs` were served directly from the web domain alongside `web/public/updates/manifest.json` and `/api/worker-update/download`.
   - Publicly serving unsigned APKs on a `*.vercel.app` domain with WhatsApp-themed branding triggers Safe Browsing unwanted-software/malware heuristics.
3. **HIGH — Misleading WhatsApp Branding & Visual Similarity:**
   - The login screen (`AuthGate.tsx`), sidebar (`Sidebar.tsx`), metadata (`layout.tsx`), and static icons (`web/public/logo.png`, `favicon.png`, `web/src/app/icon.png`, `apple-icon.png`) used `"WhatsApp OTP"` branding and green WhatsApp-like speech-bubble logos with no non-affiliation disclosure or legal/privacy/terms pages.

### Suspected / Unverified Causes
- Because Google Search Console ownership verification was not yet completed by the domain owner at the time of audit, the exact Google Search Console Security Issues category label (e.g., *Social Engineering*, *Unwanted Software*, or *Deceptive Pages*) could not be read directly from Google's dashboard. All confirmed triggers covering both Social Engineering and Unwanted Software have been remediated.

---

## 2. Complete Vulnerability Inventory (OWASP-Aligned)

| ID | Severity | Category | Finding & Location | Status |
|---|---|---|---|---|
| SEC-01 | **Critical** | Phishing / Social Engineering | Unofficial WhatsApp QR & 8-char phone-number pairing UI in `WhatsAppDeviceCard.tsx` and `/api/wa/pair-code` | **Fixed** |
| SEC-02 | **Critical** | Malware / Unwanted Software | Unsigned APK (`otp-worker-v2.1.0.apk`), `worker.cjs`, `manifest.json`, and public download endpoints `/api/worker-update*` | **Fixed** |
| SEC-03 | **High** | Brand Impersonation / Trust | `"WhatsApp OTP"` branding, green WhatsApp-like icons, missing non-affiliation notice and legal/trust pages | **Fixed** |
| SEC-04 | **High** | Cryptographic Secrets | Hardcoded fallback signing/encryption secrets in `web/src/lib/auth.ts`, `web/src/lib/otpStore.ts`, and `web/src/lib/sms/crypto.ts` | **Fixed** |
| SEC-05 | **High** | Broken Auth / Brute Force | No IP rate limiting on `/api/auth/login`, `/api/auth/signup`, or `/api/mobile/login` | **Fixed** |
| SEC-06 | **High** | Missing CSRF Protection | Cookie-authenticated mutating `/api/*` endpoints lacked `Origin` verification | **Fixed** |
| SEC-07 | **High** | Security Misconfiguration | Missing HSTS, CSP (`frame-ancestors`), `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and `poweredByHeader: false` | **Fixed** |
| SEC-08 | **High** | Sensitive Data Exposure | `mockOtp` returned in SMS OTP response if enabled without production guard (`web/src/lib/sms/handlers.ts`) | **Fixed** |
| SEC-09 | **Medium** | Broken Access Control | `isAdminAuthenticated()` in `web/src/lib/auth.ts` returned `user !== null` without verifying `role === 'admin'` | **Fixed** |
| SEC-10 | **Medium** | Account Enumeration | Public `/api/auth/signup` revealed whether an email or phone number already existed | **Fixed** |
| SEC-11 | **Medium** | Vulnerable Dependency | `postcss` moderate ReDoS vulnerability reported by `npm audit` | **Fixed (`0` vulns)** |
| SEC-12 | **Medium** | Missing Cache Controls & Body Cap | API routes lacked `Cache-Control: no-store` and request payload size limits | **Fixed** |
| SEC-13 | **Low** | Permissive CORS Reflection | `web/src/lib/cors.ts` reflected arbitrary `Origin` headers when wildcard `*` was configured | **Fixed** |
| SEC-14 | **Low** | Database TLS Verification | `web/src/lib/db.ts` uses `ssl: { rejectUnauthorized: false }` for Supabase pooler compatibility | **Documented** |

---

## 3. Clean Code Verification (No Malware / No Obfuscated Scripts)

- Audited all `web/src/**` files, `web/public/**`, and `web/package.json` lifecycle scripts.
- **Confirmed:** Zero malicious third-party scripts, zero hidden iframes, zero unauthorized tracking/exfiltration scripts, zero obfuscated JS payloads, and zero suspicious `postinstall` lifecycle scripts.
- All database queries in `web/src/lib/*.ts` use parameterized PostgreSQL queries (`$1, $2, ...`), preventing SQL injection.
- OTP generation uses `crypto.randomInt()`, storage uses salted SHA-256 (`crypto.createHash('sha256')`), comparison uses `crypto.timingSafeEqual()`, and passwords use salted `crypto.scryptSync()`.
