'use client';

import { useState } from 'react';
import { NoticeState, StatusBanner } from '@/components/ui/Feedback';
import { SmsHeaderStrip } from './SmsHeaderStrip';

export function SmsConsoleView() {
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [consoleMode, setConsoleMode] = useState<'send' | 'verify'>('send');
  const [phone, setPhone] = useState('');
  const [purpose, setPurpose] = useState('login');
  const [senderId, setSenderId] = useState('SHOPVERSE');
  const [otpInput, setOtpInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [lastMockOtp, setLastMockOtp] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    setBusy(true);
    try {
      if (consoleMode === 'send') {
        const res = await fetch('/api/v1/sms/otp/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone, purpose, senderId }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          setNotice({ type: 'error', text: data.error || 'Failed to send masked SMS OTP.' });
          return;
        }
        setLastMockOtp(data.mockOtp ? String(data.mockOtp) : null);
        if (data.mockOtp) setOtpInput(String(data.mockOtp));
        setNotice({
          type: 'success',
          text: data.mockOtp
            ? `Mock SMS sent from "${data.senderId}"! Test OTP: ${data.mockOtp}`
            : `Masked SMS OTP sent from "${data.senderId}" via ${data.provider}.`,
        });
        setRefreshKey((k) => k + 1);
      } else {
        const res = await fetch('/api/v1/sms/otp/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone, purpose, otp: otpInput }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.verified) {
          setNotice({ type: 'error', text: data.error || 'SMS OTP verification failed.' });
          return;
        }
        setLastMockOtp(null);
        setOtpInput('');
        setNotice({
          type: 'success',
          text: `Verified! Masked SMS OTP confirmed for +${data.phone} (${data.purpose}).`,
        });
      }
    } finally {
      setBusy(false);
    }
  }

  const previewText = `${(senderId || 'SHOPVERSE').toUpperCase()}: Your ${purpose.replace(/_/g, ' ')} verification code is 482915. Valid for 5 min. Do not share this code.`;

  return (
    <div className="space-y-6">
      <SmsHeaderStrip
        title="SMS OTP Console"
        subtitle="Send & verify carrier-masked Alphanumeric Sender ID OTPs with hidden sender number."
        refreshKey={refreshKey}
      />

      {notice && <StatusBanner notice={notice} onDismiss={() => setNotice(null)} />}

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Test Masked SMS Delivery
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Completely isolated from WhatsApp OTP — zero phone or APK required.
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setConsoleMode('send')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  consoleMode === 'send'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-sky-400'
                    : 'text-slate-500'
                }`}
              >
                Send SMS
              </button>
              <button
                type="button"
                onClick={() => setConsoleMode('verify')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  consoleMode === 'verify'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-sky-400'
                    : 'text-slate-500'
                }`}
              >
                Verify OTP
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Recipient Phone Number
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +923001234567 or 03001234567"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Purpose
                </label>
                <select
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="login">Login</option>
                  <option value="signup">Sign Up</option>
                  <option value="password_reset">Password Reset</option>
                  <option value="transaction">Transaction</option>
                </select>
              </div>

              {consoleMode === 'send' ? (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Masked Sender ID (3–11 chars)
                  </label>
                  <input
                    type="text"
                    maxLength={11}
                    value={senderId}
                    onChange={(e) => setSenderId(e.target.value)}
                    placeholder="SHOPVERSE"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold uppercase text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              ) : (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    OTP Code
                  </label>
                  <input
                    type="text"
                    required
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    placeholder="Enter 6-digit code"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm tracking-widest text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {busy
                ? 'Processing...'
                : consoleMode === 'send'
                ? 'Send Masked SMS OTP'
                : 'Verify SMS OTP'}
            </button>
          </form>

          {lastMockOtp && (
            <div className="mt-4 flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
              <span>
                Mock Mode Test Code: <strong className="font-mono text-sm">{lastMockOtp}</strong>
              </span>
              <button
                type="button"
                onClick={() => setConsoleMode('verify')}
                className="rounded-lg bg-amber-600 px-2.5 py-1 font-semibold text-white hover:bg-amber-700"
              >
                Verify Now →
              </button>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Live Receiver Phone Preview
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Receiver sees only your registered brand name — never a personal mobile number.
          </p>

          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-950 p-4 text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div>
                <p className="text-xs font-bold tracking-wider text-sky-400">
                  {(senderId || 'SHOPVERSE').toUpperCase()}
                </p>
                <p className="text-[10px] text-slate-400">Verified Business Sender · Number Hidden</p>
              </div>
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                SMS
              </span>
            </div>
            <div className="mt-3 rounded-xl bg-slate-800/90 p-3 text-xs leading-relaxed text-slate-200">
              {previewText}
            </div>
            <p className="mt-2 text-right text-[10px] text-slate-500">
              {previewText.length} / 160 chars (1 SMS segment)
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
