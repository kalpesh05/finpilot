import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { calculateCommitmentScenarios } from '@/lib/aws/savings-plans';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();

    const snapshots = await db.costDailySnapshot.findMany({
      where: { tenantId: tenant.id },
    });

    // Sum compute spend across EC2, Lambda, and Fargate
    const computeSnapshots = snapshots.filter((s) => {
      const lower = s.serviceName.toLowerCase();
      return (
        lower.includes('compute') ||
        lower.includes('ec2') ||
        lower.includes('lambda') ||
        lower.includes('fargate') ||
        lower.includes('relational')
      );
    });

    const monthlyComputeSpend = computeSnapshots.reduce((acc, curr) => acc + curr.amountUsd, 0);

    const analysis = calculateCommitmentScenarios(monthlyComputeSpend);

    return NextResponse.json({
      success: true,
      analysis,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
