import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { assumeCustomerRole } from '@/lib/aws/sts-client';
import { fetchCostAndUsageByService, fetchCurrentMonthForecast } from '@/lib/aws/cost-explorer';
import { fetchComputeOptimizerRecommendations } from '@/lib/aws/compute-optimizer';
import { seedDemoDataset } from '@/lib/aws/mock-provider';

export async function POST() {
  try {
    const tenant = await getOrCreateDefaultTenant();

    const connection = await db.awsConnection.findFirst({
      where: { tenantId: tenant.id, isDefault: true },
    }) || await db.awsConnection.findFirst({
      where: { tenantId: tenant.id },
    });

    if (!connection) {
      return NextResponse.json({ error: 'No connection found' }, { status: 404 });
    }

    if (connection.isDemoMode) {
      await seedDemoDataset(tenant.id);
      return NextResponse.json({ success: true, message: 'Demo dataset refreshed' });
    }

    if (connection.connectionStatus !== 'active') {
      return NextResponse.json({ error: 'Connection is not active' }, { status: 400 });
    }

    // Assume role & re-sync
    const assumedCreds = await assumeCustomerRole(
      tenant.id,
      connection.roleArn,
      connection.externalIdEncrypted
    );

    const costSnapshots = await fetchCostAndUsageByService(tenant.id, assumedCreds, 30);
    for (const snap of costSnapshots) {
      await db.costDailySnapshot.upsert({
        where: {
          tenantId_usageDate_serviceName: {
            tenantId: tenant.id,
            usageDate: snap.usageDate,
            serviceName: snap.serviceName,
          },
        },
        create: {
          tenantId: tenant.id,
          usageDate: snap.usageDate,
          serviceName: snap.serviceName,
          amountUsd: snap.amountUsd,
          unblendedCost: snap.amountUsd,
        },
        update: {
          amountUsd: snap.amountUsd,
        },
      });
    }

    await db.awsConnection.update({
      where: { id: connection.id },
      data: { lastSyncAt: new Date() },
    });

    return NextResponse.json({ success: true, message: 'Metrics refreshed successfully' });
  } catch (error: any) {
    console.error('Error in /api/sync:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
