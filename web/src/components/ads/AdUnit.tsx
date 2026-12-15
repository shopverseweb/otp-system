'use client';

import { useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export type AdVariant = 'leaderboard' | 'in-feed' | 'dashboard-footer';

interface AdUnitProps {
  /** AdSense slot ID (e.g. "1234567890"). Falls back to env default if omitted. */
  slot?: string;
  /** Placement label shown in preview mode so you can verify exact positions. */
  placementLabel: string;
  /** Controls responsive height/spacing so the layout never jumps (zero CLS). */
  variant?: AdVariant;
  className?: string;
}

const CLIENT_ID = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || '').trim();
const DEFAULT_SLOT = (process.env.NEXT_PUBLIC_ADSENSE_DEFAULT_SLOT || '').trim();

const VARIANT_CLASSES: Record<AdVariant, string> = {
  leaderboard: 'min-h-[96px] sm:min-h-[104px]',
  'in-feed': 'min-h-[110px] sm:min-h-[120px]',
  'dashboard-footer': 'min-h-[76px] sm:min-h-[92px]',
};

export function AdUnit({
  slot,
  placementLabel,
  variant = 'leaderboard',
  className = '',
}: AdUnitProps) {
  const pushedRef = useRef(false);
  const [previewMode, setPreviewMode] = useState(false);

  const effectiveSlot = (slot || DEFAULT_SLOT).trim();
  const isLiveConfigured = Boolean(CLIENT_ID && CLIENT_ID.startsWith('ca-pub-') && effectiveSlot);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('ad_preview') === '1' || process.env.NEXT_PUBLIC_ADS_PREVIEW === 'true') {
        setPreviewMode(true);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!isLiveConfigured || pushedRef.current) return;
    pushedRef.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ad blocker or script not ready — fail silently without breaking UI
    }
  }, [isLiveConfigured]);

  // Never render empty/fake ad boxes in production when AdSense is not configured yet
  if (!isLiveConfigured && !previewMode) {
    return null;
  }

  return (
    <aside
      aria-label="Advertisement"
      className={`mx-auto w-full max-w-5xl ${className}`}
    >
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white/65 px-3 py-2.5 backdrop-blur-sm dark:border-slate-800/80 dark:bg-slate-900/55">
        <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          <span>Advertisement</span>
          {previewMode && !isLiveConfigured && (
            <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-bold text-emerald-600 dark:text-emerald-400">
              Preview · {placementLabel}
            </span>
          )}
        </div>

        <div className={`flex w-full items-center justify-center ${VARIANT_CLASSES[variant]}`}>
          {isLiveConfigured ? (
            <ins
              className="adsbygoogle block w-full"
              style={{ display: 'block' }}
              data-ad-client={CLIENT_ID}
              data-ad-slot={effectiveSlot}
              data-ad-format="auto"
              data-full-width-responsive="true"
            />
          ) : (
            <div className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-emerald-500/35 bg-emerald-500/5 px-4 py-4 text-center">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Google AdSense Placement Ready — {placementLabel}
              </p>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Non-intrusive responsive slot ({variant}). Add{' '}
                <code className="rounded bg-slate-200/80 px-1 py-0.5 font-mono text-[10px] dark:bg-slate-800">
                  NEXT_PUBLIC_ADSENSE_CLIENT_ID
                </code>{' '}
                in Vercel to activate live revenue.
              </p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
