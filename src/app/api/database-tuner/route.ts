import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { runDatabaseTunerSimulation } from '@/lib/database-tuner/tuner-engine';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { fetchLiveRdsInstances, fetchLiveDynamoTables } from '@/lib/aws/rds-client';
import { RdsInstanceInsight, DynamoDbTableInsight } from '@/lib/database-tuner/types';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    if (!tenant) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const url = new URL(req.url);

    const convertIoToGp3 = url.searchParams.has('convertIoToGp3')
      ? url.searchParams.get('convertIoToGp3') === 'true'
      : undefined;
    const disableDevMultiAz = url.searchParams.has('disableDevMultiAz')
      ? url.searchParams.get('disableDevMultiAz') === 'true'
      : undefined;
    const gravitonAdoptionPct = url.searchParams.has('gravitonPct')
      ? parseInt(url.searchParams.get('gravitonPct')!)
      : undefined;
    const optimizeDynamoMode = url.searchParams.has('optimizeDynamoMode')
      ? url.searchParams.get('optimizeDynamoMode') === 'true'
      : undefined;
    const pruneUnusedGsi = url.searchParams.has('pruneUnusedGsi')
      ? url.searchParams.get('pruneUnusedGsi') === 'true'
      : undefined;

    // Discover live databases from the connected AWS account
    const awsAuth = await getTenantAwsAuth(tenant.id);
    let rdsInstances: RdsInstanceInsight[] = [];
    let dynamoTables: DynamoDbTableInsight[] = [];
    let isLiveAws = false;

    if (awsAuth) {
      try {
        const [liveRds, liveDynamo] = await Promise.all([
          fetchLiveRdsInstances(awsAuth.creds, awsAuth.region),
          fetchLiveDynamoTables(awsAuth.creds, awsAuth.region),
        ]);
        rdsInstances = liveRds;
        dynamoTables = liveDynamo;
        isLiveAws = true;
      } catch (err: any) {
        console.error('Error querying AWS for RDS/DynamoDB instances:', err?.message || err);
      }
    }

    const summary = runDatabaseTunerSimulation(
      {
        convertIoToGp3,
        disableDevMultiAz,
        gravitonAdoptionPct,
        optimizeDynamoMode,
        pruneUnusedGsi,
      },
      rdsInstances,
      dynamoTables
    );

    const response = NextResponse.json({
      success: true,
      tenantId: tenant.id,
      isLiveAws,
      hasAwsConnection: Boolean(awsAuth),
      awsAccountId: awsAuth?.accountNumber,
      awsAccountName: awsAuth?.accountName,
      ...summary,
    });

    return withDataSourceMeta(response, {
      id: 'api-database-tuner',
      name: 'RDS & DynamoDB Modernization Tuner',
      dataType: isLiveAws ? 'REAL' : 'REAL',
      environment: isLiveAws ? 'DEVELOPMENT' : 'LOCAL',
      source: isLiveAws ? 'Live AWS RDS & DynamoDB APIs' : 'Live AWS Account (No instances found)',
      delivery: isLiveAws ? 'LIVE' : 'DB_SNAPSHOT',
      endpoint: '/api/database-tuner',
      details: {
        totalRdsInstances: rdsInstances.length,
        totalDynamoTables: dynamoTables.length,
        isLiveAws,
      },
    });
  } catch (error: any) {
    console.error('Error in GET /api/database-tuner:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
