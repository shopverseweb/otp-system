import crypto from 'node:crypto';
import { getDbPool } from '@/lib/db';
import { encryptJson, decryptJson } from './crypto';
import { sanitizeSenderId, SmsDeliveryStatus, SmsProviderType } from './provider';

export const SMS_COOLDOWN_SECONDS = Math.max(15, Number(process.env.SMS_COOLDOWN_SECONDS || 60));
export const SMS_DAILY_PHONE_LIMIT = Math.max(3, Number(process.env.SMS_DAILY_PHONE_LIMIT || 10));
export const SMS_MAX_ATTEMPTS = Math.max(3, Number(process.env.SMS_MAX_ATTEMPTS || 5));

export interface PublicSmsApiKey {
  id: string;
  ownerId: string;
  ownerName?: string | null;
  ownerEmail?: string | null;
  name: string;
  senderId: string;
  keyPrefix: string;
  active: boolean;
  otpLength: number;
  expiryMinutes: number;
  messageTemplate: string;
  allowedOrigins: string[];
  allowedCountries: string[];
  webOtpDomain: string;
  androidAppHash: string;
  usageCount: number;
  lastUsedAt: Date | null;
  createdAt: Date;
}

export interface PublicSmsProviderConfig {
  id: string;
  ownerId: string;
  providerType: SmsProviderType;
  label: string;
  approvedSenderIds: string[];
  defaultSenderId: string;
  priority: number;
  active: boolean;
  hasCredentials: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InternalSmsProviderConfig extends PublicSmsProviderConfig {
  credentials: Record<string, unknown>;
}

export interface SmsCreditAccount {
  ownerId: string;
  balance: number;
  monthlyLimit: number;
  usedThisMonth: number;
  resetMonth: string;
  updatedAt: string;
}

export interface SmsMessageRecord {
  id: string;
  ownerId: string;
  projectId: string;
  phone: string;
  senderId: string;
  bodyPreview: string;
  provider: string;
  providerMessageId: string | null;
  status: SmsDeliveryStatus;
  cost: number;
  errorCode: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

function hashKey(rawKey: string): string {
  return crypto.createHash('sha256').update(rawKey.trim()).digest('hex');
}

function hashOtp(otp: string, salt: string): string {
  return crypto.createHash('sha256').update(`${salt}:${otp}`).digest('hex');
}

function currentMonthKey(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function mapKeyRow(row: Record<string, unknown>): PublicSmsApiKey {
  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    ownerName: row.owner_name ? String(row.owner_name) : null,
    ownerEmail: row.owner_email ? String(row.owner_email) : null,
    name: String(row.name),
    senderId: String(row.sender_id || 'SHOPVERSE'),
    keyPrefix: String(row.key_prefix),
    active: Boolean(row.active),
    otpLength: Number(row.otp_length || 6),
    expiryMinutes: Number(row.expiry_minutes || 5),
    messageTemplate: String(row.message_template || ''),
    allowedOrigins: Array.isArray(row.allowed_origins) ? (row.allowed_origins as string[]) : [],
    allowedCountries: Array.isArray(row.allowed_countries) ? (row.allowed_countries as string[]) : ['92'],
    webOtpDomain: String(row.web_otp_domain || ''),
    androidAppHash: String(row.android_app_hash || ''),
    usageCount: Number(row.usage_count || 0),
    lastUsedAt: row.last_used_at ? new Date(String(row.last_used_at)) : null,
    createdAt: new Date(String(row.created_at)),
  };
}

// ============================================================================
// SMS API KEYS (sms_live_...)
// ============================================================================
export async function createSmsApiKey(input: {
  ownerId: string;
  name: string;
  senderId?: string;
  otpLength?: number;
  expiryMinutes?: number;
  messageTemplate?: string;
  allowedOrigins?: string[];
  allowedCountries?: string[];
  webOtpDomain?: string;
  androidAppHash?: string;
}): Promise<{ key: PublicSmsApiKey; rawKey: string }> {
  const cleanName = input.name.trim().slice(0, 50);
  if (!cleanName) throw new Error('SMS project name is required.');

  const rawKey = `sms_live_${crypto.randomBytes(24).toString('hex')}`;
  const keyPrefix = `${rawKey.slice(0, 15)}...${rawKey.slice(-4)}`;
  const keyHash = hashKey(rawKey);
  const senderId = sanitizeSenderId(input.senderId || 'SHOPVERSE');
  const otpLength = input.otpLength === 4 ? 4 : 6;
  const expiryMinutes = Math.min(30, Math.max(1, Number(input.expiryMinutes || 5)));
  const messageTemplate = (input.messageTemplate || '').trim().slice(0, 320);
  const allowedOrigins = (input.allowedOrigins || [])
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean)
    .slice(0, 10);
  const allowedCountries = (input.allowedCountries?.length ? input.allowedCountries : ['92'])
    .map((c) => c.trim().replace(/^\+/, ''))
    .filter(Boolean)
    .slice(0, 20);
  const webOtpDomain = (input.webOtpDomain || '').trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').slice(0, 80);
  const androidAppHash = (input.androidAppHash || '').trim().slice(0, 20);

