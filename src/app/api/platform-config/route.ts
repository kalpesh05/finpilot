import { NextResponse } from 'next/server';
import { getPlatformConfig } from '@/lib/platform-settings';

export const dynamic = 'force-dynamic';

export async function GET() {
  const config = await getPlatformConfig();
  return NextResponse.json({
    success: true,
    ...config,
  });
}
