export type CloudTrailEventCategory =
  | 'expensive_resource_launch'
  | 'cost_guardrail_modified'
  | 'security_privilege_escalation'
  | 'resource_termination'
  | 'routine_operation';

export type CloudTrailEventRisk = 'critical' | 'high' | 'medium' | 'low';

export interface CloudTrailAuditEvent {
  id: string;
  eventId: string;
  eventTime: string;
  eventName: string;
  eventSource: string;
  username: string;
  userType: 'IAMUser' | 'AssumedRole' | 'Root' | 'FederatedUser';
  sourceIpAddress: string;
  awsRegion: string;
  category: CloudTrailEventCategory;
  riskLevel: CloudTrailEventRisk;
  resourceName: string;
  resourceType: string;
  estimatedMonthlyCostImpactUsd: number;
  description: string;
  investigationCliCommand: string;
  remediationPolicySnippet?: string;
  rawEventPayload?: Record<string, any>;
}

export interface IamGuardrailPolicy {
  id: string;
  title: string;
  category: 'cost_limiter' | 'alarm_protection' | 'tag_enforcement';
  description: string;
  policyDocumentJson: string;
  terraformSnippet: string;
}

export interface TopActorSpend {
  username: string;
  eventCount: number;
  totalLiabilityIncurredUsd: number;
  highestRisk: CloudTrailEventRisk;
}

export interface CloudTrailAuditSummary {
  tenantId: string;
  generatedAt: string;
  totalEvents24h: number;
  highRiskEvents: number;
  criticalRiskEvents: number;
  totalCostLiabilityUsd: number;
  eventsByCategory: Record<CloudTrailEventCategory, number>;
  topActors: TopActorSpend[];
  events: CloudTrailAuditEvent[];
  guardrailPolicies: IamGuardrailPolicy[];
}
