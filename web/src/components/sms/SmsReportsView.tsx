'use client';

import { useCallback, useEffect, useState } from 'react';
import { SmsHeaderStrip } from './SmsHeaderStrip';

interface SmsMessageItem {
  id: string;
  phone: string;
  senderId: string;
  bodyPreview: string;
  provider: string;
  providerMessageId: string | null;
  status: 'QUEUED' | 'SENT' | 'DELIVERED' | 'FAILED';
  cost: number;
  errorCode: string | null;
  errorMessage: string | null;
  createdAt: string;
}

export function SmsReportsView() {
  const [messages, setMessages] = useState<SmsMessageItem[]>([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const loadMessages = useCallback(async (status = filter) => {
    setLoading(true);
    try {
      const r = await fetch(`/api/sms/messages?status=${encodeURIComponent(status)}&limit=80`, {
        cache: 'no-store',
      });
      const d = await r.json().catch(() => null);
      if (d?.ok && Array.isArray(d.messages)) setMessages(d.messages);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadMessages('ALL');
  }, [loadMessages]);

  return (
    <div className="space-y-6">
      <SmsHeaderStrip
        title="SMS Delivery Reports"
        subtitle="Real-time carrier delivery receipts (DLR), sender ID audit, and provider error tracking."
      />

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Dispatched Masked SMS ({messages.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              DLR Webhooks: <code className="font-mono">/api/sms/webhooks/local_masking</code> · <code className="font-mono">/api/sms/webhooks/twilio</code>
            </p>
          </div>
          <div className="flex gap-1">
            {['ALL', 'DELIVERED', 'SENT', 'FAILED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setFilter(st);
                  loadMessages(st);
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  filter === st
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="py-8 text-center text-xs text-slate-400">Loading delivery reports...</p>
        ) : messages.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">
            No SMS delivery records yet. Send a test SMS from the SMS Console!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-[11px] uppercase text-slate-400 dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-3">Sender ID</th>
                  <th className="py-2 pr-3">Recipient</th>
                  <th className="py-2 pr-3">Provider</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Message Preview</th>
                  <th className="py-2">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {messages.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2.5 pr-3 font-mono font-bold text-sky-600 dark:text-sky-400">{m.senderId}</td>
                    <td className="py-2.5 pr-3 font-mono text-slate-700 dark:text-slate-300">+{m.phone}</td>
                    <td className="py-2.5 pr-3 text-slate-500">{m.provider}</td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          m.status === 'DELIVERED'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : m.status === 'SENT'
                            ? 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td className="max-w-xs truncate py-2.5 pr-3 text-slate-600 dark:text-slate-300" title={m.errorMessage || m.bodyPreview}>
                      {m.errorMessage ? `⚠ ${m.errorMessage}` : m.bodyPreview}
                    </td>
                    <td className="whitespace-nowrap py-2.5 text-slate-400">
                      {new Date(m.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
