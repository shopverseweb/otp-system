import crypto from 'node:crypto';
import { SmsProviderAdapter, SmsSendRequest, SmsSendResult } from '../provider';

/**
 * Zero-cost Mock Masking SMS Adapter for local development & pre-approval testing.
 * Simulates carrier masking acceptance and returns a synthetic providerMessageId.
 */
export const mockSmsAdapter: SmsProviderAdapter = {
  type: 'mock',
  async send(req: SmsSendRequest): Promise<SmsSendResult> {
    const providerMessageId = `mock_${crypto.randomBytes(8).toString('hex')}`;
    console.log(
      `[SMS:MOCK] From="${req.senderId}" To="+${req.to}" Msg=${JSON.stringify(req.text)} Id=${providerMessageId}`
    );
    return {
      ok: true,
      provider: 'mock',
      providerMessageId,
      status: 'DELIVERED',
      cost: 0,
    };
  },
};
