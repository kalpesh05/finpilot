import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { fetchCostAndUsageByService } from '@/lib/aws/cost-explorer';
import { getServiceStrategyKey } from '@/lib/aws/service-strategies';

export const dynamic = 'force-dynamic';

export type CostExplorerTimeRange = '7d' | '14d' | '30d' | '60d' | '90d' | 'mtd' | 'custom';
export type CostExplorerGranularity = 'daily' | 'weekly' | 'monthly';

interface DailyServiceRecord {
  usageDate: string;
  serviceName: string;
  serviceKey: string;
  amountUsd: number;
}

const DEMO_SERVICES = [
  { name: 'Amazon Elastic Compute Cloud - Compute', key: 'ec2', baseDaily: 145 },
  { name: 'Amazon Relational Database Service', key: 'rds', baseDaily: 88 },
  { name: 'EC2 - Other (EBS & Data Transfer)', key: 'ebs', baseDaily: 65 },
  { name: 'Amazon Simple Storage Service', key: 's3', baseDaily: 42 },
  { name: 'Amazon Virtual Private Cloud (NAT Gateway)', key: 'vpc', baseDaily: 34 },
  { name: 'Amazon Elastic Load Balancing', key: 'elb', baseDaily: 28 },
  { name: 'Amazon ElastiCache', key: 'elasticache', baseDaily: 22 },
  { name: 'Amazon DynamoDB', key: 'dynamodb', baseDaily: 18 },
  { name: 'Amazon CloudFront', key: 'cloudfront', baseDaily: 16 },
  { name: 'Amazon Elastic Kubernetes Service', key: 'eks', baseDaily: 14 },
  { name: 'AWS Lambda', key: 'lambda', baseDaily: 11 },
  { name: 'AmazonCloudWatch', key: 'cloudwatch', baseDaily: 9 },
  { name: 'AWS Backup', key: 'backup', baseDaily: 4.8 },
  { name: 'Amazon EventBridge', key: 'eventbridge', baseDaily: 3.4 },
  { name: 'Amazon Route 53', key: 'route53', baseDaily: 2.5 },
  { name: 'AWS Key Management Service', key: 'kms', baseDaily: 1.8 },
];

function generateSyntheticSnapshots(days: number): DailyServiceRecord[] {
  const now = new Date();
  const records: DailyServiceRecord[] = [];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];

    for (const s of DEMO_SERVICES) {
      // Deterministic wave + realistic slight growth trend over 90 days
      const trendFactor = 1 - (i / 180) * 0.08;
      const variance = 1 + Math.sin(i * 0.4 + s.name.length) * 0.12 + Math.cos(i * 0.15) * 0.04;
      const amount = Math.max(0.5, Math.round(s.baseDaily * trendFactor * variance * 100) / 100);

      records.push({
        usageDate: dateStr,
        serviceName: s.name,
        serviceKey: s.key,
        amountUsd: amount,
      });
    }
  }
  return records;
}

