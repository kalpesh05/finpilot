import { getDrStrategies, auditTenantResilience, simulateChaosOutage } from '../src/lib/devops/resilience-engine';
import { getOrCreateDefaultTenant } from '../src/lib/tenant';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runResilienceTests() {
  console.log('  🧪 Running Multi-Region Resilience & Disaster Recovery Tests...');

  // 1. Test DR Strategies Ordering and RTO/RPO Consistency
  const strategies = getDrStrategies(3000);
  assert(strategies.length === 4, `Expected 4 DR strategies, got ${strategies.length}`);

  const cold = strategies.find((s) => s.name === 'Backup & Restore')!;
  const warm = strategies.find((s) => s.name === 'Warm Standby')!;
  const activeActive = strategies.find((s) => s.name === 'Active-Active Multi-Region')!;

  assert(cold.rtoMinutes > warm.rtoMinutes, 'Cold standby RTO must be greater than warm standby');
  assert(warm.rtoMinutes > activeActive.rtoMinutes, 'Warm standby RTO must be greater than active-active');
  assert(activeActive.monthlyOverheadUsd > warm.monthlyOverheadUsd, 'Active-active must cost more than warm standby');
  assert(warm.isCurrentRecommended === true, 'Warm standby should be default recommended for enterprise SaaS');

  // 2. Test Tenant Resilience Audit
  const tenant = await getOrCreateDefaultTenant();
  const report = await auditTenantResilience(tenant.id);

  assert(report.overallScore > 50 && report.overallScore <= 100, `Score must be between 50-100, got ${report.overallScore}`);
  assert(report.spofCount >= 2, `Expected at least 2 SPOFs, got ${report.spofCount}`);
  assert(report.crossAzLeakageUsd > 0, `Expected cross-AZ leakage > 0, got ${report.crossAzLeakageUsd}`);
  assert(report.crossAzTrafficGb > 1000, `Expected > 1TB cross-AZ traffic, got ${report.crossAzTrafficGb}`);

  const rdsSpof = report.spofFindings.find((s) => s.resourceType === 'aws_db_instance');
  assert(!!rdsSpof, 'Expected Single-AZ RDS SPOF finding');
  assert(rdsSpof?.severity === 'critical', 'Single-AZ RDS must have critical severity');
  assert(rdsSpof?.remediationPlaybook.terraform.includes('multi_az = true'), 'Terraform playbook must include multi_az = true');

  // 3. Test Chaos Outage Simulation (AZ Blackout)
  const azLossSim = simulateChaosOutage({
    failureType: 'az_loss',
    targetAz: 'ap-southeast-1a',
    hourlyRevenueLossUsd: 6000,
  });

  assert(azLossSim.overallHealth === 'degraded', `Expected degraded health on AZ loss, got ${azLossSim.overallHealth}`);
  assert(azLossSim.estimatedDowntimeMinutes > 10, 'Expected > 10m downtime on AZ loss');
  assert(azLossSim.estimatedFinancialLossUsd > 1000, `Expected financial loss > $1000, got ${azLossSim.estimatedFinancialLossUsd}`);
  assert(azLossSim.workloadImpacts.length >= 3, 'Expected at least 3 workload impacts evaluated');

  // 4. Test Chaos Outage Simulation (Regional Failure)
  const regionOutage = simulateChaosOutage({
    failureType: 'region_degradation',
    hourlyRevenueLossUsd: 10000,
  });

  assert(regionOutage.overallHealth === 'outage', 'Expected outage health on full regional loss');
  assert(regionOutage.estimatedDowntimeMinutes >= 60, 'Expected >= 60m recovery on regional loss');

  console.log('  ✅ Multi-Region Resilience & Disaster Recovery Tests Passed!');
}

if (require.main === module) {
  runResilienceTests().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
