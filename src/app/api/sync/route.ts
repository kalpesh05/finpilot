import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { assumeCustomerRole } from '@/lib/aws/sts-client';
import { validateDirectCredentials, wrapDirectCredentials } from '@/lib/aws/direct-client';
import { decryptString } from '@/lib/crypto';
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

    // Resolve credentials (IAM User vs Cross-Account IAM Role)
    let activeCreds: any;

    if (connection.roleArn.includes(':user/')) {
      let parsedCreds: any = null;
      try {
        const decrypted = decryptString(connection.externalIdEncrypted);
        parsedCreds = JSON.parse(decrypted);
      } catch {}

      if (parsedCreds && parsedCreds.accessKeyId && parsedCreds.secretAccessKey) {
        activeCreds = wrapDirectCredentials({
          accessKeyId: parsedCreds.accessKeyId,
          secretAccessKey: parsedCreds.secretAccessKey,
          region: parsedCreds.region || 'us-east-1',
        });
      } else {
        return NextResponse.json(
          {
            success: false,
            requiresReauth: true,
            error: 'Direct IAM User connection requires temporary access keys to re-sync. Please re-enter your access keys via Connect AWS or configure an IAM Cross-Account Role.',
          },
          { status: 401 }
        );
      }
    } else {
      activeCreds = await assumeCustomerRole(
        tenant.id,
        connection.roleArn,
        connection.externalIdEncrypted
      );
    }

    const costSnapshots = await fetchCostAndUsageByService(tenant.id, activeCreds, 30);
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
