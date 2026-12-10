import crypto from 'node:crypto';
import { getDbPool } from '@/lib/db';
import { SmsProviderAdapter, SmsSendRequest, SmsSendResult } from '../provider';

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Free Android SIM Gateway Adapter.
 * Enqueues a tenant-isolated sms_jobs row for the user's own 24/7 Android Worker APK
 * and waits up to 25 seconds for the phone's native Kotlin SmsEngine to dispatch it via SIM.
 */
export const androidSimSmsAdapter: SmsProviderAdapter = {
  type: 'android_sim',
  async send(req: SmsSendRequest): Promise<SmsSendResult> {
    const ownerId = String(req.credentials?.ownerId || '').trim();
    if (!ownerId) {
      return {
        ok: false,
        provider: 'android_sim',
        providerMessageId: null,
        status: 'FAILED',
        cost: 0,
        errorCode: 'MISSING_OWNER',
        errorMessage: 'Owner ID missing for Android SIM dispatch.',
      };
    }

    const pool = await getDbPool();
    if (!pool) {
      return {
        ok: false,
        provider: 'android_sim',
        providerMessageId: null,
        status: 'FAILED',
        cost: 0,
        errorCode: 'DB_UNAVAILABLE',
        errorMessage: 'Database unavailable for Android SIM SMS queue.',
      };
    }

    try {
      // Verify the user has at least one online Android SIM node (heartbeat within 90s)
      const { rows: onlineSims } = await pool.query(
        `SELECT node_id, sim_slot, carrier_name, daily_limit, sent_today
         FROM sms_nodes
         WHERE owner_id = $1
           AND enabled = TRUE
           AND last_seen_at > NOW() - INTERVAL '90 seconds'
         ORDER BY sent_today ASC, last_seen_at DESC`,
        [ownerId]
      );

      if (onlineSims.length === 0) {
        return {
          ok: false,
          provider: 'android_sim',
          providerMessageId: null,
          status: 'FAILED',
          cost: 0,
          errorCode: 'SIM_WORKER_OFFLINE',
          errorMessage: 'Android SIM Gateway is offline. Open OTP Worker v2.1+ on your phone and enable SIM SMS Gateway.',
        };
      }

      const hasCapacity = onlineSims.some((s) => Number(s.sent_today || 0) < Number(s.daily_limit || 200));
      if (!hasCapacity) {
        return {
          ok: false,
          provider: 'android_sim',
          providerMessageId: null,
          status: 'FAILED',
          cost: 0,
          errorCode: 'SIM_DAILY_LIMIT_REACHED',
          errorMessage: 'Daily SMS limit reached on all active SIMs. Increase limit in phone Settings or add a second SIM.',
        };
      }

      const jobId = `sim_${crypto.randomUUID()}`;
      await pool.query(
        `INSERT INTO sms_jobs (id, owner_id, phone, message, sender_id, status, created_at)
         VALUES ($1, $2, $3, $4, $5, 'PENDING', NOW())`,
        [jobId, ownerId, req.to, req.text, req.senderId || 'SIM']
      );

      const deadline = Date.now() + 25000;
      while (Date.now() < deadline) {
        await sleep(500);
        const { rows } = await pool.query(
          `SELECT status, error_code, error_message FROM sms_jobs WHERE id = $1 LIMIT 1`,
          [jobId]
        );
        const job = rows[0];
        if (!job) break;

        if (job.status === 'SENT' || job.status === 'DELIVERED') {
          return {
            ok: true,
            provider: 'android_sim',
            providerMessageId: jobId,
            status: job.status === 'DELIVERED' ? 'DELIVERED' : 'SENT',
            cost: 0,
          };
        }

        if (job.status === 'FAILED') {
          return {
            ok: false,
            provider: 'android_sim',
            providerMessageId: jobId,
            status: 'FAILED',
            cost: 0,
            errorCode: String(job.error_code || 'SIM_SEND_FAILED'),
            errorMessage: String(job.error_message || 'Phone SIM failed to send SMS.'),
          };
        }
      }

      return {
        ok: false,
        provider: 'android_sim',
        providerMessageId: jobId,
        status: 'FAILED',
        cost: 0,
        errorCode: 'SIM_WORKER_TIMEOUT',
        errorMessage: 'Android SIM Gateway timed out waiting for phone confirmation. Ensure phone has cellular signal.',
      };
    } catch (err) {
      return {
        ok: false,
        provider: 'android_sim',
        providerMessageId: null,
        status: 'FAILED',
        cost: 0,
        errorCode: 'SIM_QUEUE_ERROR',
        errorMessage: err instanceof Error ? err.message : 'Failed to enqueue Android SIM SMS job.',
      };
    }
  },
};
