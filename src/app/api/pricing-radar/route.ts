import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { PricingRadarEngine } from '@/lib/pricing-radar/pricing-engine';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const url = new URL(req.url);
    const serviceKey = url.searchParams.get('service');

    if (serviceKey) {
      const profile = PricingRadarEngine.extractServiceDocPricing(serviceKey);
      return NextResponse.json({ success: true, profile });
    }

    const summary = await PricingRadarEngine.analyzeAccountExposure(tenant.id);
    return NextResponse.json(summary);
  } catch (error: any) {
    console.error('Pricing radar analysis error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to analyze pricing radar' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const body = await req.json().catch(() => ({}));
    const targetService = body.service || 'ec2';

    const extracted = PricingRadarEngine.extractServiceDocPricing(targetService);
    return NextResponse.json({
      success: true,
      message: `Extracted latest pricing & doc fine-print for ${targetService}`,
      profile: extracted,
      tenantId: tenant.id,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to extract pricing doc' },
      { status: 500 }
    );
  }
}
