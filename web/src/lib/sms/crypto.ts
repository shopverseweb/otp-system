import crypto from 'node:crypto';

const ALGO = 'aes-256-gcm';

function getEncryptionKey(): Buffer {
  const secret =
    process.env.SMS_ENCRYPTION_KEY?.trim() ||
    process.env.SESSION_SECRET?.trim() ||
    process.env.WORKER_SECRET?.trim();

  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('SMS_ENCRYPTION_KEY or SESSION_SECRET must be set in production.');
    }
    return crypto.createHash('sha256').update('dev-only-sms-encryption-key').digest();
  }
  return crypto.createHash('sha256').update(secret).digest();
}

export function encryptJson(payload: Record<string, unknown>): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const plaintext = JSON.stringify(payload);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function decryptJson<T extends Record<string, unknown> = Record<string, unknown>>(
  blob: string
): T {
  if (!blob || !blob.includes('.')) return {} as T;
  try {
    const parts = blob.split('.');
    if (parts.length !== 3) return {} as T;
    const [ivB64, tagB64, dataB64] = parts;
    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv(ALGO, key, Buffer.from(ivB64, 'base64url'));
    decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataB64, 'base64url')),
      decipher.final(),
    ]);
    return JSON.parse(decrypted.toString('utf8')) as T;
  } catch {
    return {} as T;
  }
}
