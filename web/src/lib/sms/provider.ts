export type SmsProviderType = 'mock' | 'local_masking' | 'twilio' | 'android_sim';

export type SmsDeliveryStatus = 'QUEUED' | 'SENT' | 'DELIVERED' | 'FAILED';

export interface SmsSendRequest {
  to: string; // E.164 digits without leading +, e.g. 923001234567
  text: string;
  senderId: string; // Alphanumeric masking sender ID, e.g. SHOPVERSE
  credentials: Record<string, unknown>;
}

export interface SmsSendResult {
  ok: boolean;
  provider: SmsProviderType;
  providerMessageId: string | null;
  status: SmsDeliveryStatus;
  cost: number;
  errorCode?: string;
  errorMessage?: string;
}

export interface SmsProviderAdapter {
  type: SmsProviderType;
  send(req: SmsSendRequest): Promise<SmsSendResult>;
}

export function sanitizeSenderId(raw: string, fallback = 'SHOPVERSE'): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9 _-]/g, '')
    .slice(0, 11);
  return cleaned.length >= 3 ? cleaned : fallback;
}
