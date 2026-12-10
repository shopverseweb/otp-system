'use client';

import { useCallback, useEffect, useState } from 'react';
import { CopyIcon } from '@/components/Icons';
import { NoticeState, StatusBanner } from '@/components/ui/Feedback';
import { SmsHeaderStrip } from './SmsHeaderStrip';

interface SmsKeyItem {
  id: string;
  name: string;
  senderId: string;
  keyPrefix: string;
  active: boolean;
  otpLength: number;
  expiryMinutes: number;
  messageTemplate: string;
  allowedCountries: string[];
  webOtpDomain: string;
  androidAppHash: string;
  usageCount: number;
  lastUsedAt: string | null;
  createdAt: string;
}

export function SmsKeysView() {
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [keys, setKeys] = useState<SmsKeyItem[]>([]);
  const [newKeyName, setNewKeyName] = useState('');
  const [newSenderId, setNewSenderId] = useState('SHOPVERSE');
  const [newOtpLen, setNewOtpLen] = useState<4 | 6>(6);
  const [newExpiry, setNewExpiry] = useState(5);
  const [newCountries, setNewCountries] = useState('92');
  const [newTemplate, setNewTemplate] = useState('');
  const [newWebOtpDomain, setNewWebOtpDomain] = useState('');
  const [newAndroidHash, setNewAndroidHash] = useState('');
  const [creating, setCreating] = useState(false);
  const [freshRawKey, setFreshRawKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  const loadKeys = useCallback(async () => {
    const r = await fetch('/api/sms/keys', { cache: 'no-store' });
    const d = await r.json().catch(() => null);
    if (d?.ok && Array.isArray(d.keys)) setKeys(d.keys);
  }, []);

  useEffect(() => {
    loadKeys();
  }, [loadKeys]);

  async function handleCreateKey(e: React.FormEvent) {
    e.preventDefault();
    if (!newKeyName.trim()) {
      setNotice({ type: 'error', text: 'Enter a project name for the SMS API key.' });
      return;
    }
    setCreating(true);
    setNotice(null);
    try {
      const allowedCountries = newCountries
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      const res = await fetch('/api/sms/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newKeyName,
          senderId: newSenderId || 'SHOPVERSE',
          otpLength: newOtpLen,
          expiryMinutes: newExpiry,
          messageTemplate: newTemplate,
          allowedCountries: allowedCountries.length > 0 ? allowedCountries : ['92'],
          webOtpDomain: newWebOtpDomain,
          androidAppHash: newAndroidHash,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setNotice({ type: 'error', text: data.error || 'Failed to create SMS API key.' });
        return;
      }
      setFreshRawKey(String(data.rawKey));
      setNewKeyName('');
      setNewTemplate('');
      setNotice({
        type: 'success',
        text: `SMS API key created (${data.key.keyPrefix}). Copy it now — it will not be shown again!`,
      });
      loadKeys();
      setRefreshKey((k) => k + 1);
    } finally {
      setCreating(false);
    }
  }

  async function handleToggle(item: SmsKeyItem) {
    await fetch(`/api/sms/keys/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !item.active }),
    });
    loadKeys();
    setRefreshKey((k) => k + 1);
  }

  async function handleDelete(id: string) {
    await fetch(`/api/sms/keys/${id}`, { method: 'DELETE' });
    loadKeys();
    setRefreshKey((k) => k + 1);
  }

  const templateSample = (
    newTemplate ||
    `${newSenderId || 'SHOPVERSE'}: Your login verification code is 482915. Valid for ${newExpiry} min. Do not share this code.`
  )
    .replace(/\{\{otp\}\}/gi, '482915')
    .replace(/\{\{brand\}\}/gi, newSenderId || 'SHOPVERSE')
    .replace(/\{\{sender\}\}/gi, newSenderId || 'SHOPVERSE')
    .replace(/\{\{purpose\}\}/gi, 'login')
    .replace(/\{\{expiry\}\}/gi, String(newExpiry));
  const templateChars = templateSample.length;

  return (
    <div className="space-y-6">
      <SmsHeaderStrip
        title="SMS API Keys"
        subtitle="Manage dedicated sms_live_* keys, masked Sender IDs, 160-char templates, and WebOTP / SMS Retriever."
        refreshKey={refreshKey}
      />

      {notice && <StatusBanner notice={notice} onDismiss={() => setNotice(null)} />}

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleCreateKey}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Create SMS API Key
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Scoped strictly to <code className="font-mono">/api/v1/sms/*</code> (rejected on WhatsApp endpoints).
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">Project Name</label>
              <input
                required
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                placeholder="My Store SMS"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">Sender ID (Masking)</label>
              <input
                maxLength={11}
                value={newSenderId}
                onChange={(e) => setNewSenderId(e.target.value)}
                placeholder="SHOPVERSE"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold uppercase text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">OTP Length</label>
              <select
                value={newOtpLen}
                onChange={(e) => setNewOtpLen(Number(e.target.value) === 4 ? 4 : 6)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value={6}>6 digits</option>
                <option value={4}>4 digits</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">Expiry (min)</label>
              <input
                type="number"
                min={1}
                max={30}
                value={newExpiry}
                onChange={(e) => setNewExpiry(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">Countries</label>
              <input
                value={newCountries}
                onChange={(e) => setNewCountries(e.target.value)}
                placeholder="92 or *"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">SMS Template (Optional)</label>
              <span className={`text-[10px] font-semibold ${templateChars > 160 ? 'text-amber-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                {templateChars} / 160 chars ({Math.ceil(templateChars / 160)} SMS)
              </span>
            </div>
            <textarea
              rows={2}
              value={newTemplate}
              onChange={(e) => setNewTemplate(e.target.value)}
              placeholder="{{sender}}: Your {{purpose}} code is {{otp}}. Valid {{expiry}} min."
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">WebOTP Domain</label>
              <input
                value={newWebOtpDomain}
                onChange={(e) => setNewWebOtpDomain(e.target.value)}
                placeholder="shopverse.pk"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">Android SMS Retriever Hash</label>
              <input
                value={newAndroidHash}
                onChange={(e) => setNewAndroidHash(e.target.value)}
                placeholder="FA+9qCX9VSu"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="w-full rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950"
          >
            {creating ? 'Creating Key...' : 'Generate sms_live_* Key'}
          </button>
        </form>

        <div className="space-y-4 lg:col-span-7">
          {freshRawKey && (
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50/80 p-4 dark:border-emerald-800 dark:bg-emerald-950/40">
              <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                New SMS API Key (Copy Now — Shown Once)
              </p>
              <div className="mt-2 flex items-center gap-2">
                <code className="flex-1 overflow-x-auto rounded-lg bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:bg-slate-900 dark:text-emerald-300">
                  {freshRawKey}
                </code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(freshRawKey);
                    setCopiedKey(true);
                    setTimeout(() => setCopiedKey(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <CopyIcon className="h-3.5 w-3.5" />
                  {copiedKey ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Active SMS Project Keys ({keys.length})
            </h3>
            {keys.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">No SMS API keys yet. Create your first sms_live_* key on the left.</p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {keys.map((k) => (
                  <div
                    key={k.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{k.name}</span>
                        <span className="rounded-md bg-sky-100 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                          {k.senderId}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${k.active ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}`}>
                          {k.active ? 'Active' : 'Paused'}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-slate-500">
                        {k.keyPrefix} · {k.otpLength}-digit · {k.expiryMinutes}m · Countries: {k.allowedCountries.join(', ')} · Sent: {k.usageCount}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggle(k)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        {k.active ? 'Pause' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(k.id)}
                        className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
                      >
                        Revoke
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
