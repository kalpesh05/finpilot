import { db } from './db';
import { sendSlackNotification } from './slack';

export interface CronRunResult {
  tenantId: string;
  accountsProcessed: number;
  totalSpendAnalyzed: number;
  anomaliesDetected: number;
  quickWinsCount: number;
  quickWinsSavingsMonthly: number;
  budgetAlarmsCount: number;
  slackDispatches: number;
  errors: string[];
}

/**
 * Executes an automated daily background FinOps cycle:
 * 1. Pulls latest billing metrics and active recommendations.
 * 2. Runs anomaly detection (comparing yesterday's cost to 7-day average).
 * 3. Inspects budget alarms.
 * 4. Dispatches formatted Slack Daily FinOps Briefing cards to all active webhooks.
 */
export async function runDailyFinOpsSyncAndAlert(targetTenantId?: string): Promise<CronRunResult[]> {
  const tenants = await db.tenant.findMany({
    where: targetTenantId ? { id: targetTenantId } : {},
    include: {
      awsConnections: {
        where: { connectionStatus: 'active' },
      },
      webhooks: {
        where: { isActive: true },
      },
      computeRecommendations: {
        where: { isActive: true },
      },
      budgets: true,
    },
  });

  const results: CronRunResult[] = [];

  for (const tenant of tenants) {
    const runResult: CronRunResult = {
      tenantId: tenant.id,
      accountsProcessed: tenant.awsConnections.length,
      totalSpendAnalyzed: 0,
      anomaliesDetected: 0,
      quickWinsCount: 0,
      quickWinsSavingsMonthly: 0,
      budgetAlarmsCount: 0,
      slackDispatches: 0,
      errors: [],
    };

    try {
      // 1. Fetch recent daily snapshots for this tenant
      const snapshots = await db.costDailySnapshot.findMany({
        where: { tenantId: tenant.id },
        orderBy: { usageDate: 'desc' },
      });

      // Calculate total 30-day spend (strictly bounded to trailing 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split('T')[0];
      const recent30dSnapshots = snapshots.filter((s) => s.usageDate >= thirtyDaysAgoStr);

      runResult.totalSpendAnalyzed =
        Math.round(recent30dSnapshots.reduce((acc, curr) => acc + curr.amountUsd, 0) * 100) / 100;

      // 2. Anomaly Detection: Group spend by day
      const dailySpendMap = new Map<string, number>();
      for (const s of snapshots) {
        const curr = dailySpendMap.get(s.usageDate) || 0;
        dailySpendMap.set(s.usageDate, curr + s.amountUsd);
      }

      const sortedDates = Array.from(dailySpendMap.keys()).sort().reverse();
      const latestDate = sortedDates[0];
      const latestDaySpend = dailySpendMap.get(latestDate) || 0;

      // 7-day baseline
      const previous7Days = sortedDates.slice(1, 8);
      let avg7DaySpend = 0;
      if (previous7Days.length > 0) {
        const sum7Days = previous7Days.reduce((acc, d) => acc + (dailySpendMap.get(d) || 0), 0);
        avg7DaySpend = sum7Days / previous7Days.length;
      }

      let isAnomaly = false;
      let anomalyDeltaPercent = 0;
      if (avg7DaySpend > 5 && latestDaySpend > avg7DaySpend * 1.25) {
        isAnomaly = true;
        anomalyDeltaPercent = Math.round(((latestDaySpend - avg7DaySpend) / avg7DaySpend) * 100);
        runResult.anomaliesDetected++;
      }

      // 3. Quick-Wins analysis
      const activeRecs = tenant.computeRecommendations;
      runResult.quickWinsCount = activeRecs.length;
      runResult.quickWinsSavingsMonthly = Math.round(
        activeRecs.reduce((acc, curr) => acc + curr.estimatedMonthlySavingsUsd, 0) * 100
      ) / 100;

      // 4. Budget Alarms
      const budgetAlarms = tenant.budgets.filter((b) => b.status === 'ALARM');
      runResult.budgetAlarmsCount = budgetAlarms.length;

      // 5. Dispatch Slack Daily FinOps Briefing
      if (tenant.webhooks.length > 0) {
        const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

        const statusEmoji = isAnomaly ? '🚨' : budgetAlarms.length > 0 ? '⚠️' : '✅';
        const severity = isAnomaly || budgetAlarms.length > 0 ? 'warning' : 'info';

        for (const hook of tenant.webhooks) {
          try {
            await sendSlackNotification(hook.webhookUrl, {
              title: `${statusEmoji} Daily FinOps & Cost Sentinel Briefing`,
              summary: isAnomaly
                ? `*Spend Anomaly Detected!* Cloud spend on ${latestDate} spiked by *+${anomalyDeltaPercent}%* compared to the 7-day moving average.`
                : `All cloud operations healthy. Daily automated audit completed across *${tenant.awsConnections.length}* connected AWS accounts.`,
              severity,
              fields: [
                {
                  label: 'Latest Daily Spend',
                  value: `$${latestDaySpend.toFixed(2)} (${latestDate || 'Today'})`,
                },
                {
                  label: '30-Day Trailing Spend',
                  value: `$${runResult.totalSpendAnalyzed.toLocaleString()}`,
                },
                {
                  label: 'Discovered Quick Wins',
                  value: `${runResult.quickWinsCount} available (+$${runResult.quickWinsSavingsMonthly}/mo)`,
                },
                {
                  label: 'Budget Alarms',
                  value: budgetAlarms.length > 0 ? `${budgetAlarms.length} ALARMS ACTIVE` : 'All Budgets Normal (OK)',
                },
              ],
              ctaUrl: `${appUrl}/devops`,
              ctaText: 'Review Quick Wins & Remediate',
            });

            runResult.slackDispatches++;
          } catch (hookErr: any) {
            runResult.errors.push(`Slack webhook error: ${hookErr.message}`);
          }
        }
      }

      // 6. Platform Audit Log
      await db.platformAuditLog.create({
        data: {
          tenantId: tenant.id,
          action: 'cron_daily_finops_audit',
          status: runResult.errors.length > 0 ? 'degraded' : 'success',
          initiatedBy: 'automated_cron_scheduler',
          errorDetails: runResult.errors.length > 0 ? runResult.errors.join('; ') : null,
        },
      });
    } catch (tenantErr: any) {
      runResult.errors.push(tenantErr.message);
    }

    results.push(runResult);
  }

  return results;
}
