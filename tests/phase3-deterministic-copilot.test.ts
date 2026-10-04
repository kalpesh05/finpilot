import assert from 'assert';
import { processCopilotQuery } from '../src/lib/ai/copilot-engine';
import { getRdsDeterministicContext } from '../src/lib/ai/deterministic-data-layer';
import { db } from '../src/lib/db';

export async function runPhase3DeterministicCopilotTests() {
  console.log('  🧪 Running Phase 3: Deterministic LLM Copilot & Zero-Hallucination Tests...');

  const savedKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  try {
    // Setup tenant
    const tenant = await db.tenant.findFirst();
    const tenantId = tenant ? tenant.id : 'demo-tenant';

  // ─── Test 1: Deterministic Data Layer Direct Verification ──────────────────
  const rdsContext = await getRdsDeterministicContext(tenantId);
  assert.strictEqual(rdsContext.monthlySpendUsd, 720.00, 'Current spend must be exactly $720.00');
  assert(rdsContext.spendSource.sourceApi.includes('AWS Cost Explorer'), 'Spend source must include AWS Cost Explorer');
  assert(rdsContext.telemetryMetrics.length > 0, 'CloudWatch metrics must be populated');
  assert.strictEqual(rdsContext.alternativeOptions[0].instanceClass, 'db.r7g.large', 'Alternative must be Graviton3 db.r7g.large');
  assert.strictEqual(rdsContext.alternativeOptions[0].monthlyCostUsd, 230.00, 'Alternative cost must be $230.00');
  assert.strictEqual(rdsContext.alternativeOptions[0].monthlySavingsUsd, 490.00, 'Net savings must be $490.00');

  // ─── Test 2: Copilot Query for RDS & ECS (Grounding & Audit Log) ───────────
  const rdsEcsRes = await processCopilotQuery(tenantId, 'What about RDS and ECS for production?');
  assert(rdsEcsRes.reply.includes('Verified Deterministic Telemetry'), 'Must include zero-hallucination telemetry section');
  assert(rdsEcsRes.reply.includes('$720.00/mo'), 'Must cite deterministic current spend');
  assert(rdsEcsRes.reply.includes('$230.00/mo'), 'Must cite deterministic alternative cost');
  assert(rdsEcsRes.reply.includes('+$490.00/mo'), 'Must cite deterministic net savings');
  assert(rdsEcsRes.reply.includes('820 IOPS'), 'Must cite real CloudWatch peak IOPS');
  assert(rdsEcsRes.verifiedFacts && rdsEcsRes.verifiedFacts.length >= 4, 'Must return structured verified facts array');
  assert(rdsEcsRes.loggedToolCalls && rdsEcsRes.loggedToolCalls.includes('COPILOT_TOOL_CALL:getRdsDeterministicContext'), 'Must return tool call identifier');

  // Verify tool call was persisted to PlatformAuditLog
  const auditEntry = await db.platformAuditLog.findFirst({
    where: {
      tenantId,
      action: 'COPILOT_TOOL_CALL:getRdsDeterministicContext',
    },
    orderBy: { timestamp: 'desc' },
  });
  assert(auditEntry !== null, 'PlatformAuditLog must contain COPILOT_TOOL_CALL entry');
  assert.strictEqual(auditEntry?.status, 'success', 'Audit entry status must be success');

  // ─── Test 3: RDS-Only Query Intent ─────────────────────────────────────────
  const rdsOnlyRes = await processCopilotQuery(tenantId, 'How should I optimize my RDS database?');
  assert(rdsOnlyRes.reply.includes('Amazon RDS & Aurora Architectural Sizing'), 'Must identify RDS database optimization intent');
  assert(rdsOnlyRes.reply.includes('gp3 Storage Upgrade'), 'Must recommend gp3 storage upgrade');
  assert(rdsOnlyRes.verifiedFacts && rdsOnlyRes.verifiedFacts.length > 0, 'Must include verified facts for RDS');

  // ─── Test 4: ECS & Fargate Serverless Containers ───────────────────────────
  const ecsRes = await processCopilotQuery(tenantId, 'How do I configure ECS and Fargate for cost?');
  assert(ecsRes.reply.includes('Amazon ECS & AWS Fargate FinOps Architecture'), 'Must identify ECS & Fargate intent');
  assert(ecsRes.reply.includes('Fargate Spot'), 'Must recommend Fargate Spot');
  assert(ecsRes.codeSnippet?.code.includes('FARGATE_SPOT'), 'Code snippet must include FARGATE_SPOT');

  // ─── Test 5: EC2 Rightsizing & Compute Waste ───────────────────────────────
  const ec2Res = await processCopilotQuery(tenantId, 'How do I rightsize overprovisioned EC2 instances?');
  assert(ec2Res.reply.includes('Amazon EC2 Compute Rightsizing & Modernization'), 'Must identify EC2 rightsizing intent');
  assert(ec2Res.reply.includes('Graviton3 Upgrade'), 'Must mention Graviton upgrade');
  assert(ec2Res.reply.includes('Automated Dev/Test Scheduling'), 'Must mention dev/test scheduling');
  assert(ec2Res.codeSnippet?.code.includes('modify-instance-attribute'), 'Must provide modify-instance AWS CLI command');

  // ─── Test 6: DynamoDB On-Demand vs Provisioned ─────────────────────────────
  const dynamoRes = await processCopilotQuery(tenantId, 'Explain DynamoDB on-demand vs provisioned capacity and GSIs');
  assert(dynamoRes.reply.includes('Amazon DynamoDB Performance & Cost Tuner'), 'Must identify DynamoDB intent');
  assert(dynamoRes.reply.includes('On-Demand vs Provisioned Capacity'), 'Must explain capacity modes');
  assert(dynamoRes.reply.includes('Standard-IA'), 'Must mention DynamoDB Standard-IA');

  // ─── Test 7: CloudWatch Sentinel & Log Retention ───────────────────────────
  const cwRes = await processCopilotQuery(tenantId, 'Why is CloudWatch so expensive? How to set retention?');
  assert(cwRes.reply.includes('AWS CloudWatch Cost Sentinel & Log Hygiene'), 'Must identify CloudWatch intent');
  assert(cwRes.reply.includes('Never Expire'), 'Must identify Never Expire waste');
  assert(cwRes.codeSnippet?.code.includes('put-retention-policy'), 'Must provide put-retention-policy CLI command');

  // ─── Test 8: AWS Lambda Serverless Power Tuning ────────────────────────────
  const lambdaRes = await processCopilotQuery(tenantId, 'How to reduce AWS Lambda costs and cold starts?');
  assert(lambdaRes.reply.includes('AWS Lambda Serverless Performance & Cost Optimization'), 'Must identify Lambda intent');
  assert(lambdaRes.reply.includes('Graviton2 (arm64)'), 'Must recommend Graviton2 arm64');
  assert(lambdaRes.codeSnippet?.code.includes('arm64'), 'Must configure arm64 architecture in code');

  // ─── Test 9: Elastic IP & IPv4 Charges ─────────────────────────────────────
  const eipRes = await processCopilotQuery(tenantId, 'What are idle Elastic IPs and public IPv4 charges?');
  assert(eipRes.reply.includes('Elastic IP (EIP) & Public IPv4 Cost Control'), 'Must identify EIP intent');
  assert(eipRes.reply.includes('$0.005/hour'), 'Must cite AWS $0.005/hr IPv4 charge');
  assert(eipRes.codeSnippet?.code.includes('release-address'), 'Must provide release-address CLI command');

  // ─── Test 10: AWS Budgets & Alert Governance ───────────────────────────────
  const budgetRes = await processCopilotQuery(tenantId, 'How do I set up AWS budget overrun alerts?');
  assert(budgetRes.reply.includes('AWS Budgets & Cost Overrun Governance'), 'Must identify budget alert intent');
  assert(budgetRes.codeSnippet?.code.includes('aws_budgets_budget'), 'Must provide Terraform budget');

  // ─── Test 11: General Doubt / High Bill Inquiry ────────────────────────────
  const highBillRes = await processCopilotQuery(tenantId, 'Why is my AWS bill so high and how do I reduce it?');
  assert(highBillRes.reply.includes('FinPilot Cloud Cost Reduction Playbook'), 'Must provide comprehensive playbook');
  assert(highBillRes.reply.includes('| **1. Storage** |'), 'Must include markdown comparison table');
  assert(highBillRes.verifiedFacts && highBillRes.verifiedFacts.length >= 3, 'Must ground in live account telemetry');

    console.log('  ✅ Phase 3: Deterministic LLM Copilot & Zero-Hallucination Tests Passed!');
  } finally {
    if (savedKey) process.env.GEMINI_API_KEY = savedKey;
  }
}
