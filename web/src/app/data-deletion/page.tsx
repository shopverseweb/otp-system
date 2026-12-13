import Link from 'next/link';

export const metadata = {
  title: 'Data Deletion Information — ShopVerse Auth',
  description: 'How to request deletion of your account, API keys, and OTP delivery logs on ShopVerse Auth.',
};

export default function DataDeletionPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8 py-8 text-slate-700 dark:text-slate-300">
      <div className="space-y-2 border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
          Privacy &amp; User Control
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Data Deletion Information
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Instructions for removing your account and associated records from ShopVerse Auth.
        </p>
      </div>

      <section className="space-y-3 text-sm leading-relaxed">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          1. Automatic Expiration of OTP Data
        </h2>
        <p>
          Hashed OTP records are automatically deleted immediately upon successful verification,
          after exceeding the maximum attempt limit (5 tries), or upon expiration (default 5
          minutes). Rate-limit counters expire automatically after 24 hours.
        </p>
      </section>

      <section className="space-y-3 text-sm leading-relaxed">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          2. Self-Service Deletion in the Dashboard
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li><strong>API Keys:</strong> Revoke or delete any project API key at any time from the API Keys or SMS Keys pages.</li>
          <li><strong>Provider Configurations:</strong> Delete stored SMS provider configurations from the SMS Providers page.</li>
          <li><strong>Activity Logs:</strong> Administrators can purge activity log entries directly from the Activity Logs page.</li>
        </ul>
      </section>

      <section className="space-y-3 text-sm leading-relaxed">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          3. Full Account &amp; Data Deletion Request
        </h2>
        <p>
          To request permanent deletion of your user account, email address, phone number, API
          keys, and associated delivery logs, contact the operator via the{' '}
          <Link href="/contact" className="text-indigo-600 hover:underline dark:text-indigo-400">
            Contact Us
          </Link>{' '}
          page using the email address registered to your account.
        </p>
        <p>
          Verified deletion requests are processed within <strong>7 business days</strong>, after
          which all associated account records are permanently erased from the database.
        </p>
      </section>

      <div className="flex flex-wrap gap-4 border-t border-slate-200 pt-6 text-xs font-medium text-indigo-600 dark:border-slate-800 dark:text-indigo-400">
        <Link href="/about" className="hover:underline">About Us</Link>
        <Link href="/privacy" className="hover:underline">Privacy Policy</Link>
        <Link href="/terms" className="hover:underline">Terms of Service</Link>
        <Link href="/security" className="hover:underline">Security Policy</Link>
        <Link href="/contact" className="hover:underline">Contact Us</Link>
      </div>
    </div>
  );
}
