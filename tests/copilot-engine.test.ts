import assert from 'assert';
import { processCopilotQuery } from '../src/lib/ai/copilot-engine';
import { db } from '../src/lib/db';

export async function runCopilotTests() {
  console.log('  🧪 Running AI FinOps Copilot Engine Tests...');

  const savedKey = process.env.GEMINI_API_KEY;
  const savedGroq = process.env.GROQ_API_KEY;
  delete process.env.GEMINI_API_KEY;
  delete process.env.GROQ_API_KEY;

  try {
    // Tenant ID for test run
    const tenantId = 'demo-tenant';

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

  // Test 8: RDS Storage Sizing & Space Reclamation Intent (<30% db usage)
  const rdsReclaimRes = await processCopilotQuery(
    tenantId,
    'our RDS is huge but db usage is less than 30%, how to reclaim space?'
  );
  assert(rdsReclaimRes.reply.includes('RDS Storage Sizing & Space Reclamation'), 'Must identify RDS storage reclaim intent');
  assert(rdsReclaimRes.reply.includes('Why AWS Doesn\'t Allow In-Place Downsizing') || rdsReclaimRes.reply.includes('InvalidParameterCombination'), 'Must explain AWS one-way storage constraint');
  assert(rdsReclaimRes.reply.includes('Blue/Green Deployment'), 'Must provide Blue/Green zero-downtime playbook');
  assert(rdsReclaimRes.codeSnippet?.code.includes('aws_db_instance') || rdsReclaimRes.codeSnippet?.language === 'hcl', 'Must provide code snippet');
  assert(rdsReclaimRes.loggedToolCalls?.includes('COPILOT_TOOL_CALL:generateRdsStorageReclaimPlaybook'), 'Must log tool execution');

  // Test 9: Zero-DevOps Autonomous Server Operations Intent
  const zeroDevOpsRes = await processCopilotQuery(
    tenantId,
    'aim is make devops work minimum to 0 where developer can also do server stuff and take proper decision'
  );
  assert(zeroDevOpsRes.reply.includes('Zero-DevOps Server Operations Playbook'), 'Must identify zero-devops developer playbook');
  assert(zeroDevOpsRes.reply.includes('AWS SSM Session Manager') || zeroDevOpsRes.reply.includes('start-session'), 'Must provide keyless SSM access');
  assert(zeroDevOpsRes.reply.includes('Zero-Downtime Server & Database Restarts'), 'Must provide zero-downtime restart procedure');
  // Test 10: Compute instances using IPv4 and IPv6 migration intent (with typo "insatce")
  const ipv4Res = await processCopilotQuery(
    tenantId,
    'can you check all insatce where we using ipv4 and can use ipv6'
  );
  assert(ipv4Res.reply.includes('Instances Using Public IPv4 & IPv6 Dual-Stack Migration Potential'), 'Must identify instance IPv4/IPv6 audit intent');
  assert(ipv4Res.reply.includes('redis_server') && ipv4Res.reply.includes('dev9server'), 'Must list specific instances');
  assert(ipv4Res.reply.includes('$18.25/month') || ipv4Res.reply.includes('$3.65/month'), 'Must compute Public IPv4 surcharge');
  assert(ipv4Res.reply.includes('Dual-Stack') && ipv4Res.reply.includes('SSM Session Manager'), 'Must recommend Dual-Stack IPv6 + SSM');
  assert(ipv4Res.codeSnippet !== undefined, 'Must provide automation code snippet');
  assert(ipv4Res.verifiedFacts && ipv4Res.verifiedFacts.length > 0, 'Must provide verified facts');
  assert(ipv4Res.suggestions.length > 0, 'Must provide actionable suggestions');

  console.log('  ✅ AI FinOps Copilot Engine Tests Passed!');
  } finally {
    if (savedKey) process.env.GEMINI_API_KEY = savedKey;
    if (savedGroq) process.env.GROQ_API_KEY = savedGroq;
  }
}
