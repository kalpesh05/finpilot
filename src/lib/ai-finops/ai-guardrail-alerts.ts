import { dispatchFinOpsAlert, DispatchResult, FinOpsAlertEvent } from '../alerts/alert-dispatcher';
import { AiSpendGuardrailAlert } from './types';

export function buildAiGuardrailAlertEvent(alert: AiSpendGuardrailAlert): FinOpsAlertEvent {
  const severity = alert.status === 'breach_imminent' ? 'critical' : 'warning';
  const etaText =
    alert.hoursUntilBudgetBreach !== null
      ? `${alert.hoursUntilBudgetBreach}h until $${alert.dailyBudgetCapUsd} daily cap breach`
      : 'Elevated burn velocity';

  return {
    id: alert.id,
    eventType: 'budget_alarm',
    severity,
    title: `AI Pre-Overspend Alert: ${alert.resourceName} (${alert.surgeFactor}x baseline)`,
    summary: `${alert.recommendedAction} Current burn is $${alert.currentHourlyBurnUsd.toFixed(2)}/hr ($${alert.projectedDailySpendUsd.toLocaleString()}/day projected).`,
    financialImpactUsd: Math.round(alert.projectedDailySpendUsd * 30 * 100) / 100,
    resourceId: alert.resourceId,
    fields: [
      { label: 'Service', value: alert.service.toUpperCase() },
      { label: 'Hourly Burn', value: `$${alert.currentHourlyBurnUsd.toFixed(2)}/hr` },
      { label: 'Breach ETA', value: etaText },
    ],
    ctaUrl: '/ai-finops',
    ctaText: 'Open AI Guardrails',
  };
}

export async function dispatchAiGuardrailAlerts(
  tenantId: string,
  guardrails: AiSpendGuardrailAlert[]
): Promise<{ alertsTriggered: number; results: DispatchResult[] }> {
  const actionable = guardrails.filter((g) => g.status === 'breach_imminent');
  const results: DispatchResult[] = [];

  for (const alert of actionable) {
    const event = buildAiGuardrailAlertEvent(alert);
    const dispatchResults = await dispatchFinOpsAlert(tenantId, event);
    results.push(...dispatchResults);
  }

  return {
    alertsTriggered: actionable.length,
    results,
  };
}
