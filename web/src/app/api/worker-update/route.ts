import { NextRequest, NextResponse } from 'next/server';
import { resolveLatestRelease } from '@/lib/apkRelease';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const release = await resolveLatestRelease(req.nextUrl.origin);
  if (!release) {
    return NextResponse.json(
      { ok: false, error: 'No update manifest published yet.' },
      { status: 404 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      workerVersion: release.workerVersion,
      workerSha256: release.workerSha256,
      workerUrl: release.workerUrl,
      apkVersionCode: release.apkVersionCode,
      apkVersionName: release.apkVersionName,
      apkUrl: release.apkUrl,
      releaseNotes: release.releaseNotes,
      updatedAt: release.updatedAt,
    },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}
