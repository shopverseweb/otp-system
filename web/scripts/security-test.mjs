#!/usr/bin/env node
/**
 * ShopVerse Auth — Automated Security & Regression Test Suite
 * Runs against a local or production base URL:
 *   node scripts/security-test.mjs http://127.0.0.1:3099
 */

const BASE_URL = (process.argv[2] || 'http://127.0.0.1:3099').replace(/\/+$/, '');
const results = [];

async function test(name, fn) {
  const start = Date.now();
  try {
    await fn();
    results.push({ name, pass: true, ms: Date.now() - start });
    console.log(`PASS  ${name} (${Date.now() - start}ms)`);
  } catch (err) {
    results.push({ name, pass: false, ms: Date.now() - start, error: err.message });
    console.error(`FAIL  ${name}: ${err.message}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function run() {
  console.log(`\nRunning ShopVerse Auth security tests against: ${BASE_URL}\n`);

  // 1. Public trust & legal pages return 200
  const publicPages = ['/', '/about', '/security', '/privacy', '/terms', '/data-deletion', '/contact'];
  for (const route of publicPages) {
    await test(`Public page ${route} returns HTTP 200`, async () => {
      const res = await fetch(`${BASE_URL}${route}`);
      assert(res.status === 200, `Expected 200, got ${res.status}`);
      const html = await res.text();
      assert(!html.includes('Link with phone number instead'), 'Found forbidden WhatsApp pairing text');
      assert(!html.includes('Linked Devices'), 'Found forbidden WhatsApp Linked Devices text');
    });
  }

  // 2. Security headers on homepage
  await test('Security headers present on / and X-Powered-By absent', async () => {
    const res = await fetch(`${BASE_URL}/`);
    assert(res.headers.get('strict-transport-security')?.includes('max-age='), 'Missing HSTS');
    assert(res.headers.get('x-frame-options') === 'DENY', 'Missing X-Frame-Options: DENY');
    assert(res.headers.get('x-content-type-options') === 'nosniff', 'Missing X-Content-Type-Options: nosniff');
    assert(res.headers.get('referrer-policy') === 'strict-origin-when-cross-origin', 'Missing Referrer-Policy');
    assert(res.headers.get('permissions-policy')?.includes('camera=()'), 'Missing Permissions-Policy');
    assert(res.headers.get('content-security-policy')?.includes("frame-ancestors 'none'"), 'Missing CSP frame-ancestors');
    assert(!res.headers.get('x-powered-by'), 'X-Powered-By header should not be exposed');
  });

  // 3. Cache-Control: no-store on sensitive API responses
  await test('Cache-Control: no-store enforced on /api/auth/me', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/me`);
    const cc = res.headers.get('cache-control') || '';
    assert(cc.includes('no-store'), `Expected no-store Cache-Control, got "${cc}"`);
  });

  // 4. Disabled dangerous endpoints return 410 Gone
  await test('GET /api/worker-update/download returns 410 Gone', async () => {
    const res = await fetch(`${BASE_URL}/api/worker-update/download`);
    assert(res.status === 410, `Expected 410, got ${res.status}`);
  });

  await test('GET /api/worker-update returns 410 Gone', async () => {
    const res = await fetch(`${BASE_URL}/api/worker-update`);
    assert(res.status === 410, `Expected 410, got ${res.status}`);
  });

  await test('POST /api/wa/pair-code returns 410 Gone', async () => {
    const res = await fetch(`${BASE_URL}/api/wa/pair-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '+12345678901' }),
    });
    assert(res.status === 410, `Expected 410, got ${res.status}`);
  });

  // 5. CSRF Origin rejection on cookie-auth mutating route
  await test('Cross-origin POST /api/auth/login rejected with 403 CSRF_ORIGIN_MISMATCH', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil-attacker.example',
      },
      body: JSON.stringify({ email: 'test@example.com', password: 'wrong' }),
    });
    assert(res.status === 403, `Expected 403, got ${res.status}`);
    const data = await res.json();
    assert(data.code === 'CSRF_ORIGIN_MISMATCH', `Unexpected error code: ${data.code}`);
  });

  // 6. Unauthenticated RBAC / API access checks
  const protectedEndpoints = [
    ['GET', '/api/users'],
    ['GET', '/api/projects'],
    ['GET', '/api/logs'],
    ['GET', '/api/sms/keys'],
    ['GET', '/api/sms/providers'],
    ['GET', '/api/sms/messages'],
    ['POST', '/api/v1/otp/send'],
    ['POST', '/api/v1/otp/verify'],
    ['POST', '/api/v1/sms/otp/send'],
    ['POST', '/api/v1/sms/otp/verify'],
  ];

  for (const [method, path] of protectedEndpoints) {
    await test(`Unauthenticated ${method} ${path} returns 401`, async () => {
      const res = await fetch(`${BASE_URL}${path}`, {
        method,
        headers: method === 'POST' ? { 'Content-Type': 'application/json' } : undefined,
        body: method === 'POST' ? JSON.stringify({}) : undefined,
      });
      assert(res.status === 401, `Expected 401, got ${res.status}`);
    });
  }

  // 7. Cross-product API key isolation
  await test('SMS key rejected on /api/v1/otp/send with 403 WRONG_PRODUCT_KEY', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/otp/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': 'sms_live_invalid_test_key' },
      body: JSON.stringify({ phone: '+14155552671' }),
    });
    assert(res.status === 403, `Expected 403, got ${res.status}`);
    const data = await res.json();
    assert(data.code === 'WRONG_PRODUCT_KEY', `Unexpected code: ${data.code}`);
  });

  await test('OTP key rejected on /api/v1/sms/otp/send with 403 WRONG_PRODUCT_KEY', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/sms/otp/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': 'otp_live_invalid_test_key' },
      body: JSON.stringify({ phone: '+14155552671' }),
    });
    assert(res.status === 403, `Expected 403, got ${res.status}`);
    const data = await res.json();
    assert(data.code === 'WRONG_PRODUCT_KEY', `Unexpected code: ${data.code}`);
  });

  // 8. Payload size limit (>256 KB)
  await test('Oversized POST body rejected with 413 PAYLOAD_TOO_LARGE', async () => {
    const huge = JSON.stringify({ pad: 'A'.repeat(270 * 1024) });
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: huge,
    });
    assert(res.status === 413, `Expected 413, got ${res.status}`);
  });

  // 9. Auth rate limiting (only run against localhost to avoid rate-limiting prod IP)
  if (BASE_URL.includes('127.0.0.1') || BASE_URL.includes('localhost')) {
    await test('Brute-force POST /api/auth/login triggers 429 RATE_LIMITED', async () => {
      let got429 = false;
      for (let i = 0; i < 14; i++) {
        const res = await fetch(`${BASE_URL}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier: 'nonexistent-test@example.com', password: 'wrongpassword' }),
        });
        if (res.status === 429) {
          got429 = true;
          assert(Number(res.headers.get('retry-after')) > 0, 'Missing Retry-After header');
          break;
        }
      }
      assert(got429, 'Expected 429 after 12 login attempts');
    });
  }

  const passed = results.filter((r) => r.pass).length;
  const failed = results.length - passed;
  console.log(`\nSummary: ${passed}/${results.length} passed, ${failed} failed.\n`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
