'use client';

import { useCallback, useEffect, useState } from 'react';
import { MessageSquareIcon, RefreshIcon } from '@/components/Icons';

export interface SmsStatusSummary {
  providerMode: 'byo' | 'platform' | 'mock_fallback';
  activeProviders: Array<{ id: string; type: string; label: string; defaultSenderId: string }>;
  approvedSenderIds: string[];
  credits: { balance: number; monthlyLimit: number; usedThisMonth: number };
  stats: { totalSent: number; delivered: number; failed: number; successRate: number; activeKeys: number };
}

export function SmsHeaderStrip({
  title,
  subtitle,
  refreshKey = 0,
  onStatusLoaded,
}: {
  title: string;
  subtitle: string;
  refreshKey?: number;
  onStatusLoaded?: (data: SmsStatusSummary) => void;
}) {
  const [statusData, setStatusData] = useState<SmsStatusSummary | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/v1/sms/status', { cache: 'no-store' });
      const d = await r.json().catch(() => null);
      if (d?.ok) {
        setStatusData(d);
        onStatusLoaded?.(d);
      }
    } finally {
      setLoading(false);
    }
  }, [onStatusLoaded]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-950/70 dark:text-sky-400">
            <MessageSquareIcon className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
              {title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <RefreshIcon className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-sky-500' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Gateway Mode</p>
          <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
            {statusData?.providerMode === 'byo'
              ? 'BYO Provider'
              : statusData?.providerMode === 'platform'
              ? 'Platform Master'
              : 'Mock (Test Mode)'}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-sky-600 dark:text-sky-400">
            Sender: {statusData?.approvedSenderIds?.join(', ') || 'SHOPVERSE'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">SMS Credits</p>
          <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
            {statusData?.credits.balance ?? 100}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Used: {statusData?.credits.usedThisMonth ?? 0} / {statusData?.credits.monthlyLimit ?? 1000} mo
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Delivered / Total</p>
          <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
            {statusData?.stats.delivered ?? 0} / {statusData?.stats.totalSent ?? 0}
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            {statusData?.stats.successRate ?? 100}% delivery rate
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Active SMS Keys</p>
          <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
            {statusData?.stats.activeKeys ?? 0} active
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Prefix: sms_live_*</p>
        </div>
      </div>
    </div>
  );
}
