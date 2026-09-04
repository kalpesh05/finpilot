import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { analyzeTagAllocations } from '@/lib/aws/tag-analyzer';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();

    const snapshots = await db.costDailySnapshot.findMany({
      where: { tenantId: tenant.id },
    });

    const totalMonthlySpend = snapshots.reduce((acc, curr) => acc + curr.amountUsd, 0);
    const audit = analyzeTagAllocations(totalMonthlySpend);

    return NextResponse.json({
      success: true,
      audit,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
