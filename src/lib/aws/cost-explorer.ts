import {
  CostExplorerClient,
  GetCostAndUsageCommand,
  GetCostForecastCommand,
  Granularity,
  Metric,
} from '@aws-sdk/client-cost-explorer';
import { AssumedCredentials } from './sts-client';
import { db } from '../db';

function createCostExplorerClient(creds: AssumedCredentials): CostExplorerClient {
  const credentials: any = {
    accessKeyId: creds.accessKeyId,
    secretAccessKey: creds.secretAccessKey,
  };
  if (creds.sessionToken) {
    credentials.sessionToken = creds.sessionToken;
  }
  return new CostExplorerClient({
    region: 'us-east-1', // Cost Explorer endpoint is global / us-east-1
    credentials,
    maxAttempts: 4, // Built-in exponential backoff
  });
}

/**
 * Fetches daily spend grouped by AWS Service for the last N days (default 30).
 */
export async function fetchCostAndUsageByService(
  tenantId: string,
  creds: AssumedCredentials,
  daysBack: number = 30
) {
  const ce = createCostExplorerClient(creds);

  const now = new Date();
  // Cost Explorer TimePeriod.End is EXCLUSIVE. To include yesterday and today's finalized data, end must be tomorrow.
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const startDate = new Date(now);
  startDate.setDate(now.getDate() - daysBack);

  const startStr = startDate.toISOString().split('T')[0];
  const endStr = tomorrow.toISOString().split('T')[0];

  try {
    const snapshots: Array<{
      usageDate: string;
      serviceName: string;
      amountUsd: number;
      unblendedCost: number;
    }> = [];

    let nextPageToken: string | undefined = undefined;
    do {
      const command: GetCostAndUsageCommand = new GetCostAndUsageCommand({
        TimePeriod: {
          Start: startStr,
          End: endStr,
        },
        Granularity: Granularity.DAILY,
        Metrics: ['AmortizedCost', 'UnblendedCost'],
        GroupBy: [
          {
            Type: 'DIMENSION',
            Key: 'SERVICE',
          },
        ],
        NextPageToken: nextPageToken,
      });

      const response = await ce.send(command);

      for (const resultByTime of response.ResultsByTime || []) {
        const usageDate = resultByTime.TimePeriod?.Start || startStr;
        for (const group of resultByTime.Groups || []) {
          const serviceName = group.Keys?.[0] || 'Other';
          const amortizedUsd = parseFloat(group.Metrics?.AmortizedCost?.Amount || '0');
          const unblendedUsd = parseFloat(group.Metrics?.UnblendedCost?.Amount || '0');
          // Standard FinOps: amountUsd reflects amortized consumption; fallback to unblended if 0
          const amountUsd = amortizedUsd > 0.0001 ? amortizedUsd : unblendedUsd;
          if (amountUsd > 0.0001 || unblendedUsd > 0.0001) {
            snapshots.push({
              usageDate,
              serviceName,
              amountUsd,
              unblendedCost: unblendedUsd,
            });
          }
        }
      }

      nextPageToken = response.NextPageToken;
    } while (nextPageToken);

    await db.platformAuditLog.create({
      data: {
        tenantId,
        action: 'ce_get_cost_and_usage',
        status: 'success',
        apiEndpoint: 'ce:GetCostAndUsage',
        initiatedBy: 'system_ingest',
      },
    }).catch(() => null);

    return snapshots;
  } catch (error: any) {
    await db.platformAuditLog.create({
      data: {
        tenantId,
        action: 'ce_get_cost_and_usage',
        status: 'failure',
        apiEndpoint: 'ce:GetCostAndUsage',
        errorDetails: error.message || String(error),
        initiatedBy: 'system_ingest',
      },
    });
    throw error;
  }
}

/**
 * Fetches the projected spend for the current calendar month.
 */
export async function fetchCurrentMonthForecast(
  tenantId: string,
  creds: AssumedCredentials
) {
  const ce = createCostExplorerClient(creds);

  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);

  // End of current month / first of next month
  const nextMonthFirst = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  // If tomorrow is already next month (e.g. on the last day of the month), forecast the upcoming month!
  let startStr: string;
  let endStr: string;
  if (tomorrow >= nextMonthFirst) {
    const followingMonthFirst = new Date(now.getFullYear(), now.getMonth() + 2, 1);
    startStr = nextMonthFirst.toISOString().split('T')[0];
    endStr = followingMonthFirst.toISOString().split('T')[0];
  } else {
    startStr = tomorrow.toISOString().split('T')[0];
    endStr = nextMonthFirst.toISOString().split('T')[0];
  }

  try {
    const command = new GetCostForecastCommand({
      TimePeriod: {
        Start: startStr,
        End: endStr,
      },
      Metric: Metric.AMORTIZED_COST,
      Granularity: Granularity.MONTHLY,
    });

    const response = await ce.send(command);

    await db.platformAuditLog.create({
      data: {
        tenantId,
        action: 'ce_get_cost_forecast',
        status: 'success',
        apiEndpoint: 'ce:GetCostForecast',
        initiatedBy: 'system_ingest',
      },
    });

    const mean = parseFloat(response.Total?.Amount || '0');
    return {
      meanValue: mean,
      lower: mean * 0.95,
      upper: mean * 1.05,
    };
  } catch (error: any) {
    // Some AWS accounts don't have enough history for forecasts; handle gracefully
    await db.platformAuditLog.create({
      data: {
        tenantId,
        action: 'ce_get_cost_forecast',
        status: 'failure',
        apiEndpoint: 'ce:GetCostForecast',
        errorDetails: error.message || String(error),
        initiatedBy: 'system_ingest',
      },
    });
    return null;
  }
}
