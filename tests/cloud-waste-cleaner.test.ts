import {
  scanCloudWasteInventory,
  getCleanupScanSummary,
  DEFAULT_CLEANUP_POLICIES,
} from '../src/lib/cleanup/scanner';
import {
  generateBatchCleanupScript,
  executeSafeCleanupSimulation,
} from '../src/lib/cleanup/executor';
import { getOrCreateDefaultTenant } from '../src/lib/tenant';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runCloudWasteTests() {
  console.log('  🧪 Running Cloud Waste Garbage Collector & Safe-Cleaner Tests...');

  // 1. Validate Scanned Waste Inventory Across 6 Categories
  const items = scanCloudWasteInventory();
  assert(items.length >= 10, 'Expected at least 10 cloud waste items in inventory');

  const categories = new Set(items.map((i) => i.resourceType));
  assert(categories.has('ebs_volume'), 'Must include unattached EBS volumes');
  assert(categories.has('elastic_ip'), 'Must include idle Elastic IPs');
  assert(categories.has('ebs_snapshot'), 'Must include orphaned EBS snapshots');
  assert(categories.has('load_balancer'), 'Must include zombie load balancers');
  assert(categories.has('security_group'), 'Must include unused security groups');
  assert(categories.has('log_group'), 'Must include stale log groups');
  assert(categories.has('rds_proxy'), 'Must include idle RDS proxies');
  assert(categories.has('nat_gateway'), 'Must include idle NAT gateways');

  for (const item of items) {
    assert(!!item.cliDeleteCommand, `Delete CLI command missing for ${item.id}`);
    assert(!!item.rollbackCommand, `Rollback command missing for ${item.id}`);
    assert(item.ageDays > 0, `Age must be positive for ${item.id}`);
    if (item.resourceType === 'ebs_volume') {
      assert(
        item.preDeletionBackupCommand.includes('create-snapshot'),
        `Mandatory pre-deletion snapshot missing for ${item.id}`
      );
    }
  }
  console.log('    ✓ 8 waste categories (including RDS Proxy & NAT Gateways) and pre-deletion backup commands validated');

  // 2. Validate Waste Summary & Financial Mathematics
  const tenant = await getOrCreateDefaultTenant();
  const summary = getCleanupScanSummary(tenant.id);
  assert(summary.totalMonthlyWasteUsd > 150, 'Total monthly waste should exceed $150');
  assert(
    Math.abs(summary.totalAnnualWasteUsd - summary.totalMonthlyWasteUsd * 12) < 2.0,
    'Annual waste must equal monthly waste * 12'
  );
  assert(summary.wasteCountByType.ebs_volume >= 3, 'Expected >= 3 unattached EBS volumes');
  assert(summary.wasteCountByType.elastic_ip >= 3, 'Expected >= 3 idle Elastic IPs');
  assert(summary.policies.length >= 3, 'Default retention policies must be defined');
  console.log('    ✓ Recoverable monthly & annual financial calculations validated');

  // 3. Validate Batch Shell Script Playbook Generation
  const batchScript = generateBatchCleanupScript(items);
  assert(batchScript.includes('#!/usr/bin/env bash'), 'Bash shebang required');
  assert(batchScript.includes('set -euo pipefail'), 'Strict bash error handling required');
  assert(batchScript.includes('read -p'), 'Interactive confirmation prompt required');
  assert(batchScript.includes('aws ec2 create-snapshot'), 'Automated snapshot backup required in script');
  assert(batchScript.includes('aws ec2 delete-volume'), 'Volume deletion commands required');
  assert(batchScript.includes('aws ec2 release-address'), 'Elastic IP release commands required');
  console.log('    ✓ Production batch cleanup shell script & safety checks validated');

  // 4. Validate Safe Dry-Run Simulation & Audit Trail Persistence
  const selectedIds = [items[0].id, items[1].id];
  const simResult = await executeSafeCleanupSimulation(tenant.id, selectedIds);
  assert(simResult.success === true, 'Simulation must return success: true');
  assert(simResult.action === 'dry_run', 'Action must be dry_run');
  assert(simResult.itemsTargeted === 2, 'Targeted items count must be 2');
  assert(simResult.monthlySavingsUsd > 0, 'Monthly savings must be positive');
  assert(simResult.safetyGuarantee.includes('100% Read-Only Safety'), 'Safety guarantee must be stated');
  assert(simResult.auditLogId.startsWith('audit-clean-'), 'Audit log ID must be formatted');
  console.log('    ✓ 100% Read-Only dry-run simulation & audit trail validated');
}
