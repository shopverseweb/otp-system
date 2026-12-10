import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { adjustSmsCredits, getSmsCredits } from '@/lib/sms/store';
import { getUserById } from '@/lib/users';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });

  const dbUser = await getUserById(user.id);
  const isAdmin = dbUser?.role === 'admin';
  const targetUserId =
    isAdmin && req.nextUrl.searchParams.get('userId')?.trim()
      ? req.nextUrl.searchParams.get('userId')!.trim()
      : user.id;

  const credits = await getSmsCredits(targetUserId);
  return NextResponse.json({ ok: true, credits, isAdmin });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });

  const dbUser = await getUserById(user.id);
  if (dbUser?.role !== 'admin') {
    return NextResponse.json({ ok: false, error: 'Admin access required to adjust SMS credits.' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const targetUserId = String(body?.ownerId || user.id).trim();
  const credits = await adjustSmsCredits({
    ownerId: targetUserId,
    addBalance: typeof body?.addBalance === 'number' ? body.addBalance : undefined,
    setBalance: typeof body?.setBalance === 'number' ? body.setBalance : undefined,
    monthlyLimit: typeof body?.monthlyLimit === 'number' ? body.monthlyLimit : undefined,
  });

  return NextResponse.json({ ok: true, credits });
}
