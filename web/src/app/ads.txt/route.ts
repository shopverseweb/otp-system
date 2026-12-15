import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const clientId = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || '').trim();
  const customLines = (process.env.ADS_TXT_EXTRA_LINES || '').trim();

  const lines: string[] = [];

  if (clientId) {
    // Strip leading "ca-" so "ca-pub-1234567890123456" -> "pub-1234567890123456"
    const pubId = clientId.replace(/^ca-/i, '');
    lines.push(`google.com, ${pubId}, DIRECT, f08c47fec0942fa0`);
  } else {
    lines.push('# Set NEXT_PUBLIC_ADSENSE_CLIENT_ID (ca-pub-XXXXXXXXXXXXXXXX) in Vercel to activate ads.txt');
  }

  if (customLines) {
    lines.push(customLines);
  }

  return new NextResponse(`${lines.join('\n')}\n`, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}
