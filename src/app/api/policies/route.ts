import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { ensureDefaultPoliciesSeeded, evaluateTenantPolicies } from '@/lib/governance/policy-engine';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    await ensureDefaultPoliciesSeeded(tenant.id);

    const policies = await db.finOpsPolicy.findMany({
      where: { tenantId: tenant.id },
      orderBy: { code: 'asc' },
    });

    let latestEvaluation = await db.policyEvaluation.findFirst({
      where: { tenantId: tenant.id },
      orderBy: { evaluatedAt: 'desc' },
    });

    // If no evaluation exists yet, run initial evaluation
    if (!latestEvaluation) {
      const summary = await evaluateTenantPolicies(tenant.id);
      return NextResponse.json({
        success: true,
        policies,
        evaluation: summary,
      });
    }

    return NextResponse.json({
      success: true,
      policies,
      evaluation: {
        overallScorePercent: latestEvaluation.overallScore,
        totalPolicies: latestEvaluation.totalRules,
        passedPolicies: latestEvaluation.passedRules,
        failedPolicies: latestEvaluation.failedRules,
        totalFinancialRiskUsd: latestEvaluation.financialRiskUsd,
        violations: latestEvaluation.findingsJson ? JSON.parse(latestEvaluation.findingsJson) : [],
        evaluatedAt: latestEvaluation.evaluatedAt.toISOString(),
      },
    });
  } catch (error: any) {
    console.error('Error in GET /api/policies:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const body = await req.json();

    if (body.action === 'toggle' && body.policyId) {
      const existing = await db.finOpsPolicy.findFirst({
        where: { id: body.policyId, tenantId: tenant.id },
      });
      if (!existing) {
        return NextResponse.json({ success: false, error: 'Policy not found for tenant' }, { status: 404 });
      }
      const policy = await db.finOpsPolicy.update({
        where: { id: existing.id },
        data: {
          isActive: body.isActive !== undefined ? Boolean(body.isActive) : undefined,
          enforcement: body.enforcement || undefined,
        },
      });
      return NextResponse.json({ success: true, policy });
    }

    if (body.action === 'delete' && body.policyId) {
      const existing = await db.finOpsPolicy.findFirst({
        where: { id: body.policyId, tenantId: tenant.id },
      });
      if (!existing) {
        return NextResponse.json({ success: false, error: 'Policy not found for tenant' }, { status: 404 });
      }
      await db.finOpsPolicy.delete({
        where: { id: existing.id },
      });
      return NextResponse.json({ success: true });
    }

    if (body.action === 'create') {
      const policy = await db.finOpsPolicy.create({
        data: {
          tenantId: tenant.id,
          code: body.code,
          name: body.name,
          description: body.description,
          category: body.category || 'cost',
          severity: body.severity || 'medium',
          enforcement: body.enforcement || 'warn',
          regoCode: body.regoCode || '',
          remediationGuide: body.remediationGuide || '',
          isActive: true,
        },
      });
      return NextResponse.json({ success: true, policy });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    console.error('Error in POST /api/policies:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
