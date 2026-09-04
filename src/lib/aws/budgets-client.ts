import { BudgetsClient, DescribeBudgetsCommand } from '@aws-sdk/client-budgets';
import { AssumedCredentials } from './sts-client';
import { db } from '../db';

function createBudgetsClient(creds: AssumedCredentials): BudgetsClient {
  const credentials: any = {
    accessKeyId: creds.accessKeyId,
    secretAccessKey: creds.secretAccessKey,
  };
  if (creds.sessionToken) {
    credentials.sessionToken = creds.sessionToken;
  }
  return new BudgetsClient({
    region: 'us-east-1',
    credentials,
  });
}

/**
 * Ingests configured AWS Budgets and checks actual vs limit spend.
 */
export async function fetchBudgets(
  tenantId: string,
  awsAccountId: string,
  creds: AssumedCredentials
) {
  const client = createBudgetsClient(creds);

  try {
    const command = new DescribeBudgetsCommand({
      AccountId: awsAccountId,
    });

    const response = await client.send(command);

    await db.platformAuditLog.create({
      data: {
        tenantId,
        action: 'budgets_describe',
        status: 'success',
        apiEndpoint: 'budgets:DescribeBudgets',
        initiatedBy: 'system_ingest',
      },
    });

    return (response.Budgets || []).map((b) => {
      const limit = parseFloat(b.BudgetLimit?.Amount || '0');
      const actual = parseFloat(b.CalculatedSpend?.ActualSpend?.Amount || '0');
      const forecasted = parseFloat(b.CalculatedSpend?.ForecastedSpend?.Amount || '0');
      const pct = limit > 0 ? (actual / limit) * 100 : 0;
      const status = pct >= 100 ? 'ALARM' : 'OK';

      return {
        budgetName: b.BudgetName || 'Monthly Budget',
        budgetLimit: limit,
        actualSpend: actual,
        forecastedSpend: forecasted,
        thresholdPercent: Math.round(pct * 10) / 10,
        status,
      };
    });
  } catch (error: any) {
    await db.platformAuditLog.create({
      data: {
        tenantId,
        action: 'budgets_describe',
        status: 'failure',
        apiEndpoint: 'budgets:DescribeBudgets',
        errorDetails: error.message || String(error),
        initiatedBy: 'system_ingest',
      },
    });
    return [];
  }
}
