import {
  FINOPS_IAM_GUARDRAILS,
  getSampleCloudTrailEvents,
} from '../src/lib/cloudtrail/event-classifier';
import { getCloudTrailAuditSummary } from '../src/lib/cloudtrail/cloudtrail-client';
import { getOrCreateDefaultTenant } from '../src/lib/tenant';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runCloudTrailTests() {
  console.log('  🧪 Running CloudTrail FinOps & Security Audit Tests...');

  // 1. Validate Event Categories & Schema Completeness
  const events = getSampleCloudTrailEvents();
  assert(events.length >= 8, 'Expected at least 8 CloudTrail audit events');

  const categories = new Set(events.map((e) => e.category));
  assert(categories.has('expensive_resource_launch'), 'Must include expensive_resource_launch category');
  assert(categories.has('cost_guardrail_modified'), 'Must include cost_guardrail_modified category');
  assert(categories.has('security_privilege_escalation'), 'Must include security_privilege_escalation category');
  assert(categories.has('resource_termination'), 'Must include resource_termination category');
  assert(categories.has('routine_operation'), 'Must include routine_operation category');

  for (const evt of events) {
    assert(!!evt.eventId, `Event ID missing for ${evt.id}`);
    assert(!!evt.investigationCliCommand, `Investigation CLI command missing for ${evt.id}`);
    assert(evt.investigationCliCommand.startsWith('aws '), `CLI command must start with 'aws ' for ${evt.id}`);
    assert(!!evt.username, `Username missing for ${evt.id}`);
  }
  console.log('    ✓ CloudTrail audit event categories & CLI playbooks validated');

  // 2. Validate Financial Liability Calculations
  const ultraGpu = events.find((e) => e.id === 'evt-ultra-gpu-1');
  assert(!!ultraGpu, 'Ultra GPU event must exist');
  assert(ultraGpu!.estimatedMonthlyCostImpactUsd > 20000, 'p4d.24xlarge monthly liability must exceed $20k');
  assert(ultraGpu!.riskLevel === 'critical', 'p4d.24xlarge must be marked critical risk');

  const alarmDeleted = events.find((e) => e.id === 'evt-alarm-deleted-2');
  assert(!!alarmDeleted, 'Alarm deleted event must exist');
  assert(alarmDeleted!.riskLevel === 'critical', 'Alarm deletion must be marked critical risk');
  console.log('    ✓ Financial liability calculations & risk scoring validated');

  // 3. Validate FinOps IAM Guardrail Policies
  assert(FINOPS_IAM_GUARDRAILS.length >= 3, 'Expected >= 3 FinOps IAM guardrail policies');
  for (const guard of FINOPS_IAM_GUARDRAILS) {
    assert(guard.policyDocumentJson.includes('"Effect": "Deny"'), `Deny effect missing in ${guard.id}`);
    assert(guard.terraformSnippet.includes('resource "aws_iam_policy"'), `Terraform snippet missing in ${guard.id}`);
  }
  console.log('    ✓ FinOps IAM Guardrail policies (SCPs, tag enforcers, alarm locks) validated');

  // 4. Validate Full Audit Summary Integration & Actor Rankings
  const tenant = await getOrCreateDefaultTenant();
  const summary = await getCloudTrailAuditSummary(tenant.id, 'all', 'all');
  assert(summary.totalEvents24h >= 8, 'Total events should match catalog');
  assert(summary.totalCostLiabilityUsd > 20000, 'Total cost liability must exceed $20k');
  assert(summary.topActors.length > 0, 'Top actors must be ranked');
  assert(
    summary.topActors[0].totalLiabilityIncurredUsd >= summary.topActors[1].totalLiabilityIncurredUsd,
    'Top actors must be sorted descending by liability'
  );

  // 5. Validate Filtering Capability
  const filteredCategory = await getCloudTrailAuditSummary(tenant.id, 'expensive_resource_launch', 'all');
  assert(
    filteredCategory.events.every((e) => e.category === 'expensive_resource_launch'),
    'Category filter must strictly match'
  );

  const filteredRisk = await getCloudTrailAuditSummary(tenant.id, 'all', 'critical');
  assert(
    filteredRisk.events.every((e) => e.riskLevel === 'critical'),
    'Risk filter must strictly match'
  );
  console.log('    ✓ Multi-dimensional audit filtering & top actor spend ranking verified');
}
