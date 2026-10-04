import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { simulateSavingsPlans } from '@/lib/sp-autopilot/commitment-engine';
import { CommitmentStrategyType, CommitmentTerm } from '@/lib/sp-autopilot/types';

import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const auth = await getTenantAwsAuth(tenant.id);
    const url = new URL(req.url);
    const strategy = (url.searchParams.get('strategy') || 'balanced') as CommitmentStrategyType;
    const term = (url.searchParams.get('term') || '1yr_partial_upfront') as CommitmentTerm;

    const result = simulateSavingsPlans(strategy, term);
    result.tenantId = tenant.id;

    return NextResponse.json({
      success: true,
      awsAccountId: auth?.accountNumber,
      awsAccountName: auth?.accountName,
      ...result,
    });
  } catch (error: any) {
    console.error('Error in GET /api/sp-autopilot:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
