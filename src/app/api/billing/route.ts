import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getTenantBillingOverview, upgradeTenantPlan } from '@/lib/billing/stripe-gateway';
import { getPlatformConfig } from '@/lib/platform-settings';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const [overview, platformConfig] = await Promise.all([
      getTenantBillingOverview(tenant.id),
      getPlatformConfig(),
    ]);

    return NextResponse.json({
      success: true,
      pricingEnabled: platformConfig.pricingEnabled,
      freeBetaMessage: platformConfig.freeBetaMessage,
      ...overview,
    });
  } catch (error: any) {
    console.error('Error in GET /api/billing:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const body = await req.json();

    const { planId } = body;
    if (!planId || !['starter', 'growth', 'enterprise'].includes(planId)) {
      return NextResponse.json({ success: false, error: 'Invalid planId (starter, growth, or enterprise required)' }, { status: 400 });
    }

    const result = await upgradeTenantPlan(tenant.id, planId);

    return NextResponse.json({
      success: true,
      message: `Plan upgraded successfully to ${planId}`,
      ...result,
    });
  } catch (error: any) {
    console.error('Error in POST /api/billing:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
