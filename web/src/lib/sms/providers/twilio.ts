import { SmsProviderAdapter, SmsSendRequest, SmsSendResult } from '../provider';

/**
 * Twilio Programmable SMS Adapter (Alphanumeric Sender ID or Twilio Phone Number).
 * Credentials: { accountSid, authToken, from? }
 */
export const twilioSmsAdapter: SmsProviderAdapter = {
  type: 'twilio',
  async send(req: SmsSendRequest): Promise<SmsSendResult> {
    const creds = req.credentials || {};
    const accountSid = String(creds.accountSid || '').trim();
    const authToken = String(creds.authToken || '').trim();
    const from = String(req.senderId || creds.from || '').trim();

    if (!accountSid || !authToken || !from) {
      return {
        ok: false,
        provider: 'twilio',
        providerMessageId: null,
        status: 'FAILED',
        cost: 0,
        errorCode: 'TWILIO_MISCONFIGURED',
        errorMessage: 'Twilio accountSid, authToken, and senderId/from are required.',
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);

    try {
      const auth = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
      const form = new URLSearchParams({
        To: `+${req.to.replace(/^\+/, '')}`,
        From: from,
        Body: req.text,
      });

      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form.toString(),
          signal: controller.signal,
        }
      );

      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok) {
        return {
          ok: false,
          provider: 'twilio',
          providerMessageId: null,
          status: 'FAILED',
          cost: 0,
          errorCode: String(data.code || `HTTP_${res.status}`),
          errorMessage: String(data.message || `Twilio returned HTTP ${res.status}`),
        };
      }

      return {
        ok: true,
        provider: 'twilio',
        providerMessageId: String(data.sid || ''),
        status: 'SENT',
        cost: Math.abs(Number(data.price || 0)),
      };
    } catch (err) {
      return {
        ok: false,
        provider: 'twilio',
        providerMessageId: null,
        status: 'FAILED',
        cost: 0,
        errorCode: 'TWILIO_NETWORK_ERROR',
        errorMessage: err instanceof Error ? err.message : 'Unable to reach Twilio API.',
      };
    } finally {
      clearTimeout(timer);
    }
  },
};
