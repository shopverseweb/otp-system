import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { addActivityLog } from '@/lib/logs';
import { createSmsApiKey, listSmsApiKeys } from '@/lib/sms/store';
import { getUserById } from '@/lib/users';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });

  const dbUser = await getUserById(user.id);
  const isAdmin = dbUser?.role === 'admin';
  const keys = await listSmsApiKeys(isAdmin ? undefined : { ownerId: user.id });
  return NextResponse.json({ ok: true, keys });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });

  try {
    const body = await req.json();
    const { key, rawKey } = await createSmsApiKey({
      ownerId: user.id,
      name: String(body?.name || ''),
      senderId: typeof body?.senderId === 'string' ? body.senderId : 'SHOPVERSE',
      otpLength: Number(body?.otpLength) === 4 ? 4 : 6,
      expiryMinutes: Number(body?.expiryMinutes || 5),
      messageTemplate: typeof body?.messageTemplate === 'string' ? body.messageTemplate : '',
      allowedOrigins: Array.isArray(body?.allowedOrigins) ? body.allowedOrigins.map(String) : [],
      allowedCountries: Array.isArray(body?.allowedCountries)
        ? body.allowedCountries.map(String)
        : ['92'],
      webOtpDomain: typeof body?.webOtpDomain === 'string' ? body.webOtpDomain : '',
      androidAppHash: typeof body?.androidAppHash === 'string' ? body.androidAppHash : '',
    });

    await addActivityLog({
      ownerId: user.id,
      category: 'SMS',
      actor: `${user.name} (${user.email})`,
      target: `${key.name} (${key.senderId})`,
      action: 'SMS_KEY_CREATE',
      status: 'SUCCESS',
      code: 'SMS_KEY_CREATED',
      detail: `Created masked SMS API key ${key.keyPrefix}`,
      req,
    });

    return NextResponse.json({ ok: true, key, rawKey }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Failed to create SMS key.' },
      { status: 400 }
    );
  }
}
