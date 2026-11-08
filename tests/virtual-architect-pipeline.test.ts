import { parseSemanticArchitecturePrompt } from '../src/lib/architect/semantic-parser';
import { runMultiAgentInference } from '../src/lib/architect/multi-agent-engine';
import { compileArchitectureBlueprint } from '../src/lib/architect/architecture-compiler';
import { runFullArchitectPipeline } from '../src/lib/architect/pipeline-orchestrator';
import { getFleetDatabaseErd, parsePostgresSchemaRows, schemaTablesToInferredEntities } from '../src/lib/architect/erd-engine';
import { generateGreenfieldBlueprint } from '../src/lib/ai/greenfield-architect';

export async function runVirtualArchitectPipelineTests() {
  console.log('\n--- Running AI DevOps & Architecture Blueprint Pipeline Tests ---');

  // Test 1: Natural Semantic Parser
  console.log('  Testing Natural Semantic Parser (HIPAA Real-Time Chat)...');
  const chatMeta = parseSemanticArchitecturePrompt({
    prompt: 'I want to build a HIPAA compliant real-time chat app for 50k patients with WebSockets, encrypted files, and PostgreSQL',
    region: 'us-east-1',
  });

  if (chatMeta.workloadType !== 'healthcare_hipaa' && chatMeta.workloadType !== 'realtime_chat') {
    throw new Error(`Expected healthcare_hipaa or realtime_chat, got ${chatMeta.workloadType}`);
  }
  if (!chatMeta.regulatoryBaselines.includes('HIPAA')) {
    throw new Error('Expected HIPAA in regulatoryBaselines');
  }
  if (!chatMeta.functionalCriteria.requiresWebSockets) {
    throw new Error('Expected requiresWebSockets to be true');
  }
  if (chatMeta.inferredEntities.length === 0) {
    throw new Error('Expected inferred entities to be populated');
  }

  // Test 2: Multi-Agent Inference Engine
  console.log('  Testing Multi-Agent Inference Engine...');
  const multiAgent = runMultiAgentInference(chatMeta);

  if (multiAgent.overallStatus !== 'VALIDATED_PRODUCTION_READY') {
    throw new Error('Expected overallStatus to be VALIDATED_PRODUCTION_READY');
  }
  if (!multiAgent.securityAgent || !multiAgent.databaseAgent || !multiAgent.devopsAgent) {
    throw new Error('Expected all 3 specialized agents to have evaluated');
  }
  if (multiAgent.deterministicRuleAudit.passedChecksCount < 3) {
    throw new Error('Expected at least 3 deterministic rule checks passed');
  }
  if (multiAgent.totalEstimatedMonthlyCostUsd <= 0) {
    throw new Error('Expected positive estimated monthly cost');
  }

  // Test 3: Visual & Code Compiler (Dual Outputs: Diagrams + Terraform)
  console.log('  Testing Visual & Code Compiler (Mermaid + ERD + Terraform)...');
  const compiled = compileArchitectureBlueprint(multiAgent);

  if (!compiled.systemArchitectureMermaid.includes('flowchart TD')) {
    throw new Error('Expected systemArchitectureMermaid to contain flowchart TD');
  }
  if (!compiled.erdMermaid.includes('erDiagram')) {
    throw new Error('Expected erdMermaid to contain erDiagram');
  }
  if (!compiled.terraformCode.mainTf.includes('provider "aws"') || !compiled.terraformCode.mainTf.includes('aws_rds_cluster')) {
    throw new Error('Expected valid Terraform HCL containing provider and rds cluster');
  }
  if (compiled.wellArchitectedAudit.pillars.length !== 5) {
    throw new Error('Expected all 5 Well-Architected Framework pillars evaluated');
  }

  // Test 4: Full Pipeline Orchestrator
  console.log('  Testing Full 3-Step Pipeline Orchestrator...');
  const fullResult = runFullArchitectPipeline({
    prompt: 'Generative AI RAG knowledge base with vector embeddings, chunking workers, and Bedrock inference',
    region: 'us-west-2',
    desiredScale: 'growth',
  });

  if (fullResult.step1_metaState.workloadType !== 'ai_rag') {
    throw new Error(`Expected ai_rag workload, got ${fullResult.step1_metaState.workloadType}`);
  }
  if (!fullResult.step1_metaState.functionalCriteria.requiresVectorSearch) {
    throw new Error('Expected requiresVectorSearch to be true');
  }
  if (fullResult.executionMetrics.agentsConsulted.length !== 3) {
    throw new Error('Expected 3 agents consulted');
  }

  // Test 5: ERD Introspection Engine (Existing Stacks)
  console.log('  Testing ERD Pipeline for Existing Stacks (Information Schema Introspection)...');
  const sampleRows = [
    { table_name: 'orders', column_name: 'id', data_type: 'uuid', constraint_type: 'PRIMARY KEY', is_nullable: 'NO' },
    { table_name: 'orders', column_name: 'customer_id', data_type: 'uuid', constraint_type: null, is_nullable: 'NO' },
    { table_name: 'orders', column_name: 'total_usd', data_type: 'numeric', constraint_type: null, is_nullable: 'NO' },
    { table_name: 'customers', column_name: 'id', data_type: 'uuid', constraint_type: 'PRIMARY KEY', is_nullable: 'NO' },
    { table_name: 'customers', column_name: 'email', data_type: 'varchar', constraint_type: null, is_nullable: 'NO' },
  ];
  const parsedTables = parsePostgresSchemaRows(sampleRows);
  if (parsedTables.length !== 2) {
    throw new Error(`Expected 2 tables parsed from rows, got ${parsedTables.length}`);
  }
  const inferredFromTables = schemaTablesToInferredEntities(parsedTables);
  if (inferredFromTables.length !== 2) {
    throw new Error(`Expected 2 entities, got ${inferredFromTables.length}`);
  }

  const fleetErd = getFleetDatabaseErd('test_cluster');
  if (fleetErd.totalTables <= 0 || !fleetErd.mermaidCode.includes('erDiagram')) {
    throw new Error('Expected fleet ERD to generate valid Mermaid erDiagram');
  }

  // Test 6: Greenfield Copilot Integration
  console.log('  Testing Greenfield Copilot Generator Integration...');
  const copilotResponse = generateGreenfieldBlueprint('design a scalable ecommerce website with SQS');
  if (!copilotResponse.reply.includes('Virtual Principal Cloud Architect')) {
    throw new Error('Expected copilot response to include Virtual Principal Cloud Architect');
  }
  if (!copilotResponse.reply.includes('flowchart TD') || !copilotResponse.reply.includes('erDiagram')) {
    throw new Error('Expected copilot response to include both System Diagram and ERD');
  }
  if (!copilotResponse.codeSnippet || copilotResponse.codeSnippet.language !== 'hcl') {
    throw new Error('Expected HCL code snippet in copilot response');
  }

  console.log('✅ AI DevOps & Architecture Blueprint Pipeline: All tests passed successfully!');
}

if (require.main === module) {
  runVirtualArchitectPipelineTests()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
