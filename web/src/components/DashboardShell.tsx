'use client';

import { ReactNode, useEffect, useState } from 'react';
import { AuthGate } from '@/components/AuthGate';
import { Sidebar } from '@/components/Sidebar';
import { Topbar } from '@/components/Topbar';
import { useDashboard } from '@/context/DashboardContext';

export function DashboardShell({ children }: { children: ReactNode }) {
  const { authChecked, authenticated } = useDashboard();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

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
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-1.5 text-xs text-slate-500 sm:flex-row dark:text-slate-400">
            <p>
              &copy; {new Date().getFullYear()} <span className="font-semibold text-slate-700 dark:text-slate-200">WhatsApp OTP Gateway</span>. All rights reserved.
            </p>
            <p>
              Developed by{' '}
              <a
                href="https://github.com/shopverseweb"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-emerald-600 transition hover:text-emerald-700 hover:underline dark:text-emerald-400 dark:hover:text-emerald-300"
              >
                ShopVerseWeb
              </a>
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
