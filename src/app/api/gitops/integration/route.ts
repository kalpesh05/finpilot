import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { resolveGitHubAuth, saveGitRepoConfig } from '@/lib/gitops/github-client';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await db.tenant.findFirst();
    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
    }

    const { repoConfig, token } = await resolveGitHubAuth(tenant.id);
    const recentPrs = await db.dispatchedGitPr.findMany({
      where: { tenantId: tenant.id },
      orderBy: { dispatchedAt: 'desc' },
      take: 10,
    });

    return NextResponse.json({
      success: true,
      repoConfig: {
        ...repoConfig,
        hasAccessToken: !!token,
      },
      recentPrs,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const tenant = await db.tenant.findFirst();
    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
    }

    const body = await req.json();
    const { repoOwner, repoName, defaultBranch, iacPath, accessToken, autoMergeSafePrs } = body;

    if (!repoOwner || !repoName) {
      return NextResponse.json({ error: 'repoOwner and repoName are required' }, { status: 400 });
    }

    const saved = await saveGitRepoConfig({
      tenantId: tenant.id,
      repoOwner,
      repoName,
      defaultBranch: defaultBranch || 'main',
      iacPath: iacPath || 'terraform/',
      accessToken: accessToken || undefined,
      autoMergeSafePrs: !!autoMergeSafePrs,
    });

    return NextResponse.json({
      success: true,
      message: `Repository ${repoOwner}/${repoName} successfully linked to FinPilot GitOps Engine.`,
      repoConfig: saved,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
