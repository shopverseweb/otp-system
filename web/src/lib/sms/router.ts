import { getSmsAdapter } from './adapters';
import { sanitizeSenderId, SmsSendResult } from './provider';
import {
  debitSmsCredit,
  getActiveProvidersForOwner,
  recordSmsMessage,
  refundSmsCredit,
} from './store';

export function isCountryAllowed(phoneDigits: string, allowedCountries: string[]): boolean {
  if (!allowedCountries || allowedCountries.length === 0 || allowedCountries.includes('*')) {
    return true;
  }
  return allowedCountries.some((prefix) => {
    const clean = prefix.replace(/\D/g, '');
    return clean.length > 0 && phoneDigits.startsWith(clean);
  });
}

export function formatSmsOtpBody(input: {
  senderId: string;
  otp: string;
  purpose: string;
  expiryMinutes: number;
  template?: string;
  webOtpDomain?: string;
  androidAppHash?: string;
}): string {
  const purposeLabel = input.purpose.replace(/_/g, ' ');
  let base = input.template?.trim()
    ? input.template
        .replace(/\{\{otp\}\}/gi, input.otp)
        .replace(/\{\{brand\}\}/gi, input.senderId)
        .replace(/\{\{sender\}\}/gi, input.senderId)
        .replace(/\{\{purpose\}\}/gi, purposeLabel)
        .replace(/\{\{expiry\}\}/gi, String(input.expiryMinutes))
    : `${input.senderId}: Your ${purposeLabel} verification code is ${input.otp}. Valid for ${input.expiryMinutes} min. Do not share this code.`;

  // Bonus: Android SMS Retriever format (<#> ... + 11-char app hash)
  if (input.androidAppHash?.trim()) {
    if (!base.startsWith('<#>')) {
      base = `<#> ${base}`;
    }
    base = `${base}\n${input.androidAppHash.trim()}`;
  }

  // Bonus: WebOTP standard last-line format (@domain #123456) for Chrome mobile autofill
  if (input.webOtpDomain?.trim()) {
    const cleanDomain = input.webOtpDomain.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
    base = `${base}\n@${cleanDomain} #${input.otp}`;
  }

  return base;
}

export async function dispatchMaskedSms(input: {
  ownerId: string;
  projectId: string;
  phone: string;
  senderId: string;
  body: string;
  maskedPreview: string;
}): Promise<{
  ok: boolean;
  provider: string;
  providerMessageId: string | null;
  status: 'QUEUED' | 'SENT' | 'DELIVERED' | 'FAILED';
  senderId: string;
  mode: 'byo' | 'platform' | 'mock_fallback';
  errorCode?: string;
  errorMessage?: string;
}> {
  const { mode, providers } = await getActiveProvidersForOwner(input.ownerId);
  const requestedSender = sanitizeSenderId(input.senderId || 'SHOPVERSE');

  // Platform mode consumes 1 tenant credit ONLY for paid external gateways (not free android_sim or mock)
  const usesPaidPlatformProvider =
    mode === 'platform' &&
    providers.some((p) => p.providerType !== 'android_sim' && p.providerType !== 'mock');

  let debited = false;
  if (usesPaidPlatformProvider) {
    const debit = await debitSmsCredit(input.ownerId, 1);
    if (!debit.ok) {
      await recordSmsMessage({
        ownerId: input.ownerId,
        projectId: input.projectId,
        phone: input.phone,
        senderId: requestedSender,
        bodyPreview: input.maskedPreview,
        provider: 'platform',
        providerMessageId: null,
        status: 'FAILED',
        cost: 0,
        errorCode: debit.reason || 'SMS_CREDITS_EXHAUSTED',
        errorMessage: 'Insufficient SMS credits or monthly quota reached.',
      });
      return {
        ok: false,
        provider: 'platform',
        providerMessageId: null,
        status: 'FAILED',
        senderId: requestedSender,
        mode,
        errorCode: debit.reason || 'SMS_CREDITS_EXHAUSTED',
        errorMessage: 'Insufficient SMS credits or monthly quota reached. Please top up SMS credits.',
      };
    }
    debited = true;
  }

  // Mock fallback when no real provider is configured yet
  if (providers.length === 0) {
    const adapter = getSmsAdapter('mock');
    const result = await adapter.send({
      to: input.phone,
      text: input.body,
      senderId: requestedSender,
      credentials: {},
    });
    await recordSmsMessage({
      ownerId: input.ownerId,
      projectId: input.projectId,
      phone: input.phone,
      senderId: requestedSender,
      bodyPreview: input.maskedPreview,
      provider: 'mock',
      providerMessageId: result.providerMessageId,
      status: result.status,
      cost: 0,
    });
    return {
      ok: true,
      provider: 'mock',
      providerMessageId: result.providerMessageId,
      status: result.status,
      senderId: requestedSender,
      mode: 'mock_fallback',
    };
  }

  // Primary -> Backup provider failover loop
  let lastResult: SmsSendResult | null = null;
  for (const cfg of providers) {
    const adapter = getSmsAdapter(cfg.providerType);
    const effectiveSender = cfg.approvedSenderIds.includes(requestedSender)
      ? requestedSender
      : cfg.defaultSenderId;

    const result = await adapter.send({
      to: input.phone,
      text: input.body,
      senderId: effectiveSender,
      credentials:
        cfg.providerType === 'android_sim'
          ? { ...cfg.credentials, ownerId: input.ownerId }
          : cfg.credentials,
    });
    lastResult = result;

    if (result.ok) {
      await recordSmsMessage({
        ownerId: input.ownerId,
        projectId: input.projectId,
        phone: input.phone,
        senderId: effectiveSender,
        bodyPreview: input.maskedPreview,
        provider: result.provider,
        providerMessageId: result.providerMessageId,
        status: result.status,
        cost: result.cost,
      });
      return {
        ok: true,
        provider: result.provider,
        providerMessageId: result.providerMessageId,
        status: result.status,
        senderId: effectiveSender,
        mode,
      };
    }
  }

  if (debited) {
    await refundSmsCredit(input.ownerId, 1);
  }

  await recordSmsMessage({
    ownerId: input.ownerId,
    projectId: input.projectId,
    phone: input.phone,
    senderId: requestedSender,
    bodyPreview: input.maskedPreview,
    provider: lastResult?.provider || 'unknown',
    providerMessageId: null,
    status: 'FAILED',
    cost: 0,
    errorCode: lastResult?.errorCode || 'SMS_SEND_FAILED',
    errorMessage: lastResult?.errorMessage || 'All configured SMS providers failed.',
  });

  return {
    ok: false,
    provider: lastResult?.provider || 'unknown',
    providerMessageId: null,
    status: 'FAILED',
    senderId: requestedSender,
    mode,
    errorCode: lastResult?.errorCode || 'SMS_SEND_FAILED',
    errorMessage: lastResult?.errorMessage || 'Failed to deliver masked SMS OTP.',
  };
}
