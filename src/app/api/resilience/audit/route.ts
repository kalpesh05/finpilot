import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { auditTenantResilience } from '@/lib/devops/resilience-engine';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const report = await auditTenantResilience(tenant.id);

    return NextResponse.json({
      success: true,
      report,
    });
  } catch (error: any) {
    console.error('Error in /api/resilience/audit:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const body = await req.json();
    const { targetRtoHours = 1.0, targetRpoMinutes = 15.0, scenarioName = 'Target SLA Policy' } = body;

    const saved = await db.drScenario.create({
      data: {
        tenantId: tenant.id,
        scenarioName,
        simulatedFailure: 'sla_target_policy',
        targetRtoHours,
        targetRpoMinutes,
        estimatedRecoveryMin: Math.round(targetRtoHours * 60),
        projectedDowntimeCost: 3500.0,
      },
    });

    return NextResponse.json({
      success: true,
      scenarioId: saved.id,
      message: 'SLA targets successfully configured.',
    });
  } catch (error: any) {
    console.error('Error saving SLA target:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
