import { NextRequest, NextResponse } from 'next/server';
import { createMobileToken } from '@/lib/auth';
import { addActivityLog } from '@/lib/logs';
import { checkAuthRateLimit, getClientIp } from '@/lib/rateLimit';
import { authenticateUser } from '@/lib/users';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const ipLimit = checkAuthRateLimit({
    key: `mobile-login:ip:${ip}`,
    maxAttempts: 12,
    windowMs: 15 * 60 * 1000,
  });
  if (!ipLimit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: 'RATE_LIMITED',
        error: `Too many login attempts. Retry in ${ipLimit.retryAfterSeconds}s.`,
      },
      { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } }
    );
  }

  try {
    const body = await req.json();
    const identifier = String(body?.identifier ?? body?.email ?? body?.phone ?? '').trim();
    const password = String(body?.password || '');
    const deviceName = String(body?.deviceName || 'Android Phone').trim().slice(0, 64);

    const result = await authenticateUser({ identifier, password });
    if (!result.ok) {
      await addActivityLog({
        category: 'AUTH',
        actor: identifier || 'Unknown',
        target: `Mobile App (${deviceName})`,
        action: 'MOBILE_SIGN_IN',
        status: 'FAILED',
        code: 'LOGIN_FAILED',
        detail: result.error,
        req,
      });
      return NextResponse.json({ ok: false, error: result.error }, { status: 401 });
    }

    await addActivityLog({
      ownerId: result.user.id,
      category: 'AUTH',
      actor: `${result.user.name} (${result.user.email})`,
      target: `Mobile App (${deviceName})`,
      action: 'MOBILE_SIGN_IN',
      status: 'SUCCESS',
      code: 'MOBILE_SIGNED_IN',
      detail: `Role: ${result.user.role}`,
      req,
    });

    const token = createMobileToken(result.user);
    return NextResponse.json({
      ok: true,
      token,
      user: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: result.user.role,
      },
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid login request.' }, { status: 400 });
  }
}
