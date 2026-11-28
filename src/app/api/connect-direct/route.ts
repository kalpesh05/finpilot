import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { validateDirectCredentials, wrapDirectCredentials } from '@/lib/aws/direct-client';
import { fetchCostAndUsageByService, fetchCurrentMonthForecast } from '@/lib/aws/cost-explorer';
import { fetchComputeOptimizerRecommendations } from '@/lib/aws/compute-optimizer';
import { fetchBudgets } from '@/lib/aws/budgets-client';
import { detectSupportTier } from '@/lib/aws/support-probe';
import { EC2Client, DescribeVolumesCommand } from '@aws-sdk/client-ec2';
import { generateDevOpsInsights } from '@/lib/aws/devops-engine';
import { encryptString, hashExternalId } from '@/lib/crypto';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const { accessKeyId, secretAccessKey, region, accountName, endpointUrl } = await req.json();

    if (!accessKeyId || !secretAccessKey) {
      return NextResponse.json(
        { success: false, error: 'Access Key ID and Secret Access Key are required.' },
        { status: 400 }
      );
    }

    const tenant = await getOrCreateDefaultTenant();
    const awsRegion = region?.trim() || 'ap-southeast-1';
    const effectiveEndpointUrl = endpointUrl?.trim() || undefined;

    // 1. Validate Credentials via STS GetCallerIdentity
    let identity;
    try {
      identity = await validateDirectCredentials({
        accessKeyId: accessKeyId.trim(),
        secretAccessKey: secretAccessKey.trim(),
        region: awsRegion,
        endpointUrl: effectiveEndpointUrl,
      });
    } catch (err: any) {
      return NextResponse.json(
        {
          success: false,
          error: `AWS Authentication Failed: ${err.message || 'Invalid Access Key or Secret Key.'}`,
        },
        { status: 401 }
      );
    }

    const wrappedCreds = wrapDirectCredentials({
      accessKeyId,
      secretAccessKey,
      region: awsRegion,
      endpointUrl: effectiveEndpointUrl,
    });

    // 2. Detect Support Tier
    const supportTier = await detectSupportTier(tenant.id, wrappedCreds);

    // 3. Clear old demo data
    await db.costDailySnapshot.deleteMany({ where: { tenantId: tenant.id } });
    await db.costForecast.deleteMany({ where: { tenantId: tenant.id } });
    await db.computeRecommendation.deleteMany({ where: { tenantId: tenant.id } });
    await db.budgetCache.deleteMany({ where: { tenantId: tenant.id } });

    // 4. Ingest Cost Explorer
    let costCount = 0;
    try {
      const costSnapshots = await fetchCostAndUsageByService(tenant.id, wrappedCreds, 30);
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
      costCount = costSnapshots.length;

      const forecast = await fetchCurrentMonthForecast(tenant.id, wrappedCreds);
      if (forecast) {
        const now = new Date();
        const monthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        await db.costForecast.create({
          data: {
            tenantId: tenant.id,
            forecastMonth: monthStr,
            meanValue: forecast.meanValue,
            predictionIntervalLower: forecast.lower,
            predictionIntervalUpper: forecast.upper,
          },
        });
      }
    } catch (ceErr: any) {
      console.warn('Cost Explorer ingest warning:', ceErr.message);
    }

    // 5. Ingest Compute Optimizer
    try {
      const coRes = await fetchComputeOptimizerRecommendations(tenant.id, wrappedCreds);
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
    } catch (coErr: any) {
      console.warn('Compute Optimizer ingest warning:', coErr.message);
    }

    // 6. Ingest Budgets
    try {
      const budgets = await fetchBudgets(tenant.id, identity.accountId, wrappedCreds);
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
    } catch (bErr: any) {
      console.warn('Budgets ingest warning:', bErr.message);
    }

    // 7. Discover real gp2 volumes via EC2 DescribeVolumes for Quick Wins
    try {
      const ec2 = new EC2Client({
        region: awsRegion,
        credentials: {
          accessKeyId: accessKeyId.trim(),
          secretAccessKey: secretAccessKey.trim(),
        },
      });

      const volsResponse = await ec2.send(new DescribeVolumesCommand({}));
      const gp2Volumes = (volsResponse.Volumes || [])
        .filter((v) => v.VolumeType === 'gp2')
        .map((v) => ({
          volumeId: v.VolumeId || 'vol-unknown',
          sizeGb: v.Size || 20,
          iops: v.Iops || 100,
          region: awsRegion,
        }));

      const unattachedVolumes = (volsResponse.Volumes || [])
        .filter((v) => (v.Attachments || []).length === 0)
        .map((v) => ({
          volumeId: v.VolumeId || 'vol-unknown',
          sizeGb: v.Size || 20,
          region: awsRegion,
        }));

      const devopsInsights = generateDevOpsInsights({
        gp2Volumes,
        unattachedVolumes,
      });

      for (const ins of devopsInsights) {
        await db.computeRecommendation.create({
          data: {
            tenantId: tenant.id,
            resourceType: ins.resourceType,
            resourceArn: `arn:aws:ec2:${awsRegion}:${identity.accountId}:volume/${ins.resourceId}`,
            resourceId: ins.resourceId,
            category: ins.category,
            riskLevel: ins.riskLevel,
            currentSpec: JSON.stringify({ resourceId: ins.resourceId, type: ins.resourceType }),
            recommendedSpec: JSON.stringify({ action: ins.title, impact: ins.performanceImpact }),
            estimatedMonthlySavingsUsd: ins.estimatedMonthlySavingsUsd,
            findingReason: ins.findingReason,
            cliPlaybook: ins.cliPlaybook,
            terraformPlaybook: ins.terraformPlaybook,
            consolePlaybook: ins.consolePlaybook,
            isActive: true,
          },
        });
      }
    } catch (ec2Err) {
      console.warn('EC2 describe warning:', ec2Err);
    }

    // 8. Update AWS Connection with encrypted credentials for subsequent syncs
    const uniqueExtId = `direct-${tenant.id}-${identity.accountId}-${Date.now()}`;
    const extHash = hashExternalId(uniqueExtId);
    const directCredsPayload = JSON.stringify({
      type: 'direct',
      accessKeyId: accessKeyId.trim(),
      secretAccessKey: secretAccessKey.trim(),
      region: awsRegion,
      endpointUrl: effectiveEndpointUrl,
      accountId: identity.accountId,
    });
    const encryptedCredentials = encryptString(directCredsPayload);

    // Unset all previous defaults so exactly ONE account is default
    await db.awsConnection.updateMany({
      where: { tenantId: tenant.id },
      data: { isDefault: false },
    });

    const finalAccountName = accountName?.trim() || `AWS Account (${identity.accountId.slice(-4)})`;

    const existingConn =
      (await db.awsConnection.findFirst({
        where: { tenantId: tenant.id, awsAccountId: identity.accountId },
      })) ||
      (await db.awsConnection.findFirst({
        where: { tenantId: tenant.id, isDefault: true },
      })) ||
      (await db.awsConnection.findFirst({
        where: { tenantId: tenant.id },
      }));

    if (existingConn) {
      await db.awsConnection.update({
        where: { id: existingConn.id },
        data: {
          accountName: accountName?.trim() || existingConn.accountName,
          awsAccountId: identity.accountId,
          roleArn: identity.arn,
          primaryRegion: awsRegion,
          externalIdEncrypted: encryptedCredentials,
          externalIdHash: existingConn.externalIdHash || extHash,
          connectionStatus: 'active',
          supportTier,
          isDemoMode: false,
          isDefault: true,
          lastVerifiedAt: new Date(),
          lastSyncAt: new Date(),
          errorMessage: null,
        },
      });
    } else {
      await db.awsConnection.create({
        data: {
          tenantId: tenant.id,
          accountName: finalAccountName,
          awsAccountId: identity.accountId,
          roleArn: identity.arn,
          primaryRegion: awsRegion,
          externalIdEncrypted: encryptedCredentials,
          externalIdHash: extHash,
          connectionStatus: 'active',
          supportTier,
          isDemoMode: false,
          isDefault: true,
          lastVerifiedAt: new Date(),
          lastSyncAt: new Date(),
        },
      });
    }

    // 9. Audit Log
    await db.platformAuditLog.create({
      data: {
        tenantId: tenant.id,
        action: 'connect_direct_credentials',
        status: 'success',
        apiEndpoint: 'sts:GetCallerIdentity',
        initiatedBy: 'user_direct_connect',
      },
    });

    return NextResponse.json({
      success: true,
      message: `Successfully connected AWS Account (${identity.accountId})! Ingested real metrics and optimization opportunities.`,
      accountId: identity.accountId,
      arn: identity.arn,
      costRecordsCount: costCount,
    });
  } catch (error: any) {
    console.error('Error in /api/connect-direct:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Direct connection failed.' },
      { status: 500 }
    );
  }
}
