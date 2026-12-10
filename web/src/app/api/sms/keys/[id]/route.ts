import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { addActivityLog } from '@/lib/logs';
import { deleteSmsApiKey, updateSmsApiKey } from '@/lib/sms/store';
import { getUserById } from '@/lib/users';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });

  const { id } = await context.params;
  const dbUser = await getUserById(user.id);
  const isAdmin = dbUser?.role === 'admin';
  const body = await req.json().catch(() => ({}));

  const updated = await updateSmsApiKey(
    id,
    {
      active: typeof body.active === 'boolean' ? body.active : undefined,
      name: typeof body.name === 'string' ? body.name : undefined,
      senderId: typeof body.senderId === 'string' ? body.senderId : undefined,
      otpLength: Number(body.otpLength) === 4 || Number(body.otpLength) === 6 ? Number(body.otpLength) : undefined,
      expiryMinutes: typeof body.expiryMinutes === 'number' ? body.expiryMinutes : undefined,
      messageTemplate: typeof body.messageTemplate === 'string' ? body.messageTemplate : undefined,
      allowedOrigins: Array.isArray(body.allowedOrigins) ? body.allowedOrigins.map(String) : undefined,
      allowedCountries: Array.isArray(body.allowedCountries) ? body.allowedCountries.map(String) : undefined,
      webOtpDomain: typeof body.webOtpDomain === 'string' ? body.webOtpDomain : undefined,
      androidAppHash: typeof body.androidAppHash === 'string' ? body.androidAppHash : undefined,
    },
    isAdmin ? undefined : { ownerId: user.id }
  );

  if (!updated) {
    return NextResponse.json({ ok: false, error: 'SMS API key not found.' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, key: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });

  const { id } = await context.params;
  const dbUser = await getUserById(user.id);
  const isAdmin = dbUser?.role === 'admin';
  const deleted = await deleteSmsApiKey(id, isAdmin ? undefined : { ownerId: user.id });

  if (!deleted) {
    return NextResponse.json({ ok: false, error: 'SMS API key not found.' }, { status: 404 });
  }

  await addActivityLog({
    ownerId: user.id,
    category: 'SMS',
    actor: `${user.name} (${user.email})`,
    target: id,
    action: 'SMS_KEY_DELETE',
    status: 'SUCCESS',
    code: 'SMS_KEY_DELETED',
    detail: 'Revoked SMS API key',
    req,
  });

  return NextResponse.json({ ok: true });
}
