import {
  CROSS_CLOUD_INSTANCE_CATALOG,
  CROSS_CLOUD_STORAGE_PARITY,
  NETWORK_EGRESS_PER_GB,
} from '../src/lib/migration/instance-catalog';
import {
  calculateWorkloadTco,
  generateCrossCloudTerraform,
  getDefaultMigrationTcoSummary,
} from '../src/lib/migration/tco-calculator';
import { WorkloadProfile } from '../src/lib/migration/types';
import { getOrCreateDefaultTenant } from '../src/lib/tenant';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runMigrationTcoTests() {
  console.log('  🧪 Running Multi-Cloud Migration & TCO Parity Tests...');

  // 1. Validate Instance Catalog Specifications & Discount Hierarchies
  assert(CROSS_CLOUD_INSTANCE_CATALOG.length >= 6, 'Expected >= 6 instance mappings in catalog');
  for (const item of CROSS_CLOUD_INSTANCE_CATALOG) {
    for (const provider of ['aws', 'gcp', 'azure'] as const) {
      const pricing = item[provider];
      assert(pricing.onDemandHourlyUsd > 0, `On-demand price must be > 0 for ${item.id} ${provider}`);
      assert(
        pricing.oneYearHourlyUsd < pricing.onDemandHourlyUsd,
        `1-Year rate must be cheaper than On-Demand for ${item.id} ${provider}`
      );
      assert(
        pricing.threeYearHourlyUsd < pricing.oneYearHourlyUsd,
        `3-Year rate must be cheaper than 1-Year for ${item.id} ${provider}`
      );
    }
  }
  console.log('    ✓ Cross-cloud instance catalog & 1Y/3Y commitment pricing tiers validated');

  // 2. Validate Storage & Egress Parity Tiers
  assert(CROSS_CLOUD_STORAGE_PARITY.length === 4, 'Expected 4 storage parity tiers');
  const blockGp = CROSS_CLOUD_STORAGE_PARITY.find((s) => s.category === 'block_gp');
  assert(!!blockGp, 'Block GP storage must exist');
  assert(blockGp!.aws.costPerGbMonthUsd === 0.08, 'AWS gp3 rate must be $0.08/GB-mo');
  assert(NETWORK_EGRESS_PER_GB.aws === 0.09, 'AWS egress rate must be $0.09/GB');
  console.log('    ✓ Block storage, object storage & network egress parity models validated');

  // 3. Validate Workload TCO Parity Calculations (On-Demand vs 3-Year)
  const workloadOd: WorkloadProfile = {
    instanceCount: 10,
    instanceMappingId: 'general-standard',
    blockStorageTb: 2,
    objectStorageTb: 10,
    internetEgressTbMonth: 5,
    commitmentPeriod: 'on_demand',
  };

  const calcOd = calculateWorkloadTco(workloadOd);
  assert(calcOd.providers.aws.totalMonthlyUsd > 500, 'AWS On-Demand monthly should exceed $500');
  assert(
    Math.abs(calcOd.providers.aws.threeYearTcoUsd - calcOd.providers.aws.totalMonthlyUsd * 36) < 1.0,
    '3-Year TCO must equal monthly * 36'
  );

  const workload3Y: WorkloadProfile = {
    ...workloadOd,
    commitmentPeriod: '3_year',
  };
  const calc3Y = calculateWorkloadTco(workload3Y);
  assert(
    calc3Y.providers.aws.totalMonthlyUsd < calcOd.providers.aws.totalMonthlyUsd,
    '3-Year commitment must be significantly cheaper than On-Demand'
  );
  console.log('    ✓ 3-Year TCO mathematical model & commitment discounts validated');

  // 4. Validate Migration Friction & Payback Economics
  assert(calc3Y.migrationEconomics.gcp.dataTransferEgressCostUsd > 0, 'Data transfer egress fee must be calculated');
  assert(calc3Y.migrationEconomics.gcp.totalMigrationFrictionCostUsd > 0, 'Total migration friction must be calculated');
  assert(calc3Y.migrationEconomics.gcp.paybackMonths > 0, 'Payback period must be positive');
  console.log('    ✓ Migration friction, parallel dual-run buffer & payback ROI validated');

  // 5. Validate Cross-Cloud Terraform HCL Generation
  const tf = generateCrossCloudTerraform(CROSS_CLOUD_INSTANCE_CATALOG[1], workload3Y);
  assert(tf.gcpHcl.includes('resource "google_compute_instance"'), 'GCP Terraform must include compute instance');
  assert(tf.gcpHcl.includes('resource "google_storage_bucket"'), 'GCP Terraform must include storage bucket');
  assert(tf.azureHcl.includes('resource "azurerm_linux_virtual_machine"'), 'Azure Terraform must include VM');
  assert(tf.azureHcl.includes('resource "azurerm_storage_account"'), 'Azure Terraform must include storage account');
  console.log('    ✓ 1-click cross-cloud Terraform IaC templates (GCP & Azure) validated');

  // 6. Validate Integration Summary
  const tenant = await getOrCreateDefaultTenant();
  const summary = getDefaultMigrationTcoSummary(tenant.id);
  assert(summary.providers.aws.totalMonthlyUsd > 0, 'AWS total monthly must be positive');
  assert(summary.providers.gcp.totalMonthlyUsd > 0, 'GCP total monthly must be positive');
  assert(summary.providers.azure.totalMonthlyUsd > 0, 'Azure total monthly must be positive');
  console.log('    ✓ Full multi-cloud migration TCO summary integration verified');
}
