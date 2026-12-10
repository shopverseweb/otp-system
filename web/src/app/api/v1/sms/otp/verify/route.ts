import { NextRequest } from 'next/server';
import { corsPreflightResponse } from '@/lib/cors';
import { handleSmsVerifyOtp } from '@/lib/sms/handlers';

export const dynamic = 'force-dynamic';

export async function OPTIONS(req: NextRequest) {
  return corsPreflightResponse(req);
}

export async function POST(req: NextRequest) {
  return handleSmsVerifyOtp(req);
}
