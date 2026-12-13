'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { MoonIcon, ShieldIcon, SunIcon } from '@/components/Icons';
import { useDashboard } from '@/context/DashboardContext';

type AuthMode = 'signin' | 'signup';

export function AuthGate() {
  const { theme, toggleTheme, loadSession } = useDashboard();
  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const endpoint = authMode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
      const payload =
        authMode === 'signup'
          ? { name: fullName, email, phone, password }
          : { identifier: email, email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
      } else {
        setFullName('');
        setEmail('');
        setPhone('');
        setPassword('');
        await loadSession();
      }
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  }

  const isDark = theme === 'dark';

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-gradient-to-b from-slate-50 to-slate-100 px-4 py-10 dark:from-slate-950 dark:to-slate-900">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-700 dark:hover:text-white"
        >
          {isDark ? (
            <SunIcon className="h-3.5 w-3.5 text-amber-400" />
          ) : (
            <MoonIcon className="h-3.5 w-3.5 text-slate-600" />
          )}
          <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
        </button>
      </div>

      <div className="w-full max-w-md rounded-2xl border border-slate-200/90 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-600/20 ring-1 ring-indigo-500/30">
            <ShieldIcon className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            ShopVerse <span className="text-indigo-600 dark:text-indigo-400">Auth</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {authMode === 'signin'
              ? 'Sign in to your ShopVerseWeb developer account'
              : 'Create your ShopVerseWeb developer account'}
          </p>
        </div>

        <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
          <strong className="font-semibold text-slate-800 dark:text-slate-100">Independent Developer Service:</strong>{' '}
          Operated by ShopVerseWeb for your own app&apos;s OTP authentication. Not affiliated with WhatsApp LLC or Meta Platforms, Inc. Never enter third-party WhatsApp verification codes here.
        </div>

        <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              setAuthMode('signin');
              setAuthError(null);
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              authMode === 'signin'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode('signup');
              setAuthError(null);
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              authMode === 'signup'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleAuthSubmit} className="space-y-4">
          {authMode === 'signup' && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="John Doe"
                required
                autoFocus
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {authMode === 'signin' ? 'Email or Phone Number' : 'Email Address'}
            </label>
            <input
              type={authMode === 'signin' ? 'text' : 'email'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={
                authMode === 'signin'
                  ? 'you@example.com or 03001234567'
                  : 'you@example.com'
              }
              required
              autoFocus={authMode === 'signin'}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500"
            />
          </div>

          {authMode === 'signup' && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Phone Number <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+923001234567 or 03001234567"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={authMode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                minLength={authMode === 'signup' ? 6 : undefined}
                required
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 pr-16 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {authError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-300">
              {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={authLoading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {authLoading && (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            )}
            {authLoading
              ? authMode === 'signup'
                ? 'Creating account...'
                : 'Signing in...'
              : authMode === 'signup'
              ? 'Create Account'
              : 'Sign In'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
          {authMode === 'signin' ? (
            <>
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signup');
                  setAuthError(null);
                }}
                className="font-semibold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300"
              >
                Sign up
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signin');
                  setAuthError(null);
                }}
                className="font-semibold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300"
              >
                Sign in
              </button>
            </>
          )}
        </p>

        <footer className="mt-6 space-y-2 border-t border-slate-200/70 pt-4 text-center text-[11px] text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 font-medium">
            <Link href="/about" className="hover:text-indigo-600 hover:underline dark:hover:text-indigo-400">
              About
            </Link>
            <span>&middot;</span>
            <Link href="/security" className="hover:text-indigo-600 hover:underline dark:hover:text-indigo-400">
              Security
            </Link>
            <span>&middot;</span>
            <Link href="/privacy" className="hover:text-indigo-600 hover:underline dark:hover:text-indigo-400">
              Privacy
            </Link>
            <span>&middot;</span>
            <Link href="/terms" className="hover:text-indigo-600 hover:underline dark:hover:text-indigo-400">
              Terms
            </Link>
            <span>&middot;</span>
            <Link href="/data-deletion" className="hover:text-indigo-600 hover:underline dark:hover:text-indigo-400">
              Data Deletion
            </Link>
            <span>&middot;</span>
            <Link href="/contact" className="hover:text-indigo-600 hover:underline dark:hover:text-indigo-400">
              Contact
            </Link>
          </div>
          <p>
            &copy; {new Date().getFullYear()} ShopVerse Auth &middot; Developed by{' '}
            <a
              href="https://github.com/shopverseweb"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              ShopVerseWeb
            </a>
          </p>
        </footer>
      </div>
    </main>
  );
}