function getBucketKey(dateStr: string, granularity: CostExplorerGranularity): string {
  if (granularity === 'daily') return dateStr;
  if (granularity === 'monthly') return dateStr.slice(0, 7); // YYYY-MM

  // Weekly: group by Monday of that week
  const d = new Date(dateStr + 'T00:00:00Z');
  const day = d.getUTCDay();
  const diff = d.getUTCDate() - day + (day === 0 ? -6 : 1); // adjust when Sunday
  const monday = new Date(d.setUTCDate(diff));
  return monday.toISOString().split('T')[0];
}

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const rangeParam = (url.searchParams.get('range') || '30d') as CostExplorerTimeRange;
    const granularityParam = (url.searchParams.get('granularity') || 'daily') as CostExplorerGranularity;
    const startDateParam = url.searchParams.get('startDate');
    const endDateParam = url.searchParams.get('endDate');
    const serviceFilter = url.searchParams.get('service') || 'all';
    const accountFilter = url.searchParams.get('accountId');

    const tenant = await getOrCreateDefaultTenant();
    const tenantId = tenant?.id || 'default-tenant';

    const connection =
      (await db.awsConnection.findFirst({ where: { tenantId, isDefault: true } })) ||
      (await db.awsConnection.findFirst({ where: { tenantId } }));

    const isDemoMode = !connection || connection.isDemoMode || connection.connectionStatus !== 'active';

    // Determine date window and prior comparison window
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    let daysCount = 30;
    let startStr = '';
    let endStr = todayStr;

    if (rangeParam === '7d') daysCount = 7;
    else if (rangeParam === '14d') daysCount = 14;
    else if (rangeParam === '30d') daysCount = 30;
    else if (rangeParam === '60d') daysCount = 60;
    else if (rangeParam === '90d') daysCount = 90;
    else if (rangeParam === 'mtd') {
      daysCount = Math.max(1, now.getDate());
    } else if (rangeParam === 'custom' && startDateParam && endDateParam) {
      startStr = startDateParam;
      endStr = endDateParam;
      const sDate = new Date(startStr + 'T00:00:00Z');
      const eDate = new Date(endStr + 'T00:00:00Z');
      daysCount = Math.max(1, Math.round((eDate.getTime() - sDate.getTime()) / (1000 * 60 * 60 * 24)) + 1);
    }

    if (!startStr) {
      const sDate = new Date(now);
      sDate.setDate(now.getDate() - (daysCount - 1));
      startStr = sDate.toISOString().split('T')[0];
    }

    // Prior period date bounds for period-over-period comparison
    const startObj = new Date(startStr + 'T00:00:00Z');
    const priorEndObj = new Date(startObj);
    priorEndObj.setUTCDate(priorEndObj.getUTCDate() - 1);
    const priorStartObj = new Date(priorEndObj);
    priorStartObj.setUTCDate(priorStartObj.getUTCDate() - (daysCount - 1));

    const priorStartStr = priorStartObj.toISOString().split('T')[0];
    const priorEndStr = priorEndObj.toISOString().split('T')[0];

    // Fetch raw daily snapshots from DB (optionally filtered by accountId if specified)
    const snapshotWhere: any = {
      tenantId,
      usageDate: {
        gte: priorStartStr,
        lte: endStr,
      },
    };
    if (accountFilter && accountFilter !== 'all' && accountFilter !== 'consolidated' && accountFilter !== 'r-root-001') {
      snapshotWhere.awsAccountId = accountFilter;
    }

    let dbSnapshots = await db.costDailySnapshot
      .findMany({
        where: snapshotWhere,
        orderBy: { usageDate: 'asc' },
      })
      .catch(() => []);

    // If live AWS connection and user requested >30d but DB only has 30d, attempt live fetch or fallback
    let allRecords: DailyServiceRecord[] = [];

    if (!isDemoMode && dbSnapshots.length > 0) {
      // Check if we need more historical days from AWS Cost Explorer
      const earliestDbDate = dbSnapshots[0]?.usageDate || todayStr;
      if (earliestDbDate > startStr && daysCount > 30) {
        try {
          const auth = await getTenantAwsAuth(tenantId);
          if (auth?.creds) {
            const liveSnaps = await fetchCostAndUsageByService(tenantId, auth.creds, Math.min(daysCount * 2, 180));
            if (liveSnaps.length > 0) {
              allRecords = liveSnaps.map((s) => ({
                usageDate: s.usageDate,
                serviceName: s.serviceName,
                serviceKey: getServiceStrategyKey(s.serviceName),
                amountUsd: s.amountUsd,
              }));
            }
          }
        } catch {
          // Fallback to existing DB snapshots
        }
      }

      if (allRecords.length === 0) {
        allRecords = dbSnapshots.map((s) => ({
          usageDate: s.usageDate,
          serviceName: s.serviceName,
          serviceKey: getServiceStrategyKey(s.serviceName),
          amountUsd: s.amountUsd,
        }));
      }
    } else {
      // Generate 180 days of synthetic data so any 7d/14d/30d/60d/90d/custom window + prior period has rich data
      const synthetic = generateSyntheticSnapshots(Math.max(185, daysCount * 2 + 5));
      // Overlay any existing DB snapshots for consistency
      const dbMap = new Map<string, number>();
      for (const s of dbSnapshots) {
        dbMap.set(`${s.usageDate}__${s.serviceName}`, s.amountUsd);
      }
      allRecords = synthetic.map((rec) => {
        const key = `${rec.usageDate}__${rec.serviceName}`;
        return dbMap.has(key) ? { ...rec, amountUsd: dbMap.get(key)! } : rec;
      });
    }

    // Split into current period and prior period
    const currentRecords = allRecords.filter(
      (r) =>
        r.usageDate >= startStr &&
        r.usageDate <= endStr &&
        (serviceFilter === 'all' || r.serviceName === serviceFilter || r.serviceKey === serviceFilter)
    );

    const priorRecords = allRecords.filter(
      (r) =>
        r.usageDate >= priorStartStr &&
        r.usageDate <= priorEndStr &&
        (serviceFilter === 'all' || r.serviceName === serviceFilter || r.serviceKey === serviceFilter)
    );

    // Aggregate by service for current & prior period
    const currentByService = new Map<
      string,
      {
        serviceName: string;
        serviceKey: string;
        totalUsd: number;
        minDailyUsd: number;
        maxDailyUsd: number;
        daysCount: number;
        dailySparkline: number[];
      }
    >();

    for (const r of currentRecords) {
      const existing = currentByService.get(r.serviceName);
      if (existing) {
        existing.totalUsd += r.amountUsd;
        existing.minDailyUsd = Math.min(existing.minDailyUsd, r.amountUsd);
        existing.maxDailyUsd = Math.max(existing.maxDailyUsd, r.amountUsd);
        existing.daysCount += 1;
        existing.dailySparkline.push(r.amountUsd);
      } else {
        currentByService.set(r.serviceName, {
          serviceName: r.serviceName,
          serviceKey: r.serviceKey,
          totalUsd: r.amountUsd,
          minDailyUsd: r.amountUsd,
          maxDailyUsd: r.amountUsd,
          daysCount: 1,
          dailySparkline: [r.amountUsd],
        });
      }
    }

    const priorByService = new Map<string, number>();
    for (const r of priorRecords) {
      priorByService.set(r.serviceName, (priorByService.get(r.serviceName) || 0) + r.amountUsd);
    }

    const totalCurrentSpendUsd = Array.from(currentByService.values()).reduce((a, b) => a + b.totalUsd, 0);
    const totalPriorSpendUsd = Array.from(priorByService.values()).reduce((a, b) => a + b, 0);
    const periodDeltaPercent =
      totalPriorSpendUsd > 0 ? ((totalCurrentSpendUsd - totalPriorSpendUsd) / totalPriorSpendUsd) * 100 : 0;

    // Build sorted service breakdown table
    const serviceBreakdown = Array.from(currentByService.values())
      .map((s) => {
        const priorSpend = priorByService.get(s.serviceName) || 0;
        const deltaPct = priorSpend > 0 ? ((s.totalUsd - priorSpend) / priorSpend) * 100 : 0;
        const deltaUsd = s.totalUsd - priorSpend;
        return {
          serviceName: s.serviceName,
          serviceKey: s.serviceKey,
          totalUsd: Math.round(s.totalUsd * 100) / 100,
          priorTotalUsd: Math.round(priorSpend * 100) / 100,
          deltaUsd: Math.round(deltaUsd * 100) / 100,
          deltaPercent: Math.round(deltaPct * 10) / 10,
          sharePercent: totalCurrentSpendUsd > 0 ? Math.round((s.totalUsd / totalCurrentSpendUsd) * 1000) / 10 : 0,
          avgDailyUsd: Math.round((s.totalUsd / Math.max(1, daysCount)) * 100) / 100,
          peakDailyUsd: Math.round(s.maxDailyUsd * 100) / 100,
          sparkline: s.dailySparkline.slice(-14), // last 14 points for compact sparkline
        };
      })
      .sort((a, b) => b.totalUsd - a.totalUsd);

    // Top 7 service names + "Other Services" for multi-series chart
    const topServiceNames = serviceBreakdown.slice(0, 7).map((s) => s.serviceName);

    // Build timeline series grouped by granularity bucket
    const timelineMap = new Map<string, Record<string, any>>();

    for (const r of currentRecords) {
      const bucket = getBucketKey(r.usageDate, granularityParam);
      if (!timelineMap.has(bucket)) {
        timelineMap.set(bucket, {
          date: bucket,
          total: 0,
          'Other Services': 0,
        });
      }
      const entry = timelineMap.get(bucket)!;
      entry.total = Math.round((entry.total + r.amountUsd) * 100) / 100;

      if (topServiceNames.includes(r.serviceName)) {
        entry[r.serviceName] = Math.round(((entry[r.serviceName] || 0) + r.amountUsd) * 100) / 100;
      } else {
        entry['Other Services'] = Math.round(((entry['Other Services'] || 0) + r.amountUsd) * 100) / 100;
      }
    }

    const timelineSeries = Array.from(timelineMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    // Find highest spend day/bucket
    let peakBucket = { date: startStr, total: 0 };
    for (const pt of timelineSeries) {
      if (pt.total > peakBucket.total) {
        peakBucket = { date: pt.date, total: pt.total };
      }
    }

    return NextResponse.json({
      success: true,
      isDemoMode,
      awsAccountId: connection?.awsAccountId || '123456789012',
      accountName: connection?.accountName || 'Primary AWS Account',
      range: rangeParam,
      granularity: granularityParam,
      startDate: startStr,
      endDate: endStr,
      priorStartDate: priorStartStr,
      priorEndDate: priorEndStr,
      daysCount,
      summary: {
        totalSpendUsd: Math.round(totalCurrentSpendUsd * 100) / 100,
        priorSpendUsd: Math.round(totalPriorSpendUsd * 100) / 100,
        deltaPercent: Math.round(periodDeltaPercent * 10) / 10,
        deltaUsd: Math.round((totalCurrentSpendUsd - totalPriorSpendUsd) * 100) / 100,
        avgDailySpendUsd: Math.round((totalCurrentSpendUsd / Math.max(1, daysCount)) * 100) / 100,
        projectedMonthlyUsd: Math.round((totalCurrentSpendUsd / Math.max(1, daysCount)) * 30 * 100) / 100,
        activeServicesCount: serviceBreakdown.length,
        topService: serviceBreakdown[0]?.serviceName || 'N/A',
        topServiceSpendUsd: serviceBreakdown[0]?.totalUsd || 0,
        peakDate: peakBucket.date,
        peakSpendUsd: peakBucket.total,
      },
      topSeriesKeys: [
        ...topServiceNames,
        ...(serviceBreakdown.length > 7 ? ['Other Services'] : []),
      ],
      timelineSeries,
      serviceBreakdown,
    });
  } catch (error: any) {
    console.error('Error in /api/cost-explorer:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to load Cost Explorer data' },
      { status: 500 }
    );
  }
}
