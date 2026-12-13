'use client';

import Link from 'next/link';
import { CheckCircleIcon, RefreshIcon, ShieldIcon } from '@/components/Icons';
import { DeviceCardSkeleton } from '@/components/ui/Feedback';
import { useDashboard } from '@/context/DashboardContext';

/**
 * Official Messaging Transport Status Card.
 * Replaces unofficial WhatsApp QR / phone-number pairing flows with
 * official Meta WhatsApp Business Cloud API & SMS OTP Gateway configuration status.
 */
export function WhatsAppDeviceCard() {
  const { wa, waRefreshing, refreshWaStatus } = useDashboard();

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Messaging Transport
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Official Meta Cloud API &amp; first-party OTP delivery status
          </p>
        </div>
        <button
          type="button"
          onClick={refreshWaStatus}
          disabled={waRefreshing}
          title="Refresh transport status"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
        >
          <RefreshIcon
            className={`h-3.5 w-3.5 ${
              waRefreshing ? 'animate-spin text-indigo-600 dark:text-indigo-400' : ''
            }`}
          />
          {waRefreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {!wa ? (
        <DeviceCardSkeleton />
      ) : wa.connected ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 text-center dark:border-emerald-800/70 dark:bg-emerald-950/40">
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-600 text-white shadow-md">
              <CheckCircleIcon className="h-8 w-8" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Official Transport Connected
            </p>
            {wa.user?.phone && (
              <p className="mt-1 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {wa.user.phone}
              </p>
            )}
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              {wa.user?.name || 'Meta WhatsApp Business Cloud API'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
            First-party OTP codes are generated server-side, stored as salted SHA-256 hashes, and delivered using approved templates.
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/60 p-5 dark:border-indigo-900/60 dark:bg-indigo-950/30">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
                <ShieldIcon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Official Meta Cloud API Not Configured
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  To protect users and comply with platform security policies, unofficial QR scanning and phone-number device pairing are disabled on this web portal.
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-slate-200/80 bg-white p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                Configure Official Cloud API Environment Variables:
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                <li>WHATSAPP_CLOUD_ACCESS_TOKEN</li>
                <li>WHATSAPP_CLOUD_PHONE_NUMBER_ID</li>
                <li>WHATSAPP_CLOUD_TEMPLATE_NAME</li>
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-800/60">
            <span className="text-slate-600 dark:text-slate-300">
              Prefer carrier-grade SMS OTP delivery?
            </span>
            <Link
              href="/sms"
              className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Open SMS OTP Gateway →
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
