import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOptionalSession } from '@/lib/auth';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { buildArchitectureTopology, TopologyResourceContext } from '@/lib/aws/topology-engine';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import {
  fetchLiveEc2Fleet,
  fetchLiveS3Buckets,
  fetchLiveLambdaFunctions,
  fetchLiveEcsServices,
} from '@/lib/aws/live-discovery';
import { fetchLiveRdsInstances, fetchLiveAuroraClusters } from '@/lib/aws/rds-client';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getOptionalSession();
    const tenant = (await getOrCreateDefaultTenant()) || { id: 'preview-tenant-id', name: 'Cloud Preview' };
    const tenantId = session?.tenantId || tenant?.id;

    const awsAuth = tenantId ? await getTenantAwsAuth(tenantId).catch(() => null) : null;
    let customContext: TopologyResourceContext | undefined = undefined;
    let isLiveAws = false;

    if (awsAuth && !awsAuth.isDemoMode && awsAuth.creds) {
      try {
        const [liveEc2, liveRds, liveClusters, liveS3, liveLambda, liveEcs] = await Promise.all([
          fetchLiveEc2Fleet(awsAuth.creds, awsAuth.region).catch(() => []),
          fetchLiveRdsInstances(awsAuth.creds, awsAuth.region).catch(() => []),
          fetchLiveAuroraClusters(awsAuth.creds, awsAuth.region).catch(() => []),
          fetchLiveS3Buckets(awsAuth.creds, awsAuth.region, awsAuth.accountId).catch(() => []),
          fetchLiveLambdaFunctions(awsAuth.creds, awsAuth.region).catch(() => []),
          fetchLiveEcsServices(awsAuth.creds, awsAuth.region).catch(() => []),
        ]);

        const ec2FleetMapped = liveEc2.map((i: any) => ({
          id: i.instanceId,
          name: i.name,
          type: i.instanceType,
          state: i.state || 'running',
          monthlyCost: i.monthlyCostUsd || i.monthlyCostEstimateUsd || 70,
          cpuAvg: i.cpuUtilizationAvg ?? i.workload?.cpuAvgPercent,
          architecture: i.currentArch || i.architecture || 'x86_64',
        }));

        const rdsInstancesMapped = liveRds.map((r) => ({
          id: r.dbInstanceIdentifier,
          clusterId: r.dbClusterIdentifier,
          engine: r.engine,
          instanceClass: r.instanceClass,
          storageType: r.storageType,
          allocatedStorageGb: r.allocatedStorageGb,
          recommendedInstanceClass: r.recommendedInstanceClass,
          monthlySavingsUsd: r.monthlySavingsUsd,
          primaryOptimizationAction: r.primaryOptimizationAction,
          remediationReason: r.remediationReason,
          cliSnippet: r.cliSnippet,
          monthlyCost: r.currentMonthlySpendUsd,
        }));

        const auroraClustersMapped = liveClusters.map((c) => ({
          id: c.clusterIdentifier,
          engine: c.engine,
          engineVersion: c.engineVersion,
          status: c.status,
          endpoint: c.endpoint,
          members: c.members,
        }));

        const s3BucketsMapped = liveS3.map((b) => ({
          name: b.bucketName,
          region: b.region,
          currentMonthlySpendUsd: b.currentMonthlySpendUsd,
          objectCount: b.totalObjectsCount,
        }));

        const lambdaFunctionsMapped = liveLambda.map((l) => ({
          name: l.functionName,
          runtime: l.runtime,
          monthlyCostUsd: l.monthlyCostUsd,
        }));

        const ecsServicesMapped = liveEcs.map((e) => ({
          serviceName: e.serviceName,
          clusterName: e.clusterName,
          taskCount: e.runningCount,
          launchType: e.launchType,
        }));

        customContext = {
          region: awsAuth.region || 'us-east-1',
          isLiveAws: true,
          ec2FleetCount: liveEc2.length,
          ec2Fleet: ec2FleetMapped,
          rdsInstances: rdsInstancesMapped,
          auroraClusters: auroraClustersMapped,
          s3Buckets: s3BucketsMapped,
          lambdaFunctions: lambdaFunctionsMapped,
          ecsServices: ecsServicesMapped,
        };
        isLiveAws = true;
      } catch (err: any) {
        console.error('Topology live AWS context error:', err?.message || err);
      }
    } else {
      // Default / Demo context with standard us-east-1 region
      customContext = {
        region: awsAuth?.region || 'us-east-1',
        isLiveAws: false,
      };
    }

    // Query cost snapshots to compute actual service costs if available
    const serviceCostMap: Record<string, number> = {};

    if (tenantId) {
      const records = await db.costDailySnapshot
        .findMany({
          where: { tenantId },
          select: {
            serviceName: true,
            amountUsd: true,
          },
        })
        .catch(() => []);

      records.forEach((r) => {
        let key = 'Other';
        const name = r.serviceName.toLowerCase();
        if (name.includes('ec2') || name.includes('elastic compute')) key = 'EC2';
        else if (name.includes('rds') || name.includes('relational database')) key = 'RDS';
        else if (name.includes('s3') || name.includes('simple storage')) key = 'S3';
        else if (name.includes('cloudfront')) key = 'CloudFront';
        else if (name.includes('route 53') || name.includes('route53')) key = 'Route 53';
        else if (name.includes('vpc') || name.includes('nat gateway')) key = 'VPC';
        else if (name.includes('lambda')) key = 'Lambda';
        else if (name.includes('ebs')) key = 'EBS';

        serviceCostMap[key] = (serviceCostMap[key] || 0) + r.amountUsd;
      });

      // Round values
      Object.keys(serviceCostMap).forEach((k) => {
        serviceCostMap[k] = Math.round(serviceCostMap[k] * 100) / 100;
      });
    }

    const topology = buildArchitectureTopology(serviceCostMap, customContext);

    const response = NextResponse.json({
      success: true,
      isLiveAws,
      awsAccountId: awsAuth?.accountId || null,
      accountName: awsAuth?.accountName || null,
      region: customContext?.region || 'us-east-1',
      topology,
    });

    return withDataSourceMeta(response, {
      id: 'api-topology',
      name: 'Architecture Topology & Flow Map',
      dataType: isLiveAws ? 'REAL' : 'MOCK',
      environment: isLiveAws ? 'PRODUCTION' : 'LOCAL',
      source: isLiveAws ? 'AWS Live Discovery (EC2, RDS, S3, Lambda)' : 'Coherent Architecture Model',
      delivery: 'LIVE',
      endpoint: '/api/topology',
      details: {
        nodesCount: topology.nodes.length,
        awsAccountId: awsAuth?.accountId || 'none',
      },
    });
  } catch (error: any) {
    console.error('Topology API error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
