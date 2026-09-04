import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import {
  getCostCategoriesSummary,
  exportLedgerToCsv,
} from '@/lib/cost-categories/cost-categories-engine';
import { SplitMethod } from '@/lib/cost-categories/types';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const url = new URL(req.url);

    const splitMethod = (url.searchParams.get('splitMethod') ||
      'proportional_spend') as SplitMethod;
    const format = url.searchParams.get('format');

    const summary = getCostCategoriesSummary(splitMethod);

    if (format === 'csv') {
      const csv = exportLedgerToCsv(summary.erpLedgerEntries);
      return new Response(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': 'attachment; filename="finpilot-chargeback-ledger.csv"',
        },
      });
    }

    return NextResponse.json({
      success: true,
      tenantId: tenant.id,
      ...summary,
    });
  } catch (error: any) {
    console.error('Error in GET /api/cost-categories:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
