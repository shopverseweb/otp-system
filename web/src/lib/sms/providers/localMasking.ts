import crypto from 'node:crypto';
import { SmsProviderAdapter, SmsSendRequest, SmsSendResult } from '../provider';

/**
 * Generic Pakistan / Regional A2P Masking SMS HTTP Adapter.
 * Works with PTA-approved local masking gateways (VeevoTech, BrandedSMS, Eocean, Jazz/Zong Corporate)
 * by configuring endpointUrl, method (POST_JSON | POST_FORM | GET), auth header or query/body keys.
 */
export const localMaskingSmsAdapter: SmsProviderAdapter = {
  type: 'local_masking',
  async send(req: SmsSendRequest): Promise<SmsSendResult> {
    const creds = req.credentials || {};
    const endpointUrl = String(creds.endpointUrl || '').trim();
    if (!endpointUrl.startsWith('http://') && !endpointUrl.startsWith('https://')) {
      return {
        ok: false,
        provider: 'local_masking',
        providerMessageId: null,
        status: 'FAILED',
        cost: 0,
        errorCode: 'PROVIDER_MISCONFIGURED',
        errorMessage: 'Local masking provider endpointUrl is missing or invalid.',
      };
    }

    const method = String(creds.method || 'POST_JSON').toUpperCase();
    const apiKey = String(creds.apiKey || '').trim();
    const apiKeyHeader = String(creds.apiKeyHeader || '').trim();
    const apiKeyField = String(creds.apiKeyField || 'apikey').trim();
    const toField = String(creds.toField || 'receivernum').trim();
    const senderField = String(creds.senderField || 'sendernum').trim();
    const messageField = String(creds.messageField || 'textmessage').trim();

    const params: Record<string, string> = {
      [toField]: req.to,
      [senderField]: req.senderId,
      [messageField]: req.text,
    };
    if (apiKey && !apiKeyHeader) {
      params[apiKeyField] = apiKey;
    }

    const headers: Record<string, string> = {};
    if (apiKey && apiKeyHeader) {
      headers[apiKeyHeader] = apiKeyHeader.toLowerCase() === 'authorization' && !/^Bearer\s/i.test(apiKey)
        ? `Bearer ${apiKey}`
        : apiKey;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);

    try {
      let url = endpointUrl;
      let fetchMethod = 'POST';
      let body: string | undefined;

      if (method === 'GET') {
        fetchMethod = 'GET';
        const u = new URL(endpointUrl);
        for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
        url = u.toString();
      } else if (method === 'POST_FORM') {
        headers['Content-Type'] = 'application/x-www-form-urlencoded';
        body = new URLSearchParams(params).toString();
      } else {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(params);
      }

      const res = await fetch(url, {
        method: fetchMethod,
        headers,
        body,
        signal: controller.signal,
      });

      const rawText = await res.text();
      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        // Some local gateways return plain text
      }

      if (!res.ok) {
        return {
          ok: false,
          provider: 'local_masking',
          providerMessageId: null,
          status: 'FAILED',
          cost: 0,
          errorCode: `HTTP_${res.status}`,
          errorMessage: String(parsed.error || parsed.message || rawText.slice(0, 180) || `Gateway returned HTTP ${res.status}`),
        };
      }

      const providerMessageId = String(
        parsed.messageId || parsed.message_id || parsed.id || parsed.msgid || `lm_${crypto.randomBytes(6).toString('hex')}`
      );

      return {
        ok: true,
        provider: 'local_masking',
        providerMessageId,
        status: 'SENT',
        cost: Number(creds.unitCost || 0),
      };
    } catch (err) {
      return {
        ok: false,
        provider: 'local_masking',
        providerMessageId: null,
        status: 'FAILED',
        cost: 0,
        errorCode: 'GATEWAY_UNREACHABLE',
        errorMessage: err instanceof Error ? err.message : 'Unable to reach SMS masking gateway.',
      };
    } finally {
      clearTimeout(timer);
    }
  },
};
