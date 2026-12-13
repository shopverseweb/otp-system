import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Unofficial WhatsApp phone-number pairing is disabled on this web application.
 * Use the official Meta WhatsApp Business Cloud API or the SMS OTP Gateway instead.
 */
export async function POST() {
  return NextResponse.json(
    {
      ok: false,
      code: 'PAIRING_DISABLED',
      error:
        'Unofficial WhatsApp phone-number pairing is disabled. Configure official Meta WhatsApp Business Cloud API credentials instead.',
    },
    { status: 410 }
  );
}
