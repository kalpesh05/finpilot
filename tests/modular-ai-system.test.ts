import assert from 'assert';
import { composeModularAgentContext } from '../src/ai-system/skill-loader';
import { autoSynthesizeSkill, hasSkillOnDisk } from '../src/ai-system/skill-synthesizer';
import { getConnectedAccountMemory } from '../src/ai-system/memory/memory-aggregator';
import { processCopilotQuery } from '../src/lib/ai/copilot-engine';
import { db } from '../src/lib/db';

export async function runModularAiSystemTests() {
  console.log('  🧪 Running Modular Markdown AI System & Self-Learning Tests...');

  const savedGemini = process.env.GEMINI_API_KEY;
  const savedOpenAi = process.env.OPENAI_API_KEY;
  const savedGroq = process.env.GROQ_API_KEY;
  delete process.env.GEMINI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  delete process.env.GROQ_API_KEY;

  try {
    const tenant = await db.tenant.findFirst().catch(() => null);
    const tenantId = tenant ? tenant.id : 'demo-tenant';

  // 1. Test composeModularAgentContext for ECS & Fargate
  console.log('    1. Testing On-Demand Service Skill Loading (ECS & Fargate)...');
  const ecsContext = await composeModularAgentContext(tenantId, 'How can we cut costs on our ECS Fargate cluster?');
  assert(ecsContext.loadedSkills.includes('ecs'), 'Must load ecs skill');
  assert(ecsContext.systemPrompt.includes('Amazon ECS (Elastic Container Service)'), 'Prompt must contain ECS skill content');
  assert(ecsContext.systemPrompt.includes('CONNECTED AWS ACCOUNT LIVE MEMORY'), 'Prompt must contain Account Memory');
  assert(ecsContext.systemPrompt.includes('GLOBAL AGENT RULES'), 'Prompt must contain AGENTS.md rules');

  // 2. Test composeModularAgentContext for Action Protocols (Deletion & Blast Radius)
  console.log('    2. Testing Action Protocol Loading (Blast Radius & Rollback)...');
  const deleteContext = await composeModularAgentContext(tenantId, 'Delete this unattached EBS volume');
  assert(deleteContext.loadedSkills.includes('ebs'), 'Must load ebs skill');
  assert(deleteContext.loadedActions.includes('blast-radius-protocol'), 'Must load blast-radius-protocol');
  assert(deleteContext.loadedActions.includes('rollback-guarantee'), 'Must load rollback-guarantee');
  assert(deleteContext.systemPrompt.includes('Blast Radius Assessment Protocol'), 'Prompt must contain blast radius instructions');

  // 3. Test Self-Learning Dynamic Skill Synthesizer (Kinesis)
  console.log('    3. Testing Self-Learning Dynamic Skill Auto-Synthesis (Amazon Kinesis)...');
  const synthesizedKinesis = await autoSynthesizeSkill('kinesis');
  assert(synthesizedKinesis.includes('Amazon Kinesis Data Streams'), 'Synthesized skill must profile Kinesis');
  assert(synthesizedKinesis.includes('Shard-hours'), 'Synthesized skill must specify shard cost drivers');
  assert(hasSkillOnDisk('kinesis'), 'Must confirm skill now exists on disk/cache');

  // 4. Test Dynamic Skill Resolution inside composeModularAgentContext
  console.log('    4. Testing Dynamic Skill Resolution in Skill Loader...');
  const kinesisContext = await composeModularAgentContext(tenantId, 'How do I optimize Amazon Kinesis shard costs?');
  assert(kinesisContext.loadedSkills.some((s) => s.includes('kinesis')), 'Must dynamically load kinesis skill');
  assert(kinesisContext.systemPrompt.includes('Amazon Kinesis Data Streams'), 'Prompt must contain dynamic Kinesis skill');

  // 5. Test Live Account Memory Aggregator
  console.log('    5. Testing Live Account Memory Briefing...');
  const memoryBrief = await getConnectedAccountMemory(tenantId);
  assert(memoryBrief.includes('CONNECTED AWS ACCOUNT LIVE MEMORY'), 'Memory must have live heading');
  assert(memoryBrief.includes('AWS Account ID:'), 'Memory must specify Account ID');
  assert(memoryBrief.includes('Live Compute Fleet'), 'Memory must summarize compute fleet');

  // 6. Test ECR Intent Handling in Copilot Engine
  console.log('    6. Testing ECR Intent & Lifecycle Governance in Copilot Engine...');
  const ecrRes = await processCopilotQuery(tenantId, 'How do I reduce my Amazon ECR untagged image storage cost?');
  assert(ecrRes.reply.includes('Amazon ECR Container Registry Economics'), 'Must return ECR response');
  assert(ecrRes.codeSnippet?.code.includes('untagged'), 'Must provide ECR lifecycle policy snippet');
  assert(ecrRes.verifiedFacts?.some((f) => f.label === 'ECR Storage Rate'), 'Must verify ECR pricing fact');

  // 7. Test Self-Learned Service Inquiry in Copilot Engine
  console.log('    7. Testing Self-Learned Service Query (Kinesis) in Copilot Engine...');
  const dynamicQueryRes = await processCopilotQuery(tenantId, 'What are the main cost drivers for Amazon Kinesis?');
  assert(dynamicQueryRes.reply.includes('Self-Learned Service Intelligence: Amazon Kinesis'), 'Must recognize self-learned Kinesis');
  assert(dynamicQueryRes.inspectionSteps?.some((s) => s.includes('Kinesis')), 'Must record dynamic synthesis inspection step');

  console.log('  ✅ Modular Markdown AI System & Self-Learning Tests Passed!');
  } finally {
    if (savedGemini) process.env.GEMINI_API_KEY = savedGemini;
    if (savedOpenAi) process.env.OPENAI_API_KEY = savedOpenAi;
    if (savedGroq) process.env.GROQ_API_KEY = savedGroq;
  }
}
