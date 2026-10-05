import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { dispatchFinOpsAlert, sendDirectWebhook, FinOpsAlertEvent } from '@/lib/alerts/alert-dispatcher';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const body = await req.json().catch(() => ({}));
    const { scenario = 'spike', customWebhookUrl, customType = 'discord' } = body;

    let event: FinOpsAlertEvent;

    switch (scenario) {
      case 'zombie':
        event = {
          id: `alert-zombie-${Date.now()}`,
          eventType: 'zombie_asset',
          severity: 'warning',
          title: 'Ghost / Zombie Resources Detected Across Secondary Regions',
          summary: 'Multi-Region scanner detected 3 abandoned resources (unattached EBS in us-west-2, idle Elastic IP in eu-west-1, stopped EC2 in us-east-2) draining $22.05/month with zero active traffic.',
          financialImpactUsd: 22.05,
          resourceId: 'vol-08f3e21a9c4b2d10',
          remediationPlaybook: 'aws ec2 delete-volume --region us-west-2 --volume-id vol-08f3e21a9c4b2d10',
          fields: [
            { label: 'Zombie Regions', value: 'us-west-2 (Oregon), eu-west-1 (Ireland), us-east-2 (Ohio)' },
            { label: 'Asset Types', value: '150GB gp3 Volume, Idle Public IPv4, Stopped t3.medium' },
            { label: 'Unbudgeted Drain', value: '$22.05/mo ($264.60/yr)' },
            { label: 'Safety Level', value: 'Safe (Non-Breaking Deletion with Snapshot)' },
          ],
          ctaUrl: '/cleanup',
          ctaText: 'Open Cloud Waste Safe-Cleaner',
        };
        break;

      case 'budget':
        event = {
          id: `alert-budget-${Date.now()}`,
          eventType: 'budget_alarm',
          severity: 'critical',
          title: 'Monthly Budget Limit Exceeded (108%)',
          summary: 'Your AWS Production account has crossed the 100% budget threshold. Total current spend is $5,420 vs $5,000 budget.',
          financialImpactUsd: 420.0,
          fields: [
            { label: 'Budget Name', value: 'Production-Infrastructure-Cap' },
            { label: 'Allocated Limit', value: '$5,000.00/mo' },
            { label: 'Current Spend', value: '$5,420.00/mo' },
            { label: 'Projected Month-End', value: '$6,150.00/mo' },
          ],
          ctaUrl: '/',
          ctaText: 'Inspect Budget Breach',
        };
        break;

      case 'spof':
        event = {
          id: `alert-spof-${Date.now()}`,
          eventType: 'spof_detected',
          severity: 'critical',
          title: 'Single Point of Failure Detected on RDS',
          summary: 'Database "prod-postgres-db" in ap-southeast-1a lacks Multi-AZ failover replication. SRE SLA at risk.',
          financialImpactUsd: 49.64,
          resourceId: 'prod-postgres-db',
          remediationPlaybook: 'aws rds modify-db-instance --db-instance-identifier prod-postgres-db --multi-az --apply-immediately',
          fields: [
            { label: 'Vulnerability', value: 'Single-AZ Database Host' },
            { label: 'SLA Risk', value: '99.5% (Non-Compliant with Enterprise SLA)' },
            { label: 'Remediation Cost', value: '+$49.64/mo' },
          ],
          ctaUrl: '/resilience',
          ctaText: 'View 1-Click Terraform Fix',
        };
        break;

      case 'drift':
        event = {
          id: `alert-drift-${Date.now()}`,
          eventType: 'drift_detected',
          severity: 'warning',
          title: 'Shadow Infrastructure Discovered in ap-southeast-1',
          summary: 'An unmanaged 500GB EBS volume "analytics-temp-disk" was created manually in the AWS Console outside of Terraform.',
          financialImpactUsd: 50.0,
          resourceId: 'vol-098e4f1a23b5c',
          fields: [
            { label: 'Resource Type', value: 'aws_ebs_volume' },
            { label: 'Drift Category', value: 'Orphan Zombie Storage' },
            { label: 'Leakage Rate', value: '$50.00/month unbudgeted' },
          ],
          ctaUrl: '/iac',
          ctaText: 'Generate terraform import',
        };
        break;

      case 'quick_win':
        event = {
          id: `alert-qw-${Date.now()}`,
          eventType: 'quick_win',
          severity: 'info',
          title: 'Instant FinOps Quick Win Available: Save $140/mo',
          summary: '8 legacy gp2 EBS volumes can be upgraded to gp3 with zero downtime, cutting storage costs by 20%.',
          financialImpactUsd: -140.0,
          fields: [
            { label: 'Optimization', value: 'Migrate gp2 -> gp3' },
            { label: 'Downtime', value: '0 Seconds (Online EBS Elastic Volume)' },
            { label: 'Annualized ROI', value: '+$1,680.00/year savings' },
          ],
          ctaUrl: '/devops',
          ctaText: 'Execute 1-Click Migration',
        };
        break;

      case 'spike':
      default:
        event = {
          id: `alert-spike-${Date.now()}`,
          eventType: 'cost_spike',
          severity: 'critical',
          title: 'Runaway NAT Gateway Egress Spike (+184%)',
          summary: 'Inter-AZ NAT Gateway traffic in ap-southeast-1 has surged from $12/day to $118/day due to unbudgeted cross-AZ container telemetry.',
          financialImpactUsd: 3180.0,
          resourceId: 'nat-028f891b9213',
          fields: [
            { label: 'Service', value: 'Amazon VPC / NAT Gateway' },
            { label: 'Daily Baseline', value: '$12.40/day' },
            { label: 'Spike Level', value: '$118.50/day' },
            { label: 'Risk Factor', value: '3.4σ Statistical Anomaly' },
          ],
          ctaUrl: '/anomalies',
          ctaText: 'Run Root-Cause Postmortem',
        };
        break;
    }

    // Direct custom webhook delivery if URL provided
    if (customWebhookUrl) {
      const directResult = await sendDirectWebhook(customWebhookUrl, customType, event);
      return NextResponse.json({
        success: directResult.success,
        event,
        dispatchedCount: 1,
        results: [directResult],
        isDirectCustom: true,
      });
    }

    const dispatchResults = await dispatchFinOpsAlert(tenant.id, event);

    return NextResponse.json({
      success: true,
      event,
      dispatchedCount: dispatchResults.length,
      results: dispatchResults,
    });
  } catch (error: any) {
    console.error('Error dispatching test alert:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
