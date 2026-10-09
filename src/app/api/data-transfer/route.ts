import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import {
  getDataTransferSummary,
  filterTransferFlows,
} from '@/lib/data-transfer/transfer-engine';
import { TransferCategory } from '@/lib/data-transfer/types';

import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const auth = await getTenantAwsAuth(tenant.id);
    const url = new URL(req.url);

    const category = (url.searchParams.get('category') || 'all') as TransferCategory | 'all';
    const search = url.searchParams.get('search') || undefined;
    const minCostStr = url.searchParams.get('minCost');
    const minCost = minCostStr ? parseFloat(minCostStr) : undefined;

    const isLiveAws = Boolean(auth && !auth.isDemoMode);
    const customFlows = isLiveAws ? [] : undefined;
    const customTopTalkers = isLiveAws ? [] : undefined;

    const summary = getDataTransferSummary({
      accountId: auth?.accountNumber,
      accountName: auth?.accountName,
      customFlows,
      customTopTalkers,
    });

    let flows = summary.flows;
    if (category !== 'all' || search || minCost !== undefined) {
      flows = filterTransferFlows(category, search, minCost);
    }

    return NextResponse.json({
      success: true,
      tenantId: tenant.id,
      ...summary,
      flows,
    });
  } catch (error: any) {
    console.error('Error in GET /api/data-transfer:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
