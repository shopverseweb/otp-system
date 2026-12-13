import Link from 'next/link';

export const metadata = {
  title: 'About Us — ShopVerse Auth',
  description: 'About ShopVerse Auth, an independent first-party OTP & verification gateway for developers.',
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8 py-8 text-slate-700 dark:text-slate-300">
      <div className="space-y-2 border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
          About ShopVerse Auth
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          About Us
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Independent Developer Verification Infrastructure by ShopVerseWeb
        </p>
      </div>

      <section className="space-y-3 text-sm leading-relaxed">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Who We Are
        </h2>
        <p>
          <strong>ShopVerse Auth</strong> is an independent developer platform operated by{' '}
          <strong>ShopVerseWeb</strong>. It provides first-party One-Time Password (OTP) generation,
          verification, API key management, and delivery logging for web and mobile applications.
        </p>
      </section>

      <section className="space-y-3 text-sm leading-relaxed">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Legitimate Purpose
        </h2>
        <p>
          Developers use ShopVerse Auth to issue and verify short-lived authentication codes for
          their own applications (such as login, registration, and password reset flows) via
          authorized SMS providers or the official Meta WhatsApp Business Cloud API.
        </p>
        <p>
          ShopVerse Auth <strong>never</strong> collects, requests, or processes third-party
          WhatsApp account login codes, Meta passwords, or recovery credentials.
        </p>
      </section>

      <section className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm leading-relaxed dark:border-amber-900/60 dark:bg-amber-950/30">
        <h2 className="font-semibold text-amber-900 dark:text-amber-200">
          Non-Affiliation Disclosure
        </h2>
        <p className="mt-1 text-amber-800 dark:text-amber-300/90">
          ShopVerse Auth and ShopVerseWeb are completely independent and are{' '}
          <strong>not affiliated with, endorsed by, or sponsored by WhatsApp LLC or Meta Platforms, Inc.</strong>{' '}
          All third-party product names and trademarks belong to their respective owners.
        </p>
      </section>

      <section className="space-y-3 text-sm leading-relaxed">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Operator Details
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li><strong>Operator:</strong> ShopVerseWeb (Independent Developer Project)</li>
          <li><strong>Organization Repository:</strong>{' '}
            <a
              href="https://github.com/shopverseweb"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-600 hover:underline dark:text-indigo-400"
            >
              github.com/shopverseweb
            </a>
          </li>
          <li><strong>Business Address:</strong> [Owner to update with registered business address if applicable]</li>
          <li><strong>Support Contact:</strong> See our{' '}
            <Link href="/contact" className="text-indigo-600 hover:underline dark:text-indigo-400">
              Contact Us
            </Link>{' '}
            page.
          </li>
        </ul>
      </section>

      <div className="flex flex-wrap gap-4 border-t border-slate-200 pt-6 text-xs font-medium text-indigo-600 dark:border-slate-800 dark:text-indigo-400">
        <Link href="/security" className="hover:underline">Security Policy</Link>
        <Link href="/privacy" className="hover:underline">Privacy Policy</Link>
        <Link href="/terms" className="hover:underline">Terms of Service</Link>
        <Link href="/data-deletion" className="hover:underline">Data Deletion</Link>
        <Link href="/contact" className="hover:underline">Contact Us</Link>
      </div>
    </div>
  );
}
