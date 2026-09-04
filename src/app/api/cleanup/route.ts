import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getCleanupScanSummary } from '@/lib/cleanup/scanner';
import { executeSafeCleanupSimulation } from '@/lib/cleanup/executor';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const summary = getCleanupScanSummary(tenant.id);

    return NextResponse.json({
      success: true,
      ...summary,
    });
  } catch (error: any) {
    console.error('Error in GET /api/cleanup:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const body = await req.json();
    const { itemIds } = body;

    const result = await executeSafeCleanupSimulation(tenant.id, itemIds);

    return NextResponse.json({
      ...result,
    });
  } catch (error: any) {
    console.error('Error in POST /api/cleanup:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
