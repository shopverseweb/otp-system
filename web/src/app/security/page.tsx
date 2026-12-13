import Link from 'next/link';

export const metadata = {
  title: 'Security Policy — ShopVerse Auth',
  description: 'Security controls, OTP protection standards, and vulnerability disclosure policy for ShopVerse Auth.',
};

export default function SecurityPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8 py-8 text-slate-700 dark:text-slate-300">
      <div className="space-y-2 border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
          Trust &amp; Security
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Security Policy
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          How ShopVerse Auth protects authentication workflows, user sessions, and API traffic.
        </p>
      </div>

      <section className="space-y-3 text-sm leading-relaxed">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          1. First-Party OTP Cryptographic Controls
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>OTPs are generated server-side using Node.js <code>crypto.randomInt()</code> (CSPRNG).</li>
          <li>Codes are never stored in plaintext; only salted SHA-256 digests are persisted and compared with constant-time <code>crypto.timingSafeEqual()</code>.</li>
          <li>Codes expire automatically (default 5 minutes), are strictly single-use, and invalidate after 5 failed verification attempts.</li>
          <li>Per-number resend cooldowns (60 seconds) and daily caps prevent SMS/messaging abuse and brute-force attacks.</li>
        </ul>
      </section>

      <section className="space-y-3 text-sm leading-relaxed">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          2. Application &amp; Session Hardening
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Dashboard passwords are hashed using per-user salted <code>scrypt</code>.</li>
          <li>Session tokens are HMAC-SHA256 signed and stored in <code>HttpOnly</code>, <code>SameSite=Lax</code>, <code>Secure</code> cookies.</li>
          <li>State-changing dashboard API endpoints enforce CSRF Origin validation, payload size limits, and <code>Cache-Control: no-store</code>.</li>
          <li>Browser security headers include HSTS, Content-Security-Policy (with <code>frame-ancestors &apos;none&apos;</code>), <code>X-Frame-Options: DENY</code>, <code>X-Content-Type-Options: nosniff</code>, and strict <code>Referrer-Policy</code>.</li>
          <li>Provider credentials are encrypted at rest using AES-256-GCM.</li>
        </ul>
      </section>

      <section className="space-y-3 text-sm leading-relaxed">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          3. Official Integrations &amp; Zero Binary Hosting
        </h2>
        <p>
          This web domain does not host unsigned executables or Android APK files and does not
          present unofficial third-party QR or phone-number device pairing forms. Messaging
          integrations use official provider APIs (Meta WhatsApp Business Cloud API and licensed
          carrier SMS APIs).
        </p>
      </section>

      <section className="space-y-3 text-sm leading-relaxed">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          4. Reporting a Security Vulnerability
        </h2>
        <p>
          If you discover a security vulnerability or abuse issue, please report it responsibly via
          our{' '}
          <Link href="/contact" className="text-indigo-600 hover:underline dark:text-indigo-400">
            Contact Us
          </Link>{' '}
          page or directly through GitHub Security Advisories on{' '}
          <a
            href="https://github.com/shopverseweb"
            target="_blank"
            rel="noopener noreferrer"
            className="text-indigo-600 hover:underline dark:text-indigo-400"
          >
            github.com/shopverseweb
          </a>
          .
        </p>
      </section>

      <div className="flex flex-wrap gap-4 border-t border-slate-200 pt-6 text-xs font-medium text-indigo-600 dark:border-slate-800 dark:text-indigo-400">
        <Link href="/about" className="hover:underline">About Us</Link>
        <Link href="/privacy" className="hover:underline">Privacy Policy</Link>
        <Link href="/terms" className="hover:underline">Terms of Service</Link>
        <Link href="/data-deletion" className="hover:underline">Data Deletion</Link>
        <Link href="/contact" className="hover:underline">Contact Us</Link>
      </div>
    </div>
  );
}
