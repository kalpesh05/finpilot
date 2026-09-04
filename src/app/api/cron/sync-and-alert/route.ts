import { NextResponse } from 'next/server';
import { runDailyFinOpsSyncAndAlert } from '@/lib/cron-scheduler';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return handleCronExecution(req);
}

export async function POST(req: Request) {
  return handleCronExecution(req);
}

async function handleCronExecution(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const secret = searchParams.get('secret') || req.headers.get('x-cron-secret') || req.headers.get('authorization');

    // Optional secret verification for production security
    const configuredSecret = process.env.CRON_SECRET;
    if (configuredSecret && secret !== configuredSecret && secret !== `Bearer ${configuredSecret}`) {
      return NextResponse.json({ error: 'Unauthorized cron trigger' }, { status: 401 });
    }

    const targetTenantId = searchParams.get('tenantId') || undefined;

    const results = await runDailyFinOpsSyncAndAlert(targetTenantId);

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      results,
    });
  } catch (error: any) {
    console.error('Cron job error:', error);
    return NextResponse.json({ error: error.message || 'Internal cron execution failure' }, { status: 500 });
  }
}
