import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import {
  getSampleOpenSearchFleet,
  evaluateOpenSearchOptimizations,
  calculateOpenSearchSummary,
} from '@/lib/opensearch/opensearch-engine';
import { fetchLiveOpenSearchDomains } from '@/lib/aws/live-discovery';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const auth = tenant?.id ? await getTenantAwsAuth(tenant.id).catch(() => null) : null;

    let fleet: any[] = [];
    let isLiveAws = false;

    if (auth) {
      if (auth.isDemoMode) {
        fleet = getSampleOpenSearchFleet();
      } else {
        try {
          const liveDomains = await fetchLiveOpenSearchDomains(auth.creds, auth.region);
          fleet = liveDomains;
          isLiveAws = true;
        } catch (err: any) {
          console.error('Failed to fetch live OpenSearch domains:', err?.message || err);
          fleet = [];
        }
      }
    } else {
      fleet = [];
    }

    const domainsWithOptimizations = fleet.map((d) => ({
      ...d,
      optimization: evaluateOpenSearchOptimizations(d),
    }));
    const summary = calculateOpenSearchSummary(fleet);

    return NextResponse.json({
      success: true,
      isLiveAws,
      awsAccountId: auth?.accountId || auth?.accountNumber || null,
      awsAccountName: auth?.accountName || null,
      region: auth?.region || 'us-east-1',
      domains: domainsWithOptimizations,
      summary,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
