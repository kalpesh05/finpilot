import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import {
  calculateWorkloadTco,
  getDefaultMigrationTcoSummary,
} from '@/lib/migration/tco-calculator';
import { WorkloadProfile } from '@/lib/migration/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const summary = getDefaultMigrationTcoSummary(tenant.id);

    return NextResponse.json({
      success: true,
      ...summary,
    });
  } catch (error: any) {
    console.error('Error in GET /api/migration:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      instanceCount = 12,
      instanceMappingId = 'general-standard',
      blockStorageTb = 4,
      objectStorageTb = 12,
      internetEgressTbMonth = 6,
      commitmentPeriod = '1_year',
    } = body;

    const workload: WorkloadProfile = {
      instanceCount: Number(instanceCount) || 1,
      instanceMappingId: String(instanceMappingId),
      blockStorageTb: Number(blockStorageTb) || 0,
      objectStorageTb: Number(objectStorageTb) || 0,
      internetEgressTbMonth: Number(internetEgressTbMonth) || 0,
      commitmentPeriod: commitmentPeriod as any,
    };

    const calculation = calculateWorkloadTco(workload);

    return NextResponse.json({
      success: true,
      workload,
      ...calculation,
    });
  } catch (error: any) {
    console.error('Error in POST /api/migration:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
