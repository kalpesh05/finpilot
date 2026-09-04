import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import {
  getTrustedAdvisorSummary,
  filterAdvisorChecks,
} from '@/lib/trusted-advisor/advisor-engine';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const url = new URL(req.url);

    const tierParam = (url.searchParams.get('tier') || 'business_enterprise') as
      | 'business_enterprise'
      | 'basic_developer';
    const category = url.searchParams.get('category') || undefined;
    const status = url.searchParams.get('status') || undefined;

    const summary = getTrustedAdvisorSummary(tierParam);

    let checks = summary.checks;
    if (category || status) {
      checks = filterAdvisorChecks({ category, status });
    }

    return NextResponse.json({
      success: true,
      tenantId: tenant.id,
      ...summary,
      checks,
    });
  } catch (error: any) {
    console.error('Error in GET /api/trusted-advisor:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
