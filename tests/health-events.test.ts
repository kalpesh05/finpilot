import {
  getHealthEventsSummary,
  getEventByArn,
  filterEvents,
  MOCK_HEALTH_EVENTS,
} from '../src/lib/health-events/health-engine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runHealthEventsTests() {
  console.log('  🧪 Running AWS Health & Deprecation Sentinel Tests...');

  // 1. Validate Health Events Summary & Financial Risk Aggregations
  const enterpriseSummary = getHealthEventsSummary('business_enterprise');
  assert(enterpriseSummary.events.length === 6, 'Expected 6 enterprise AWS Health events');
  assert(enterpriseSummary.totalOpenEvents >= 5, 'Must have at least 5 open/upcoming events');
  assert(enterpriseSummary.criticalUrgentCount >= 1, 'Must detect at least 1 critical urgent event');
  assert(enterpriseSummary.scheduledMaintenances >= 2, 'Must detect at least 2 scheduled maintenance changes');
  assert(enterpriseSummary.upcomingDeprecations >= 3, 'Must detect at least 3 deprecation account notifications');

  // Financial liability aggregation ($288 RDS + $432 EKS = $720/mo extended support)
  assert(enterpriseSummary.totalFinancialExposureUsd > 1500, 'Total financial exposure including outage risk must exceed $1,500');
  assert(enterpriseSummary.overallHealthScore >= 60 && enterpriseSummary.overallHealthScore <= 95, 'Fleet health score must be between 60 and 95');
  console.log('    ✓ Event inventory, health scoring, and financial liability metrics validated');

  // 2. Validate Specific Event Types & Urgency Classifications
  const ec2Retirement = enterpriseSummary.events.find(
    (e) => e.eventTypeCode === 'AWS_EC2_PERSISTENT_INSTANCE_RETIREMENT_SCHEDULED'
  );
  assert(!!ec2Retirement, 'EC2 persistent instance retirement event must exist');
  assert(ec2Retirement!.urgency === 'critical', 'EC2 hardware degradation must be critical urgency');
  assert(ec2Retirement!.daysRemaining === 6, 'EC2 instance must retire in 6 days');
  assert(ec2Retirement!.affectedEntities[0].entityValue === 'i-0a8b9c1d2e3f4g', 'Must pinpoint instance i-0a8b9c1d2e3f4g');

  const rdsDeprecation = enterpriseSummary.events.find(
    (e) => e.eventTypeCode === 'AWS_RDS_DATABASE_VERSION_DEPRECATION'
  );
  assert(!!rdsDeprecation, 'RDS MySQL 5.7 deprecation event must exist');
  assert(rdsDeprecation!.financialImpact.estimatedCostUsd === 288.0, 'RDS extended support surcharge must be $288.00/mo');
  assert(rdsDeprecation!.affectedEntities.length === 2, 'Must affect primary and replica DB instances');

  const eksDeprecation = enterpriseSummary.events.find(
    (e) => e.eventTypeCode === 'AWS_EKS_KUBERNETES_VERSION_EOL'
  );
  assert(!!eksDeprecation, 'EKS Kubernetes 1.27 EOL event must exist');
  assert(eksDeprecation!.financialImpact.estimatedCostUsd === 432.0, 'EKS extended support surcharge must be $432.00/mo');
  console.log('    ✓ Critical hardware retirements, RDS deprecations, and EKS EOL signals validated');

  // 3. Validate Support-Tier Detection & Graceful Fallback (PRD §8)
  assert(enterpriseSummary.supportTier.tier === 'business_enterprise', 'Enterprise tier must be set');
  assert(enterpriseSummary.supportTier.personalizedEventsAvailable === true, 'Enterprise tier must have direct Health API access');

  const basicSummary = getHealthEventsSummary('basic_developer');
  assert(basicSummary.supportTier.tier === 'basic_developer', 'Basic tier must be set');
  assert(basicSummary.supportTier.personalizedEventsAvailable === false, 'Basic tier must gracefully restrict personalized resource APIs');
  assert(basicSummary.supportTier.reason.includes('Basic/Developer Support'), 'Must provide clear support-tier guidance');
  console.log('    ✓ Support-tier detection (Business vs Basic) & graceful degradation verified');

  // 4. Validate Zero-Downtime Remediation Playbooks & IaC
  for (const event of enterpriseSummary.events) {
    assert(!!event.remediation.cliSnippet, `Event ${event.eventTypeCode} must have an AWS CLI snippet`);
    assert(!!event.remediation.consoleSteps && event.remediation.consoleSteps.length > 0, `Event ${event.eventTypeCode} must have console steps`);
    assert(event.remediation.zeroDowntimePossible === true, `Event ${event.eventTypeCode} must support zero-downtime remediation`);
    assert(event.remediation.estimatedEffortMinutes > 0, `Event ${event.eventTypeCode} must have an estimated effort`);
  }
  assert(ec2Retirement!.remediation.cliSnippet.includes('aws ec2 stop-instances'), 'EC2 playbook must include stop-instances command');
  assert(ec2Retirement!.remediation.cliSnippet.includes('aws ec2 start-instances'), 'EC2 playbook must include start-instances command');
  assert(rdsDeprecation!.remediation.cliSnippet.includes('create-blue-green-deployment'), 'RDS playbook must use blue-green deployment');
  console.log('    ✓ 1-click zero-downtime remediation playbooks & CLI commands verified');

  // 5. Validate Deprecation Countdown Radar & Regional Status Grid
  assert(enterpriseSummary.deprecationRadar.length === 4, 'Must define 4 technologies in deprecation radar');
  const mysqlRadar = enterpriseSummary.deprecationRadar.find((d) => d.id === 'dep-mysql-57');
  assert(!!mysqlRadar, 'MySQL 5.7 must exist in deprecation radar');
  assert(mysqlRadar!.daysRemaining === 18, 'MySQL 5.7 must have 18 days remaining');
  assert(mysqlRadar!.totalMonthlyRiskUsd === 288.0, 'MySQL risk must be $288.00/mo');

  assert(enterpriseSummary.regionalStatus.length === 4, 'Must monitor 4 core AWS regions');
  for (const region of enterpriseSummary.regionalStatus) {
    assert(region.status === 'operational', `Region ${region.regionCode} must be operational`);
    assert(region.latencyMs > 0 && region.latencyMs < 300, `Region ${region.regionCode} latency must be healthy`);
  }
  console.log('    ✓ Deprecation countdown radar mathematics and regional AWS status verified');

  // 6. Validate Event Filtering and ARN Lookup
  const criticalOnly = filterEvents({ urgency: 'critical' });
  assert(criticalOnly.length >= 1, 'Filter by urgency critical must return at least 1 event');
  for (const e of criticalOnly) {
    assert(e.urgency === 'critical', 'All returned events must be critical');
  }

  const foundByArn = getEventByArn(ec2Retirement!.arn);
  assert(!!foundByArn && foundByArn.arn === ec2Retirement!.arn, 'Event lookup by ARN must match exactly');
  console.log('    ✓ Multi-criteria event filtering and unique ARN lookups verified');

  console.log('  ✅ AWS Health & Deprecation Sentinel tests passed successfully!\n');
}
