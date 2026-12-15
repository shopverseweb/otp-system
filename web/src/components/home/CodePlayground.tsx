'use client';

import { useState } from 'react';
import { CopyIcon } from '@/components/Icons';

type Channel = 'whatsapp' | 'sms';
type Lang = 'curl' | 'node' | 'python' | 'php';

const BASE_URL = 'https://otp-whatsapp-system.vercel.app';

function getSnippet(channel: Channel, lang: Lang): string {
  const sendPath = channel === 'whatsapp' ? '/api/v1/otp/send' : '/api/v1/sms/otp/send';
  const verifyPath = channel === 'whatsapp' ? '/api/v1/otp/verify' : '/api/v1/sms/otp/verify';
  const apiKey = channel === 'whatsapp' ? 'otp_live_your_secret_key' : 'sms_live_your_secret_key';

  if (lang === 'curl') {
    return `# 1. Send 6-Digit OTP
curl -X POST "${BASE_URL}${sendPath}" \\
  -H "Authorization: Bearer ${apiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "phone": "+923001234567",
    "purpose": "login",
    "app_name": "MyApp"
  }'

# 2. Verify User OTP
curl -X POST "${BASE_URL}${verifyPath}" \\
  -H "Authorization: Bearer ${apiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{"phone": "+923001234567", "code": "849201"}'`;
  }

  if (lang === 'node') {
    return `// Node.js / Next.js / TypeScript
const res = await fetch("${BASE_URL}${sendPath}", {
  method: "POST",
  headers: {
    "Authorization": \`Bearer \${process.env.OTP_API_KEY}\`, // ${apiKey}
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    phone: "+923001234567",
    purpose: "login",
    app_name: "MyApp",
  }),
});

const { otp_id, expires_in_seconds } = await res.json();
console.log("OTP Sent:", otp_id, "Expires in:", expires_in_seconds, "s");`;
  }

  if (lang === 'python') {
    return `# Python (requests)
import os, requests

response = requests.post(
    "${BASE_URL}${sendPath}",
    headers={"Authorization": f"Bearer {os.environ['OTP_API_KEY']}"}, # ${apiKey}
    json={
        "phone": "+923001234567",
        "purpose": "login",
        "app_name": "MyApp",
    },
    timeout=15,
)
print(response.json())`;
  }

  return `<?php
// PHP (cURL)
$ch = curl_init("${BASE_URL}${sendPath}");
curl_setopt_array($ch, [
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_POST => true,
  CURLOPT_HTTPHEADER => [
    "Authorization: Bearer ${apiKey}",
    "Content-Type: application/json"
  ],
  CURLOPT_POSTFIELDS => json_encode([
    "phone" => "+923001234567",
    "purpose" => "login",
    "app_name" => "MyApp"
  ])
]);
$result = curl_exec($ch);
echo $result;`;
}

export function CodePlayground() {
  const [channel, setChannel] = useState<Channel>('whatsapp');
  const [lang, setLang] = useState<Lang>('node');
  const [copied, setCopied] = useState(false);

  const code = getSnippet(channel, lang);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-2xl shadow-emerald-950/25">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 bg-slate-900/90 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-rose-500/80" />
          <span className="h-3 w-3 rounded-full bg-amber-400/80" />
          <span className="h-3 w-3 rounded-full bg-emerald-400/80" />
          <span className="ml-2 font-mono text-[11px] font-semibold text-slate-400">
            {channel === 'whatsapp' ? 'POST /api/v1/otp/send' : 'POST /api/v1/sms/otp/send'}
          </span>
        </div>

        {/* Channel Switch */}
        <div className="inline-flex rounded-xl bg-slate-950 p-1 ring-1 ring-slate-800">
          <button
            type="button"
            onClick={() => setChannel('whatsapp')}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
              channel === 'whatsapp'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            WhatsApp OTP
          </button>
          <button
            type="button"
            onClick={() => setChannel('sms')}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
              channel === 'sms'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            SIM / Masked SMS
          </button>
        </div>
      </div>

      {/* Language Tabs + Copy */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/70 bg-slate-900/50 px-4 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'node', label: 'Node / Next.js' },
              { id: 'curl', label: 'cURL' },
              { id: 'python', label: 'Python' },
              { id: 'php', label: 'PHP' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLang(item.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                lang === item.id
                  ? 'bg-slate-800 text-emerald-300 ring-1 ring-emerald-500/40'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-semibold text-slate-200 transition hover:border-emerald-500/50 hover:text-emerald-300"
        >
          <CopyIcon className="h-3.5 w-3.5" />
          {copied ? 'Copied!' : 'Copy Code'}
        </button>
      </div>

      {/* Code + Live Response Split */}
      <div className="grid divide-y divide-slate-800/80 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-200 sm:p-5 lg:col-span-8">
          <code>{code}</code>
        </pre>

        <div className="bg-slate-900/40 p-4 sm:p-5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Live API Response
            </span>
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-500/30">
              200 OK
            </span>
          </div>
          <pre className="mt-3 overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/90 p-3 font-mono text-[11px] leading-relaxed text-emerald-300">
            <code>{`{
  "success": true,
  "channel": "${channel === 'whatsapp' ? 'whatsapp' : 'android_sim'}",
  "otp_id": "otp_9f4a2c8e",
  "expires_in_seconds": 300,
  "hash_algo": "SHA-256",
  "status": "delivered"
}`}</code>
          </pre>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
            Separate keys keep your apps safe:{' '}
            <code className="rounded bg-slate-800 px-1 py-0.5 text-emerald-300">otp_live_*</code>{' '}
            for WhatsApp &amp;{' '}
            <code className="rounded bg-slate-800 px-1 py-0.5 text-cyan-300">sms_live_*</code>{' '}
            for SMS OTPs.
          </p>
        </div>
      </div>
    </div>
  );
}
