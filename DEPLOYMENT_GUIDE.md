# Deployment & Rollback Guide — ShopVerse Auth (Vercel)

- **Vercel Project:** `shopverseweb/whatsapp-otp-system`
- **Production Domain:** `https://whatsapp-otp-system.vercel.app`
- **Latest Verified Production Deployment:** `dpl_8JYMYMdvoAE4gbNGJ7DV2qVeXwsi` (`READY`)
- **Inspector URL:** https://vercel.com/shopverseweb/whatsapp-otp-system/8JYMYMdvoAE4gbNGJ7DV2qVeXwsi

---

## 1. Required Production Environment Variables

Verified present on Vercel Production (`vercel env ls`, values never logged):
- `DATABASE_URL` (Supabase PostgreSQL Transaction Pooler)
- `WORKER_SECRET` (currently provides signing/encryption fallback)
- `OTP_API_KEY`
- `APP_NAME`
- `WORKER_URL`
- `WORKER_TRANSPORT`

### Recommended Dedicated Secrets to Add in Vercel Dashboard
For cryptographic key separation (recommended manual action):
- `SESSION_SECRET` — 64-character random hex string (`openssl rand -hex 32`)
- `SMS_ENCRYPTION_KEY` — 64-character random hex string (`openssl rand -hex 32`)
- `WHATSAPP_CLOUD_ACCESS_TOKEN` — Official Meta Graph API token (if using WhatsApp Cloud API)
- `WHATSAPP_CLOUD_PHONE_NUMBER_ID` — Official Meta Phone Number ID
- `WHATSAPP_CLOUD_TEMPLATE_NAME` — Approved authentication template name
- `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` — Token from Google Search Console HTML tag verification

> Note: Rotating `SESSION_SECRET` will invalidate existing login cookies (users will simply sign in again). Rotating `SMS_ENCRYPTION_KEY` requires re-saving any encrypted SMS provider credentials in `/sms/providers`.

---

## 2. Deployment Procedure

From the repository root (`c:\Users\M.Khuzaima\Desktop\personal\otp-system`):

```powershell
# 1. Verify TypeScript & clean build in web/
Set-Location web
npx tsc --noEmit
npm run build
Set-Location ..

# 2. Deploy to existing Vercel production project
$env:VERCEL_ORG_ID="team_ti6eSM3RNKYqRsNFPmtA4o65"
$env:VERCEL_PROJECT_ID="prj_XPwinQ0S9WittlCcH2xuDWva1GRw"
vercel --prod --yes

# 3. Verify live production security posture
node web/scripts/security-test.mjs https://whatsapp-otp-system.vercel.app
```

---

## 3. Rollback Procedure

### Instant Vercel Rollback
1. Open the Vercel dashboard → `shopverseweb/whatsapp-otp-system` → **Deployments**.
2. Select a prior known-good deployment and click **Promote to Production** (instant alias switch, zero rebuild time).

### Git Recovery Checkpoint
A local recovery branch was created before these security edits:
- Branch: `backup/pre-security-recovery` (pointing to commit `3bc407e`)
- To inspect changes vs. checkpoint: `git diff backup/pre-security-recovery..HEAD --stat`
- Never roll back to a revision that re-introduces unsigned APK hosting or unofficial WhatsApp QR/pairing UI while under Google Safe Browsing review.
