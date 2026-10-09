import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentSession } from '@/lib/auth';
import { buildArchitectureTopology } from '@/lib/aws/topology-engine';

import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { fetchLiveEc2Fleet, fetchLiveS3Buckets, fetchLiveLambdaFunctions } from '@/lib/aws/live-discovery';
import { fetchLiveRdsInstances, fetchLiveAuroraClusters } from '@/lib/aws/rds-client';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized: Session required' }, { status: 401 });
    }

    const awsAuth = await getTenantAwsAuth(session.tenantId);
    let customContext: any = undefined;
    let isLiveAws = false;

    if (awsAuth) {
      try {
        const [liveEc2, liveRds, liveClusters, liveS3, liveLambda] = await Promise.all([
          fetchLiveEc2Fleet(awsAuth.creds, awsAuth.region).catch(() => []),
          fetchLiveRdsInstances(awsAuth.creds, awsAuth.region).catch(() => []),
          fetchLiveAuroraClusters(awsAuth.creds, awsAuth.region).catch(() => []),
          fetchLiveS3Buckets(awsAuth.creds, awsAuth.region, awsAuth.accountId).catch(() => []),
          fetchLiveLambdaFunctions(awsAuth.creds, awsAuth.region).catch(() => []),
        ]);

        const prodCluster = liveClusters.find(c => c.environment === 'production' || c.clusterIdentifier.toLowerCase().includes('prod')) || liveClusters[0];
        const prodRds = liveRds.find(i => i.environment === 'production' || i.dbInstanceIdentifier.toLowerCase().includes('prod')) || liveRds[0];
        const prodEc2 = liveEc2.find(i => i.environment === 'production' || i.name.toLowerCase().includes('prod')) || liveEc2[0];

        customContext = {
          region: awsAuth.region,
          ec2FleetCount: liveEc2.length,
          ec2Instance: prodEc2 ? { id: prodEc2.instanceId, name: prodEc2.name, type: prodEc2.instanceType } : undefined,
          rdsCluster: prodCluster ? {
            id: prodCluster.clusterIdentifier,
            engine: prodCluster.engine,
            engineVersion: prodCluster.engineVersion,
            status: prodCluster.status,
            endpoint: prodCluster.endpoint,
            members: prodCluster.members,
          } : undefined,
          rdsInstance: prodRds ? {
            id: prodRds.dbInstanceIdentifier,
            clusterId: prodRds.dbClusterIdentifier,
            engine: prodRds.engine,
            instanceClass: prodRds.instanceClass,
            storageType: prodRds.storageType,
            allocatedStorageGb: prodRds.allocatedStorageGb,
            recommendedInstanceClass: prodRds.recommendedInstanceClass,
            monthlySavingsUsd: prodRds.monthlySavingsUsd,
            primaryOptimizationAction: prodRds.primaryOptimizationAction,
            remediationReason: prodRds.remediationReason,
            cliSnippet: prodRds.cliSnippet,
          } : undefined,
          s3Bucket: liveS3[0] ? { name: liveS3[0].bucketName, region: liveS3[0].region } : undefined,
          lambdaFunction: liveLambda[0] ? { name: liveLambda[0].functionName, runtime: liveLambda[0].runtime } : undefined,
          isLiveAws: true,
        };
        isLiveAws = true;
      } catch (err: any) {
        console.error('Topology live AWS context error:', err?.message || err);
      }
    }

    // Query cost snapshots to compute actual service costs
    const records = await db.costDailySnapshot.findMany({
      where: { tenantId: session.tenantId },
      select: {
        serviceName: true,
        amountUsd: true,
      },
    });

    const serviceCostMap: Record<string, number> = {};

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

    const topology = buildArchitectureTopology(serviceCostMap, customContext);

    const response = NextResponse.json({
      success: true,
      isLiveAws,
      awsAccountId: awsAuth?.accountId || null,
      accountName: awsAuth?.accountName || null,
      topology,
    });

    return withDataSourceMeta(response, {
      id: 'api-topology',
      name: 'Architecture Topology & Flow Map',
      dataType: isLiveAws ? 'REAL' : 'MOCK',
      environment: isLiveAws ? 'PRODUCTION' : 'LOCAL',
      source: isLiveAws ? 'AWS Live Discovery (EC2, RDS, S3, Lambda)' : 'Static Architecture Model',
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
