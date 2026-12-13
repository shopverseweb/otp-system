import { NextRequest, NextResponse } from 'next/server';
import { createSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';
import { addActivityLog } from '@/lib/logs';
import { checkAuthRateLimit, getClientIp } from '@/lib/rateLimit';
import { authenticateUser } from '@/lib/users';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const ipLimit = checkAuthRateLimit({
    key: `login:ip:${ip}`,
    maxAttempts: 12,
    windowMs: 15 * 60 * 1000,
  });
  if (!ipLimit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: 'RATE_LIMITED',
        error: `Too many login attempts. Please retry in ${ipLimit.retryAfterSeconds}s.`,
      },
      { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } }
    );
  }

  try {
    const body = await req.json();
    const identifier = String(body?.identifier ?? body?.email ?? body?.phone ?? '').trim();
    const result = await authenticateUser({
      identifier,
      password: String(body?.password || ''),
    });

    if (!result.ok) {
      await addActivityLog({
        category: 'AUTH',
        actor: identifier || 'Unknown',
        target: 'Dashboard',
        action: 'SIGN_IN',
        status: 'FAILED',
        code: 'LOGIN_FAILED',
        detail: result.error,
        req,
      });
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: 401 }
      );
    }

    await addActivityLog({
      ownerId: result.user.id,
      category: 'AUTH',
      actor: `${result.user.name} (${result.user.email})`,
      target: 'Dashboard',
      action: 'SIGN_IN',
      status: 'SUCCESS',
      code: 'SIGNED_IN',
      detail: 'Active session started',
      req,
    });

    const token = createSessionToken(result.user);
    const res = NextResponse.json({ ok: true, user: result.user });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body.' }, { status: 400 });
  }
}
