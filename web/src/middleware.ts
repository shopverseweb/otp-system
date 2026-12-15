import { NextRequest, NextResponse } from 'next/server';

/**
 * Edge Security Shield:
 * 1) Blocks automated vulnerability scanners & source-map / dotfiles / secret-probing paths.
 * 2) Applies per-IP burst rate limiting on sensitive auth endpoints (/api/auth/login, /signup, /api/mobile/login).
 */
const BLOCKED_PATH_PATTERNS = [
  /\.map$/i,
  /\/\.env/i,
  /\/\.git/i,
  /\/\.ds_store/i,
  /\/wp-admin/i,
  /\/wp-login/i,
  /\/xmlrpc\.php/i,
  /\/phpinfo/i,
  /\/phpmyadmin/i,
  /\/server-status/i,
  /\/actuator/i,
  /\/backup\.sql/i,
];

const AUTH_RATE_LIMIT_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/signup',
  '/api/mobile/login',
]);

const authHits = new Map<string, { count: number; resetAt: number }>();

function checkEdgeAuthRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = authHits.get(ip);
  if (!entry || now > entry.resetAt) {
    if (authHits.size > 5000) authHits.clear();
    authHits.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  entry.count += 1;
  return entry.count <= 25;
}

export function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname;

  for (const rx of BLOCKED_PATH_PATTERNS) {
    if (rx.test(pathname)) {
      return new NextResponse('Not Found', {
        status: 404,
        headers: { 'Cache-Control': 'no-store' },
      });
    }
  }

  if (req.method === 'POST' && AUTH_RATE_LIMIT_PATHS.has(pathname)) {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip')?.trim() ||
      'unknown';
    if (!checkEdgeAuthRateLimit(ip)) {
      return NextResponse.json(
        { ok: false, error: 'Too many authentication attempts. Please wait a minute and retry.' },
        { status: 429, headers: { 'Retry-After': '60', 'Cache-Control': 'no-store' } }
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|icon\\.svg|favicon\\.ico|favicon\\.png|updates/).*)'],
};
