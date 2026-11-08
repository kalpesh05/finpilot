/**
 * Architecture JSON Meta-State & Schema Types
 * Blueprint Step 1: Standardized Architecture JSON Meta-State Output
 */

export type WorkloadType =
  | 'realtime_chat'
  | 'ecommerce'
  | 'saas_b2b'
  | 'ai_rag'
  | 'mobile_backend'
  | 'event_driven'
  | 'analytics_pipeline'
  | 'healthcare_hipaa'
  | 'fintech_pci'
  | 'general_webapp';

export type ScaleTier = 'prototype' | 'growth' | 'scale';

export type ComplianceStandard = 'HIPAA' | 'SOC2' | 'PCI_DSS' | 'GDPR' | 'ISO27001';

export interface TrafficCriteria {
  dailyActiveUsers: number;
  peakQps: number;
  concurrency: number;
  monthlyStorageGb: number;
  readWriteRatio: 'read_heavy' | 'write_heavy' | 'balanced';
  latencyTargetMs: number;
}

export interface FunctionalCapabilities {
  requiresWebSockets: boolean;
  requiresVectorSearch: boolean;
  requiresBackgroundWorkers: boolean;
  requiresFileStorage: boolean;
  requiresEdgeCaching: boolean;
  requiresUserAuth: boolean;
  requiresFullTextSearch: boolean;
  requiresPaymentProcessing: boolean;
  requiresAuditLogging: boolean;
}

export interface InferredEntityField {
  name: string;
  type: 'string' | 'uuid' | 'integer' | 'decimal' | 'boolean' | 'timestamp' | 'jsonb' | 'vector';
  isPrimary?: boolean;
  isForeign?: boolean;
  references?: string; // e.g. "users.id"
  nullable?: boolean;
}

export interface InferredEntity {
  name: string;
  description: string;
  fields: InferredEntityField[];
  relations: Array<{
    targetEntity: string;
    type: 'one-to-one' | 'one-to-many' | 'many-to-many';
    foreignKey: string;
  }>;
}

export interface ArchitectureMetaState {
  version: '1.0';
  generatedAt: string;
  promptSummary: string;
  workloadType: WorkloadType;
  primaryRegion: string;
  targetScaleTier: ScaleTier;
  traffic: TrafficCriteria;
  regulatoryBaselines: ComplianceStandard[];
  dataRetentionRequirements: {
    hotStorageDays: number;
    coldArchiveDays: number;
    auditLogRetentionYears: number;
  };
  functionalCriteria: FunctionalCapabilities;
  inferredEntities: InferredEntity[];
  targetSlaPercent: number; // e.g. 99.95%
}
