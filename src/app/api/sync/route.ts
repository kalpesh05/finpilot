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

    const primaryRegion = connection.primaryRegion || 'us-east-1';
    const [costSnapshots, forecastData, coResult] = await Promise.all([
      fetchCostAndUsageByService(tenant.id, activeCreds, 60),
      fetchCurrentMonthForecast(tenant.id, activeCreds).catch(() => null),
      fetchComputeOptimizerRecommendations(tenant.id, activeCreds, primaryRegion).catch(() => ({
        isOptedIn: false,
        recommendations: [],
      })),
    ]);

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
          awsAccountId: connection.awsAccountId,
          usageDate: snap.usageDate,
          serviceName: snap.serviceName,
          amountUsd: snap.amountUsd,
          unblendedCost: snap.unblendedCost ?? snap.amountUsd,
        },
        update: {
          amountUsd: snap.amountUsd,
          unblendedCost: snap.unblendedCost ?? snap.amountUsd,
        },
      });
    }

    // Refresh CostForecast
    if (forecastData && forecastData.meanValue > 0) {
      const forecastMonth = new Date().toISOString().slice(0, 7);
      const existingForecast = await db.costForecast.findFirst({
        where: { tenantId: tenant.id, forecastMonth },
      });
      if (existingForecast) {
        await db.costForecast.update({
          where: { id: existingForecast.id },
          data: {
            meanValue: forecastData.meanValue,
            predictionIntervalLower: forecastData.lower,
            predictionIntervalUpper: forecastData.upper,
            updatedAt: new Date(),
          },
        });
      } else {
        await db.costForecast.create({
          data: {
            tenantId: tenant.id,
            awsAccountId: connection.awsAccountId,
            forecastMonth,
            meanValue: forecastData.meanValue,
            predictionIntervalLower: forecastData.lower,
            predictionIntervalUpper: forecastData.upper,
          },
        });
      }
    }

    // Refresh ComputeRecommendation
    if (coResult.recommendations.length > 0) {
      for (const rec of coResult.recommendations) {
        const existingRec = await db.computeRecommendation.findFirst({
          where: { tenantId: tenant.id, resourceId: rec.resourceId },
        });
        if (existingRec) {
          await db.computeRecommendation.update({
            where: { id: existingRec.id },
            data: {
              currentSpec: JSON.stringify(rec.currentSpec),
              recommendedSpec: JSON.stringify(rec.recommendedSpec),
              estimatedMonthlySavingsUsd: rec.estimatedMonthlySavingsUsd,
              findingReason: rec.findingReason,
              cliPlaybook: rec.cliPlaybook,
              terraformPlaybook: rec.terraformPlaybook,
              consolePlaybook: rec.consolePlaybook,
              syncedAt: new Date(),
            },
          });
        } else {
          await db.computeRecommendation.create({
            data: {
              tenantId: tenant.id,
              awsAccountId: connection.awsAccountId,
              resourceType: rec.resourceType,
              resourceArn: rec.resourceArn,
              resourceId: rec.resourceId,
              category: rec.category,
              riskLevel: rec.riskLevel,
              currentSpec: JSON.stringify(rec.currentSpec),
              recommendedSpec: JSON.stringify(rec.recommendedSpec),
              estimatedMonthlySavingsUsd: rec.estimatedMonthlySavingsUsd,
              findingReason: rec.findingReason,
              cliPlaybook: rec.cliPlaybook,
              terraformPlaybook: rec.terraformPlaybook,
              consolePlaybook: rec.consolePlaybook,
              isActive: true,
            },
          });
        }
      }
    }

    // Refresh BudgetCache with latest actual & forecasted spend
    const currentMonthPrefix = new Date().toISOString().slice(0, 7);
    const mtdSpend = costSnapshots
      .filter((s) => s.usageDate.startsWith(currentMonthPrefix))
      .reduce((sum, s) => sum + s.amountUsd, 0);
    const existingBudgets = await db.budgetCache.findMany({
      where: { tenantId: tenant.id },
    });
    for (const b of existingBudgets) {
      const forecasted = forecastData?.meanValue || b.forecastedSpend || mtdSpend;
      const pct = b.budgetLimit > 0 ? (mtdSpend / b.budgetLimit) * 100 : 0;
      await db.budgetCache.update({
        where: { id: b.id },
        data: {
          actualSpend: Math.round(mtdSpend * 100) / 100,
          forecastedSpend: Math.round(forecasted * 100) / 100,
          status: pct >= b.thresholdPercent ? 'ALARM' : 'OK',
          lastCheckedAt: new Date(),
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
