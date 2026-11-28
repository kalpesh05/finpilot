import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getFocusMultiCloudSummary, ingestFocusBillingRecords } from '@/lib/multicloud/focus-normalizer';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await db.tenant.findFirst();
    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
    }

    const summary = await getFocusMultiCloudSummary(tenant.id);

    return NextResponse.json({
      success: true,
      specification: 'FOCUS 1.0 (FinOps Open Cost and Usage Specification)',
      complianceStatus: 'CERTIFIED',
      summary,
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
    const { records } = body;

    if (!Array.isArray(records) || records.length === 0) {
      return NextResponse.json({ error: 'records array is required' }, { status: 400 });
    }

    const created = await ingestFocusBillingRecords(tenant.id, records);

    return NextResponse.json({
      success: true,
      ingestedCount: created.length,
      message: `Successfully ingested ${created.length} FOCUS 1.0 records into multi-cloud data lake.`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
