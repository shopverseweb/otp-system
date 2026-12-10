'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { MessageSquareIcon } from '@/components/Icons';

interface SmsSummary {
  providerMode: string;
  approvedSenderIds: string[];
  credits: { balance: number; monthlyLimit: number; usedThisMonth: number };
  stats: { totalSent: number; delivered: number; failed: number; successRate: number; activeKeys: number };
}

export function SmsOverviewCard() {
  const [data, setData] = useState<SmsSummary | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/v1/sms/status', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d?.ok) setData(d);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 ring-1 ring-sky-200/70 dark:bg-sky-950/60 dark:text-sky-400 dark:ring-sky-800/70">
            <MessageSquareIcon className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                SMS OTP Gateway (Masked Sender ID)
              </h3>
              <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-700 dark:bg-sky-950/80 dark:text-sky-300">
                Separate Product
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Send carrier-masked SMS OTPs ({data?.approvedSenderIds?.[0] || 'SHOPVERSE'}) with hidden sender number — zero SIM or APK required.
            </p>
          </div>
        </div>

        <Link
          href="/sms"
          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          Open SMS OTP Console →
        </Link>
      </div>

      {data && (
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4 dark:border-slate-800">
          <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/60">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Provider Mode</p>
            <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">
              {data.providerMode === 'byo'
                ? 'BYO Gateway'
                : data.providerMode === 'platform'
                ? 'Platform Gateway'
                : 'Mock (Test Mode)'}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/60">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">SMS Credits</p>
            <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">
              {data.credits.balance}{' '}
              <span className="text-xs font-normal text-slate-400">
                ({data.credits.usedThisMonth}/{data.credits.monthlyLimit} mo)
              </span>
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/60">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">SMS Sent / Rate</p>
            <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">
              {data.stats.totalSent}{' '}
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                ({data.stats.successRate}%)
              </span>
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/60">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Active SMS Keys</p>
            <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">
              {data.stats.activeKeys}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
