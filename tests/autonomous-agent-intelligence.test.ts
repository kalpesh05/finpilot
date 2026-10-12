import assert from 'assert';
import { processCopilotQuery } from '../src/lib/ai/copilot-engine';
import { getRdsDeterministicContext } from '../src/lib/ai/deterministic-data-layer';
import { inspectResourceSchedules } from '../src/lib/aws/scheduler-client';
import { db } from '../src/lib/db';

export async function runAutonomousAgentIntelligenceTests() {
  console.log('  🧪 Running Autonomous Agent & Blast-Radius Intelligence Tests...');

  const savedKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  try {
    const tenant = await db.tenant.findFirst().catch(() => null);
    const tenantId = tenant ? tenant.id : 'demo-tenant';

    // Test 1: Deletion & Mutation Blast-Radius Assessment ("Are you sure?" / "What could happen?")
    console.log('    1. Testing Mutation & Deletion Blast-Radius Impact Assessment...');
    const deleteImpactRes = await processCopilotQuery(
      tenantId,
      'Are you sure we should delete this unattached volume? What happens if we do this?'
    );
    assert(deleteImpactRes.reply.includes('Pre-Flight Impact & Blast-Radius Assessment'), 'Must provide blast-radius analysis');
    assert(deleteImpactRes.reply.includes('What Could Happen'), 'Must explain consequences of deletion');
    assert(deleteImpactRes.blastRadiusCard !== undefined, 'Must provide structured blastRadiusCard');
    assert.strictEqual(deleteImpactRes.blastRadiusCard?.requiresUserConfirmation, true, 'Must require user confirmation');
    assert(deleteImpactRes.blastRadiusCard?.dependenciesChecked.length > 0, 'Must check internal dependencies');
    assert(deleteImpactRes.inspectionSteps && deleteImpactRes.inspectionSteps.length > 0, 'Must return internal inspection steps');

    // Test 2: Standby Server Schedule Awareness (Recognizing existing schedules)
    console.log('    2. Testing Standby Server Schedule Awareness...');
    const standbyRes = await processCopilotQuery(
      tenantId,
      'What about start and stop schedule for our standby server?'
    );
    assert(standbyRes.reply.includes('Active Schedule Verified on Standby Server'), 'Must recognize existing standby schedule');
    assert(standbyRes.reply.includes('No Duplicate Configuration Needed'), 'Must advise against redundant schedule');
    assert(standbyRes.inspectionSteps && standbyRes.inspectionSteps.length > 0, 'Must return autonomous inspection trace');

    // Test 2b: ECS Scheduled Task Awareness (Recognizing existing EventBridge rule on ECS)
    console.log('    2b. Testing ECS Scheduled Task Awareness...');
    const ecsRes = await processCopilotQuery(
      tenantId,
      'Can you set up an EventBridge schedule to run our ECS task or stop container on off-hours?'
    );
    assert(ecsRes.reply.includes('Active Schedule Verified on Amazon ECS Task'), 'Must recognize existing ECS schedule');
    assert(ecsRes.reply.includes('No Duplicate Configuration Needed'), 'Must advise against duplicate ECS schedule rule');
    assert(ecsRes.inspectionSteps && ecsRes.inspectionSteps.length > 0, 'Must include internal inspection steps for ECS');

    // Test 2c: Pre-Flight Server Attachment / Binding Investigation
    console.log('    2c. Testing Pre-Flight Server Binding & Attachment Investigation...');
    const bindRes = await processCopilotQuery(
      tenantId,
      'Can we bind this extra volume or add it to our server? Check what could happen before doing it'
    );
    assert(bindRes.reply.includes('Pre-Flight Impact & Blast-Radius Assessment'), 'Must provide blast-radius assessment before binding');
    assert(bindRes.reply.includes('Availability Zone Match'), 'Must check AZ matching before binding');
    assert(bindRes.blastRadiusCard !== undefined, 'Must return blastRadiusCard for binding');
    assert.strictEqual(bindRes.blastRadiusCard?.action, 'update', 'Action must be update');
    assert.strictEqual(bindRes.blastRadiusCard?.requiresUserConfirmation, true, 'Must require confirmation before binding');

    // Test 3: Standby schedule inspector client directly
    console.log('    3. Testing inspectResourceSchedules helper directly...');
    const schedAudit = await inspectResourceSchedules({
      resourceId: 'standby-server-01',
      resourceType: 'ec2',
      region: 'ap-southeast-1',
      tags: { Environment: 'standby', AutoStop: 'enabled' },
    });
    assert.strictEqual(schedAudit.hasActiveSchedule, true, 'Must detect active schedule on standby server');
    assert(schedAudit.schedules.length > 0, 'Must return discovered schedules');

    // Test 4: Graviton-Awareness in Deterministic Data Layer
    console.log('    4. Testing Graviton-Awareness in Deterministic Context...');
    const rdsContext = await getRdsDeterministicContext(tenantId);
    assert(rdsContext.currentSpec.instanceClass !== undefined, 'Instance class spec must be populated');
    assert(rdsContext.alternativeOptions.length > 0, 'Alternative options must be present');

    // Test 6: Universal AWS Services Coverage (ElastiCache, CloudFront, Route53, IAM, OpenSearch)
    console.log('    6. Testing Universal AWS Service Coverage...');
    const redisRes = await processCopilotQuery(tenantId, 'How can we optimize our Redis ElastiCache cluster?');
    assert(redisRes.reply.includes('ElastiCache'), 'Must identify ElastiCache');
    assert(redisRes.reply.includes('Graviton3'), 'Must propose Graviton node modernization');
    assert(redisRes.inspectionSteps && redisRes.inspectionSteps.length > 0, 'Must include internal inspection steps');

    const cdnRes = await processCopilotQuery(tenantId, 'How to reduce CloudFront CDN egress fees?');
    assert(cdnRes.reply.includes('CloudFront'), 'Must identify CloudFront');
    assert(cdnRes.reply.includes('Origin Shield'), 'Must discuss Origin Shield and price classes');

    const iamRes = await processCopilotQuery(tenantId, 'Audit our IAM least privilege and role security');
    assert(iamRes.reply.includes('IAM'), 'Must identify IAM');
    assert(iamRes.reply.includes('least-privilege'), 'Must discuss least privilege');

    // Test 7: Multimodal Attachment Options Ingestion
    console.log('    7. Testing Multimodal Attachment Options Ingestion...');
    const multiModalRes = await processCopilotQuery(tenantId, 'Analyze this AWS architecture diagram', {
      attachments: [
        {
          id: 'att-1',
          type: 'image',
          dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
          name: 'architecture_diagram.png',
          size: 1024,
          mimeType: 'image/png',
        },
      ],
    });
    assert(multiModalRes.reply.length > 0, 'Must produce structured architectural reply with image attachment');

    // Test 8: Why FinPilot / FinOps vs AWS Inbuilt Comparison
    console.log('    8. Testing Why FinPilot vs AWS Inbuilt Comparison...');
    const compareRes = await processCopilotQuery(tenantId, 'Why should we use finops platform instead of aws inbuilt cost explorer?');
    assert(compareRes.reply.includes('Why FinPilot Instead of Inbuilt AWS Tools'), 'Must provide structured comparison');
    assert(compareRes.reply.includes('1-Click Autopilot'), 'Must mention 1-click execution');
    assert(compareRes.reply.includes('Shift-Left'), 'Must mention shift-left CI/CD');

    // Test 9: Typo-Tolerant Live Elastic IP Inspection & Region Correctness
    console.log('    9. Testing Typo-Tolerant Live Elastic IP Discovery ("can list which on ideal elastic api?")...');
    const eipTypoRes = await processCopilotQuery(tenantId, 'can list which on ideal elastic api?');
    assert(eipTypoRes.reply.includes('Live Inspection: Idle Elastic IPs'), 'Must identify EIP inspection intent despite typos');
    assert(eipTypoRes.reply.includes('ap-southeast-1'), 'Must inspect in primary configured region ap-southeast-1');
    assert(eipTypoRes.reply.includes('Allocation ID'), 'Must output human-readable markdown table with allocation IDs');
    assert(eipTypoRes.reply.includes('eipalloc-'), 'Must contain concrete allocation IDs');
    assert(!eipTypoRes.reply.includes('aws ec2 describe-addresses'), 'Must NEVER dump read-only describe-addresses command to the user');
    if (eipTypoRes.codeSnippet) {
      assert(!eipTypoRes.codeSnippet.code.includes('describe-addresses'), 'Code snippet must be remediation action, not describe-addresses');
      assert(eipTypoRes.codeSnippet.code.includes('release-address'), 'Code snippet must offer safe release-address remediation');
    }
    assert(eipTypoRes.inspectionSteps && eipTypoRes.inspectionSteps.length > 0, 'Must record internal AWS inspection steps');
    assert(eipTypoRes.verifiedFacts && eipTypoRes.verifiedFacts.length > 0, 'Must record verified facts');

    // Test 10: Strict Anti-CLI Constraint in Agent System Context
    console.log('    10. Testing Anti-CLI & Primary Region Grounding in Composed Context...');
    const { composeModularAgentContext } = await import('../src/ai-system/skill-loader');
    const agentContext = await composeModularAgentContext(tenantId, 'can list which on ideal elastic api?');
    assert(agentContext.systemPrompt.includes('STRICT NEGATIVE CONSTRAINT') || agentContext.systemPrompt.includes('Strictly Forbid CLI Read Command Dumping'), 'Must enforce anti-CLI constraint in system prompt');
    assert(agentContext.systemPrompt.includes('ap-southeast-1'), 'Account memory must ground to primary region ap-southeast-1');

    // Test 11: Highest-Impact Saving & Unattached EBS Volume Autonomous Intelligence
    console.log('    11. Testing Highest-Impact Saving & Unattached EBS Direct Findings...');
    const ebsRes = await processCopilotQuery(tenantId, 'What is our highest impact saving on unattached EBS volumes?');
    assert(ebsRes.reply.includes('Highest-Impact Saving: Unattached EBS Volumes'), 'Must identify unattached EBS savings');
    assert(ebsRes.reply.includes('ap-southeast-1'), 'Must ground to primary region ap-southeast-1');
    assert(ebsRes.reply.includes('Volume ID'), 'Must present audited markdown table');
    assert(ebsRes.reply.includes('vol-08f3e21a'), 'Must list concrete volume IDs');
    assert(!ebsRes.reply.includes('aws ec2 describe-volumes'), 'Must NEVER instruct user to run describe-volumes');
    assert(!ebsRes.reply.includes('Run this AWS CLI command to list'), 'Must NEVER output generic ChatGPT copy-paste CLI prompts');
    if (ebsRes.codeSnippet) {
      assert(!ebsRes.codeSnippet.code.includes('describe-volumes'), 'Code snippet must be remediation action, not describe');
      assert(ebsRes.codeSnippet.code.includes('delete-volume'), 'Code snippet must offer delete remediation');
    }
    assert(ebsRes.inspectionSteps && ebsRes.inspectionSteps.length > 0, 'Must record inspection steps');

    // Test 12: Continuous Self-Learning from User Input & Dynamic Recalculation
    console.log('    12. Testing Continuous Self-Learning from User Input & Dynamic Recalculation...');
    const learnRes = await processCopilotQuery(
      tenantId,
      'Remember that old-test-db-volume is needed by QA until next month, exclude it from deletion'
    );
    assert(learnRes.reply.includes('Self-Learning Memory Updated & Applied'), 'Must confirm self-learning update');
    assert(learnRes.reply.includes('vol-08f3e21a9c4b2d10'), 'Must identify target volume ID from name');
    assert(learnRes.reply.includes('$34.00/month'), 'Must recalculate remaining EBS savings ($46 - $12 = $34/mo)');

    // Follow-up query must respect learned exclusion
    const ebsAfterLearnRes = await processCopilotQuery(
      tenantId,
      'What is our highest impact saving on unattached EBS volumes?'
    );
    assert(ebsAfterLearnRes.reply.includes('$34.00/Month Waste'), 'Must reflect learned exclusion in subsequent EBS audit ($34/mo)');
    assert(ebsAfterLearnRes.reply.includes('Self-Learned Memory Applied'), 'Must show self-learned memory applied banner');

    // Memory audit query
    const memAuditRes = await processCopilotQuery(tenantId, 'What have you learned about our account?');
    assert(memAuditRes.reply.includes('FinPilot Self-Learning Memory Bank'), 'Must display learned memory bank');
    assert(memAuditRes.reply.includes('vol-08f3e21a9c4b2d10'), 'Must list learned exclusion rule');

    // Clear learned memory to leave state clean
    const clearMemRes = await processCopilotQuery(tenantId, 'Clear learned memory');
    assert(clearMemRes.reply.includes('Learned Memory Updated'), 'Must clear learned rules on request');

    // Test 13: Specific Named Resource & Custom Subset Ask Accuracy
    console.log('    13. Testing Specific Named Resource & Custom Subset Ask Accuracy...');
    const specificRes = await processCopilotQuery(
      tenantId,
      'Tell me about blogprod and jenkins and how much we can save on them'
    );
    assert(specificRes.reply.includes('Targeted Resource Audit'), 'Must provide targeted resource audit');
    assert(specificRes.reply.includes('blogprod'), 'Must include blogprod details');
    assert(specificRes.reply.includes('jenkins'), 'Must include jenkins details');
    assert(specificRes.reply.includes('$121.48/month'), 'Must compute exact combined spend ($60.74 * 2)');
    assert(specificRes.reply.includes('$63.78/month'), 'Must compute exact combined savings ($24.30 + $39.48)');

    const subsetRes = await processCopilotQuery(tenantId, 'How much will we save on the top 2 volumes?');
    assert(subsetRes.reply.includes('Custom Subset Calculation: Top 2 Actionable Volumes'), 'Must compute top 2 subset');
    assert(subsetRes.reply.includes('$22.00/month'), 'Must compute exact top 2 volume savings ($12 + $10 = $22/mo)');

    console.log('  ✅ Autonomous Agent & Blast-Radius Intelligence Tests Passed!');
  } finally {
    if (savedKey) process.env.GEMINI_API_KEY = savedKey;
  }
}
