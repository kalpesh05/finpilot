import assert from 'assert';
import { processCopilotQuery } from '../src/lib/ai/copilot-engine';
import { db } from '../src/lib/db';

export async function runCopilotTests() {
  console.log('  🧪 Running AI FinOps Copilot Engine Tests...');

  // Query tenant ID from DB
  const tenant = await db.tenant.findFirst();
  const tenantId = tenant ? tenant.id : 'demo-tenant';

  // Test 1: Anomaly Intent
  const spikeRes = await processCopilotQuery(tenantId, 'Why did our spend spike recently?');
  assert(spikeRes.reply.includes('Spend Anomaly Analysis'), 'Must identify spend anomaly intent');
  assert(spikeRes.codeSnippet !== undefined, 'Must provide remediation command');
  assert(spikeRes.suggestions.length > 0, 'Must provide follow-up suggestions');

  // Test 2: Quick-Wins & Terraform Intent
  const quickWinRes = await processCopilotQuery(tenantId, 'Show me quick wins and generate terraform code');
  assert(quickWinRes.reply.includes('gp2 ➔ gp3 Modernization'), 'Must identify gp2/gp3 quick win');
  assert.strictEqual(quickWinRes.codeSnippet?.language, 'hcl');
  assert(quickWinRes.codeSnippet?.code.includes('aws_ebs_volume'), 'Must generate Terraform code');

  // Test 3: Savings Plans Intent
  const spRes = await processCopilotQuery(tenantId, 'How much can we save with Savings Plans?');
  assert(spRes.reply.includes('Compute Savings Plans'), 'Must identify Savings Plans intent');
  assert(spRes.reply.includes('28% off On-Demand'), 'Must cite 28% discount');

  // Test 4: Kubernetes Intent
  const k8sRes = await processCopilotQuery(tenantId, 'Analyze our kubernetes cluster waste');
  assert(k8sRes.reply.includes('Kubernetes (EKS) Cost'), 'Must identify Kubernetes intent');
  assert.strictEqual(k8sRes.codeSnippet?.language, 'yaml');

  console.log('  ✅ AI FinOps Copilot Engine Tests Passed!');
}
