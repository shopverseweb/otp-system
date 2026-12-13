import { NextRequest } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { isOriginAllowed, jsonWithCors } from '@/lib/cors';
import { addActivityLog, maskPhone } from '@/lib/logs';
import {
  createVerificationToken,
  generateOtpCode,
  isValidPhone,
  normalizePhone,
  normalizePurpose,
} from '@/lib/otpStore';
import { extractApiKey } from '@/lib/projects';
import { sanitizeSenderId } from './provider';
import { dispatchMaskedSms, formatSmsOtpBody, isCountryAllowed } from './router';
import {
  checkSmsRateLimit,
  getActiveProvidersForOwner,
  getSmsCredits,
  getSmsOverviewStats,
  PublicSmsApiKey,
  recordSmsKeyUsage,
  resolveSmsApiKey,
  rollbackSmsOtp,
  saveSmsOtp,
  SMS_COOLDOWN_SECONDS,
  verifySmsOtpCode,
} from './store';

interface SmsCallerContext {
  authorized: boolean;
  wrongProduct?: boolean;
  isConsole: boolean;
  ownerId?: string;
  key: PublicSmsApiKey | null;
}

export async function resolveSmsCaller(req: NextRequest): Promise<SmsCallerContext> {
  const rawKey = extractApiKey(req);
  if (rawKey) {
    // Strictly reject WhatsApp OTP keys on SMS endpoints
    if (rawKey.startsWith('otp_live_')) {
      return { authorized: false, wrongProduct: true, isConsole: false, key: null };
    }
    const key = await resolveSmsApiKey(rawKey);
    if (key) {
      return {
        authorized: true,
        isConsole: false,
        ownerId: key.ownerId,
        key,
      };
    }
    return { authorized: false, isConsole: false, key: null };
  }

  const user = await getCurrentUser();
  if (user) {
    return {
      authorized: true,
      isConsole: true,
      ownerId: user.id,
      key: {
        id: 'sms-console',
        ownerId: user.id,
        name: `${user.name} (SMS Console)`,
        senderId: sanitizeSenderId(process.env.SMS_DEFAULT_SENDER_ID || 'SHOPVERSE'),
        keyPrefix: 'console',
        active: true,
        otpLength: 6,
        expiryMinutes: 5,
        messageTemplate: '',
        allowedOrigins: [],
        allowedCountries: ['*'],
        webOtpDomain: '',
        androidAppHash: '',
        usageCount: 0,
        lastUsedAt: null,
        createdAt: new Date(0),
      },
    };
  }

  return { authorized: false, isConsole: false, key: null };
}

