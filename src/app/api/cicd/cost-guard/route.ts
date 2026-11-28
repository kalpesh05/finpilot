import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { evaluateTerraformPlan } from '@/lib/cicd/cost-guard';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const tenant = await db.tenant.findFirst();
    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
    }

    const body = await req.json();
    const {
      planJson,
      budgetIncreaseLimitUsd,
      projectName,
      gitBranch,
      gitCommitSha,
      author,
    } = body;

    if (!planJson) {
      return NextResponse.json({ error: 'planJson is required (Terraform plan in JSON format)' }, { status: 400 });
    }

    const evaluation = await evaluateTerraformPlan({
      tenantId: tenant.id,
      planJson,
      budgetIncreaseLimitUsd: budgetIncreaseLimitUsd ? Number(budgetIncreaseLimitUsd) : 200,
      projectName,
      gitBranch,
      gitCommitSha,
      author,
    });

    return NextResponse.json({
      success: true,
      ...evaluation,
    });
  } catch (err: any) {
    console.error('CI/CD Cost Guard evaluation error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
