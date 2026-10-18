import { NextResponse } from 'next/server';
import {
  extractLiveInstanceConfig,
  executeLiveGp3Modernization,
  orchestrateGravitonBlueGreenCutover,
} from '@/lib/ec2-modernizer/config-cloner';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const instanceId = searchParams.get('instanceId') || 'i-0a8b9c1d2e3f4001';

    const tenant = await getOrCreateDefaultTenant();
    const auth = tenant?.id ? await getTenantAwsAuth(tenant.id) : null;
    const isLive = Boolean(auth && !auth.isDemoMode);
    const creds = auth?.creds;

    const config = await extractLiveInstanceConfig(instanceId, auth?.region || 'us-east-1', creds);

    const response = NextResponse.json({
      success: true,
      config,
    });

    return withDataSourceMeta(response, {
      id: 'api-ec2-modernize',
      name: 'EC2 Configuration Cloner & Modernizer',
      dataType: isLive ? 'REAL' : 'GENERATED',
      environment: 'DEVELOPMENT',
      source: isLive ? 'AWS EC2 DescribeInstances & DescribeVolumes' : 'FinPilot EC2 Modernizer Engine',
      delivery: 'LIVE',
      endpoint: '/api/ec2/modernize',
      details: {
        instanceId,
        sourceType: config.sourceInstanceType,
        targetType: config.targetInstanceType,
        volumesCount: config.volumes.length,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, instanceId, volumeId, targetType, dryRun } = body;

    const tenant = await getOrCreateDefaultTenant();
    const auth = tenant?.id ? await getTenantAwsAuth(tenant.id) : null;
    const creds = auth?.creds;

    if (action === 'gp3_live_modernize' && volumeId) {
      const result = await executeLiveGp3Modernization(volumeId, true, auth?.region || 'us-east-1', creds);
      return NextResponse.json(result);
    }

    if (action === 'blue_green_graviton_clone' && instanceId) {
      const result = await orchestrateGravitonBlueGreenCutover({
        instanceId,
        targetType,
        dryRun: dryRun ?? false,
        tenantId: tenant?.id || 'demo-tenant',
        region: auth?.region || 'us-east-1',
        creds,
      });
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: 'Invalid modernization action or missing parameters' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
