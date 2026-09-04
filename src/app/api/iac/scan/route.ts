import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { analyzeIacPlan } from '@/lib/devops/iac-analyzer';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const scans = await db.iacScan.findMany({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return NextResponse.json({ success: true, scans });
  } catch (error: any) {
    console.error('Error fetching IaC scans:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const body = await req.json();
    const { planInput, projectName = 'Infrastructure Pull Request', gitBranch = 'feature/cloud-expansion', author = 'devops-lead' } = body;

    if (!planInput || typeof planInput !== 'string' || !planInput.trim()) {
      return NextResponse.json({ success: false, error: 'planInput is required.' }, { status: 400 });
    }

    const result = analyzeIacPlan(planInput, projectName);

    // Persist scan to SQLite
    const savedScan = await db.iacScan.create({
      data: {
        tenantId: tenant.id,
        projectName: result.projectName,
        toolType: result.toolType,
        environment: 'production',
        status: result.status,
        currentMonthlyCost: result.currentMonthlyCost,
        projectedMonthlyCost: result.projectedMonthlyCost,
        monthlyCostDelta: result.monthlyCostDelta,
        costChangePercent: result.costChangePercent,
        resourcesCreated: result.counts.created,
        resourcesUpdated: result.counts.updated,
        resourcesDeleted: result.counts.deleted,
        policyViolations: JSON.stringify(result.violations),
        rawSummary: JSON.stringify(result.resourceChanges),
        author,
        gitBranch,
      },
    });

    return NextResponse.json({
      success: true,
      scanId: savedScan.id,
      analysis: result,
    });
  } catch (error: any) {
    console.error('Error running IaC scan:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
