import {
  CloudTrailAuditSummary,
  CloudTrailEventCategory,
  CloudTrailEventRisk,
  TopActorSpend,
  CloudTrailAuditEvent,
} from './types';
import {
  FINOPS_IAM_GUARDRAILS,
  getSampleCloudTrailEvents,
} from './event-classifier';

/**
 * Returns comprehensive CloudTrail FinOps audit stream and risk summary
 * Strictly read-only operation.
 */
export async function getCloudTrailAuditSummary(
  tenantId: string,
  categoryFilter = 'all',
  riskFilter = 'all',
  customEvents?: CloudTrailAuditEvent[]
): Promise<CloudTrailAuditSummary> {
  let allEvents = customEvents !== undefined ? [...customEvents] : getSampleCloudTrailEvents();

  if (categoryFilter !== 'all') {
    allEvents = allEvents.filter((e) => e.category === categoryFilter);
  }

  if (riskFilter !== 'all') {
    allEvents = allEvents.filter((e) => e.riskLevel === riskFilter);
  }

  const eventsByCategory: Record<CloudTrailEventCategory, number> = {
    expensive_resource_launch: 0,
    cost_guardrail_modified: 0,
    security_privilege_escalation: 0,
    resource_termination: 0,
    routine_operation: 0,
  };

  const actorMap: Record<
    string,
    { count: number; liability: number; highestRisk: CloudTrailEventRisk }
  > = {};

  let totalCostLiabilityUsd = 0;
  let highRiskCount = 0;
  let criticalRiskCount = 0;

  for (const event of allEvents) {
    eventsByCategory[event.category] = (eventsByCategory[event.category] || 0) + 1;

    if (event.riskLevel === 'high' || event.riskLevel === 'critical') {
      highRiskCount++;
    }
    if (event.riskLevel === 'critical') {
      criticalRiskCount++;
    }

    if (event.estimatedMonthlyCostImpactUsd > 0) {
      totalCostLiabilityUsd += event.estimatedMonthlyCostImpactUsd;
    }

    if (!actorMap[event.username]) {
      actorMap[event.username] = { count: 0, liability: 0, highestRisk: event.riskLevel };
    }
    actorMap[event.username].count += 1;
    actorMap[event.username].liability += Math.max(0, event.estimatedMonthlyCostImpactUsd);

    // Track highest risk per actor
    if (
      event.riskLevel === 'critical' ||
      (event.riskLevel === 'high' && actorMap[event.username].highestRisk !== 'critical')
    ) {
      actorMap[event.username].highestRisk = event.riskLevel;
    }
  }

  const topActors: TopActorSpend[] = Object.entries(actorMap)
    .map(([username, data]) => ({
      username,
      eventCount: data.count,
      totalLiabilityIncurredUsd: Math.round(data.liability * 100) / 100,
      highestRisk: data.highestRisk,
    }))
    .sort((a, b) => b.totalLiabilityIncurredUsd - a.totalLiabilityIncurredUsd);

  return {
    tenantId,
    generatedAt: new Date().toISOString(),
    totalEvents24h: allEvents.length,
    highRiskEvents: highRiskCount,
    criticalRiskEvents: criticalRiskCount,
    totalCostLiabilityUsd: Math.round(totalCostLiabilityUsd * 100) / 100,
    eventsByCategory,
    topActors,
    events: allEvents,
    guardrailPolicies: FINOPS_IAM_GUARDRAILS,
  };
}
