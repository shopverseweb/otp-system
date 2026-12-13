import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Direct unsigned APK binary hosting has been disabled for security & Safe Browsing compliance.
 * Use the Official Meta WhatsApp Business Cloud API or the Masked SMS OTP Gateway instead.
 */
export async function GET() {
  return NextResponse.json(
    {
      ok: false,
      code: 'BINARY_HOSTING_DISABLED',
      error:
        'Direct unsigned APK downloads are disabled on this web domain for security compliance. Use the Official WhatsApp Business Cloud API or Masked SMS OTP Gateway.',
    },
    { status: 410 }
  );
}
