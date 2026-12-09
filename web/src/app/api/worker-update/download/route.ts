import { NextRequest, NextResponse } from 'next/server';
import { resolveLatestRelease } from '@/lib/apkRelease';

export const dynamic = 'force-dynamic';

/**
 * Permanent stable download link (/api/worker-update/download) that always
 * auto-discovers and redirects to the latest published Android Worker APK.
 */
export async function GET(req: NextRequest) {
  const release = await resolveLatestRelease(req.nextUrl.origin);
  if (!release || !release.apkUrl) {
    return NextResponse.json({ ok: false, error: 'No APK release published yet.' }, { status: 404 });
  }

  return NextResponse.redirect(release.apkUrl, {
    status: 302,
    headers: {
      'Cache-Control': 'no-store, max-age=0',
    },
  });
}
