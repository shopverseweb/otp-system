import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy — ShopVerse Auth',
  description: 'How ShopVerse Auth handles account data, OTP verification codes, and privacy.',
};

export default function PrivacyPolicyPage() {
  return (
    <article className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Privacy Policy</h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Effective Date: December 2026 &middot; Operator: ShopVerseWeb
        </p>
      </div>

      <section className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          1. Independent Developer Authentication Service
        </h2>
        <p>
          <strong>ShopVerse Auth</strong> is an independent developer authentication and OTP
          verification platform operated by <strong>ShopVerseWeb</strong>. We are{' '}
          <strong>not affiliated with, endorsed by, or connected to WhatsApp LLC or Meta Platforms, Inc.</strong>{' '}
          Our platform generates and verifies one-time passcodes solely for applications owned by
          our registered developers and <strong>never collects or requests third-party WhatsApp account verification codes</strong>.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          2. Data We Collect &amp; How It Is Protected
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Developer Account Information:</strong> Name, email address, optional phone
            number, and passwords hashed using per-user salted <code>scrypt</code> (never stored in
            plaintext).
          </li>
          <li>
            <strong>OTP Verification Challenges:</strong> Recipient phone numbers and purpose
            identifiers used solely to deliver and verify one-time passcodes. OTP codes are stored
            exclusively as salted <strong>SHA-256 hashes</strong> and automatically expire within
            1–30 minutes (default 5 minutes).
          </li>
          <li>
            <strong>API Keys &amp; Provider Credentials:</strong> Project API keys are stored as
            one-way SHA-256 hashes; SMS/Messaging provider credentials are encrypted at rest using{' '}
            <strong>AES-256-GCM</strong>.
          </li>
          <li>
            <strong>Audit &amp; Delivery Logs:</strong> Masked phone numbers, timestamps, IP
            addresses, and delivery statuses retained temporarily for security monitoring and abuse
            prevention.
          </li>
        </ul>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          3. Data Sharing &amp; Retention
        </h2>
        <p>
          We do not sell, rent, or trade user data. Recipient numbers are transmitted solely to the
          official messaging provider configured by the developer (such as Meta&apos;s Official
          WhatsApp Business Cloud API or an authorized SMS carrier gateway) to deliver the requested
          verification code. Expired OTP records are automatically purged.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          4. Your Rights &amp; Contact
        </h2>
        <p>
          You may request access to, export of, or deletion of your developer account and associated
          logs at any time via our <a href="/contact" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">Contact page</a>.
        </p>
      </section>
    </article>
  );
}
