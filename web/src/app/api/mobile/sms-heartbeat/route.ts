import { NextRequest, NextResponse } from 'next/server';
import { requireMobileUser } from '@/lib/mobileAuth';

export const dynamic = 'force-dynamic';

/**
 * Registers active SIM slots on the user's Android Worker phone so the Web Portal
 * and Android SIM Gateway adapter know this user's SIMs are online and ready.
 */
export async function POST(req: NextRequest) {
  const auth = await requireMobileUser(req);
  if (!auth.ok) return auth.response;

  const ownerId = auth.user.id;
  const pool = auth.pool;

  try {
    const body = (await req.json()) as {
      nodeId?: string;
      nodeName?: string;
      enabled?: boolean;
      dailyLimit?: number;
      sentToday?: number;
      sims?: Array<{
        simSlot: number;
        subscriptionId: number;
        carrierName: string;
        enabled?: boolean;
      }>;
    };

    const nodeId = String(body.nodeId || `mob-${ownerId.slice(0, 8)}`).slice(0, 64);
    const nodeName = String(body.nodeName || 'Android Phone').slice(0, 64);
    const enabled = body.enabled !== false;
    const dailyLimit = Math.max(10, Math.min(2000, Number(body.dailyLimit || 200)));
    const sentToday = Math.max(0, Number(body.sentToday || 0));

    const sims =
      Array.isArray(body.sims) && body.sims.length > 0
        ? body.sims
        : [{ simSlot: 0, subscriptionId: -1, carrierName: 'Default SIM', enabled }];

    for (const sim of sims.slice(0, 4)) {
      const slot = Math.max(0, Math.min(3, Number(sim.simSlot || 0)));
      const subId = Number(sim.subscriptionId ?? -1);
      const carrier = String(sim.carrierName || `SIM ${slot + 1}`).slice(0, 48);
      const simEnabled = enabled && sim.enabled !== false;

      await pool.query(
        `INSERT INTO sms_nodes (
           node_id, sim_slot, owner_id, node_name, subscription_id, carrier_name,
           enabled, daily_limit, sent_today, last_seen_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
         ON CONFLICT (node_id, sim_slot) DO UPDATE SET
           owner_id = EXCLUDED.owner_id,
           node_name = EXCLUDED.node_name,
           subscription_id = EXCLUDED.subscription_id,
           carrier_name = EXCLUDED.carrier_name,
           enabled = EXCLUDED.enabled,
           daily_limit = EXCLUDED.daily_limit,
           sent_today = EXCLUDED.sent_today,
           last_seen_at = NOW()`,
        [nodeId, slot, ownerId, nodeName, subId, carrier, simEnabled, dailyLimit, sentToday]
      );
    }

    return NextResponse.json({ ok: true, registeredSims: sims.length });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'SMS heartbeat failed.' },
      { status: 500 }
    );
  }
}
