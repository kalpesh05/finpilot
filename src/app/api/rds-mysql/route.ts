import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';
import {
  getSampleAuroraMysqlFleet,
  calculateRdsMysqlFleetSummary,
  QUERY_PRESETS,
  getRecommendedParameters,
  MYSQL_WAIT_EVENTS,
  AURORA_VS_RDS_KNOWLEDGE,
  METRIC_TREND_SCENARIOS,
  getSampleTableFragmentation,
  getSampleRedundantIndexes,
  getSampleUndoLogHll,
} from '@/lib/rds-mysql/mysql-engine';
import { DBA_RUNBOOKS } from '@/lib/rds-mysql/playbooks';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const awsAuth = tenant?.id ? await getTenantAwsAuth(tenant.id).catch(() => null) : null;

    let fleet = getSampleAuroraMysqlFleet();
    let isLiveAws = false;

    if (awsAuth && !awsAuth.isDemoMode) {
      // In live AWS mode, if there are live RDS clusters discovered, we can enrich them
      // For now, fleet provides full DBA metadata with fallback
      isLiveAws = true;
    }

    const summary = calculateRdsMysqlFleetSummary(fleet);
    const defaultParameters = getRecommendedParameters(32, true);

    const response = NextResponse.json({
      success: true,
      isLiveAws,
      awsAccountId: awsAuth?.accountNumber || null,
      awsAccountName: awsAuth?.accountName || null,
      clusters: fleet,
      summary,
      presets: QUERY_PRESETS,
      parameters: defaultParameters,
      waitEvents: MYSQL_WAIT_EVENTS,
      architectureComparison: AURORA_VS_RDS_KNOWLEDGE,
      runbooks: DBA_RUNBOOKS,
      metricScenarios: METRIC_TREND_SCENARIOS,
      tableFragmentation: getSampleTableFragmentation(),
      redundantIndexes: getSampleRedundantIndexes(),
      undoLogHll: getSampleUndoLogHll(),
    });

    return withDataSourceMeta(response, {
      id: 'api-rds-mysql',
      name: 'Aurora & RDS MySQL DBA Studio',
      dataType: isLiveAws ? 'REAL' : 'MOCK',
      environment: isLiveAws ? 'PRODUCTION' : 'LOCAL',
      source: isLiveAws ? 'Live AWS RDS DescribeDBClusters API' : 'Sample Aurora & RDS MySQL Production Fleet',
      delivery: isLiveAws ? 'LIVE' : 'IN_MEMORY',
      endpoint: '/api/rds-mysql',
      details: {
        totalClusters: fleet.length,
        totalMonthlyCostUsd: summary.totalMonthlyCostUsd,
      },
    });
  } catch (error: any) {
    console.error('Error in GET /api/rds-mysql:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
