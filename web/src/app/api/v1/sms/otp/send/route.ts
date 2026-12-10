import { NextRequest } from 'next/server';
import { corsPreflightResponse } from '@/lib/cors';
import { handleSmsSendOtp } from '@/lib/sms/handlers';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function OPTIONS(req: NextRequest) {
  return corsPreflightResponse(req);
}

export async function POST(req: NextRequest) {
  return handleSmsSendOtp(req);
}
