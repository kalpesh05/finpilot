import assert from 'assert';
import { GoogleCloudProvider } from '../src/lib/providers/gcp';
import { AzureCloudProvider } from '../src/lib/providers/azure';
import { getCrossCloudSummary } from '../src/lib/providers/multicloud-manager';
import { db } from '../src/lib/db';

export async function runMultiCloudTests() {
  console.log('  🧪 Running Multi-Cloud Framework (GCP & Azure) Tests...');

  // 1. Google Cloud Provider
  const gcp = new GoogleCloudProvider();
  const gcpData = await gcp.fetchMonthlySpend();
  assert(gcpData.totalUsd > 0, 'GCP total spend must be > 0');
  assert(gcpData.services.length >= 5, 'GCP must return at least 5 core services');
  assert(gcpData.services.some((s) => s.serviceName.includes('BigQuery')), 'GCP must include BigQuery');

  const gcpRecs = await gcp.fetchOptimizationRecommendations();
  assert(gcpRecs.length > 0, 'GCP must return optimization recommendations');
  assert(gcpRecs.some((r) => r.title.includes('Committed Use Discounts')), 'Must recommend GCP CUDs');

  // 2. Microsoft Azure Provider
  const azure = new AzureCloudProvider();
  const azureData = await azure.fetchMonthlySpend();
  assert(azureData.totalUsd > 0, 'Azure total spend must be > 0');
  assert(azureData.services.length >= 5, 'Azure must return at least 5 core services');
  assert(azureData.services.some((s) => s.serviceName.includes('Virtual Machines')), 'Azure must include VMs');

  const azureRecs = await azure.fetchOptimizationRecommendations();
  assert(azureRecs.length > 0, 'Azure must return recommendations');
  assert(azureRecs.some((r) => r.title.includes('Azure Hybrid Benefit')), 'Must recommend Azure Hybrid Benefit');

  // 3. Unified Cross-Cloud Aggregator
  const tenant = await db.tenant.findFirst().catch(() => null);
  const tenantId = tenant ? tenant.id : 'demo-tenant';
  const crossCloudSummary = await getCrossCloudSummary(tenantId);

  assert(crossCloudSummary.totalSpendUsd > 0, 'Total multi-cloud spend must be > 0');
  assert(crossCloudSummary.providerTotals.aws > 0, 'AWS total must be > 0');
  assert(crossCloudSummary.providerTotals.gcp > 0, 'GCP total must be > 0');
  assert(crossCloudSummary.providerTotals.azure > 0, 'Azure total must be > 0');

  const totalPercentage =
    crossCloudSummary.providerPercentages.aws +
    crossCloudSummary.providerPercentages.gcp +
    crossCloudSummary.providerPercentages.azure;
  assert.strictEqual(totalPercentage, 100, 'Provider percentages must sum exactly to 100%');
  assert(crossCloudSummary.services.length >= 10, 'Must aggregate services across clouds');
  assert(crossCloudSummary.recommendations.length >= 5, 'Must aggregate cross-cloud recommendations');

  console.log('  ✅ Multi-Cloud Framework (GCP & Azure) Tests Passed!');
}