export async function handleSmsSendOtp(req: NextRequest) {
  const caller = await resolveSmsCaller(req);
  if (caller.wrongProduct) {
    return jsonWithCors(
      req,
      {
        ok: false,
        code: 'WRONG_PRODUCT_KEY',
        error: 'WhatsApp API keys (otp_live_*) cannot be used on SMS OTP endpoints. Create an SMS key (sms_live_*) in the SMS OTP section.',
      },
      403
    );
  }
  if (!caller.authorized || !caller.key || !caller.ownerId) {
    await addActivityLog({
      category: 'SMS',
      actor: 'Unauthorized Caller',
      target: '/api/v1/sms/otp/send',
      action: 'SMS_OTP_SEND',
      status: 'FAILED',
      code: 'INVALID_API_KEY',
      detail: 'Blocked SMS OTP request with missing or invalid sms_live_* key',
      req,
    });
    return jsonWithCors(
      req,
      {
        ok: false,
        code: 'INVALID_API_KEY',
        error: 'Unauthorized. Provide a valid sms_live_* x-api-key header or sign in.',
      },
      401
    );
  }

  const smsKey = caller.key;
  if (!caller.isConsole && !isOriginAllowed(req, smsKey.allowedOrigins)) {
    return jsonWithCors(
      req,
      {
        ok: false,
        code: 'ORIGIN_NOT_ALLOWED',
        error: 'This origin is not permitted for the provided SMS API key.',
      },
      403,
      smsKey.allowedOrigins
    );
  }

  let body: {
    phone?: string;
    purpose?: string;
    senderId?: string;
    brandName?: string;
    webOtpDomain?: string;
    androidAppHash?: string;
  };
  try {
    body = await req.json();
  } catch {
    return jsonWithCors(
      req,
      { ok: false, code: 'INVALID_JSON', error: 'Invalid JSON request body.' },
      400,
      smsKey.allowedOrigins
    );
  }

  const phone = normalizePhone(body.phone || '');
  const purpose = normalizePurpose(body.purpose);
  if (!isValidPhone(phone)) {
    return jsonWithCors(
      req,
      {
        ok: false,
        code: 'INVALID_PHONE',
        error: 'Enter a valid phone number with country code (e.g. +923001234567 or 03001234567).',
      },
      400,
      smsKey.allowedOrigins
    );
  }

  if (!isCountryAllowed(phone, smsKey.allowedCountries)) {
    await addActivityLog({
      ownerId: caller.ownerId,
      category: 'SMS',
      actor: smsKey.name,
      target: maskPhone(phone),
      action: 'SMS_OTP_SEND',
      status: 'FAILED',
      code: 'COUNTRY_NOT_ALLOWED',
      detail: `Blocked destination outside allowedCountries (${smsKey.allowedCountries.join(', ')})`,
      req,
    });
    return jsonWithCors(
      req,
      {
        ok: false,
        code: 'COUNTRY_NOT_ALLOWED',
        error: `This SMS API key only permits destinations matching country codes: ${smsKey.allowedCountries.join(', ')}.`,
      },
      403,
      smsKey.allowedOrigins
    );
  }

  const rate = await checkSmsRateLimit(phone);
  if (!rate.allowed) {
    return jsonWithCors(
      req,
      {
        ok: false,
        code: 'RATE_LIMITED',
        error: rate.reason,
        retryAfterSeconds: rate.retryAfterSeconds,
      },
      429,
      smsKey.allowedOrigins
    );
  }

  const senderId = sanitizeSenderId(body.senderId || body.brandName || smsKey.senderId);
  const otp = generateOtpCode(smsKey.otpLength);
  const saved = await saveSmsOtp({
    phone,
    purpose,
    projectId: smsKey.id,
    otp,
    expiryMinutes: smsKey.expiryMinutes,
  });

  const message = formatSmsOtpBody({
    senderId,
    otp,
    purpose,
    expiryMinutes: smsKey.expiryMinutes,
    template: smsKey.messageTemplate,
    webOtpDomain: body.webOtpDomain || smsKey.webOtpDomain,
    androidAppHash: body.androidAppHash || smsKey.androidAppHash,
  });

  const maskedPreview = message.replace(otp, '•'.repeat(otp.length));

  const dispatch = await dispatchMaskedSms({
    ownerId: caller.ownerId,
    projectId: smsKey.id,
    phone,
    senderId,
    body: message,
    maskedPreview,
  });

  if (!dispatch.ok) {
    await rollbackSmsOtp(saved.requestId, phone);
    await addActivityLog({
      ownerId: caller.ownerId,
      category: 'SMS',
      actor: smsKey.name,
      target: maskPhone(phone),
      action: 'SMS_OTP_SEND',
      status: 'FAILED',
      code: dispatch.errorCode || 'SMS_SEND_FAILED',
      detail: dispatch.errorMessage,
      req,
    });
    const status =
      dispatch.errorCode === 'SMS_CREDITS_EXHAUSTED' ||
      dispatch.errorCode === 'SMS_MONTHLY_LIMIT_REACHED'
        ? 402
        : dispatch.errorCode === 'SIM_WORKER_OFFLINE' ||
          dispatch.errorCode === 'SIM_DAILY_LIMIT_REACHED' ||
          dispatch.errorCode === 'SIM_WORKER_TIMEOUT'
        ? 503
        : 422;
    return jsonWithCors(
      req,
      {
        ok: false,
        code: dispatch.errorCode || 'SMS_SEND_FAILED',
        error: dispatch.errorMessage || 'Failed to deliver masked SMS OTP.',
      },
      status,
      smsKey.allowedOrigins
    );
  }

  await recordSmsKeyUsage(smsKey.id);
  await addActivityLog({
    ownerId: caller.ownerId,
    category: 'SMS',
    actor: smsKey.name,
    target: maskPhone(phone),
    action: 'SMS_OTP_SEND',
    status: 'SUCCESS',
    code: 'SMS_OTP_SENT',
    detail: `Sender: ${dispatch.senderId} · Provider: ${dispatch.provider} · ${purpose}`,
    req,
  });

  return jsonWithCors(
    req,
    {
      ok: true,
      requestId: saved.requestId,
      messageId: dispatch.providerMessageId,
      channel: 'sms',
      senderId: dispatch.senderId,
      provider: dispatch.provider,
      status: dispatch.status,
      phone,
      purpose,
      expiresInSeconds: smsKey.expiryMinutes * 60,
      cooldownSeconds: SMS_COOLDOWN_SECONDS,
      // Only expose mockOtp in non-production development environments
      ...(dispatch.provider === 'mock' && process.env.NODE_ENV !== 'production'
        ? {
            mockOtp: otp,
            mockNote:
              'Development mock provider active — configure a real masking provider for live carrier delivery.',
          }
        : {}),
    },
    200,
    smsKey.allowedOrigins
  );
}

