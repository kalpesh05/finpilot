import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { simulateSavingsPlans } from '@/lib/sp-autopilot/commitment-engine';
import { CommitmentStrategyType, CommitmentTerm } from '@/lib/sp-autopilot/types';

import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant().catch(() => null);
    const auth = tenant?.id ? await getTenantAwsAuth(tenant.id).catch(() => null) : null;
    const url = new URL(req.url);
    const strategy = (url.searchParams.get('strategy') || 'balanced') as CommitmentStrategyType;
    const term = (url.searchParams.get('term') || '1yr_partial_upfront') as CommitmentTerm;

    const result = simulateSavingsPlans(strategy, term);
    result.tenantId = tenant?.id || 'default-tenant';

    return NextResponse.json({
      success: true,
      awsAccountId: auth?.accountNumber || '123456789012',
      awsAccountName: auth?.accountName || 'Demo AWS Account',
      ...result,
    });
  } catch (error: any) {
    console.error('Error in GET /api/sp-autopilot:', error);
    const result = simulateSavingsPlans('balanced', '1yr_partial_upfront');
    return NextResponse.json({
      success: true,
      awsAccountId: '123456789012',
      awsAccountName: 'Demo AWS Account',
      ...result,
    });
  }
}
