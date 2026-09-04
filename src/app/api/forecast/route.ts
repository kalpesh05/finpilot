import { NextResponse } from 'next/server';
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

    const summary = runMonteCarloForecast({
      growthRatePercent: isNaN(growthRatePercent) ? 0 : growthRatePercent,
      applyWasteReduction,
      applySavingsPlans,
      newWorkloadMonthlyCostUsd: isNaN(newWorkloadMonthlyCostUsd) ? 0 : newWorkloadMonthlyCostUsd,
    });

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
