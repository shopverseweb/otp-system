# Automated Test & Verification Results

All results below reflect commands actually executed on **2026-12-13**. No results were fabricated.

---

## 1. Static Analysis, Dependency Audit & Production Build

| Check | Command | Result | Details |
|---|---|---|---|
| TypeScript Type Check | `npx tsc --noEmit` (in `web/`) | **PASS** | Exit code `0`, 0 type errors |
| Dependency Security Audit | `npm audit --json` (in `web/`) | **PASS** | `0` vulnerabilities (`critical: 0, high: 0, moderate: 0, low: 0`) |
| Production Build (Local) | `npm run build` (in `web/`) | **PASS** | Exit code `0`, 29/29 static pages generated, Middleware `34.2 kB` |
| Production Build (Vercel) | `vercel --prod --yes` | **PASS** | Deployment `dpl_8JYMYMdvoAE4gbNGJ7DV2qVeXwsi` (`READY`, 43s) |
| ESLint CLI | `npm run lint` (in `web/`) | **NOT CONFIGURED** | `next lint` prompted for initial ESLint config (no `.eslintrc.*` file present in project) |

---

## 2. Local Production Security Regression Suite (`http://127.0.0.1:3099`)

Executed `node web/scripts/security-test.mjs http://127.0.0.1:3099` against compiled `next start`:

- **Result:** **27 / 27 PASSED, 0 FAILED**
- Verified:
  - Public pages `/`, `/about`, `/security`, `/privacy`, `/terms`, `/data-deletion`, `/contact` return `HTTP 200` and contain no WhatsApp QR/pairing-code text (7/7 PASS)
  - Security headers present (`Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy` with `frame-ancestors 'none'`) and `X-Powered-By` absent (PASS)
  - `Cache-Control: no-store` enforced on `/api/auth/me` (PASS)
  - Disabled endpoints return `410 Gone`: `GET /api/worker-update/download`, `GET /api/worker-update`, `POST /api/wa/pair-code` (3/3 PASS)
  - Cross-origin `POST /api/auth/login` rejected with `403 CSRF_ORIGIN_MISMATCH` (PASS)
  - Unauthenticated requests return `401` on `/api/users`, `/api/projects`, `/api/logs`, `/api/sms/keys`, `/api/sms/providers`, `/api/sms/messages`, `/api/v1/otp/send`, `/api/v1/otp/verify`, `/api/v1/sms/otp/send`, `/api/v1/sms/otp/verify` (10/10 PASS)
  - Cross-product key isolation returns `403 WRONG_PRODUCT_KEY` for `sms_live_*` on `/api/v1/otp/send` and `otp_live_*` on `/api/v1/sms/otp/send` (2/2 PASS)
  - Oversized `POST` body (>256 KB) rejected with `413 PAYLOAD_TOO_LARGE` (PASS)
  - Brute-force `POST /api/auth/login` triggers `429 RATE_LIMITED` with `Retry-After` header (PASS)

---

## 3. Live Production Security Verification (`https://whatsapp-otp-system.vercel.app`)

Executed `node web/scripts/security-test.mjs https://whatsapp-otp-system.vercel.app`:

- **Result:** **26 / 26 PASSED, 0 FAILED** (brute-force login test intentionally skipped on live production to avoid rate-limiting the operator IP).
- All public trust pages, security headers, `Cache-Control: no-store`, `410 Gone` disabled endpoints, CSRF `403`, unauthenticated RBAC `401`, cross-product key isolation `403`, and `413 Payload Too Large` passed live on Vercel production.
