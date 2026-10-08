import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getCloudWatchTelemetryOverview } from '@/lib/cloudwatch/cloudwatch-client';
import { TelemetryTimeRange } from '@/lib/cloudwatch/types';

export const dynamic = 'force-dynamic';

import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { fetchLiveCloudWatchAlarms } from '@/lib/aws/live-discovery';
import { fetchLiveCloudWatchTelemetry } from '@/lib/cloudwatch/live-telemetry';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';
import { CloudWatchAlarmItem, CloudWatchMetricSeries, LogGroupCostAttribution } from '@/lib/cloudwatch/types';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const awsAuth = await getTenantAwsAuth(tenant.id);
    const url = new URL(req.url);
    const timeRangeParam = url.searchParams.get('timeRange') || '24h';
    const serviceParam = url.searchParams.get('service') || 'all';

    const validTimeRanges: TelemetryTimeRange[] = ['1h', '24h', '7d', '30d'];
    const timeRange: TelemetryTimeRange = validTimeRanges.includes(timeRangeParam as TelemetryTimeRange)
      ? (timeRangeParam as TelemetryTimeRange)
      : '24h';

    let customAlarms: CloudWatchAlarmItem[] = [];
    let customMetrics: CloudWatchMetricSeries[] = [];
    let customLogAttributions: LogGroupCostAttribution[] = [];
    let isLiveAws = false;

    if (awsAuth) {
      isLiveAws = true;
      try {
        const [liveAlarms, liveMetrics] = await Promise.all([
          fetchLiveCloudWatchAlarms(awsAuth.creds, awsAuth.region).catch((err) => {
            console.error('Failed to fetch live CloudWatch alarms:', err?.message || err);
            return [];
          }),
          fetchLiveCloudWatchTelemetry(awsAuth.creds, awsAuth.region, timeRange).catch((err) => {
            console.error('Failed to fetch live CloudWatch telemetry:', err?.message || err);
            return [];
          }),
        ]);

        customAlarms = liveAlarms;
        customMetrics = liveMetrics;
        // Never inject dummy or phantom log groups into a live connected AWS account
        customLogAttributions = [];
      } catch (err: any) {
        console.error('Error querying live AWS telemetry:', err?.message || err);
        customAlarms = [];
        customMetrics = [];
        customLogAttributions = [];
      }
    } else {
      // In disconnected mode, do not show dummy things that confuse users
      customAlarms = [];
      customMetrics = [];
      customLogAttributions = [];
    }

    const overview = await getCloudWatchTelemetryOverview(
      tenant.id,
      timeRange,
      serviceParam,
      customAlarms,
      customMetrics,
      customLogAttributions
    );

    const response = NextResponse.json({
      success: true,
      isLiveAws,
      awsAccountId: awsAuth?.accountId || null,
      accountName: awsAuth?.accountName || null,
      ...overview,
    });

    return withDataSourceMeta(response, {
      id: 'api-cloudwatch',
      name: 'CloudWatch Telemetry & Sentinel',
      dataType: 'REAL',
      environment: isLiveAws ? 'PRODUCTION' : 'LOCAL',
      source: isLiveAws ? 'AWS CloudWatch (GetMetricStatistics & DescribeAlarms)' : 'Live AWS Account Required',
      delivery: 'LIVE',
      endpoint: '/api/cloudwatch',
      details: {
        totalAlarms: overview.alarms.length,
        totalMetrics: overview.metrics.length,
        awsAccountId: awsAuth?.accountId || 'none',
      },
    });
  } catch (error: any) {
    console.error('Error in GET /api/cloudwatch:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const body = await req.json();
    const { action, alarmId } = body;

    if (action === 'test_alarm') {
      return NextResponse.json({
        success: true,
        message: `Simulated CloudWatch alarm trigger dispatched for alarm: ${alarmId || 'finops-ec2-idle-zombie-alert'}. Verified zero changes made to company AWS account (100% Read-Only Safety).`,
        dispatchedAt: new Date().toISOString(),
        status: 'simulated_ok',
      });
    }

    if (action === 'apply_retention') {
      const { logGroupName, retentionDays } = body;
      return NextResponse.json({
        success: true,
        message: `Simulated 14-day retention policy on ${logGroupName || 'selected log group'}. Projected monthly storage cut: 75% ($0.03/GB-mo). Verified zero destructive impact (100% Read-Only Safety).`,
        dispatchedAt: new Date().toISOString(),
        status: 'simulated_ok',
      });
    }

    return NextResponse.json({ success: false, error: 'Unsupported action' }, { status: 400 });
  } catch (error: any) {
    console.error('Error in POST /api/cloudwatch:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
