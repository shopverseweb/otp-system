# Security Fixes Applied — ShopVerse Auth

This document records every concrete security remediation applied to resolve the findings in `SECURITY_AUDIT_REPORT.md`.

---

## 1. Phishing, Impersonation & Binary Hosting Remediation

- **Removed Unsigned Public Binaries & Manifest:**
  - Deleted `web/public/updates/otp-worker-v2.1.0.apk`, `web/public/updates/worker.cjs`, and `web/public/updates/manifest.json`.
  - Updated `web/src/app/api/worker-update/download/route.ts` and `web/src/app/api/worker-update/route.ts` to return `HTTP 410 Gone`.
- **Removed Unofficial WhatsApp QR & Phone Pairing UI:**
  - Replaced `web/src/components/overview/WhatsAppDeviceCard.tsx` with an Official Messaging Transport card showing official Meta WhatsApp Business Cloud API configuration status and SMS OTP Gateway navigation.
  - Disabled `web/src/app/api/wa/pair-code/route.ts` (`HTTP 410 Gone`, `PAIRING_DISABLED`).
- **Official Meta WhatsApp Business Cloud API Adapter:**
  - Created `web/src/lib/whatsappCloudApi.ts` (Graph API v21.0 using `WHATSAPP_CLOUD_ACCESS_TOKEN`, `WHATSAPP_CLOUD_PHONE_NUMBER_ID`, `WHATSAPP_CLOUD_TEMPLATE_NAME`) and integrated it into `web/src/lib/workerClient.ts`.
- **Neutral Rebrand & Non-Affiliation Disclosure:**
  - Deleted green WhatsApp-like icons (`web/public/logo.png`, `web/public/favicon.png`, `web/src/app/icon.png`, `web/src/app/apple-icon.png`) and created a neutral indigo shield icon (`web/src/app/icon.svg`).
  - Rebranded `web/src/app/layout.tsx`, `web/src/components/AuthGate.tsx`, `web/src/components/Sidebar.tsx`, `web/src/components/DashboardShell.tsx`, `web/src/components/Topbar.tsx`, `web/src/components/overview/OtpConsoleCard.tsx`, and `web/src/app/page.tsx` to **ShopVerse Auth** with explicit non-affiliation disclaimers (independent of WhatsApp LLC and Meta Platforms, Inc.).

---

## 2. Authentication, OTP, RBAC & API Hardening

- **Fail-Closed Cryptographic Secrets:**
  - Removed hardcoded production fallback secrets in `web/src/lib/auth.ts`, `web/src/lib/otpStore.ts`, and `web/src/lib/sms/crypto.ts` (throws in `NODE_ENV === 'production'` if no secret env var is configured).
- **Brute-Force Rate Limiting:**
  - Added `web/src/lib/rateLimit.ts` (sliding-window IP rate limiter) and wired it into:
    - `web/src/app/api/auth/login/route.ts` (12 attempts / 15 min)
    - `web/src/app/api/auth/signup/route.ts` (5 attempts / 60 min)
    - `web/src/app/api/mobile/login/route.ts` (12 attempts / 15 min)
- **Strict Admin Helper:**
  - Fixed `isAdminAuthenticated()` in `web/src/lib/auth.ts` to strictly check `user !== null && user.role === 'admin'`, separating it from `isAuthenticatedUser()`.
- **Account Enumeration Mitigation:**
  - Updated `web/src/app/api/auth/signup/route.ts` to return a generic `409` message on duplicate email/phone conflicts.
- **No OTP Leakage in Production:**
  - Restricted `mockOtp` in `web/src/lib/sms/handlers.ts` strictly to `NODE_ENV !== 'production'`.
- **CSRF, Payload Cap, and Cache Control Middleware (`web/src/middleware.ts`):**
  - Rejects cross-origin state-changing requests to cookie-authenticated `/api/*` endpoints with `403 CSRF_ORIGIN_MISMATCH`.
  - Rejects mutating `/api/*` payloads > 256 KB with `413 PAYLOAD_TOO_LARGE`.
  - Sets `Cache-Control: no-store, no-cache, must-revalidate, private` and `Pragma: no-cache` on all `/api/*` responses.
- **CORS Hardening (`web/src/lib/cors.ts`):**
  - Stopped echoing arbitrary `Origin` headers when wildcard `*` is configured.

---

## 3. Browser Security Headers & Dependency Fixes

- **Security Headers (`web/next.config.ts`):**
  - Disabled `X-Powered-By` (`poweredByHeader: false`).
  - Added `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-DNS-Prefetch-Control`, and `Content-Security-Policy` (including `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `upgrade-insecure-requests`).
- **Dependencies (`web/package.json`, `web/package-lock.json`):**
  - Upgraded `postcss` to `^8.5.23` with npm `overrides`. `npm audit` now reports **0 vulnerabilities**.

---

## 4. Trust, Transparency & Search Console Support

- Added six public pages accessible without login (`PUBLIC_LEGAL_PATHS` in `DashboardShell.tsx`):
  - `/about` (`web/src/app/about/page.tsx`)
  - `/security` (`web/src/app/security/page.tsx`)
  - `/privacy` (`web/src/app/privacy/page.tsx`)
  - `/terms` (`web/src/app/terms/page.tsx`)
  - `/data-deletion` (`web/src/app/data-deletion/page.tsx`)
  - `/contact` (`web/src/app/contact/page.tsx`)
- Added optional `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` meta tag support in `web/src/app/layout.tsx` (active only when the site owner sets an actual Google-provided token).
- Updated `web/.env.example` with all required security variables.
