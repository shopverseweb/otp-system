import { NextRequest, NextResponse } from 'next/server';
import { SmsDeliveryStatus } from '@/lib/sms/provider';
import { updateSmsDeliveryStatus } from '@/lib/sms/store';

export const dynamic = 'force-dynamic';

function mapStatus(raw: string): SmsDeliveryStatus {
  const s = raw.trim().toLowerCase();
  if (['delivered', 'delivrd', 'success', 'completed'].includes(s)) return 'DELIVERED';
  if (['failed', 'undelivered', 'rejected', 'expired', 'error'].includes(s)) return 'FAILED';
  if (['queued', 'accepted', 'pending'].includes(s)) return 'QUEUED';
  return 'SENT';
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const expectedSecret = process.env.SMS_WEBHOOK_SECRET?.trim();
  if (expectedSecret) {
    const provided =
      req.headers.get('x-sms-webhook-secret')?.trim() ||
      req.nextUrl.searchParams.get('secret')?.trim() ||
      '';
    if (provided !== expectedSecret) {
      return NextResponse.json({ ok: false, error: 'Invalid webhook secret.' }, { status: 401 });
    }
  }

  let data: Record<string, string> = {};
  const contentType = req.headers.get('content-type') || '';
  if (contentType.includes('application/x-www-form-urlencoded')) {
    const text = await req.text();
    data = Object.fromEntries(new URLSearchParams(text).entries());
  } else {
    const json = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    for (const [k, v] of Object.entries(json)) {
      data[k] = String(v ?? '');
    }
  }

  const providerMessageId =
    data.MessageSid || data.messageId || data.message_id || data.msgid || data.id || '';
  const rawStatus = data.MessageStatus || data.SmsStatus || data.status || data.dlr_status || '';
  if (!providerMessageId || !rawStatus) {
    return NextResponse.json({ ok: false, error: 'Missing messageId or status.' }, { status: 400 });
  }

  const status = mapStatus(rawStatus);
  const updated = await updateSmsDeliveryStatus({
    providerMessageId,
    status,
    errorCode: data.ErrorCode || data.error_code || null,
    errorMessage: data.ErrorMessage || data.error_message || null,
  });

  return NextResponse.json({ ok: true, provider, providerMessageId, status, updated });
}
