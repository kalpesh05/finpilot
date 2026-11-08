/**
 * FinPilot 3-Step "Dot-Connecting" Pipeline Orchestrator
 * Fully implements the AI DevOps & Architecture Blueprint:
 * 
 * Step 1: Natural Semantic Parser -> Standardized Architecture JSON Meta-State
 * Step 2: Multi-Agent Inference Engine -> Validated Topology & Schema Definition
 * Step 3: Visual & Code Compiler -> Interactive Diagrams (System + ERD) & Deployable Terraform
 */

import { parseSemanticArchitecturePrompt, SemanticParserInput } from './semantic-parser';
import { runMultiAgentInference, MultiAgentInferenceResult } from './multi-agent-engine';
import { compileArchitectureBlueprint, CompiledArchitectureBlueprint } from './architecture-compiler';
import { getFleetDatabaseErd, ReconstructedErdResult } from './erd-engine';

export interface FullArchitectPipelineResult {
  step1_metaState: ReturnType<typeof parseSemanticArchitecturePrompt>;
  step2_multiAgentInference: MultiAgentInferenceResult;
  step3_compiledBlueprint: CompiledArchitectureBlueprint;
  fleetDatabaseErd: ReconstructedErdResult;
  executionMetrics: {
    durationMs: number;
    agentsConsulted: string[];
    deterministicChecksRun: number;
  };
}

export function runFullArchitectPipeline(input: SemanticParserInput): FullArchitectPipelineResult {
  const startTime = Date.now();

  // Step 1: Natural Semantic Parser
  const metaState = parseSemanticArchitecturePrompt(input);

  // Step 2: Multi-Agent Inference Engine (Security, Database, DevOps Agents)
  const multiAgentResult = runMultiAgentInference(metaState);

  // Step 3: Visual & Code Compiler (System Topology, ERD, Terraform HCL, Cost Checkpoints)
  const compiledBlueprint = compileArchitectureBlueprint(multiAgentResult);

  // Existing Fleet ERD capability for reverse-engineering connected RDS
  const fleetErd = getFleetDatabaseErd(`${metaState.workloadType}_aurora_cluster`);

  const durationMs = Date.now() - startTime;

  return {
    step1_metaState: metaState,
    step2_multiAgentInference: multiAgentResult,
    step3_compiledBlueprint: compiledBlueprint,
    fleetDatabaseErd: fleetErd,
    executionMetrics: {
      durationMs,
      agentsConsulted: ['Security Agent', 'Database Specialist', 'DevOps & HA Architect'],
      deterministicChecksRun: multiAgentResult.deterministicRuleAudit.passedChecksCount,
    },
  };
}
