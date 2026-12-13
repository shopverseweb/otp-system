import { NextRequest, NextResponse } from 'next/server';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const MAX_API_BODY_BYTES = 256 * 1024; // 256 KB cap on API request bodies

/**
 * Security middleware for all /api/* routes:
 * 1. Enforces a 256 KB maximum request payload size on mutating requests.
 * 2. Enforces CSRF Origin validation for cookie-authenticated dashboard API routes.
 * 3. Applies strict no-store Cache-Control headers on all API responses.
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith('/api/') && MUTATING_METHODS.has(req.method)) {
    const contentLength = Number(req.headers.get('content-length') || '0');
    if (Number.isFinite(contentLength) && contentLength > MAX_API_BODY_BYTES) {
      return NextResponse.json(
        {
          ok: false,
          code: 'PAYLOAD_TOO_LARGE',
          error: 'Request payload exceeds maximum allowed size.',
        },
        {
          status: 413,
          headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' },
        }
      );
    }

    const isNonCookieApi =
      pathname.startsWith('/api/v1/') ||
      pathname.startsWith('/api/mobile/') ||
      pathname.startsWith('/api/sms/webhooks/');

    if (!isNonCookieApi) {
      const origin = req.headers.get('origin')?.trim();
      if (origin && origin !== req.nextUrl.origin) {
        return NextResponse.json(
          {
            ok: false,
            code: 'CSRF_ORIGIN_MISMATCH',
            error: 'Cross-origin state-changing request rejected.',
          },
          {
            status: 403,
            headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' },
          }
        );
      }
    }
  }

  const res = NextResponse.next();
  res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.headers.set('Pragma', 'no-cache');
  return res;
}

export const config = {
  matcher: ['/api/:path*'],
};
