import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import {
  getSampleOpenSearchFleet,
  evaluateOpenSearchOptimizations,
  calculateOpenSearchSummary,
} from '@/lib/opensearch/opensearch-engine';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const auth = await getTenantAwsAuth(tenant.id);

    const fleet = getSampleOpenSearchFleet();
    const acctId = auth?.accountNumber || '123456789012';

    const domainsWithOptimizations = fleet.map((d) => ({
      ...d,
      domainArn: `arn:aws:es:${auth?.region || d.region || 'us-east-1'}:${acctId}:domain/${d.domainName}`,
      optimization: evaluateOpenSearchOptimizations(d),
    }));
    const summary = calculateOpenSearchSummary(fleet);

    return NextResponse.json({
      success: true,
      tenantId: tenant.id,
      awsAccountId: auth?.accountNumber,
      awsAccountName: auth?.accountName,
      domains: domainsWithOptimizations,
      summary,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
