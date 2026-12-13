'use client';

import { ReactNode, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AuthGate } from '@/components/AuthGate';
import { Sidebar } from '@/components/Sidebar';
import { Topbar } from '@/components/Topbar';
import { useDashboard } from '@/context/DashboardContext';

const PUBLIC_LEGAL_PATHS = ['/about', '/privacy', '/terms', '/security', '/data-deletion', '/contact'];

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { authChecked, authenticated } = useDashboard();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const isPublicLegalPage = PUBLIC_LEGAL_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  useEffect(() => {
    try {
      const saved = localStorage.getItem('otp-sidebar-collapsed');
      if (saved === 'true') setCollapsed(true);
    } catch {
      // ignore storage errors
    }
  }, []);

  function toggleCollapse() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('otp-sidebar-collapsed', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }

  if (isPublicLegalPage && !authenticated) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <header className="border-b border-slate-200/80 bg-white/80 px-4 py-3 backdrop-blur dark:border-slate-800/80 dark:bg-slate-900/80">
          <div className="mx-auto flex max-w-4xl items-center justify-between">
            <Link href="/" className="text-sm font-bold text-slate-900 dark:text-slate-100">
              ShopVerse <span className="text-indigo-600 dark:text-indigo-400">Auth</span>
            </Link>
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-300">
              <Link href="/about" className="hover:text-indigo-600">About</Link>
              <Link href="/security" className="hover:text-indigo-600">Security</Link>
              <Link href="/privacy" className="hover:text-indigo-600">Privacy</Link>
              <Link href="/terms" className="hover:text-indigo-600">Terms</Link>
              <Link href="/data-deletion" className="hover:text-indigo-600">Data Deletion</Link>
              <Link href="/contact" className="hover:text-indigo-600">Contact</Link>
              <Link href="/" className="rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white hover:bg-indigo-700">
                Sign In
              </Link>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-4xl px-4 py-10">{children}</main>
      </div>
    );
  }

  if (!authChecked) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
      </main>
    );
  }

  if (!authenticated) {
    return <AuthGate />;
  }

  return (
    <div className="min-h-screen bg-slate-50 transition-colors dark:bg-slate-950">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
      />

      <div
        className={`flex min-h-screen flex-col transition-all duration-200 ${
          collapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        <Topbar onOpenMobileSidebar={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
        <footer className="border-t border-slate-200/70 bg-white/60 px-4 py-4 text-center backdrop-blur-sm sm:px-6 lg:px-8 dark:border-slate-800/70 dark:bg-slate-900/40">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 text-xs text-slate-500 sm:flex-row dark:text-slate-400">
            <p>
              &copy; {new Date().getFullYear()} <span className="font-semibold text-slate-700 dark:text-slate-200">ShopVerse Auth</span> &middot; Independent OTP Gateway (not affiliated with WhatsApp LLC or Meta).
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Link href="/about" className="hover:text-indigo-600 hover:underline dark:hover:text-indigo-400">About</Link>
              <span>&middot;</span>
              <Link href="/security" className="hover:text-indigo-600 hover:underline dark:hover:text-indigo-400">Security</Link>
              <span>&middot;</span>
              <Link href="/privacy" className="hover:text-indigo-600 hover:underline dark:hover:text-indigo-400">Privacy</Link>
              <span>&middot;</span>
              <Link href="/terms" className="hover:text-indigo-600 hover:underline dark:hover:text-indigo-400">Terms</Link>
              <span>&middot;</span>
              <Link href="/data-deletion" className="hover:text-indigo-600 hover:underline dark:hover:text-indigo-400">Data Deletion</Link>
              <span>&middot;</span>
              <Link href="/contact" className="hover:text-indigo-600 hover:underline dark:hover:text-indigo-400">Contact</Link>
              <span>&middot;</span>
              <span>
                Developed by{' '}
                <a
                  href="https://github.com/shopverseweb"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-indigo-600 transition hover:underline dark:text-indigo-400"
                >
                  ShopVerseWeb
                </a>
              </span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
