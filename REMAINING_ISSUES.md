# Remaining Issues & Required Manual Actions

No unresolved Critical or High vulnerabilities remain in the deployed web application. The following medium/low items and owner-only external actions remain documented transparently:

---

## 1. Required Owner Manual Actions (External Accounts / Credentials)

1. **Google Search Console Verification & Safe Browsing Review (Required to Lift Red Warning):**
   - Follow `GOOGLE_REVIEW_GUIDE.md` to verify `https://whatsapp-otp-system.vercel.app/` in Google Search Console, inspect the exact Security Issues report, and submit the reconsideration request.
   - Google Safe Browsing clearance is **not yet confirmed** and can only be granted by Google after review.
2. **Owner-Specific Contact & Legal Placeholders:**
   - `web/src/app/about/page.tsx` and `web/src/app/contact/page.tsx` contain placeholder fields for registered business address / dedicated support email so no false legal information was invented. Replace with real operator details if desired.
3. **Dedicated Production Cryptographic Keys in Vercel:**
   - Currently `auth.ts`, `otpStore.ts`, and `sms/crypto.ts` fall back to the existing `WORKER_SECRET` env var on Vercel Production. Adding separate `SESSION_SECRET` and `SMS_ENCRYPTION_KEY` values in Vercel Production is recommended for cryptographic key isolation.
4. **Official Meta WhatsApp Business Cloud API Credentials (Optional):**
   - If you want live WhatsApp OTP delivery on the web dashboard, add `WHATSAPP_CLOUD_ACCESS_TOKEN`, `WHATSAPP_CLOUD_PHONE_NUMBER_ID`, and `WHATSAPP_CLOUD_TEMPLATE_NAME` in Vercel Production.
5. **Push Local Commits to GitHub:**
   - Local Git commits are ready; click **Push origin** in GitHub Desktop (Windows shell `git push` hits local TLS root trust errors).

---

## 2. Residual Low-Priority Technical Items

| Item | Severity | Notes / Future Enhancement |
|---|---|---|
| In-Memory Auth Rate Limiter (`web/src/lib/rateLimit.ts`) | Low | Per-instance sliding window works well on warm serverless instances; migrating to Redis/Upstash or PostgreSQL-backed counters would enforce limits globally across cold starts. |
| CSP `script-src 'unsafe-inline'` (`web/next.config.ts`) | Low | Required for Next.js App Router hydration & inline theme initialization script (`layout.tsx`). Can be tightened further with per-request cryptographic nonces in middleware. |
| ESLint Configuration (`web/package.json`) | Low | `npm run lint` currently prompts for initial ESLint setup because no `.eslintrc.json` / `eslint.config.mjs` exists yet. Adding a flat ESLint config enables non-interactive CI linting. |
| PostgreSQL TLS `rejectUnauthorized: false` (`web/src/lib/db.ts`) | Low | Standard workaround for Supabase Transaction Pooler certificates; can be tightened by pinning the Supabase root CA certificate via `PGSSLROOTCERT`. |
| Legacy `mobile-worker-apk/` Directory in Repo | Info | Source code for the separate Android SIM gateway remains in the repository for local development, but no compiled APK or executable is hosted on `whatsapp-otp-system.vercel.app`. |
