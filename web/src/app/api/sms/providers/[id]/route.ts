import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { deleteSmsProvider } from '@/lib/sms/store';
import { getUserById } from '@/lib/users';

export const dynamic = 'force-dynamic';

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });

  const { id } = await context.params;
  const dbUser = await getUserById(user.id);
  const isAdmin = dbUser?.role === 'admin';
  const scope = req.nextUrl.searchParams.get('scope') || 'mine';

  if (scope === 'global' && !isAdmin) {
    return NextResponse.json({ ok: false, error: 'Admin access required.' }, { status: 403 });
  }

  const deleted = await deleteSmsProvider(id, scope === 'global' ? '__global__' : user.id);
  if (!deleted) {
    return NextResponse.json({ ok: false, error: 'Provider not found.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
