import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { assumeCustomerRole } from '@/lib/aws/sts-client';
import { fetchCostAndUsageByService, fetchCurrentMonthForecast } from '@/lib/aws/cost-explorer';
import { fetchComputeOptimizerRecommendations } from '@/lib/aws/compute-optimizer';
import { fetchBudgets } from '@/lib/aws/budgets-client';
import { detectSupportTier } from '@/lib/aws/support-probe';
import { generateDevOpsInsights } from '@/lib/aws/devops-engine';

export async function POST(req: Request) {
  try {
    const { roleArn, accountName, region } = await req.json();

    if (!roleArn || typeof roleArn !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Role ARN is required' },
        { status: 400 }
      );
    }

    const tenant = await getOrCreateDefaultTenant();

    const connection = await db.awsConnection.findFirst({
      where: { tenantId: tenant.id, isDefault: true },
    }) || await db.awsConnection.findFirst({
      where: { tenantId: tenant.id },
    });

    if (!connection) {
      return NextResponse.json(
        { success: false, error: 'Connection not initialized. Please refresh the onboarding wizard.' },
        { status: 400 }
      );
    }

    // Extract AWS Account ID from Role ARN: arn:aws:iam::<12-digit-account-id>:role/...
    const arnParts = roleArn.split(':');
    const targetAccountId = arnParts[4] || '';

    // 1. Test STS AssumeRole
    let assumedCreds;
    try {
      assumedCreds = await assumeCustomerRole(
        tenant.id,
        roleArn,
        connection.externalIdEncrypted
      );
    } catch (stsError: any) {
      // Update status to failed
      await db.awsConnection.update({
        where: { id: connection.id },
        data: {
          connectionStatus: 'failed',
          errorMessage: stsError.message,
          roleArn,
          awsAccountId: targetAccountId,
        },
      });

      return NextResponse.json(
        { success: false, error: stsError.message },
        { status: 400 }
      );
    }

    // 2. Detect Support Tier
    const supportTier = await detectSupportTier(tenant.id, assumedCreds);

    // 3. Ingest Cost Explorer Daily Spend & Forecast
    let costSnapshots: any[] = [];
    try {
      costSnapshots = await fetchCostAndUsageByService(tenant.id, assumedCreds, 30);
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
            unblendedCost: (snap as any).unblendedCost ?? snap.amountUsd,
          },
          update: {
            amountUsd: snap.amountUsd,
            unblendedCost: (snap as any).unblendedCost ?? snap.amountUsd,
          },
        });
      }

      const forecast = await fetchCurrentMonthForecast(tenant.id, assumedCreds);
      if (forecast) {
        const now = new Date();
        const monthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        await db.costForecast.upsert({
          where: { id: `${tenant.id}-${monthStr}` },
          create: {
            id: `${tenant.id}-${monthStr}`,
            tenantId: tenant.id,
            forecastMonth: monthStr,
            meanValue: forecast.meanValue,
            predictionIntervalLower: forecast.lower,
            predictionIntervalUpper: forecast.upper,
          },
          update: {
            meanValue: forecast.meanValue,
            predictionIntervalLower: forecast.lower,
            predictionIntervalUpper: forecast.upper,
          },
        });
      }
    } catch (ceErr) {
      console.warn('Non-blocking Cost Explorer fetch issue:', ceErr);
    }

    // 4. Ingest Compute Optimizer
    try {
      const coRes = await fetchComputeOptimizerRecommendations(tenant.id, assumedCreds);
      for (const rec of coRes.recommendations) {
        await db.computeRecommendation.create({
          data: {
            tenantId: tenant.id,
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

      if (!coRes.isOptedIn) {
        await db.computeRecommendation.create({
          data: {
            tenantId: tenant.id,
            awsAccountId: targetAccountId,
            resourceType: 'COMPUTE_OPTIMIZER',
            resourceArn: `arn:aws:compute-optimizer:${targetAccountId}:opt-in`,
            resourceId: 'opt-in-required',
            category: 'quick_win',
            riskLevel: 'none',
            currentSpec: JSON.stringify({ status: 'Not Opted In' }),
            recommendedSpec: JSON.stringify({ action: 'Enable AWS Compute Optimizer' }),
            estimatedMonthlySavingsUsd: 0,
            findingReason: 'AWS Compute Optimizer is not yet opted into on this AWS account. Enabling it is 100% free from AWS and unlocks automated EC2, EBS, and Lambda rightsizing recommendations.',
            consolePlaybook: '1. Open AWS Management Console.\n2. Navigate to "AWS Compute Optimizer".\n3. Click "Opt In" (AWS provides this at zero charge).',
            isActive: true,
          },
        });
      }
    } catch (coErr) {
      console.warn('Non-blocking Compute Optimizer fetch issue:', coErr);
    }

    // 5. Ingest Budgets
    try {
      if (targetAccountId) {
        const budgets = await fetchBudgets(tenant.id, targetAccountId, assumedCreds);
        for (const b of budgets) {
          await db.budgetCache.create({
            data: {
              tenantId: tenant.id,
              budgetName: b.budgetName,
              budgetLimit: b.budgetLimit,
              actualSpend: b.actualSpend,
              forecastedSpend: b.forecastedSpend,
              thresholdPercent: b.thresholdPercent,
              status: b.status,
            },
          });
        }
      }
    } catch (bErr) {
      console.warn('Non-blocking Budgets fetch issue:', bErr);
    }

    // 6. Update Connection Status to Active and mark as single default
    await db.awsConnection.updateMany({
      where: { tenantId: tenant.id },
      data: { isDefault: false },
    });

    const finalAccountName = accountName?.trim() || connection.accountName || (targetAccountId ? `AWS Account (${targetAccountId.slice(-4)})` : 'Primary AWS Account');

    await db.awsConnection.update({
      where: { id: connection.id },
      data: {
        accountName: finalAccountName,
        roleArn,
        primaryRegion: region || connection.primaryRegion || 'ap-southeast-1',
        awsAccountId: targetAccountId,
        connectionStatus: 'active',
        supportTier,
        isDemoMode: false,
        isDefault: true,
        lastVerifiedAt: new Date(),
        lastSyncAt: new Date(),
        errorMessage: null,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'AWS Account successfully connected and initial analysis completed.',
      supportTier,
    });
  } catch (error: any) {
    console.error('Error in /api/verify:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Verification process failed.' },
      { status: 500 }
    );
  }
}
