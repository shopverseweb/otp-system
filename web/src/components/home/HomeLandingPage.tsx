'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ActivityIcon,
  BrandLogo,
  CheckCircleIcon,
  CodeIcon,
  CopyIcon,
  KeyIcon,
  MessageSquareIcon,
  MoonIcon,
  QrIcon,
  SunIcon,
} from '@/components/Icons';
import { AdUnit } from '@/components/ads/AdUnit';
import { CodePlayground } from '@/components/home/CodePlayground';
import { Hero3DPhone } from '@/components/home/Hero3DPhone';
import { Quantum3DCanvas } from '@/components/home/Quantum3DCanvas';
import { Tilt3DCard } from '@/components/home/Tilt3DCard';
import { useDashboard } from '@/context/DashboardContext';

interface HomeLandingPageProps {
  onOpenAuth?: (mode: 'signin' | 'signup') => void;
}

const GITHUB_REPO = 'https://github.com/shopverseweb/whatsapp-otp-system';
const SELF_HOST_CMD = `git clone ${GITHUB_REPO}.git\ncd whatsapp-otp-system/web\nnpm install && npm run dev`;

export function HomeLandingPage({ onOpenAuth }: HomeLandingPageProps) {
  const { theme, toggleTheme, authenticated } = useDashboard();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [apkVersion, setApkVersion] = useState('2.1.0');
  const [apkDownloadUrl, setApkDownloadUrl] = useState('/api/apk/download');
  const [copiedClone, setCopiedClone] = useState(false);

  const isDark = theme === 'dark';

  useEffect(() => {
    let active = true;
    fetch('/api/apk/latest', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (data.version) setApkVersion(String(data.version).replace(/^v/i, ''));
        if (data.downloadUrl) setApkDownloadUrl(String(data.downloadUrl));
      })
      .catch(() => {
        // fallback defaults
      });
    return () => {
      active = false;
    };
  }, []);

  async function copyCloneCommand() {
    try {
      await navigator.clipboard.writeText(SELF_HOST_CMD);
      setCopiedClone(true);
      window.setTimeout(() => setCopiedClone(false), 1800);
    } catch {
      // ignore
    }
  }

  function triggerAuth(mode: 'signin' | 'signup') {
    setMobileMenuOpen(false);
    if (onOpenAuth) {
      onOpenAuth(mode);
    } else {
      window.location.href = '/';
    }
  }

  return (
    <div className="relative min-h-screen overflow-x-clip bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* ===== 1. FLOATING GLASSMORPHIC 3D NAVBAR ===== */}
      <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/75 backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-950/75">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <a href="#top" className="flex items-center gap-2.5">
            <BrandLogo className="h-9 w-9 rounded-xl shadow-md shadow-emerald-600/20" />
            <div>
              <span className="block text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                WhatsApp <span className="text-emerald-600 dark:text-emerald-400">OTP</span>
              </span>
              <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-400">
                by ShopVerseWeb · Open Source
              </span>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-6 text-xs font-semibold text-slate-600 md:flex dark:text-slate-300">
            <a href="#features" className="transition hover:text-emerald-600 dark:hover:text-emerald-400">
              Features
            </a>
            <a href="#how-it-works" className="transition hover:text-emerald-600 dark:hover:text-emerald-400">
              How It Works
            </a>
            <a href="#integrate" className="transition hover:text-emerald-600 dark:hover:text-emerald-400">
              Integrate API
            </a>
            <a href="#android-apk" className="transition hover:text-emerald-600 dark:hover:text-emerald-400">
              Android APK
            </a>
            <a href="#open-source" className="transition hover:text-emerald-600 dark:hover:text-emerald-400">
              Open Source
            </a>
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-emerald-500/40 hover:text-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-emerald-400"
            >
              {isDark ? <SunIcon className="h-4 w-4 text-amber-400" /> : <MoonIcon className="h-4 w-4" />}
            </button>

            {authenticated ? (
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-emerald-600/25 transition hover:bg-emerald-500"
              >
                Open Dashboard &rarr;
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => triggerAuth('signin')}
                  className="hidden rounded-xl border border-slate-300 bg-white/80 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-emerald-500/50 hover:text-emerald-700 sm:inline-flex dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:text-emerald-400"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => triggerAuth('signup')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-emerald-600/30 transition hover:brightness-110"
                >
                  Sign Up Free
                </button>
              </>
            )}

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 md:hidden dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Slide-Down Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-200/80 bg-white/95 px-4 py-4 backdrop-blur-xl md:hidden dark:border-slate-800 dark:bg-slate-950/95">
            <div className="flex flex-col gap-2.5 text-sm font-semibold">
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-900">
                Features &amp; Use Cases
              </a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-900">
                How It Works
              </a>
              <a href="#integrate" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-900">
                Integrate API
              </a>
              <a href="#android-apk" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-900">
                Android Worker APK (v{apkVersion})
              </a>
              <a href="#open-source" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-900">
                Open Source &amp; Self-Host
              </a>
              {!authenticated && (
                <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => triggerAuth('signin')}
                    className="rounded-xl border border-slate-300 py-2.5 text-center text-xs font-bold dark:border-slate-700"
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerAuth('signup')}
                    className="rounded-xl bg-emerald-600 py-2.5 text-center text-xs font-bold text-white"
                  >
                    Sign Up Free
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* ===== 2. ULTRA-3D HERO SECTION ===== */}
      <section id="top" className="relative isolate overflow-hidden pb-20 pt-12 sm:pb-28 sm:pt-20">
        {/* 3D Interactive Quantum Particle Sphere Background */}
        <Quantum3DCanvas isDark={isDark} />

        {/* Ambient Mesh Gradient Blobs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-[520px] w-[860px] -translate-x-1/2 rounded-full bg-gradient-to-r from-emerald-500/20 via-cyan-500/15 to-indigo-500/20 blur-3xl"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-8">
            {/* Left Copy Column */}
            <div className="text-center lg:col-span-7 lg:text-left">
              <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-bold text-emerald-700 backdrop-blur-md dark:text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>100% Open Source (MIT)</span>
                <span className="opacity-40">&bull;</span>
                <span>WhatsApp + SIM SMS OTP</span>
              </div>

              <h1 className="mt-6 text-4xl font-black tracking-tight text-slate-900 sm:text-5xl lg:text-6xl lg:leading-[1.08] dark:text-white">
                Send Instant{' '}
                <span className="animate-shimmer-text bg-gradient-to-r from-emerald-500 via-cyan-400 to-indigo-500 bg-clip-text text-transparent">
                  WhatsApp &amp; SIM OTPs
                </span>{' '}
                — Free, Private &amp; 24/7.
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg lg:mx-0 dark:text-slate-300">
                One developer-first, open-source verification gateway that turns your Android phone into a{' '}
                <strong className="font-semibold text-slate-900 dark:text-white">24/7 Cloud OTP Server</strong>.
                Send zero-cost WhatsApp OTPs and separate Masked/SIM SMS OTPs via a single REST API — use our
                hosted cloud portal or self-host independently on your own server.
              </p>

              {/* Hero CTAs */}
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
                {authenticated ? (
                  <Link
                    href="/"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-emerald-600/30 transition hover:-translate-y-0.5 hover:brightness-110 sm:w-auto"
                  >
                    Go to Dashboard &rarr;
                  </Link>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => triggerAuth('signup')}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-emerald-600/30 transition hover:-translate-y-0.5 hover:brightness-110 sm:w-auto"
                    >
                      Get Started Free (Sign Up)
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerAuth('signin')}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white/85 px-6 py-3.5 text-sm font-bold text-slate-800 shadow-sm backdrop-blur-md transition hover:-translate-y-0.5 hover:border-emerald-500/60 hover:text-emerald-700 sm:w-auto dark:border-slate-700 dark:bg-slate-900/85 dark:text-slate-100 dark:hover:text-emerald-400"
                    >
                      Login to Portal
                    </button>
                  </>
                )}

                <a
                  href={GITHUB_REPO}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-300/80 bg-slate-900/5 px-5 py-3.5 text-sm font-bold text-slate-700 backdrop-blur-md transition hover:-translate-y-0.5 hover:border-slate-400 sm:w-auto dark:border-slate-700 dark:bg-white/5 dark:text-slate-200 dark:hover:border-slate-500"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                  </svg>
                  GitHub Open Source
                </a>
              </div>

              {/* Trust Metrics Strip */}
              <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { value: '$0 / msg', label: 'WhatsApp & SIM OTP' },
                  { value: 'SHA-256', label: 'Hashed OTP Vault' },
                  { value: '24/7', label: 'Android Background' },
                  { value: 'MIT', label: '100% Open Source' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-slate-200/80 bg-white/70 px-3.5 py-3 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/65"
                  >
                    <p className="font-mono text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                      {stat.value}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Interactive 3D Phone Stage */}
            <div className="lg:col-span-5">
              <Hero3DPhone />
            </div>
          </div>
        </div>
      </section>

      {/* ===== 3. WHAT IT DOES & USE CASES (3D BENTO GRID) ===== */}
      <section id="features" className="relative py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-block rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              What This Platform Does
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Everything You Need for Instant User Verification
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
              Whether you are building an e-commerce store, fintech app, SaaS dashboard, or mobile game — replace
              expensive SMS bills with your own private, high-speed WhatsApp &amp; SIM OTP gateway.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: <MessageSquareIcon className="h-5 w-5 text-emerald-500" />,
                title: 'Zero-Cost WhatsApp OTP',
                desc: 'Deliver instant 6-digit verification codes directly via WhatsApp using Baileys v7 — no Meta Business approval delays or per-message fees.',
              },
              {
                icon: <ActivityIcon className="h-5 w-5 text-cyan-500" />,
                title: 'Separate SIM & Masked SMS',
                desc: 'Dedicated SMS OTP product with isolated sms_live_* API keys. Send free via your Android SIM or connect Local Masking & Twilio providers.',
              },
              {
                icon: <QrIcon className="h-5 w-5 text-indigo-500" />,
                title: 'QR + 8-Digit Phone Pairing',
                desc: 'Link your WhatsApp in seconds using either instant QR scanning or WhatsApp’s official 8-character "Link with Phone Number" code.',
              },
              {
                icon: <KeyIcon className="h-5 w-5 text-amber-500" />,
                title: 'Multi-Tenant SaaS Isolation',
                desc: 'Every user gets their own private WhatsApp session, scoped API keys, separate SMS gateway settings, and role-based admin controls.',
              },
              {
                icon: <CheckCircleIcon className="h-5 w-5 text-emerald-500" />,
                title: '24/7 Android Mobile Server',
                desc: 'Our native Kotlin + embedded Node.js 24 APK runs in the background 24/7 even when the app is swiped closed — turning your phone into a cloud relay.',
              },
              {
                icon: <CodeIcon className="h-5 w-5 text-rose-500" />,
                title: '1-Minute REST API Integration',
                desc: 'Drop two simple HTTP endpoints (/send and /verify) into Next.js, Node.js, Python, Laravel, Flutter, or any backend in under 60 seconds.',
              },
            ].map((item) => (
              <Tilt3DCard key={item.title} className="p-6 shadow-sm">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 ring-1 ring-slate-200 dark:bg-slate-800/90 dark:ring-slate-700">
                  {item.icon}
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{item.desc}</p>
              </Tilt3DCard>
            ))}
          </div>
        </div>
      </section>

      {/* ===== 4. ANIMATED 3D ARCHITECTURE FLOW ("HOW IT WORKS") ===== */}
      <section
        id="how-it-works"
        className="relative border-y border-slate-200/70 bg-white/60 py-20 backdrop-blur-sm sm:py-24 dark:border-slate-800/80 dark:bg-slate-900/40"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full bg-cyan-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
              Live 3D Pipeline
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              How It Works in 3 Effortless Steps
            </h2>
          </div>

          <div className="relative mt-14 grid gap-6 md:grid-cols-3">
            {/* Glowing Animated Beam Line (Desktop) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/6 right-1/6 top-12 hidden h-0.5 overflow-hidden bg-slate-200 md:block dark:bg-slate-800"
            >
              <div className="animate-beam-flow h-full w-1/3 bg-gradient-to-r from-transparent via-emerald-400 to-transparent" />
            </div>

            {[
              {
                step: '01',
                title: 'Sign Up & Create API Key',
                desc: 'Create your free account in 10 seconds and generate a scoped WhatsApp (otp_live_*) or SMS (sms_live_*) Bearer key.',
                color: 'from-emerald-500 to-teal-500',
              },
              {
                step: '02',
                title: 'Connect Android Worker APK',
                desc: 'Install the lightweight Android Worker app, sign in with your portal credentials, and link WhatsApp (QR or Phone Code) or enable SIM SMS.',
                color: 'from-cyan-500 to-blue-500',
              },
              {
                step: '03',
                title: 'Call API & Verify Users Live',
                desc: 'Call POST /api/v1/otp/send from your website or app. The encrypted OTP is delivered in ~1 second and verified via SHA-256.',
                color: 'from-indigo-500 to-violet-500',
              },
            ].map((s) => (
              <Tilt3DCard key={s.step} className="p-6 text-center shadow-sm">
                <div
                  className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${s.color} font-mono text-sm font-black text-white shadow-lg`}
                >
                  {s.step}
                </div>
                <h3 className="mt-5 text-lg font-bold text-slate-900 dark:text-white">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{s.desc}</p>
              </Tilt3DCard>
            ))}
          </div>
        </div>
      </section>

      {/* ===== NON-INTRUSIVE AD PLACEMENT 1 (HOME MID-PAGE) ===== */}
      <div className="px-4 pt-10 sm:px-6 lg:px-8">
        <AdUnit
          slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME_MID}
          placementLabel="Home Mid-Page Banner"
          variant="leaderboard"
        />
      </div>

      {/* ===== 5. INTERACTIVE DEVELOPER CODE PLAYGROUND ===== */}
      <section id="integrate" className="py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-block rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Developer Integration
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Integrate Into Any Project in 60 Seconds
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
              Switch between <strong>WhatsApp OTP</strong> and <strong>SIM / Masked SMS OTP</strong> below — copy the
              exact code for Node.js, Next.js, cURL, Python, or PHP and paste it straight into your backend.
            </p>
          </div>

          <div className="mt-10">
            <CodePlayground />
          </div>
        </div>
      </section>

      {/* ===== 6. DUAL-ENGINE COMPARISON ===== */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2">
            <Tilt3DCard className="border-emerald-500/30 p-7">
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  Engine 01 · WhatsApp OTP
                </span>
                <code className="font-mono text-xs text-emerald-600 dark:text-emerald-400">otp_live_*</code>
              </div>
              <h3 className="mt-4 text-xl font-extrabold">Direct WhatsApp Verification</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                <li>✓ 100% Free — zero per-message WhatsApp fees</li>
                <li>✓ QR Code &amp; 8-Digit Phone Pairing Code support</li>
                <li>✓ Automatic session recovery &amp; cloud-backed auth state</li>
                <li>✓ Custom sender app name, 5-min expiry &amp; 60s cooldown</li>
              </ul>
            </Tilt3DCard>

            <Tilt3DCard className="border-cyan-500/30 p-7">
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-cyan-500/15 px-3 py-1 text-xs font-bold text-cyan-700 dark:text-cyan-300">
                  Engine 02 · SIM &amp; Masked SMS
                </span>
                <code className="font-mono text-xs text-cyan-600 dark:text-cyan-400">sms_live_*</code>
              </div>
              <h3 className="mt-4 text-xl font-extrabold">Free SIM + Masked Brand SMS</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                <li>✓ Completely isolated API keys, logs &amp; delivery reports</li>
                <li>✓ Free Android SIM Gateway (use your own phone SIM plan)</li>
                <li>✓ Optional Masked Brand Sender ID via Twilio / Local Gateway</li>
                <li>✓ AES-256-GCM encrypted provider credentials in vault</li>
              </ul>
            </Tilt3DCard>
          </div>
        </div>
      </section>

      {/* ===== 7. 24/7 ANDROID WORKER APK SHOWCASE ===== */}
      <section
        id="android-apk"
        className="border-y border-slate-200/70 bg-gradient-to-b from-slate-100/80 to-white py-20 sm:py-24 dark:border-slate-800/80 dark:from-slate-900/70 dark:to-slate-950"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                Android Worker APK · v{apkVersion}
              </span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Turn Any Android Phone Into a 24/7 OTP Server
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
                No expensive VPS required. Our custom-built Kotlin + embedded Node.js 24 Android app runs quietly
                in the background with WakeLock &amp; Doze-mode resilience, handling both WhatsApp &amp; SIM SMS
                queues automatically — even after you swipe the app away.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {[
                  'Embedded Node.js 24 + Native Kotlin SmsEngine',
                  'R8 Obfuscated & allowBackup=false Hardened',
                  'Auto-OTA Worker Updates Without Reinstall',
                  'Role-Aware UI (Admin-Only Activity Logs)',
                ].map((feat) => (
                  <div
                    key={feat}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white/80 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-200"
                  >
                    <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                    {feat}
                  </div>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href={apkDownloadUrl}
                  className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-500"
                >
                  Download APK (v{apkVersion})
                </a>
                <a
                  href={`${GITHUB_REPO}/releases`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-emerald-500/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  View GitHub Releases
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <Tilt3DCard className="p-6 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-4 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <BrandLogo className="h-11 w-11 rounded-xl" />
                    <div>
                      <p className="text-sm font-extrabold">OTP Worker Android</p>
                      <p className="text-xs text-emerald-600 dark:text-emerald-400">Latest Release v{apkVersion}</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    ARM64
                  </span>
                </div>
                <div className="mt-4 space-y-3 font-mono text-xs">
                  <div className="flex justify-between rounded-xl bg-slate-100 px-3.5 py-2.5 dark:bg-slate-800/70">
                    <span className="text-slate-500 dark:text-slate-400">Runtime</span>
                    <span className="font-bold text-slate-900 dark:text-white">Node 24 + Kotlin</span>
                  </div>
                  <div className="flex justify-between rounded-xl bg-slate-100 px-3.5 py-2.5 dark:bg-slate-800/70">
                    <span className="text-slate-500 dark:text-slate-400">Background Mode</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">24/7 Foreground</span>
                  </div>
                  <div className="flex justify-between rounded-xl bg-slate-100 px-3.5 py-2.5 dark:bg-slate-800/70">
                    <span className="text-slate-500 dark:text-slate-400">Security</span>
                    <span className="font-bold text-cyan-600 dark:text-cyan-400">R8 Hardened</span>
                  </div>
                </div>
              </Tilt3DCard>
            </div>
          </div>
        </div>
      </section>

      {/* ===== 8. 100% OPEN SOURCE & SELF-HOST INDEPENDENTLY ===== */}
      <section id="open-source" className="py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-block rounded-full bg-amber-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              100% Open Source · MIT License
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Use Our Cloud Portal — Or Self-Host Independently!
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
              This entire project (Next.js Dashboard, WhatsApp Baileys Worker, SMS Gateway, and Android APK source
              code) is <strong>completely Open Source</strong>. Use it here for free, or clone the repo and deploy
              your own independent private OTP platform with zero vendor lock-in.
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            {/* Option A: Hosted Cloud */}
            <Tilt3DCard className="p-7">
              <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                Option 1 · Instant Cloud
              </span>
              <h3 className="mt-3 text-xl font-extrabold">Use Hosted Portal (Zero Setup)</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Don&apos;t want to manage servers or databases? Sign up right here, download the APK, pair your
                WhatsApp, and start sending OTPs in 2 minutes.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => triggerAuth('signup')}
                  className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500"
                >
                  Create Free Account
                </button>
                <button
                  type="button"
                  onClick={() => triggerAuth('signin')}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:border-emerald-500/50 dark:border-slate-700 dark:text-slate-200"
                >
                  Sign In
                </button>
              </div>
            </Tilt3DCard>

            {/* Option B: Self-Host */}
            <Tilt3DCard className="p-7">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-lg bg-indigo-500/15 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  Option 2 · 100% Independent Self-Host
                </span>
                <button
                  type="button"
                  onClick={copyCloneCommand}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-emerald-500 dark:border-slate-700 dark:text-slate-300"
                >
                  <CopyIcon className="h-3 w-3" />
                  {copiedClone ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <h3 className="mt-3 text-xl font-extrabold">Deploy on Your Own Vercel + Postgres</h3>
              <pre className="mt-3 overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-emerald-300">
                <code>{SELF_HOST_CMD}</code>
              </pre>
              <a
                href={GITHUB_REPO}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:underline dark:text-emerald-400"
              >
                Explore full source code &amp; documentation on GitHub &rarr;
              </a>
            </Tilt3DCard>
          </div>
        </div>
      </section>

      {/* ===== NON-INTRUSIVE AD PLACEMENT 2 (HOME PRE-FOOTER) ===== */}
      <div className="px-4 pb-10 sm:px-6 lg:px-8">
        <AdUnit
          slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME_BOTTOM}
          placementLabel="Home Pre-Footer Banner"
          variant="in-feed"
        />
      </div>

      {/* ===== 9. ENTERPRISE SECURITY SHIELD ===== */}
      <section className="border-t border-slate-200/70 bg-white/50 py-16 dark:border-slate-800/80 dark:bg-slate-900/30">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Zero-Secret, Production-Hardened Security
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Built from day one so no credentials ever touch the browser or APK.
            </p>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: 'SHA-256 OTP Hashing', desc: 'Plaintext OTPs are never stored in the database.' },
              { title: 'AES-256-GCM Vault', desc: 'All SMS provider secrets encrypted at rest.' },
              { title: 'Strict CSP + HSTS', desc: 'Preload HSTS, zero source maps & edge scanner blocking.' },
              { title: 'Brute-Force Shield', desc: 'Per-IP auth rate limiting & 5-attempt OTP lockout.' },
            ].map((sec) => (
              <div
                key={sec.title}
                className="rounded-2xl border border-slate-200/80 bg-white/80 p-4 dark:border-slate-800 dark:bg-slate-900/70"
              >
                <p className="text-sm font-bold text-slate-900 dark:text-white">{sec.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{sec.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== 10. FINAL 3D CTA BANNER + FOOTER ===== */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 px-6 py-12 text-center text-white shadow-2xl sm:px-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-emerald-500/25 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-cyan-500/20 blur-3xl"
            />
            <div className="relative z-10">
              <h2 className="text-2xl font-black tracking-tight sm:text-4xl">
                Ready to Power Your App with Free 24/7 OTPs?
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
                Join developers using WhatsApp &amp; SIM SMS OTP Gateway — launch in 2 minutes on our cloud or
                fork it on GitHub.
              </p>
              <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
                {authenticated ? (
                  <Link
                    href="/"
                    className="w-full rounded-2xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-emerald-400 sm:w-auto"
                  >
                    Open Your Dashboard &rarr;
                  </Link>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => triggerAuth('signup')}
                      className="w-full rounded-2xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-emerald-400 sm:w-auto"
                    >
                      Sign Up Free Now
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerAuth('signin')}
                      className="w-full rounded-2xl border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white/20 sm:w-auto"
                    >
                      Login to Account
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200/80 bg-white/70 px-4 py-8 text-xs text-slate-500 dark:border-slate-800/80 dark:bg-slate-950/80 dark:text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2">
            <BrandLogo className="h-6 w-6 rounded-md" />
            <span>
              &copy; {new Date().getFullYear()}{' '}
              <strong className="font-semibold text-slate-800 dark:text-slate-200">
                WhatsApp OTP Gateway
              </strong>{' '}
              &middot; MIT Open Source
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/about" className="hover:text-emerald-600 dark:hover:text-emerald-400">
              About
            </Link>
            <Link href="/security" className="hover:text-emerald-600 dark:hover:text-emerald-400">
              Security
            </Link>
            <Link href="/privacy" className="hover:text-emerald-600 dark:hover:text-emerald-400">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-emerald-600 dark:hover:text-emerald-400">
              Terms
            </Link>
            <span>
              Developed by{' '}
              <a
                href="https://github.com/shopverseweb"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
              >
                ShopVerseWeb
              </a>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
