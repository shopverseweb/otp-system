'use client';

import { useCallback, useEffect, useState } from 'react';
import { NoticeState, StatusBanner } from '@/components/ui/Feedback';
import { useDashboard } from '@/context/DashboardContext';
import { SmsHeaderStrip } from './SmsHeaderStrip';

interface SmsProviderItem {
  id: string;
  ownerId: string;
  providerType: 'mock' | 'local_masking' | 'twilio' | 'android_sim';
  label: string;
  approvedSenderIds: string[];
  defaultSenderId: string;
  priority: number;
  active: boolean;
  hasCredentials: boolean;
}

export function SmsProvidersView() {
  const { currentUser } = useDashboard();
  const isAdmin = currentUser?.role === 'admin';

  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [myProviders, setMyProviders] = useState<SmsProviderItem[]>([]);
  const [globalProviders, setGlobalProviders] = useState<SmsProviderItem[]>([]);
  const [provScope, setProvScope] = useState<'mine' | 'global'>('mine');
  const [provType, setProvType] = useState<'android_sim' | 'local_masking' | 'twilio' | 'mock'>('android_sim');
  const [provLabel, setProvLabel] = useState('');
  const [provSenders, setProvSenders] = useState('SHOPVERSE');
  const [provPriority, setProvPriority] = useState(1);
  const [provEndpoint, setProvEndpoint] = useState('');
  const [provMethod, setProvMethod] = useState('POST_JSON');
  const [provApiKey, setProvApiKey] = useState('');
  const [provAccountSid, setProvAccountSid] = useState('');
  const [provAuthToken, setProvAuthToken] = useState('');
  const [savingProvider, setSavingProvider] = useState(false);

  const [creditAddAmount, setCreditAddAmount] = useState(500);
  const [creditMonthlyLimit, setCreditMonthlyLimit] = useState(1000);
  const [savingCredits, setSavingCredits] = useState(false);

  const loadProviders = useCallback(async () => {
    const r = await fetch('/api/sms/providers', { cache: 'no-store' });
    const d = await r.json().catch(() => null);
    if (d?.ok) {
      setMyProviders(Array.isArray(d.myProviders) ? d.myProviders : []);
      setGlobalProviders(Array.isArray(d.globalProviders) ? d.globalProviders : []);
    }
  }, []);

  useEffect(() => {
    loadProviders();
  }, [loadProviders]);

  async function handleSaveProvider(e: React.FormEvent) {
    e.preventDefault();
    setSavingProvider(true);
    setNotice(null);
    try {
      const credentials: Record<string, unknown> =
        provType === 'local_masking'
          ? { endpointUrl: provEndpoint, method: provMethod, apiKey: provApiKey }
          : provType === 'twilio'
          ? { accountSid: provAccountSid, authToken: provAuthToken }
          : {};

      const senders = provSenders
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch('/api/sms/providers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scope: isAdmin ? provScope : 'mine',
          providerType: provType,
          label:
            provLabel ||
            (provType === 'android_sim'
              ? 'Android SIM Gateway (Free)'
              : provType === 'twilio'
              ? 'Twilio SMS'
              : provType === 'local_masking'
              ? 'Pakistan Masking Gateway'
              : 'Mock Testing'),
          credentials,
          approvedSenderIds: senders.length > 0 ? senders : ['SHOPVERSE'],
          defaultSenderId: senders[0] || 'SHOPVERSE',
          priority: provPriority,
          active: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setNotice({ type: 'error', text: data.error || 'Failed to save provider.' });
        return;
      }
      setProvLabel('');
      setProvApiKey('');
      setProvAuthToken('');
      setNotice({
        type: 'success',
        text: `Saved AES-256-GCM encrypted ${data.provider.providerType} provider (${data.provider.label}).`,
      });
      loadProviders();
      setRefreshKey((k) => k + 1);
    } finally {
      setSavingProvider(false);
    }
  }

  async function handleDeleteProvider(id: string, scope: 'mine' | 'global') {
    await fetch(`/api/sms/providers/${id}?scope=${scope}`, { method: 'DELETE' });
    loadProviders();
    setRefreshKey((k) => k + 1);
  }

  async function handleTopUpCredits(e: React.FormEvent) {
    e.preventDefault();
    setSavingCredits(true);
    setNotice(null);
    try {
      const res = await fetch('/api/sms/credits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ownerId: currentUser?.id,
          addBalance: Number(creditAddAmount || 0),
          monthlyLimit: Number(creditMonthlyLimit || 1000),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setNotice({ type: 'error', text: data.error || 'Failed to update credits.' });
        return;
      }
      setNotice({
        type: 'success',
        text: `SMS credits updated! Balance: ${data.credits.balance} (Monthly cap: ${data.credits.monthlyLimit}).`,
      });
      setRefreshKey((k) => k + 1);
    } finally {
      setSavingCredits(false);
    }
  }

  const combinedProviders = [
    ...myProviders.map((p) => ({ ...p, scope: 'mine' as const })),
    ...globalProviders.map((p) => ({ ...p, scope: 'global' as const })),
  ];

  return (
    <div className="space-y-6">
      <SmsHeaderStrip
        title="SMS Providers & Credits"
        subtitle="Connect PTA-approved Pakistan masking gateways or Twilio (AES-256-GCM encrypted) with failover & credits."
        refreshKey={refreshKey}
      />

      {notice && <StatusBanner notice={notice} onDismiss={() => setNotice(null)} />}

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSaveProvider}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Add / Configure Masking Provider
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Hybrid mode: your BYO providers take priority over Platform Master providers.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {isAdmin && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">Scope</label>
                <select
                  value={provScope}
                  onChange={(e) => setProvScope(e.target.value === 'global' ? 'global' : 'mine')}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="mine">My Account (BYO)</option>
                  <option value="global">Global Platform Master (Admin)</option>
                </select>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">Provider Type</label>
              <select
                value={provType}
                onChange={(e) => setProvType(e.target.value as 'android_sim' | 'local_masking' | 'twilio' | 'mock')}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="android_sim">Android SIM Gateway (Free — Your Phone SIM)</option>
                <option value="local_masking">Pakistan Masking HTTP Gateway (PTA Paid)</option>
                <option value="twilio">Twilio Programmable SMS (Paid)</option>
                <option value="mock">Mock Provider (Free Local Testing)</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">Label</label>
              <input
                value={provLabel}
                onChange={(e) => setProvLabel(e.target.value)}
                placeholder="VeevoTech / BrandedSMS / Twilio"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Approved Sender IDs
              </label>
              <input
                value={provSenders}
                onChange={(e) => setProvSenders(e.target.value)}
                placeholder="SHOPVERSE, MYBRAND"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold uppercase dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          {provType === 'android_sim' && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200">
              <p className="font-semibold">100% Free — Uses Your Android Phone SIM (OTP Worker v2.1.0+)</p>
              <p className="mt-1 text-[11px] opacity-90">
                Zero per-SMS gateway fees and zero platform credits consumed! Put a dedicated SMS-bundle SIM in SIM 1 or SIM 2, grant SMS permission in OTP Worker Settings, and every SMS OTP dispatches straight from your phone.
              </p>
            </div>
          )}

          {provType === 'local_masking' && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">Gateway Endpoint URL</label>
                <input
                  required
                  value={provEndpoint}
                  onChange={(e) => setProvEndpoint(e.target.value)}
                  placeholder="https://api.veevotech.com/v3/sendsms"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">HTTP Method</label>
                  <select
                    value={provMethod}
                    onChange={(e) => setProvMethod(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <option value="POST_JSON">POST JSON</option>
                    <option value="POST_FORM">POST Form</option>
                    <option value="GET">GET Query</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">API Key / Hash</label>
                  <input
                    type="password"
                    value={provApiKey}
                    onChange={(e) => setProvApiKey(e.target.value)}
                    placeholder="Provider API Key"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>
          )}

          {provType === 'twilio' && (
            <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-950/60">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">Account SID</label>
                <input
                  required
                  value={provAccountSid}
                  onChange={(e) => setProvAccountSid(e.target.value)}
                  placeholder="ACxxxxxxxxxxxxxxxx"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">Auth Token</label>
                <input
                  required
                  type="password"
                  value={provAuthToken}
                  onChange={(e) => setProvAuthToken(e.target.value)}
                  placeholder="Twilio Auth Token"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Failover Priority (1 = Primary, 2 = Backup)
            </label>
            <input
              type="number"
              min={1}
              max={10}
              value={provPriority}
              onChange={(e) => setProvPriority(Number(e.target.value))}
              className="w-28 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <button
            type="submit"
            disabled={savingProvider}
            className="w-full rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950"
          >
            {savingProvider ? 'Encrypting & Saving...' : 'Save Provider (AES-256-GCM)'}
          </button>
        </form>

        <div className="space-y-4 lg:col-span-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Configured Providers</h3>
            <div className="mt-3 space-y-2">
              {combinedProviders.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No custom provider configured yet — built-in <strong>Mock Masking Provider</strong> is active for free local testing.
                </p>
              ) : (
                combinedProviders.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        #{p.priority} {p.label}{' '}
                        <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium uppercase dark:bg-slate-700">
                          {p.scope === 'global' ? 'Platform' : 'BYO'}
                        </span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {p.providerType} · Senders: {p.approvedSenderIds.join(', ')}
                      </p>
                    </div>
                    {(p.scope === 'mine' || isAdmin) && (
                      <button
                        type="button"
                        onClick={() => handleDeleteProvider(p.id, p.scope)}
                        className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {isAdmin && (
            <form
              onSubmit={handleTopUpCredits}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Admin SMS Credits & Monthly Quota
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">Add Credits</label>
                  <input
                    type="number"
                    value={creditAddAmount}
                    onChange={(e) => setCreditAddAmount(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">Monthly Cap</label>
                  <input
                    type="number"
                    value={creditMonthlyLimit}
                    onChange={(e) => setCreditMonthlyLimit(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingCredits}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {savingCredits ? 'Updating...' : 'Update Credits'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
