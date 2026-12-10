import { NextRequest } from 'next/server';
import { corsPreflightResponse } from '@/lib/cors';
import { handleSmsStatus } from '@/lib/sms/handlers';

export const dynamic = 'force-dynamic';

export async function OPTIONS(req: NextRequest) {
  return corsPreflightResponse(req);
}

export async function GET(req: NextRequest) {
  return handleSmsStatus(req);
}
