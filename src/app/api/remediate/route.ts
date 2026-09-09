import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { executeRemediation, simulateDryRun, undoRemediation } from '@/lib/aws/remediator';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      recommendationId,
      remediationActionId,
      action = 'execute',
      dryRun = false,
      isAutoExecution = false,
      tags,
    } = body;

    const tenant = await getOrCreateDefaultTenant();

    // 1. One-click Undo Rollback
    if (action === 'undo') {
      if (!remediationActionId) {
        return NextResponse.json(
          { error: 'remediationActionId is required to undo an action' },
          { status: 400 }
        );
      }
      const undoResult = await undoRemediation({
        tenantId: tenant.id,
        remediationActionId,
      });
      return NextResponse.json({ ...undoResult });
    }

    // 2. Standalone Dry-Run Simulation
    if (action === 'simulate') {
      if (!recommendationId) {
        return NextResponse.json(
          { error: 'recommendationId is required for dry-run simulation' },
          { status: 400 }
        );
      }
      const simulation = await simulateDryRun({
        tenantId: tenant.id,
        recommendationId,
        tags,
      });
      return NextResponse.json({ success: true, simulation });
    }

    // 3. Execution (or dry-run via executeRemediation)
    if (!recommendationId) {
      return NextResponse.json({ error: 'recommendationId is required' }, { status: 400 });
    }

    const result = await executeRemediation({
      tenantId: tenant.id,
      recommendationId,
      dryRun,
      isAutoExecution,
      tags,
    });

    return NextResponse.json({
      success: true,
      result,
    });
  } catch (error: any) {
    console.error('Remediation API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to execute remediation' },
      { status: error.message?.includes('Safety Constraint') ? 403 : 500 }
    );
  }
}
