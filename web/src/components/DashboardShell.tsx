'use client';

import { usePathname } from 'next/navigation';
import { ReactNode, useEffect, useState } from 'react';
import { AdUnit } from '@/components/ads/AdUnit';
import { AuthGate } from '@/components/AuthGate';
import { HomeLandingPage } from '@/components/home/HomeLandingPage';
import { Sidebar } from '@/components/Sidebar';
import { Topbar } from '@/components/Topbar';
import { useDashboard } from '@/context/DashboardContext';

const PUBLIC_STATIC_ROUTES = new Set(['/about', '/privacy', '/terms', '/security', '/contact', '/data-deletion']);

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { authChecked, authenticated } = useDashboard();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup' | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('otp-sidebar-collapsed');
      if (saved === 'true') setCollapsed(true);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (authenticated) {
      setAuthModalMode(null);
    }
  }, [authenticated]);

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

  // Dedicated /home route always renders the 3D public landing page (even if logged in)
  if (pathname === '/home') {
    if (!authenticated && authModalMode) {
      return <AuthGate initialMode={authModalMode} onBackHome={() => setAuthModalMode(null)} />;
    }
    return <HomeLandingPage onOpenAuth={(mode) => setAuthModalMode(mode)} />;
  }

  // Public informational/legal routes render directly without forcing login
  if (PUBLIC_STATIC_ROUTES.has(pathname)) {
    return <>{children}</>;
  }

  if (!authChecked) {
    if (pathname === '/') {
      return <HomeLandingPage onOpenAuth={(mode) => setAuthModalMode(mode)} />;
    }
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
      </main>
    );
  }

  if (!authenticated) {
    if (authModalMode) {
      return <AuthGate initialMode={authModalMode} onBackHome={() => setAuthModalMode(null)} />;
    }
    if (pathname === '/') {
      return <HomeLandingPage onOpenAuth={(mode) => setAuthModalMode(mode)} />;
    }
    return <AuthGate onBackHome={() => { window.location.href = '/'; }} />;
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
        <div className="mx-auto w-full max-w-6xl px-4 pb-5 sm:px-6 lg:px-8">
          <AdUnit
            slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_DASHBOARD_FOOTER}
            placementLabel="Dashboard Bottom Banner"
            variant="dashboard-footer"
          />
        </div>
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
