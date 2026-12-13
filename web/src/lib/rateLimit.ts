import { NextRequest } from 'next/server';

interface Bucket {
  timestamps: number[];
}

declare global {
  // eslint-disable-next-line no-var
  var _authRateBuckets: Map<string, Bucket> | undefined;
}

const buckets = global._authRateBuckets ?? new Map<string, Bucket>();
global._authRateBuckets = buckets;

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const realIp = req.headers.get('x-real-ip')?.trim();
  const ip = forwarded || realIp || '127.0.0.1';
  return ip === '::1' ? '127.0.0.1' : ip.slice(0, 64);
}

/**
 * Sliding-window in-memory rate limiter for authentication & signup endpoints.
 */
export function checkAuthRateLimit(input: {
  key: string;
  maxAttempts: number;
  windowMs: number;
}): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  const now = Date.now();
  const cutoff = now - input.windowMs;

  // Periodic lightweight cleanup to prevent unbounded growth
  if (buckets.size > 5000) {
    for (const [k, b] of buckets.entries()) {
      const fresh = b.timestamps.filter((t) => t > cutoff);
      if (fresh.length === 0) buckets.delete(k);
      else b.timestamps = fresh;
    }
  }

  const bucket = buckets.get(input.key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length >= input.maxAttempts) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + input.windowMs - now) / 1000));
    buckets.set(input.key, bucket);
    return { allowed: false, retryAfterSeconds };
  }

  bucket.timestamps.push(now);
  buckets.set(input.key, bucket);
  return { allowed: true };
}
