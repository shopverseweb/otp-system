import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service — ShopVerse Auth',
  description: 'Terms of Service and Acceptable Use Policy for ShopVerse Auth.',
};

export default function TermsOfServicePage() {
  return (
    <article className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Terms of Service</h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Effective Date: December 2026 &middot; Operator: ShopVerseWeb
        </p>
      </div>

      <section className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          1. Permitted Use
        </h2>
        <p>
          ShopVerse Auth provides developer APIs for generating and verifying one-time passcodes
          (OTPs) for legitimate login, registration, password reset, and transaction verification
          flows within your own software applications.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          2. Strictly Prohibited Activities
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Impersonating WhatsApp, Meta, banks, or any third-party brand or service.</li>
          <li>Soliciting, intercepting, or collecting third-party account verification codes.</li>
          <li>Sending unsolicited bulk messages, spam, phishing links, or malware.</li>
          <li>Bypassing rate limits, country allowlists, or carrier/API terms of service.</li>
        </ul>
        <p>
          Accounts violating these rules are terminated immediately without notice.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          3. Trademark &amp; Non-Affiliation Disclaimer
        </h2>
        <p>
          WhatsApp&reg; is a registered trademark of WhatsApp LLC / Meta Platforms, Inc. ShopVerse
          Auth is an independent software platform developed by ShopVerseWeb and is not affiliated
          with, sponsored by, or endorsed by WhatsApp LLC or Meta Platforms, Inc.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          4. Security &amp; Abuse Reporting
        </h2>
        <p>
          To report abuse, security vulnerabilities, or account issues, please reach out via our{' '}
          <a href="/contact" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
            Contact &amp; Security Reporting page
          </a>.
        </p>
      </section>
    </article>
  );
}
