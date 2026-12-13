'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ActivityIcon,
  CloseIcon,
  CodeIcon,
  KeyIcon,
  MessageSquareIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  QrIcon,
  ShieldIcon,
  UsersIcon,
} from '@/components/Icons';
import { useDashboard } from '@/context/DashboardContext';

export const NAV_ITEMS = [
  { href: '/', label: 'Overview & Console', description: 'OTP Gateway & Official Cloud API', icon: QrIcon, adminOnly: false, section: 'OTP GATEWAY' },
  { href: '/keys', label: 'Project API Keys', description: 'Manage otp_live_* project keys', icon: KeyIcon, adminOnly: false, section: 'OTP GATEWAY' },
  { href: '/sms', label: 'SMS Console', description: 'Send & verify masked SMS OTPs', icon: MessageSquareIcon, adminOnly: false, section: 'SMS OTP (MASKED)' },
  { href: '/sms/keys', label: 'SMS API Keys', description: 'Manage sms_live_* keys & Sender IDs', icon: KeyIcon, adminOnly: false, section: 'SMS OTP (MASKED)' },
  { href: '/sms/reports', label: 'Delivery Reports', description: 'Carrier DLR status & logs', icon: ActivityIcon, adminOnly: false, section: 'SMS OTP (MASKED)' },
  { href: '/sms/providers', label: 'Providers & Credits', description: 'Masking gateways, Twilio & credits', icon: ShieldIcon, adminOnly: false, section: 'SMS OTP (MASKED)' },
  { href: '/integrate', label: 'Integrate & SDKs', description: 'REST APIs & Client SDKs', icon: CodeIcon, adminOnly: false, section: 'PLATFORM' },
  { href: '/logs', label: 'Activity Logs', description: 'Audit & OTP history', icon: ActivityIcon, adminOnly: true, section: 'PLATFORM' },
  { href: '/users', label: 'User Management', description: 'Manage users & roles', icon: UsersIcon, adminOnly: true, section: 'PLATFORM' },
] as const;

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function Sidebar({
  mobileOpen,
  onCloseMobile,
  collapsed,
  onToggleCollapse,
}: SidebarProps) {
  const pathname = usePathname();
  const { currentUser } = useDashboard();
  const isAdmin = currentUser?.role === 'admin';
  const visibleNavItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  const [portalVersion, setPortalVersion] = useState<string>('2.1.0');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/worker-update', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.ok && data?.apkVersionName) {
          setPortalVersion(String(data.apkVersionName));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const renderContent = (isCollapsed: boolean, isMobile = false) => (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900">
      {/* Brand Header */}
      <div
        className={`flex h-16 shrink-0 items-center border-b border-slate-200/80 dark:border-slate-800/80 ${
          isCollapsed ? 'justify-center px-3' : 'justify-between px-4'
        }`}
      >
        <Link
          href="/"
          onClick={onCloseMobile}
          title="ShopVerse Auth"
          className="flex items-center gap-2.5 transition hover:opacity-90"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm ring-1 ring-indigo-500/30">
            <ShieldIcon className="h-5 w-5" />
          </span>
          {!isCollapsed && (
            <div className="leading-tight">
              <span className="block text-[15px] font-bold tracking-tight text-slate-900 dark:text-slate-100">
                ShopVerse <span className="text-indigo-600 dark:text-indigo-400">Auth</span>
              </span>
              <span className="block text-[11px] font-medium text-slate-400 dark:text-slate-500">
                OTP Verification Gateway
              </span>
            </div>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        ) : (
          !isCollapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <PanelLeftCloseIcon className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {/* Navigation Links Grouped by Product */}
      <div className="flex-1 overflow-y-auto px-3 py-5">
        {(['OTP GATEWAY', 'SMS OTP (MASKED)', 'PLATFORM'] as const).map((sectionName, sIdx) => {
          const items = visibleNavItems.filter((item) => item.section === sectionName);
          if (items.length === 0) return null;
          return (
            <div key={sectionName} className={sIdx > 0 ? 'mt-5' : ''}>
              {!isCollapsed && (
                <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {sectionName}
                </p>
              )}
              <nav aria-label={sectionName} className="space-y-1">
                {items.map(({ href, label, icon: Icon }) => {
                  const active =
                    href === '/' || href === '/sms'
                      ? pathname === href
                      : pathname.startsWith(href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={onCloseMobile}
                      title={isCollapsed ? label : undefined}
                      aria-label={label}
                      className={`group flex items-center rounded-xl py-2.5 text-sm font-medium transition ${
                        isCollapsed ? 'justify-center px-2' : 'gap-3 px-3'
                      } ${
                        active
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800/70'
                          : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 transition ${
                          active
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-200'
                        }`}
                      />
                      {!isCollapsed && <span className="truncate">{label}</span>}
                    </Link>
                  );
                })}
              </nav>
            </div>
          );
        })}
      </div>

      {/* Footer / Expand Button when collapsed */}
      <div
        className={`border-t border-slate-200/80 py-3.5 dark:border-slate-800/80 ${
          isCollapsed ? 'flex justify-center px-2' : 'px-5'
        }`}
      >
        {!isMobile && isCollapsed ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Expand sidebar"
            aria-label="Expand sidebar"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <PanelLeftOpenIcon className="h-4 w-4" />
          </button>
        ) : (
          <div className="space-y-1 text-[11px] leading-tight">
            <p className="font-medium text-slate-500 dark:text-slate-400">
              &copy; {new Date().getFullYear()} Developed by{' '}
              <a
                href="https://github.com/shopverseweb"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                ShopVerseWeb
              </a>
            </p>
            <p className="text-[10px] text-slate-400 dark:text-slate-500">
              ShopVerse Auth · v{portalVersion}
            </p>
            <div className="flex gap-2 pt-0.5 text-[10px] text-slate-400">
              <Link href="/privacy" onClick={onCloseMobile} className="hover:text-indigo-500 hover:underline">Privacy</Link>
              <span>·</span>
              <Link href="/terms" onClick={onCloseMobile} className="hover:text-indigo-500 hover:underline">Terms</Link>
              <span>·</span>
              <Link href="/contact" onClick={onCloseMobile} className="hover:text-indigo-500 hover:underline">Contact</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden transition-all duration-200 lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:border-r lg:border-slate-200/80 dark:lg:border-slate-800/80 ${
          collapsed ? 'lg:w-20' : 'lg:w-64'
        }`}
      >
        {renderContent(collapsed, false)}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px] dark:bg-black/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 max-w-[82vw] border-r border-slate-200/80 shadow-xl dark:border-slate-800/80">
            {renderContent(false, true)}
          </aside>
        </div>
      )}
    </>
  );
}
