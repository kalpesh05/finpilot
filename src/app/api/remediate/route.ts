import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { executeRemediation } from '@/lib/aws/remediator';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const { recommendationId, dryRun = false } = await req.json();

    if (!recommendationId) {
      return NextResponse.json({ error: 'recommendationId is required' }, { status: 400 });
    }

    const tenant = await getOrCreateDefaultTenant();

    const result = await executeRemediation({
      tenantId: tenant.id,
      recommendationId,
      dryRun,
    });

    return NextResponse.json({
      success: true,
      result,
    });
  } catch (error: any) {
    console.error('Remediation API error:', error);
    return NextResponse.json({ error: error.message || 'Failed to execute remediation' }, { status: 500 });
  }
}
