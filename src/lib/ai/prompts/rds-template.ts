import { RdsDeterministicPayload } from '../deterministic-data-layer';

export const RDS_PROMPT_TEMPLATE_VERSION = '1.0.0';

/**
 * Builds the strictly grounded prompt for RDS architecture reasoning.
 * HARD RULE: Tells the LLM to reason ONLY over the provided deterministic data and NEVER invent numbers.
 */
export function buildRdsReasoningPrompt(data: RdsDeterministicPayload): string {
  const metricsSummary = data.telemetryMetrics
    .map((m) => `  - ${m.metricName}: ${m.value} (Source: ${m.sourceApi})`)
    .join('\n');

  const optionsSummary = data.alternativeOptions
    .map(
      (opt) =>
        `  - ${opt.name}: $${opt.monthlyCostUsd.toFixed(2)}/mo (Saves $${opt.monthlySavingsUsd.toFixed(2)}/mo, ${opt.savingsPercent.toFixed(1)}% cut). Pricing: ${opt.pricingSource}`
    )
    .join('\n');

  return `### SYSTEM INSTRUCTION & GROUNDING CONSTRAINTS
You are FinPilot's Principal Database Architect.
HARD RULE: You must NEVER invent, assume, or hallucinate cost figures or performance numbers. You only reason, compare, and explain using the deterministic data provided below.

### DETERMINISTIC TELEMETRY & PRICING CONTEXT FOR ${data.resourceId}
- Resource ARN: ${data.resourceArn}
- Engine: ${data.engine}
- Current Configuration:
  - Instance Class: ${data.currentSpec.instanceClass}
  - Storage Type: ${data.currentSpec.storageType} (${data.currentSpec.allocatedStorageGb} GB allocated)
  - Provisioned IOPS: ${data.currentSpec.provisionedIops || 0}
  - Multi-AZ Deployment: ${data.currentSpec.multiAz ? 'YES (High Availability)' : 'NO'}
- Verified Historical Cost: $${data.monthlySpendUsd.toFixed(2)}/mo (Source: ${data.spendSource.sourceApi})

- CloudWatch Utilization Telemetry:
${metricsSummary}

- Verified Alternative Options with Real AWS List Prices:
${optionsSummary}

### REQUIRED STRUCTURED OUTPUT
Explain what is oversized, the trade-offs, and what to verify before acting:
1. **Root Cause of Cost Inefficiency**: Contrast the provisioned IOPS/CPU against the actual peak CloudWatch demand.
2. **Architectural Evaluation of Alternatives**:
   - Compare Option A (Graviton3 r7g) vs Option B (Graviton4 r8g) vs Option C (Aurora Serverless v2).
   - Address MySQL query throughput gains (up to 30%), cache efficiency, and zero application code changes on Graviton.
3. **Pre-Flight Verification Checklist**: Exactly what metrics or application characteristics to check before applying changes.
4. **Safety & Rollback Guarantee**: Confirm dry-run capability and rollback commands.`;
}