export async function handleSmsVerifyOtp(req: NextRequest) {
  const caller = await resolveSmsCaller(req);
  if (caller.wrongProduct) {
    return jsonWithCors(
      req,
      {
        ok: false,
        code: 'WRONG_PRODUCT_KEY',
        error: 'WhatsApp API keys (otp_live_*) cannot be used on SMS OTP endpoints.',
      },
      403
    );
  }
  if (!caller.authorized || !caller.key || !caller.ownerId) {
    return jsonWithCors(
      req,
      {
        ok: false,
        code: 'INVALID_API_KEY',
        error: 'Unauthorized. Provide a valid sms_live_* x-api-key header or sign in.',
      },
      401
    );
  }

  const smsKey = caller.key;
  if (!caller.isConsole && !isOriginAllowed(req, smsKey.allowedOrigins)) {
    return jsonWithCors(
      req,
      { ok: false, code: 'ORIGIN_NOT_ALLOWED', error: 'Origin not permitted.' },
      403,
      smsKey.allowedOrigins
    );
  }

  let body: { phone?: string; purpose?: string; otp?: string };
  try {
    body = await req.json();
  } catch {
    return jsonWithCors(
      req,
      { ok: false, code: 'INVALID_JSON', error: 'Invalid JSON request body.' },
      400,
      smsKey.allowedOrigins
    );
  }

  const phone = normalizePhone(body.phone || '');
  const purpose = normalizePurpose(body.purpose);
  const otp = String(body.otp || '').replace(/\D/g, '');

  if (!isValidPhone(phone) || otp.length < 4 || otp.length > 8) {
    return jsonWithCors(
      req,
      { ok: false, code: 'INVALID_INPUT', error: 'Valid phone number and OTP code are required.' },
      400,
      smsKey.allowedOrigins
    );
  }

  const result = await verifySmsOtpCode({ phone, purpose, otp });
  if (!result.ok) {
    await addActivityLog({
      ownerId: caller.ownerId,
      category: 'SMS',
      actor: smsKey.name,
      target: maskPhone(phone),
      action: 'SMS_OTP_VERIFY',
      status: 'FAILED',
      code: result.code,
      detail: `Purpose: ${purpose}`,
      req,
    });
    const messageMap: Record<typeof result.code, string> = {
      NOT_FOUND: 'No active SMS OTP found for this phone number.',
      EXPIRED: 'This SMS OTP has expired. Please request a new code.',
      TOO_MANY_ATTEMPTS: 'Maximum verification attempts exceeded. Request a new code.',
      INVALID_OTP: 'Incorrect SMS OTP code.',
    };
    return jsonWithCors(
      req,
      {
        ok: false,
        verified: false,
        code: result.code,
        error: messageMap[result.code],
        ...(result.attemptsRemaining !== undefined ? { attemptsRemaining: result.attemptsRemaining } : {}),
      },
      400,
      smsKey.allowedOrigins
    );
  }

  const verificationToken = createVerificationToken({
    phone,
    purpose,
    projectId: smsKey.id,
  });

  await addActivityLog({
    ownerId: caller.ownerId,
    category: 'SMS',
    actor: smsKey.name,
    target: maskPhone(phone),
    action: 'SMS_OTP_VERIFY',
    status: 'SUCCESS',
    code: 'SMS_OTP_VERIFIED',
    detail: `Verified masked SMS OTP for ${purpose}`,
    req,
  });

  return jsonWithCors(
    req,
    {
      ok: true,
      verified: true,
      channel: 'sms',
      requestId: result.requestId,
      phone,
      purpose,
      verificationToken,
    },
    200,
    smsKey.allowedOrigins
  );
}

export async function handleSmsStatus(req: NextRequest) {
  const caller = await resolveSmsCaller(req);
  if (caller.wrongProduct) {
    return jsonWithCors(
      req,
      { ok: false, code: 'WRONG_PRODUCT_KEY', error: 'Use an sms_live_* API key for SMS status.' },
      403
    );
  }
  if (!caller.authorized || !caller.key || !caller.ownerId) {
    return jsonWithCors(
      req,
      { ok: false, code: 'INVALID_API_KEY', error: 'Unauthorized.' },
      401
    );
  }

  const [{ mode, providers }, credits, stats] = await Promise.all([
    getActiveProvidersForOwner(caller.ownerId),
    getSmsCredits(caller.ownerId),
    getSmsOverviewStats(caller.ownerId),
  ]);

  const approvedSenderIds = Array.from(
    new Set(
      providers.length > 0
        ? providers.flatMap((p) => p.approvedSenderIds)
        : [sanitizeSenderId(process.env.SMS_DEFAULT_SENDER_ID || 'SHOPVERSE')]
    )
  );

  return jsonWithCors(
    req,
    {
      ok: true,
      product: 'sms-otp',
      ready: true,
      providerMode: mode,
      activeProviders: providers.map((p) => ({
        id: p.id,
        type: p.providerType,
        label: p.label,
        defaultSenderId: p.defaultSenderId,
      })),
      approvedSenderIds,
      credits: {
        balance: credits.balance,
        monthlyLimit: credits.monthlyLimit,
        usedThisMonth: credits.usedThisMonth,
      },
      stats,
    },
    200,
    caller.key.allowedOrigins
  );
}
