import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getGitOpsSummary, dispatchPullRequestToGit } from '@/lib/gitops/pr-orchestrator';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    if (!tenant?.id) {
      return NextResponse.json({ error: 'Tenant unauthorized' }, { status: 401 });
    }

    const summary = await getGitOpsSummary(tenant.id);

    const response = NextResponse.json({
      success: true,
      ...summary,
    });

    return withDataSourceMeta(response, {
      id: 'api-gitops-pull-requests',
      name: 'Autonomous GitOps Pull Request Engine',
      dataType: 'REAL',
      environment: 'DEVELOPMENT',
      source: 'GitHub / GitLab Terraform Pull Request Orchestrator',
      delivery: 'LIVE',
      endpoint: '/api/gitops/pull-requests',
      details: {
        totalCandidatePrs: summary.totalCandidatePrs,
        totalMonthlySavingsUsd: summary.totalMonthlySavingsUsd,
        repo: summary.connectedRepo ? `${summary.connectedRepo.owner}/${summary.connectedRepo.repo}` : 'Not connected',
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    if (!tenant?.id) {
      return NextResponse.json({ error: 'Tenant unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { candidateId, action } = body;

    if (!candidateId) {
      return NextResponse.json({ error: 'Missing candidateId' }, { status: 400 });
    }

    if (action === 'dispatch' || !action) {
      const result = await dispatchPullRequestToGit(candidateId, tenant.id);
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
