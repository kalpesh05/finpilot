import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { 
  getFleetCompatibilitySummary, 
  inspectEc2Workload, 
  inspectEcrContainerManifest 
} from '@/lib/compatibility/runtime-inspector';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    if (!tenant?.id) {
      return NextResponse.json({ error: 'Tenant unauthorized' }, { status: 401 });
    }

    const summary = await getFleetCompatibilitySummary(tenant.id);

    const response = NextResponse.json({
      success: true,
      ...summary,
    });

    return withDataSourceMeta(response, {
      id: 'api-compatibility-summary',
      name: 'ARM64 & Graviton Runtime Compatibility Scanner',
      dataType: 'REAL',
      environment: 'DEVELOPMENT',
      source: 'AWS SSM RunCommand & Amazon ECR Image Manifests',
      delivery: 'LIVE',
      endpoint: '/api/compatibility',
      details: {
        totalWorkloadsScanned: summary.totalWorkloadsScanned,
        certifiedArm64ReadyCount: summary.certifiedArm64ReadyCount,
        requiresBuildCount: summary.requiresBuildCount,
        incompatibleCount: summary.incompatibleCount,
        overallFleetReadinessPct: summary.overallFleetReadinessPct,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    if (!tenant?.id) {
      return NextResponse.json({ error: 'Tenant unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { workloadType } = body;

    if (workloadType === 'ec2_instance') {
      const inspection = inspectEc2Workload({
        resourceId: body.resourceId || 'i-custom-probe',
        resourceName: body.resourceName || 'custom-ec2-workload',
        instanceType: body.instanceType || 'm5.large',
        targetGravitonType: body.targetGravitonType || 'm7g.large',
        osDistribution: body.osDistribution || 'Ubuntu 22.04 LTS',
        primaryRuntime: body.primaryRuntime || 'nodejs',
        runtimeVersion: body.runtimeVersion,
        installedPackages: body.installedPackages || [],
        hasCustomX86ElfBinary: Boolean(body.hasCustomX86ElfBinary),
        monthlySavingsUsd: body.monthlySavingsUsd || 30.0,
      });
      return NextResponse.json({ success: true, inspection });
    }

    if (workloadType === 'ecs_service' || workloadType === 'ecr_image') {
      const inspection = inspectEcrContainerManifest({
        serviceId: body.serviceId || 'custom-ecs-service',
        serviceName: body.serviceName || 'custom-container-workload',
        imageUri: body.imageUri || '123456789012.dkr.ecr.us-east-1.amazonaws.com/app:latest',
        manifestJson: body.manifestJson || {
          schemaVersion: 2,
          manifests: [{ platform: { architecture: 'amd64', os: 'linux' } }],
        },
        monthlySavingsUsd: body.monthlySavingsUsd || 25.0,
      });
      return NextResponse.json({ success: true, inspection });
    }

    return NextResponse.json({ error: `Unsupported workloadType: ${workloadType}` }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
