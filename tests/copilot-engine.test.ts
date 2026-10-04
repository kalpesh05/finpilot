import assert from 'assert';
import { processCopilotQuery } from '../src/lib/ai/copilot-engine';
import { db } from '../src/lib/db';

export async function runCopilotTests() {
  console.log('  🧪 Running AI FinOps Copilot Engine Tests...');

  const savedKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  try {
    // Query tenant ID from DB
    const tenant = await db.tenant.findFirst().catch(() => null);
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

  // Test 5: RDS and ECS for Production Intent (User Query with Typo tolerance)
  const rdsEcsRes = await processCopilotQuery(tenantId, 'what about RDS and ECS for profuction');
  assert(rdsEcsRes.reply.includes('RDS & ECS Production Architecture'), 'Must identify RDS & ECS production architecture intent');
  assert(rdsEcsRes.reply.includes('Multi-AZ'), 'Must mention Multi-AZ high availability');
  assert(rdsEcsRes.reply.includes('Graviton3'), 'Must recommend Graviton3 price-performance');
  assert(rdsEcsRes.reply.includes('RDS Proxy'), 'Must recommend RDS Proxy for ECS connection pooling');
  assert(rdsEcsRes.codeSnippet !== undefined, 'Must provide Terraform code snippet');
  assert.strictEqual(rdsEcsRes.codeSnippet?.language, 'hcl');
  assert(rdsEcsRes.codeSnippet?.code.includes('aws_db_instance'), 'Terraform must include RDS instance');
  assert(rdsEcsRes.codeSnippet?.code.includes('aws_ecs_task_definition'), 'Terraform must include ECS task');
  assert(rdsEcsRes.suggestions.length > 0, 'Must provide contextual suggestions');
  assert(rdsEcsRes.referencedLinks && rdsEcsRes.referencedLinks.length > 0, 'Must provide deep links to platform');

  // Test 6: Data Transfer Cost Radar Intent
  const dtRes = await processCopilotQuery(tenantId, 'How to reduce data transfer and NAT Gateway costs');
  assert(dtRes.reply.includes('Data Transfer & Egress Cost Radar'), 'Must identify data transfer intent');
  assert(dtRes.reply.includes('VPC Endpoints'), 'Must explain VPC Endpoints');

  // Test 7: Route-Aware Tab Guide Intent
  const routeRes = await processCopilotQuery(tenantId, 'Explain this page and how it helps', {
    route: '/data-transfer',
  });
  assert(routeRes.reply.includes('Data Transfer Radar'), 'Must identify active route guide');

  console.log('  ✅ AI FinOps Copilot Engine Tests Passed!');
  } finally {
    if (savedKey) process.env.GEMINI_API_KEY = savedKey;
  }
}
