import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact & Security Reporting — ShopVerse Auth',
  description: 'Contact ShopVerseWeb for support, privacy requests, or security reports.',
};

export default function ContactPage() {
  return (
    <article className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Contact &amp; Security Reporting
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          ShopVerse Auth — Operated by ShopVerseWeb
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Operator &amp; Support
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Organization: <strong>ShopVerseWeb</strong>
            <br />
            GitHub:{' '}
            <a
              href="https://github.com/shopverseweb/otp-system"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              github.com/shopverseweb/otp-system
            </a>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Security &amp; Abuse Reports
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Report suspected misuse, phishing, or security vulnerabilities directly via{' '}
            <a
              href="https://github.com/shopverseweb/otp-system/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              GitHub Security / Issues
            </a>
            . Verified abuse reports are reviewed within 24 hours.
          </p>
        </div>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        Disclaimer: ShopVerse Auth is an independent developer authentication service by ShopVerseWeb
        and is not affiliated with WhatsApp LLC or Meta Platforms, Inc.
      </p>
    </article>
  );
}
