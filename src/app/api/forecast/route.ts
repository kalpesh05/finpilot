import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { runMonteCarloForecast } from '@/lib/forecast/forecast-engine';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const url = new URL(req.url);

    const growthRatePercent = parseFloat(url.searchParams.get('growthRate') || '0');
    const applyWasteReduction = url.searchParams.get('wasteReduction') === 'true';
    const applySavingsPlans = url.searchParams.get('savingsPlans') === 'true';
    const newWorkloadMonthlyCostUsd = parseFloat(url.searchParams.get('newWorkload') || '0');
    const requestedTargetBudget = parseFloat(url.searchParams.get('targetBudget') || '');

    // 1. Check connection status & demo flag
    const connection = await db.awsConnection.findFirst({
      where: { tenantId: tenant.id, isDefault: true },
    }) || await db.awsConnection.findFirst({
      where: { tenantId: tenant.id },
    });

    // 2. Query historical Cost Explorer snapshots
    const snapshots = await db.costDailySnapshot.findMany({
      where: { tenantId: tenant.id },
      orderBy: { usageDate: 'desc' },
    });

    // 3. Query AWS Budget Cache
    const budgetCache = await db.budgetCache.findFirst({
      where: { tenantId: tenant.id },
    });

    const isLiveAccount = Boolean(connection && !connection.isDemoMode);
    let baselineMonthlySpend = isLiveAccount ? 0 : 28450.0;
    let isRealTelemetry = isLiveAccount;
    let telemetrySource = isLiveAccount
      ? `AWS Cost Explorer Telemetry (Account: ${connection?.awsAccountId || 'Live'})`
      : 'Synthetic Demo Baseline';

    if (snapshots.length > 0 && isLiveAccount) {
      isRealTelemetry = true;
      telemetrySource = `AWS Cost Explorer Telemetry (Account: ${connection?.awsAccountId || 'Live'})`;
      
      const uniqueDates = Array.from(new Set(snapshots.map((s) => s.usageDate)));
      const totalSpend = snapshots.reduce((sum, s) => sum + s.amountUsd, 0);

      if (uniqueDates.length >= 25) {
        // Take 30-day window total
        baselineMonthlySpend = totalSpend;
      } else if (uniqueDates.length > 0) {
        // Extrapolate daily average to 30 days
        const dailyAvg = totalSpend / uniqueDates.length;
        baselineMonthlySpend = dailyAvg * 30;
      }
    }

    // 4. Resolve Target Monthly Budget
    let targetMonthlyBudget: number;
    if (!isNaN(requestedTargetBudget) && requestedTargetBudget > 0) {
      targetMonthlyBudget = requestedTargetBudget;
    } else if (budgetCache && budgetCache.budgetLimit > 0) {
      targetMonthlyBudget = budgetCache.budgetLimit;
    } else if (isRealTelemetry) {
      // Sensible round target: round up baseline spend to nearest $500 (e.g. $2,591 -> $3,000)
      targetMonthlyBudget = Math.max(500, Math.ceil((baselineMonthlySpend * 1.15) / 500) * 500);
    } else {
      targetMonthlyBudget = 30000.0;
    }

    const summary = runMonteCarloForecast(
      {
        growthRatePercent: isNaN(growthRatePercent) ? 0 : growthRatePercent,
        applyWasteReduction,
        applySavingsPlans,
        newWorkloadMonthlyCostUsd: isNaN(newWorkloadMonthlyCostUsd) ? 0 : newWorkloadMonthlyCostUsd,
      },
      {
        baselineMonthlySpend,
        targetMonthlyBudget,
        isRealTelemetry,
        telemetrySource,
      }
    );

    return NextResponse.json({
      success: true,
      tenantId: tenant.id,
      ...summary,
    });
  } catch (error: any) {
    console.error('Error in GET /api/forecast:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
