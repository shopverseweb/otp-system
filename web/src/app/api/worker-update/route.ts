import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Public binary update manifest hosting is disabled to ensure this domain
 * does not distribute unsigned executables or APK files.
 */
export async function GET() {
  return NextResponse.json(
    {
      ok: false,
      code: 'BINARY_DISTRIBUTION_DISABLED',
      error: 'Public binary update distribution is disabled on this domain.',
    },
    { status: 410 }
  );
}
