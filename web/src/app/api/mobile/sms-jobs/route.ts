import { NextRequest, NextResponse } from 'next/server';
import { requireMobileUser } from '@/lib/mobileAuth';

export const dynamic = 'force-dynamic';

/**
 * Tenant-isolated Android SIM SMS job queue endpoint (/api/mobile/sms-jobs).
 * A phone can ONLY poll and update sms_jobs belonging to its authenticated owner_id.
 */
export async function POST(req: NextRequest) {
  const auth = await requireMobileUser(req);
  if (!auth.ok) return auth.response;

  const ownerId = auth.user.id;
  const pool = auth.pool;

  try {
    const body = (await req.json()) as {
      action?: 'poll' | 'sent' | 'delivered' | 'failed';
      jobId?: string;
      nodeId?: string;
      simSlot?: number;
      errorCode?: string;
      errorMessage?: string;
    };

    const action = body.action || 'poll';

    if (action === 'sent' || action === 'delivered' || action === 'failed') {
      const jobId = String(body.jobId || '').trim();
      if (!jobId) {
        return NextResponse.json({ ok: false, error: 'jobId is required.' }, { status: 400 });
      }

      if (action === 'sent') {
        await pool.query(
          `UPDATE sms_jobs
           SET status = 'SENT',
               sim_slot = COALESCE($3, sim_slot),
               node_id = COALESCE($4, node_id),
               sent_at = NOW()
           WHERE id = $1 AND owner_id = $2`,
          [jobId, ownerId, typeof body.simSlot === 'number' ? body.simSlot : null, body.nodeId || null]
        );
        await pool
          .query(
            `UPDATE sms_messages SET status = 'SENT', updated_at = NOW()
             WHERE provider_message_id = $1 AND owner_id = $2`,
            [jobId, ownerId]
          )
          .catch(() => {});
      } else if (action === 'delivered') {
        await pool.query(
          `UPDATE sms_jobs
           SET status = 'DELIVERED',
               delivered_at = NOW()
           WHERE id = $1 AND owner_id = $2`,
          [jobId, ownerId]
        );
        await pool
          .query(
            `UPDATE sms_messages SET status = 'DELIVERED', updated_at = NOW()
             WHERE provider_message_id = $1 AND owner_id = $2`,
            [jobId, ownerId]
          )
          .catch(() => {});
      } else {
        await pool.query(
          `UPDATE sms_jobs
           SET status = 'FAILED',
               error_code = $3,
               error_message = $4
           WHERE id = $1 AND owner_id = $2`,
          [
            jobId,
            ownerId,
            String(body.errorCode || 'SIM_ERROR').slice(0, 64),
            String(body.errorMessage || 'Phone failed to send SMS.').slice(0, 200),
          ]
        );
        await pool
          .query(
            `UPDATE sms_messages
             SET status = 'FAILED', error_code = $3, error_message = $4, updated_at = NOW()
             WHERE provider_message_id = $1 AND owner_id = $2`,
            [
              jobId,
              ownerId,
              String(body.errorCode || 'SIM_ERROR').slice(0, 64),
              String(body.errorMessage || 'Phone failed to send SMS.').slice(0, 200),
            ]
          )
          .catch(() => {});
      }

      return NextResponse.json({ ok: true });
    }

    // Default: poll up to 2 pending jobs created within last 2 minutes (never send stale expired OTPs)
    const nodeId = String(body.nodeId || '').slice(0, 64) || null;
    const { rows } = await pool.query(
      `UPDATE sms_jobs
       SET status = 'PROCESSING',
           node_id = COALESCE($2, node_id),
           attempts = attempts + 1
       WHERE id IN (
         SELECT id FROM sms_jobs
         WHERE owner_id = $1
           AND status = 'PENDING'
           AND created_at > NOW() - INTERVAL '2 minutes'
         ORDER BY created_at ASC
         FOR UPDATE SKIP LOCKED
         LIMIT 2
       )
       RETURNING id, phone, message, sender_id`,
      [ownerId, nodeId]
    );

    return NextResponse.json({ ok: true, jobs: rows });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'SMS job operation failed.' },
      { status: 500 }
    );
  }
}