  const id = crypto.randomUUID();
  const createdAt = new Date();

  const pool = await getDbPool();
  if (!pool) throw new Error('Database is required for SMS API keys.');

  await pool.query(
    `INSERT INTO sms_api_keys (
       id, owner_id, name, sender_id, key_prefix, key_hash, active,
       otp_length, expiry_minutes, message_template, allowed_origins, allowed_countries,
       web_otp_domain, android_app_hash, usage_count, last_used_at, created_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12::jsonb,$13,$14,0,NULL,$15)`,
    [
      id,
      input.ownerId,
      cleanName,
      senderId,
      keyPrefix,
      keyHash,
      true,
      otpLength,
      expiryMinutes,
      messageTemplate,
      JSON.stringify(allowedOrigins),
      JSON.stringify(allowedCountries),
      webOtpDomain,
      androidAppHash,
      createdAt,
    ]
  );

  return {
    key: {
      id,
      ownerId: input.ownerId,
      name: cleanName,
      senderId,
      keyPrefix,
      active: true,
      otpLength,
      expiryMinutes,
      messageTemplate,
      allowedOrigins,
      allowedCountries,
      webOtpDomain,
      androidAppHash,
      usageCount: 0,
      lastUsedAt: null,
      createdAt,
    },
    rawKey,
  };
}

export async function listSmsApiKeys(filter?: { ownerId?: string }): Promise<PublicSmsApiKey[]> {
  const pool = await getDbPool();
  if (!pool) return [];
  const ownerId = filter?.ownerId?.trim();
  const { rows } = ownerId
    ? await pool.query(
        `SELECT k.*, u.name AS owner_name, u.email AS owner_email
         FROM sms_api_keys k LEFT JOIN users u ON u.id = k.owner_id
         WHERE k.owner_id = $1 ORDER BY k.created_at DESC`,
        [ownerId]
      )
    : await pool.query(
        `SELECT k.*, u.name AS owner_name, u.email AS owner_email
         FROM sms_api_keys k LEFT JOIN users u ON u.id = k.owner_id
         ORDER BY k.created_at DESC`
      );
  return rows.map((r) => mapKeyRow(r as Record<string, unknown>));
}

export async function resolveSmsApiKey(rawKey: string): Promise<PublicSmsApiKey | null> {
  const cleaned = rawKey.trim();
  if (!cleaned || !cleaned.startsWith('sms_live_')) return null;
  const pool = await getDbPool();
  if (!pool) return null;
  const { rows } = await pool.query(
    `SELECT * FROM sms_api_keys WHERE key_hash = $1 AND active = TRUE LIMIT 1`,
    [hashKey(cleaned)]
  );
  if (!rows[0]) return null;
  return mapKeyRow(rows[0] as Record<string, unknown>);
}

export async function recordSmsKeyUsage(id: string): Promise<void> {
  if (!id || id === 'sms-console') return;
  const pool = await getDbPool();
  if (!pool) return;
  await pool
    .query(`UPDATE sms_api_keys SET usage_count = usage_count + 1, last_used_at = NOW() WHERE id = $1`, [id])
    .catch(() => {});
}

export async function updateSmsApiKey(
  id: string,
  updates: Partial<{
    active: boolean;
    name: string;
    senderId: string;
    otpLength: number;
    expiryMinutes: number;
    messageTemplate: string;
    allowedOrigins: string[];
    allowedCountries: string[];
    webOtpDomain: string;
    androidAppHash: string;
  }>,
  scope?: { ownerId?: string }
): Promise<PublicSmsApiKey | null> {
  const pool = await getDbPool();
  if (!pool) return null;

  const sets: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  if (typeof updates.active === 'boolean') {
    sets.push(`active = $${idx++}`);
    values.push(updates.active);
  }
  if (typeof updates.name === 'string' && updates.name.trim()) {
    sets.push(`name = $${idx++}`);
    values.push(updates.name.trim().slice(0, 50));
  }
  if (typeof updates.senderId === 'string' && updates.senderId.trim()) {
    sets.push(`sender_id = $${idx++}`);
    values.push(sanitizeSenderId(updates.senderId));
  }
  if (updates.otpLength === 4 || updates.otpLength === 6) {
    sets.push(`otp_length = $${idx++}`);
    values.push(updates.otpLength);
  }
  if (typeof updates.expiryMinutes === 'number') {
    sets.push(`expiry_minutes = $${idx++}`);
    values.push(Math.min(30, Math.max(1, updates.expiryMinutes)));
  }
  if (typeof updates.messageTemplate === 'string') {
    sets.push(`message_template = $${idx++}`);
    values.push(updates.messageTemplate.trim().slice(0, 320));
  }
  if (Array.isArray(updates.allowedOrigins)) {
    sets.push(`allowed_origins = $${idx++}::jsonb`);
    values.push(JSON.stringify(updates.allowedOrigins.map((o) => o.trim().replace(/\/+$/, '')).filter(Boolean).slice(0, 10)));
  }
  if (Array.isArray(updates.allowedCountries)) {
    sets.push(`allowed_countries = $${idx++}::jsonb`);
    values.push(JSON.stringify(updates.allowedCountries.map((c) => c.trim().replace(/^\+/, '')).filter(Boolean).slice(0, 20)));
  }
  if (typeof updates.webOtpDomain === 'string') {
    sets.push(`web_otp_domain = $${idx++}`);
    values.push(updates.webOtpDomain.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').slice(0, 80));
  }
  if (typeof updates.androidAppHash === 'string') {
    sets.push(`android_app_hash = $${idx++}`);
    values.push(updates.androidAppHash.trim().slice(0, 20));
  }

  if (sets.length === 0) return null;

  values.push(id);
  let where = `id = $${idx++}`;
  if (scope?.ownerId) {
    values.push(scope.ownerId);
    where += ` AND owner_id = $${idx++}`;
  }

  const { rows } = await pool.query(
    `UPDATE sms_api_keys SET ${sets.join(', ')} WHERE ${where} RETURNING *`,
    values
  );
  return rows[0] ? mapKeyRow(rows[0] as Record<string, unknown>) : null;
}

export async function deleteSmsApiKey(id: string, scope?: { ownerId?: string }): Promise<boolean> {
  const pool = await getDbPool();
  if (!pool) return false;
  const res = scope?.ownerId
    ? await pool.query(`DELETE FROM sms_api_keys WHERE id = $1 AND owner_id = $2`, [id, scope.ownerId])
    : await pool.query(`DELETE FROM sms_api_keys WHERE id = $1`, [id]);
  return (res.rowCount ?? 0) > 0;
}

// ============================================================================
// SMS PROVIDERS (AES-256-GCM Encrypted — Hybrid: __global__ + BYO userId)
// ============================================================================
function mapProviderRow(row: Record<string, unknown>): InternalSmsProviderConfig {
  const creds = decryptJson(String(row.credentials_enc || ''));
  return {
    id: String(row.id),
    ownerId: String(row.owner_id || '__global__'),
    providerType: (String(row.provider_type || 'mock') as SmsProviderType),
    label: String(row.label || 'SMS Provider'),
    approvedSenderIds: Array.isArray(row.approved_sender_ids)
      ? (row.approved_sender_ids as string[])
      : ['SHOPVERSE'],
    defaultSenderId: String(row.default_sender_id || 'SHOPVERSE'),
    priority: Number(row.priority || 1),
    active: Boolean(row.active),
    hasCredentials: Object.keys(creds).length > 0,
    credentials: creds,
    createdAt: new Date(String(row.created_at)).toISOString(),
    updatedAt: new Date(String(row.updated_at)).toISOString(),
  };
}

function toPublicProvider(p: InternalSmsProviderConfig): PublicSmsProviderConfig {
  const { credentials: _ignored, ...pub } = p;
  void _ignored;
  return pub;
}

export async function listSmsProviders(ownerId: string): Promise<PublicSmsProviderConfig[]> {
  const pool = await getDbPool();
  if (!pool) return [];
  const { rows } = await pool.query(
    `SELECT * FROM sms_provider_configs WHERE owner_id = $1 ORDER BY priority ASC, created_at ASC`,
    [ownerId]
  );
  return rows.map((r) => toPublicProvider(mapProviderRow(r as Record<string, unknown>)));
}

export async function getActiveProvidersForOwner(ownerId: string): Promise<{
  mode: 'byo' | 'platform' | 'mock_fallback';
  providers: InternalSmsProviderConfig[];
}> {
  const pool = await getDbPool();
  if (!pool) return { mode: 'mock_fallback', providers: [] };

  // 1) Check tenant's own BYO providers first
  const byoRes = await pool.query(
    `SELECT * FROM sms_provider_configs WHERE owner_id = $1 AND active = TRUE ORDER BY priority ASC`,
    [ownerId]
  );
  if (byoRes.rows.length > 0) {
    return {
      mode: 'byo',
      providers: byoRes.rows.map((r) => mapProviderRow(r as Record<string, unknown>)),
    };
  }

  // 2) Fall back to global platform providers configured by admin
  const globalRes = await pool.query(
    `SELECT * FROM sms_provider_configs WHERE owner_id = '__global__' AND active = TRUE ORDER BY priority ASC`
  );
  if (globalRes.rows.length > 0) {
    return {
      mode: 'platform',
      providers: globalRes.rows.map((r) => mapProviderRow(r as Record<string, unknown>)),
    };
  }

  // 3) Built-in zero-cost Mock Masking Provider so local testing works out of the box
  return { mode: 'mock_fallback', providers: [] };
}

export async function saveSmsProvider(input: {
  id?: string;
  ownerId: string;
  providerType: SmsProviderType;
  label: string;
  credentials?: Record<string, unknown>;
  approvedSenderIds?: string[];
  defaultSenderId?: string;
  priority?: number;
  active?: boolean;
}): Promise<PublicSmsProviderConfig> {
  const pool = await getDbPool();
  if (!pool) throw new Error('Database unavailable.');

  const id = input.id?.trim() || crypto.randomUUID();
  const label = input.label.trim().slice(0, 60) || 'SMS Provider';
  const defaultSenderId = sanitizeSenderId(input.defaultSenderId || 'SHOPVERSE');
  const approvedSenderIds = (
    input.approvedSenderIds && input.approvedSenderIds.length > 0
      ? input.approvedSenderIds
      : [defaultSenderId]
  )
    .map((s) => sanitizeSenderId(s))
    .filter(Boolean);
  if (!approvedSenderIds.includes(defaultSenderId)) approvedSenderIds.unshift(defaultSenderId);

  const priority = Math.max(1, Math.min(10, Number(input.priority || 1)));
  const active = input.active !== false;

  // Preserve existing credentials when editing metadata without re-typing secret keys
  let credentialsEnc = encryptJson(input.credentials || {});
  if (input.id && (!input.credentials || Object.keys(input.credentials).length === 0)) {
    const existing = await pool.query(
      `SELECT credentials_enc FROM sms_provider_configs WHERE id = $1 AND owner_id = $2 LIMIT 1`,
      [id, input.ownerId]
    );
    if (existing.rows[0]?.credentials_enc) {
      credentialsEnc = String(existing.rows[0].credentials_enc);
    }
  }

  const { rows } = await pool.query(
    `INSERT INTO sms_provider_configs (
       id, owner_id, provider_type, label, credentials_enc,
       approved_sender_ids, default_sender_id, priority, active, created_at, updated_at
     ) VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,NOW(),NOW())
     ON CONFLICT (id) DO UPDATE SET
       provider_type = EXCLUDED.provider_type,
       label = EXCLUDED.label,
       credentials_enc = EXCLUDED.credentials_enc,
       approved_sender_ids = EXCLUDED.approved_sender_ids,
       default_sender_id = EXCLUDED.default_sender_id,
       priority = EXCLUDED.priority,
       active = EXCLUDED.active,
       updated_at = NOW()
     WHERE sms_provider_configs.owner_id = $2
     RETURNING *`,
    [
      id,
      input.ownerId,
      input.providerType,
      label,
      credentialsEnc,
      JSON.stringify(approvedSenderIds),
      defaultSenderId,
      priority,
      active,
    ]
  );

  return toPublicProvider(mapProviderRow(rows[0] as Record<string, unknown>));
}

export async function deleteSmsProvider(id: string, ownerId: string): Promise<boolean> {
  const pool = await getDbPool();
  if (!pool) return false;
  const res = await pool.query(
    `DELETE FROM sms_provider_configs WHERE id = $1 AND owner_id = $2`,
    [id, ownerId]
  );
  return (res.rowCount ?? 0) > 0;
}

// ============================================================================
// SMS CREDITS (Platform Tenant Quota)
// ============================================================================
export async function getSmsCredits(ownerId: string): Promise<SmsCreditAccount> {
  const month = currentMonthKey();
  const pool = await getDbPool();
  if (!pool) {
    return {
      ownerId,
      balance: 100,
      monthlyLimit: 1000,
      usedThisMonth: 0,
      resetMonth: month,
      updatedAt: new Date().toISOString(),
    };
  }

  const { rows } = await pool.query(
    `INSERT INTO sms_credits (owner_id, balance, monthly_limit, used_this_month, reset_month, updated_at)
     VALUES ($1, 100, 1000, 0, $2, NOW())
     ON CONFLICT (owner_id) DO UPDATE SET
       used_this_month = CASE WHEN sms_credits.reset_month <> $2 THEN 0 ELSE sms_credits.used_this_month END,
       reset_month = $2,
       updated_at = CASE WHEN sms_credits.reset_month <> $2 THEN NOW() ELSE sms_credits.updated_at END
     RETURNING *`,
    [ownerId, month]
  );
  const r = rows[0];
  return {
    ownerId: String(r.owner_id),
    balance: Number(r.balance || 0),
    monthlyLimit: Number(r.monthly_limit || 1000),
    usedThisMonth: Number(r.used_this_month || 0),
    resetMonth: String(r.reset_month || month),
    updatedAt: new Date(String(r.updated_at)).toISOString(),
  };
}

export async function debitSmsCredit(ownerId: string, amount = 1): Promise<{ ok: boolean; reason?: string; credits: SmsCreditAccount }> {
  const current = await getSmsCredits(ownerId);
  if (current.balance < amount) {
    return { ok: false, reason: 'SMS_CREDITS_EXHAUSTED', credits: current };
  }
  if (current.usedThisMonth + amount > current.monthlyLimit) {
    return { ok: false, reason: 'SMS_MONTHLY_LIMIT_REACHED', credits: current };
  }
  const pool = await getDbPool();
  if (!pool) return { ok: true, credits: { ...current, balance: current.balance - amount } };

  const { rows } = await pool.query(
    `UPDATE sms_credits
     SET balance = balance - $2, used_this_month = used_this_month + $2, updated_at = NOW()
     WHERE owner_id = $1 AND balance >= $2 AND used_this_month + $2 <= monthly_limit
     RETURNING *`,
    [ownerId, amount]
  );
  if (!rows[0]) {
    return { ok: false, reason: 'SMS_CREDITS_EXHAUSTED', credits: current };
  }
  const r = rows[0];
  return {
    ok: true,
    credits: {
      ownerId: String(r.owner_id),
      balance: Number(r.balance || 0),
      monthlyLimit: Number(r.monthly_limit || 1000),
      usedThisMonth: Number(r.used_this_month || 0),
      resetMonth: String(r.reset_month || currentMonthKey()),
      updatedAt: new Date(String(r.updated_at)).toISOString(),
    },
  };
}

export async function refundSmsCredit(ownerId: string, amount = 1): Promise<void> {
  const pool = await getDbPool();
  if (!pool) return;
  await pool
    .query(
      `UPDATE sms_credits
       SET balance = balance + $2, used_this_month = GREATEST(0, used_this_month - $2), updated_at = NOW()
       WHERE owner_id = $1`,
      [ownerId, amount]
    )
    .catch(() => {});
}

export async function adjustSmsCredits(input: {
  ownerId: string;
  addBalance?: number;
  setBalance?: number;
  monthlyLimit?: number;
}): Promise<SmsCreditAccount> {
  await getSmsCredits(input.ownerId);
  const pool = await getDbPool();
  if (!pool) throw new Error('Database unavailable.');

  const sets: string[] = ['updated_at = NOW()'];
  const vals: unknown[] = [input.ownerId];
  let idx = 2;

  if (typeof input.setBalance === 'number') {
    sets.push(`balance = $${idx++}`);
    vals.push(Math.max(0, Math.floor(input.setBalance)));
  } else if (typeof input.addBalance === 'number' && input.addBalance !== 0) {
    sets.push(`balance = GREATEST(0, balance + $${idx++})`);
    vals.push(Math.floor(input.addBalance));
  }
  if (typeof input.monthlyLimit === 'number') {
    sets.push(`monthly_limit = $${idx++}`);
    vals.push(Math.max(10, Math.floor(input.monthlyLimit)));
  }

  const { rows } = await pool.query(
    `UPDATE sms_credits SET ${sets.join(', ')} WHERE owner_id = $1 RETURNING *`,
    vals
  );
  const r = rows[0];
  return {
    ownerId: String(r.owner_id),
    balance: Number(r.balance || 0),
    monthlyLimit: Number(r.monthly_limit || 1000),
    usedThisMonth: Number(r.used_this_month || 0),
    resetMonth: String(r.reset_month || currentMonthKey()),
    updatedAt: new Date(String(r.updated_at)).toISOString(),
  };
}

// ============================================================================
// SMS OTP STORAGE & RATE LIMITING (Completely Isolated from WhatsApp otps)
// ============================================================================
export async function checkSmsRateLimit(
  phone: string
): Promise<{ allowed: true } | { allowed: false; retryAfterSeconds: number; reason: string }> {
  const pool = await getDbPool();
  if (!pool) return { allowed: true };

  const now = new Date();
  const cooldownSince = new Date(now.getTime() - SMS_COOLDOWN_SECONDS * 1000);
  const daySince = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const { rows: recentRows } = await pool.query(
    `SELECT created_at FROM sms_rate_limits
     WHERE phone = $1 AND created_at >= $2
     ORDER BY created_at DESC LIMIT 1`,
    [phone, cooldownSince]
  );

  if (recentRows.length > 0) {
    const createdAt = new Date(String(recentRows[0].created_at));
    const retryAfter = Math.max(
      1,
      Math.ceil((createdAt.getTime() + SMS_COOLDOWN_SECONDS * 1000 - now.getTime()) / 1000)
    );
    return {
      allowed: false,
      retryAfterSeconds: retryAfter,
      reason: `Please wait ${retryAfter}s before requesting another SMS OTP.`,
    };
  }

  const { rows: countRows } = await pool.query(
    `SELECT COUNT(*)::int AS total FROM sms_rate_limits WHERE phone = $1 AND created_at >= $2`,
    [phone, daySince]
  );
  if (Number(countRows[0]?.total || 0) >= SMS_DAILY_PHONE_LIMIT) {
    return {
      allowed: false,
      retryAfterSeconds: 3600,
      reason: 'Daily SMS OTP limit reached for this phone number.',
    };
  }

  return { allowed: true };
}

export async function saveSmsOtp(input: {
  phone: string;
  purpose: string;
  projectId: string;
  otp: string;
  expiryMinutes: number;
}): Promise<{ requestId: string; expiresAt: Date }> {
  const requestId = crypto.randomUUID();
  const salt = crypto.randomBytes(16).toString('hex');
  const otpHash = hashOtp(input.otp, salt);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + input.expiryMinutes * 60 * 1000);

  const pool = await getDbPool();
  if (pool) {
    await pool.query(`DELETE FROM sms_otps WHERE phone = $1 AND purpose = $2`, [
      input.phone,
      input.purpose,
    ]);
    await pool.query(
      `INSERT INTO sms_otps (request_id, phone, purpose, project_id, otp_hash, salt, otp_length, attempts, created_at, expires_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,0,$8,$9)`,
      [requestId, input.phone, input.purpose, input.projectId, otpHash, salt, input.otp.length, now, expiresAt]
    );
    await pool.query(
      `INSERT INTO sms_rate_limits (phone, created_at, expires_at) VALUES ($1,$2,$3)`,
      [input.phone, now, new Date(now.getTime() + 24 * 60 * 60 * 1000)]
    );
  }

  return { requestId, expiresAt };
}

export async function rollbackSmsOtp(requestId: string, phone: string): Promise<void> {
  const pool = await getDbPool();
  if (!pool) return;
  await pool.query(`DELETE FROM sms_otps WHERE request_id = $1`, [requestId]).catch(() => {});
  await pool
    .query(
      `DELETE FROM sms_rate_limits WHERE id IN (
         SELECT id FROM sms_rate_limits WHERE phone = $1 ORDER BY created_at DESC LIMIT 1
       )`,
      [phone]
    )
    .catch(() => {});
}

export async function verifySmsOtpCode(input: {
  phone: string;
  purpose: string;
  otp: string;
}): Promise<
  | { ok: true; requestId: string; projectId: string }
  | { ok: false; code: 'NOT_FOUND' | 'EXPIRED' | 'TOO_MANY_ATTEMPTS' | 'INVALID_OTP'; attemptsRemaining?: number }
> {
  const pool = await getDbPool();
  if (!pool) return { ok: false, code: 'NOT_FOUND' };

  const { rows } = await pool.query(
    `SELECT * FROM sms_otps WHERE phone = $1 AND purpose = $2 ORDER BY created_at DESC LIMIT 1`,
    [input.phone, input.purpose]
  );
  const record = rows[0];
  if (!record) return { ok: false, code: 'NOT_FOUND' };

  const now = new Date();
  if (new Date(String(record.expires_at)).getTime() < now.getTime()) {
    await pool.query(`DELETE FROM sms_otps WHERE request_id = $1`, [record.request_id]);
    return { ok: false, code: 'EXPIRED' };
  }

  const attempts = Number(record.attempts || 0);
  if (attempts >= SMS_MAX_ATTEMPTS) {
    await pool.query(`DELETE FROM sms_otps WHERE request_id = $1`, [record.request_id]);
    return { ok: false, code: 'TOO_MANY_ATTEMPTS' };
  }

  const expected = Buffer.from(String(record.otp_hash), 'hex');
  const candidate = Buffer.from(hashOtp(input.otp, String(record.salt)), 'hex');
  const valid = expected.length === candidate.length && crypto.timingSafeEqual(expected, candidate);

  if (!valid) {
    const nextAttempts = attempts + 1;
    if (nextAttempts >= SMS_MAX_ATTEMPTS) {
      await pool.query(`DELETE FROM sms_otps WHERE request_id = $1`, [record.request_id]);
      return { ok: false, code: 'TOO_MANY_ATTEMPTS', attemptsRemaining: 0 };
    }
    await pool.query(`UPDATE sms_otps SET attempts = $1 WHERE request_id = $2`, [
      nextAttempts,
      record.request_id,
    ]);
    return { ok: false, code: 'INVALID_OTP', attemptsRemaining: SMS_MAX_ATTEMPTS - nextAttempts };
  }

  await pool.query(`DELETE FROM sms_otps WHERE request_id = $1`, [record.request_id]);
  return { ok: true, requestId: String(record.request_id), projectId: String(record.project_id) };
}

// ============================================================================
// SMS MESSAGES & DELIVERY REPORTS (DLR)
// ============================================================================
export async function recordSmsMessage(input: {
  ownerId: string;
  projectId: string;
  phone: string;
  senderId: string;
  bodyPreview: string;
  provider: string;
  providerMessageId: string | null;
  status: SmsDeliveryStatus;
  cost: number;
  errorCode?: string | null;
  errorMessage?: string | null;
}): Promise<SmsMessageRecord> {
  const id = crypto.randomUUID();
  const now = new Date();
  const pool = await getDbPool();
  if (pool) {
    await pool.query(
      `INSERT INTO sms_messages (
         id, owner_id, project_id, phone, sender_id, body_preview,
         provider, provider_message_id, status, cost, error_code, error_message, created_at, updated_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$13)`,
      [
        id,
        input.ownerId,
        input.projectId,
        input.phone,
        input.senderId,
        input.bodyPreview.slice(0, 200),
        input.provider,
        input.providerMessageId,
        input.status,
        input.cost,
        input.errorCode || null,
        input.errorMessage || null,
        now,
      ]
    );
  }
  return {
    id,
    ownerId: input.ownerId,
    projectId: input.projectId,
    phone: input.phone,
    senderId: input.senderId,
    bodyPreview: input.bodyPreview.slice(0, 200),
    provider: input.provider,
    providerMessageId: input.providerMessageId,
    status: input.status,
    cost: input.cost,
    errorCode: input.errorCode || null,
    errorMessage: input.errorMessage || null,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
}

export async function updateSmsDeliveryStatus(input: {
  providerMessageId: string;
  status: SmsDeliveryStatus;
  errorCode?: string | null;
  errorMessage?: string | null;
}): Promise<boolean> {
  const pool = await getDbPool();
  if (!pool) return false;
  const res = await pool.query(
    `UPDATE sms_messages
     SET status = $2,
         error_code = COALESCE($3, error_code),
         error_message = COALESCE($4, error_message),
         updated_at = NOW()
     WHERE provider_message_id = $1`,
    [input.providerMessageId, input.status, input.errorCode || null, input.errorMessage || null]
  );
  return (res.rowCount ?? 0) > 0;
}

export async function listSmsMessages(input: {
  ownerId?: string;
  status?: string;
  limit?: number;
}): Promise<SmsMessageRecord[]> {
  const pool = await getDbPool();
  if (!pool) return [];
  const limit = Math.min(100, Math.max(10, Number(input.limit || 50)));
  const conditions: string[] = [];
  const params: unknown[] = [];
  let idx = 1;

  if (input.ownerId) {
    conditions.push(`owner_id = $${idx++}`);
    params.push(input.ownerId);
  }
  if (input.status && input.status !== 'ALL') {
    conditions.push(`status = $${idx++}`);
    params.push(input.status.toUpperCase());
  }
  params.push(limit);

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT * FROM sms_messages ${where} ORDER BY created_at DESC LIMIT $${idx}`,
    params
  );
  return rows.map((r) => ({
    id: String(r.id),
    ownerId: String(r.owner_id),
    projectId: String(r.project_id),
    phone: String(r.phone),
    senderId: String(r.sender_id),
    bodyPreview: String(r.body_preview || ''),
    provider: String(r.provider),
    providerMessageId: r.provider_message_id ? String(r.provider_message_id) : null,
    status: String(r.status || 'SENT') as SmsDeliveryStatus,
    cost: Number(r.cost || 0),
    errorCode: r.error_code ? String(r.error_code) : null,
    errorMessage: r.error_message ? String(r.error_message) : null,
    createdAt: new Date(String(r.created_at)).toISOString(),
    updatedAt: new Date(String(r.updated_at)).toISOString(),
  }));
}

export async function getSmsOverviewStats(ownerId?: string): Promise<{
  totalSent: number;
  delivered: number;
  failed: number;
  successRate: number;
  activeKeys: number;
}> {
  const pool = await getDbPool();
  if (!pool) return { totalSent: 0, delivered: 0, failed: 0, successRate: 100, activeKeys: 0 };

  const msgRes = ownerId
    ? await pool.query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE status IN ('SENT', 'DELIVERED'))::int AS delivered,
           COUNT(*) FILTER (WHERE status = 'FAILED')::int AS failed
         FROM sms_messages WHERE owner_id = $1`,
        [ownerId]
      )
    : await pool.query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE status IN ('SENT', 'DELIVERED'))::int AS delivered,
           COUNT(*) FILTER (WHERE status = 'FAILED')::int AS failed
         FROM sms_messages`
      );

  const keyRes = ownerId
    ? await pool.query(`SELECT COUNT(*)::int AS total FROM sms_api_keys WHERE owner_id = $1 AND active = TRUE`, [ownerId])
    : await pool.query(`SELECT COUNT(*)::int AS total FROM sms_api_keys WHERE active = TRUE`);

  const totalSent = Number(msgRes.rows[0]?.total || 0);
  const delivered = Number(msgRes.rows[0]?.delivered || 0);
  const failed = Number(msgRes.rows[0]?.failed || 0);
  const successRate = totalSent > 0 ? Math.round((delivered / totalSent) * 100) : 100;

  return {
    totalSent,
    delivered,
    failed,
    successRate,
    activeKeys: Number(keyRes.rows[0]?.total || 0),
  };
}
