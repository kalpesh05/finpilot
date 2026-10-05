import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import {
  getAllTerraformBlueprints,
  getTerraformBlueprintById,
  BlueprintParams,
} from '@/lib/iac/terraform-exporter';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const blueprintId = searchParams.get('id');

    const tenant = await getOrCreateDefaultTenant();
    const awsAuth = await getTenantAwsAuth(tenant.id).catch(() => null);

    const defaultParams: BlueprintParams = {
      awsRegion: awsAuth?.region || 'ap-southeast-1',
      awsAccountId: awsAuth?.accountId || '683398733618',
      projectName: searchParams.get('project') || 'finpilot-app',
      environment: searchParams.get('env') || 'production',
      dbClusterIdentifier: searchParams.get('dbCluster') || 'stage9stackby-provisioned-cluster',
      targetTier: (searchParams.get('tier') as any) || 'AUDIT_ONLY',
    };

    if (blueprintId) {
      const blueprint = getTerraformBlueprintById(blueprintId, defaultParams);
      if (!blueprint) {
        return NextResponse.json({ success: false, error: 'Blueprint not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, blueprint });
    }

    const blueprints = getAllTerraformBlueprints(defaultParams);
    return NextResponse.json({ success: true, blueprints });
  } catch (error: any) {
    console.error('Error in GET /api/iac/export:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { blueprintId, params } = body;

    const tenant = await getOrCreateDefaultTenant();
    const awsAuth = await getTenantAwsAuth(tenant.id).catch(() => null);

    const mergedParams: BlueprintParams = {
      awsRegion: params?.awsRegion || awsAuth?.region || 'ap-southeast-1',
      awsAccountId: params?.awsAccountId || awsAuth?.accountId || '683398733618',
      projectName: params?.projectName || 'finpilot-app',
      environment: params?.environment || 'production',
      dbClusterIdentifier: params?.dbClusterIdentifier || 'stage9stackby-provisioned-cluster',
      targetTier: params?.targetTier || 'AUDIT_ONLY',
      cronStartHourUtc: params?.cronStartHourUtc,
      cronStopHourUtc: params?.cronStopHourUtc,
    };

    const blueprint = getTerraformBlueprintById(blueprintId || 'greenfield-saas', mergedParams);
    if (!blueprint) {
      return NextResponse.json({ success: false, error: 'Blueprint not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, blueprint });
  } catch (error: any) {
    console.error('Error in POST /api/iac/export:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
