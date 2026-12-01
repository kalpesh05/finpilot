import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getAwsServiceOriginInventory } from '@/lib/aws/service-inventory';
import { buildLineageExportRows, formatLineageCsv } from '@/lib/reports/lineage-export';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const tenantId = tenant?.id || 'default-tenant';
    const url = new URL(req.url);

    const format = (url.searchParams.get('format') || 'csv').toLowerCase();
    const category = url.searchParams.get('category') || 'all';
    const region = url.searchParams.get('region') || 'all';
    const status = url.searchParams.get('status') || 'all';
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();

    const inventory = await getAwsServiceOriginInventory(tenantId);

    const filtered = inventory.resources.filter((res) => {
      if (category !== 'all' && res.category !== category) return false;
      if (status !== 'all' && res.devopsStatus !== status) return false;
      if (region !== 'all' && !res.region.includes(region)) return false;
      if (search) {
        const match =
          res.name.toLowerCase().includes(search) ||
          res.id.toLowerCase().includes(search) ||
          res.service.toLowerCase().includes(search) ||
          (res.provenance?.createdBy || '').toLowerCase().includes(search) ||
          (res.provenance?.endpoints || []).some((e) => e.toLowerCase().includes(search));
        if (!match) return false;
      }
      return true;
    });

    const rows = buildLineageExportRows(filtered);
    const dateStamp = new Date().toISOString().slice(0, 10);

    if (format === 'json') {
      return NextResponse.json(
        {
          success: true,
          generatedAt: new Date().toISOString(),
          accountIdentifier: inventory.summary.accountIdentifier,
          isDemoMode: inventory.summary.isDemoMode,
          totalResources: rows.length,
          totalMonthlySpendUsd: Math.round(rows.reduce((s, r) => s + r.monthlyCostUsd, 0) * 100) / 100,
          rows,
        },
        {
          headers: {
            'Content-Disposition': `attachment; filename="finpilot-aws-lineage-${dateStamp}.json"`,
          },
        }
      );
    }

    if (format === 'focus') {
      const focusRows = rows.map((r) => ({
        BillingPeriodStart: `${dateStamp.slice(0, 7)}-01T00:00:00Z`,
        ProviderName: 'AWS',
        ServiceName: r.service,
        ServiceCategory: r.category,
        ResourceId: r.resourceId,
        ResourceName: r.resourceName,
        RegionId: r.region,
        BilledCost: r.monthlyCostUsd,
        BillingCurrency: 'USD',
        x_created_by: r.createdBy,
        x_last_used_by: r.lastUsedBy,
        x_endpoints: r.endpoints,
        x_connected_resources: r.connectedResources,
        x_optimization_flag: r.optimizationFlag,
      }));

      return NextResponse.json({
        success: true,
        spec: 'FOCUS-1.0-FinPilot-Lineage',
        generatedAt: new Date().toISOString(),
        records: focusRows,
      });
    }

    const csv = formatLineageCsv(rows);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="finpilot-aws-lineage-${dateStamp}.csv"`,
      },
    });
  } catch (error: any) {
    console.error('Error in GET /api/reports/lineage-export:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
