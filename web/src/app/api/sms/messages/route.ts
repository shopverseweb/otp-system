import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getSmsOverviewStats, listSmsMessages } from '@/lib/sms/store';
import { getUserById } from '@/lib/users';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });

  const dbUser = await getUserById(user.id);
  const isAdmin = dbUser?.role === 'admin';
  const status = req.nextUrl.searchParams.get('status') || 'ALL';
  const limit = Number(req.nextUrl.searchParams.get('limit') || 50);
  const scopeAll = isAdmin && req.nextUrl.searchParams.get('scope') === 'all';

  const [messages, stats] = await Promise.all([
    listSmsMessages({
      ownerId: scopeAll ? undefined : user.id,
      status,
      limit,
    }),
    getSmsOverviewStats(scopeAll ? undefined : user.id),
  ]);

  return NextResponse.json({ ok: true, messages, stats });
}
