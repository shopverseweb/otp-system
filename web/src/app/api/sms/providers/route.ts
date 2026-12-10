import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { addActivityLog } from '@/lib/logs';
import { SmsProviderType } from '@/lib/sms/provider';
import { listSmsProviders, saveSmsProvider } from '@/lib/sms/store';
import { getUserById } from '@/lib/users';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });

  const dbUser = await getUserById(user.id);
  const isAdmin = dbUser?.role === 'admin';
  const scope = req.nextUrl.searchParams.get('scope') || 'mine';

  if (scope === 'global') {
    const globalProviders = await listSmsProviders('__global__');
    return NextResponse.json({ ok: true, scope: 'global', isAdmin, providers: globalProviders });
  }

  const [myProviders, globalProviders] = await Promise.all([
    listSmsProviders(user.id),
    listSmsProviders('__global__'),
  ]);
  return NextResponse.json({
    ok: true,
    isAdmin,
    myProviders,
    globalProviders,
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });

  const dbUser = await getUserById(user.id);
  const isAdmin = dbUser?.role === 'admin';
  const body = await req.json().catch(() => ({}));

  const targetScope = body?.scope === 'global' ? 'global' : 'mine';
  if (targetScope === 'global' && !isAdmin) {
    return NextResponse.json({ ok: false, error: 'Admin access required for global SMS providers.' }, { status: 403 });
  }

  const rawType = String(body?.providerType || 'local_masking');
  const providerType: SmsProviderType =
    rawType === 'twilio' ||
    rawType === 'local_masking' ||
    rawType === 'mock' ||
    rawType === 'android_sim'
      ? rawType
      : 'local_masking';

  try {
    const saved = await saveSmsProvider({
      id: typeof body?.id === 'string' && body.id.trim() ? body.id.trim() : undefined,
      ownerId: targetScope === 'global' ? '__global__' : user.id,
      providerType,
      label: String(body?.label || `${providerType} Provider`),
      credentials:
        body?.credentials && typeof body.credentials === 'object'
          ? (body.credentials as Record<string, unknown>)
          : undefined,
      approvedSenderIds: Array.isArray(body?.approvedSenderIds)
        ? body.approvedSenderIds.map(String)
        : undefined,
      defaultSenderId: typeof body?.defaultSenderId === 'string' ? body.defaultSenderId : 'SHOPVERSE',
      priority: Number(body?.priority || 1),
      active: typeof body?.active === 'boolean' ? body.active : true,
    });

    await addActivityLog({
      ownerId: user.id,
      category: 'SMS',
      actor: `${user.name} (${user.email})`,
      target: `${saved.label} (${targetScope})`,
      action: 'SMS_PROVIDER_SAVE',
      status: 'SUCCESS',
      code: 'PROVIDER_SAVED',
      detail: `Type: ${saved.providerType} · Sender: ${saved.defaultSenderId}`,
      req,
    });

    return NextResponse.json({ ok: true, provider: saved });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Failed to save SMS provider.' },
      { status: 400 }
    );
  }
}
