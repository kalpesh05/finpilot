/**
 * Engine Layer 1: Natural Semantic Parser
 * 
 * Ingests freeform text prompts, audio transcription notes, or existing cloud configuration inputs.
 * Maps functional criteria (traffic levels, regulatory baselines, data retention requirements)
 * into a standardized Architecture JSON Meta-State.
 */

import {
  ArchitectureMetaState,
  WorkloadType,
  ScaleTier,
  ComplianceStandard,
  TrafficCriteria,
  FunctionalCapabilities,
  InferredEntity,
} from './meta-state';

export interface SemanticParserInput {
  prompt: string;
  region?: string;
  accountId?: string;
  desiredScale?: ScaleTier;
}

export function parseSemanticArchitecturePrompt(input: SemanticParserInput): ArchitectureMetaState {
  const text = (input.prompt || '').trim();
  const q = text.toLowerCase();
  const region = input.region || 'us-east-1';

  // 1. Detect Workload Type
  let workloadType: WorkloadType = 'general_webapp';
  if (q.includes('chat') || q.includes('messaging') || q.includes('websocket') || q.includes('realtime') || q.includes('real-time')) {
    workloadType = 'realtime_chat';
  } else if (q.includes('rag') || q.includes('vector') || q.includes('llm') || q.includes('ai') || q.includes('bedrock') || q.includes('embedding')) {
    workloadType = 'ai_rag';
  } else if (q.includes('ecommerce') || q.includes('e-commerce') || q.includes('shop') || q.includes('order') || q.includes('cart') || q.includes('checkout')) {
    workloadType = 'ecommerce';
  } else if (q.includes('hipaa') || q.includes('health') || q.includes('telehealth') || q.includes('medical') || q.includes('patient') || q.includes('ehr')) {
    workloadType = 'healthcare_hipaa';
  } else if (q.includes('pci') || q.includes('fintech') || q.includes('banking') || q.includes('payment') || q.includes('ledger') || q.includes('crypto')) {
    workloadType = 'fintech_pci';
  } else if (q.includes('mobile') || q.includes('ios') || q.includes('android') || q.includes('iot')) {
    workloadType = 'mobile_backend';
  } else if (q.includes('pipeline') || q.includes('etl') || q.includes('analytics') || q.includes('stream') || q.includes('kinesis') || q.includes('kafka')) {
    workloadType = 'analytics_pipeline';
  } else if (q.includes('event') || q.includes('queue') || q.includes('webhook') || q.includes('async')) {
    workloadType = 'event_driven';
  } else if (q.includes('saas') || q.includes('b2b') || q.includes('tenant') || q.includes('subscription')) {
    workloadType = 'saas_b2b';
  }

  // 2. Detect Scale Tier & Numbers
  let targetScaleTier: ScaleTier = input.desiredScale || 'growth';
  if (q.includes('prototype') || q.includes('mvp') || q.includes('day 1') || q.includes('cheap') || q.includes('zero cost') || q.includes('free tier') || q.includes('small')) {
    targetScaleTier = 'prototype';
  } else if (q.includes('enterprise') || q.includes('high scale') || q.includes('massive') || q.includes('million') || q.includes('100k') || q.includes('global')) {
    targetScaleTier = 'scale';
  }

  // Extract explicit numbers if present
  let dau = targetScaleTier === 'prototype' ? 500 : targetScaleTier === 'growth' ? 15000 : 250000;
  const userNumMatch = q.match(/(\d+[\d,]*)\s*(k|m|thousand|million)?\s*(users|active users|dau|subscribers)/i);
  if (userNumMatch) {
    let base = parseInt(userNumMatch[1].replace(/,/g, ''), 10);
    const mult = (userNumMatch[2] || '').toLowerCase();
    if (mult === 'k' || mult === 'thousand') base *= 1000;
    if (mult === 'm' || mult === 'million') base *= 1000000;
    dau = base;
    if (dau < 1000) targetScaleTier = 'prototype';
    else if (dau < 50000) targetScaleTier = 'growth';
    else targetScaleTier = 'scale';
  }

  const peakQps = Math.max(10, Math.round(dau / 24 / 3.6));
  const concurrency = Math.max(5, Math.round(peakQps * 2.5));
  const monthlyStorageGb = targetScaleTier === 'prototype' ? 10 : targetScaleTier === 'growth' ? 150 : 2500;

  const traffic: TrafficCriteria = {
    dailyActiveUsers: dau,
    peakQps,
    concurrency,
    monthlyStorageGb,
    readWriteRatio: (q.includes('write heavy') || q.includes('ingestion') || q.includes('stream')) ? 'write_heavy' : (q.includes('read heavy') || q.includes('catalog')) ? 'read_heavy' : 'balanced',
    latencyTargetMs: q.includes('ultra low latency') || q.includes('realtime') ? 50 : 150,
  };

  // 3. Detect Regulatory & Compliance Baselines
  const regulatoryBaselines: ComplianceStandard[] = [];
  if (q.includes('hipaa') || workloadType === 'healthcare_hipaa') {
    regulatoryBaselines.push('HIPAA');
  }
  if (q.includes('pci') || q.includes('card') || workloadType === 'fintech_pci') {
    regulatoryBaselines.push('PCI_DSS');
  }
  if (q.includes('soc2') || q.includes('soc 2') || q.includes('enterprise') || workloadType === 'saas_b2b') {
    regulatoryBaselines.push('SOC2');
  }
  if (q.includes('gdpr') || q.includes('europe') || q.includes('privacy')) {
    regulatoryBaselines.push('GDPR');
  }
  if (regulatoryBaselines.length === 0 && targetScaleTier !== 'prototype') {
    regulatoryBaselines.push('SOC2'); // Standard baseline for modern cloud
  }

  // 4. Detect Functional Criteria
  const functionalCriteria: FunctionalCapabilities = {
    requiresWebSockets: q.includes('websocket') || q.includes('socket') || q.includes('chat') || q.includes('realtime') || q.includes('live stream') || workloadType === 'realtime_chat',
    requiresVectorSearch: q.includes('vector') || q.includes('embedding') || q.includes('rag') || q.includes('similarity') || workloadType === 'ai_rag',
    requiresBackgroundWorkers: q.includes('queue') || q.includes('worker') || q.includes('async') || q.includes('background') || q.includes('batch') || q.includes('sqs') || workloadType === 'ecommerce' || workloadType === 'ai_rag',
    requiresFileStorage: q.includes('file') || q.includes('upload') || q.includes('pdf') || q.includes('image') || q.includes('s3') || q.includes('media') || q.includes('document') || workloadType === 'healthcare_hipaa',
    requiresEdgeCaching: q.includes('cdn') || q.includes('cloudfront') || q.includes('global') || targetScaleTier !== 'prototype',
    requiresUserAuth: !q.includes('internal only') && !q.includes('no auth'),
    requiresFullTextSearch: q.includes('search') || q.includes('catalog') || q.includes('filter') || workloadType === 'ecommerce',
    requiresPaymentProcessing: q.includes('payment') || q.includes('stripe') || q.includes('billing') || q.includes('subscription') || workloadType === 'ecommerce' || workloadType === 'saas_b2b',
    requiresAuditLogging: regulatoryBaselines.length > 0 || q.includes('audit') || q.includes('compliance'),
  };

  // 5. Data Retention Requirements
  const isRegulated = regulatoryBaselines.includes('HIPAA') || regulatoryBaselines.includes('PCI_DSS');
  const dataRetentionRequirements = {
    hotStorageDays: targetScaleTier === 'prototype' ? 30 : 90,
    coldArchiveDays: isRegulated ? 2555 : 365, // 7 years for HIPAA/PCI
    auditLogRetentionYears: isRegulated ? 7 : 1,
  };

  // 6. Infer Domain Entities for ERD Pipeline
  const inferredEntities = generateDomainEntitiesForWorkload(workloadType, functionalCriteria, text);

  return {
    version: '1.0',
    generatedAt: new Date().toISOString(),
    promptSummary: text.length > 120 ? `${text.slice(0, 117)}...` : text,
    workloadType,
    primaryRegion: region,
    targetScaleTier,
    traffic,
    regulatoryBaselines,
    dataRetentionRequirements,
    functionalCriteria,
    inferredEntities,
    targetSlaPercent: isRegulated || targetScaleTier === 'scale' ? 99.99 : 99.9,
  };
}

/**
 * Builds entity schemas based on workload type & business logic
 */
function generateDomainEntitiesForWorkload(
  workload: WorkloadType,
  fn: FunctionalCapabilities,
  _rawText: string
): InferredEntity[] {
  switch (workload) {
    case 'realtime_chat':
      return [
        {
          name: 'users',
          description: 'Platform user identity and presence',
          fields: [
            { name: 'id', type: 'uuid', isPrimary: true },
            { name: 'email', type: 'string' },
            { name: 'display_name', type: 'string' },
            { name: 'avatar_url', type: 'string', nullable: true },
            { name: 'is_online', type: 'boolean' },
            { name: 'created_at', type: 'timestamp' },
          ],
          relations: [{ targetEntity: 'messages', type: 'one-to-many', foreignKey: 'sender_id' }],
        },
        {
          name: 'channels',
          description: 'Chat rooms and direct conversation channels',
          fields: [
            { name: 'id', type: 'uuid', isPrimary: true },
            { name: 'name', type: 'string' },
            { name: 'is_private', type: 'boolean' },
            { name: 'created_by', type: 'uuid', isForeign: true, references: 'users.id' },
            { name: 'created_at', type: 'timestamp' },
          ],
          relations: [
            { targetEntity: 'channel_members', type: 'one-to-many', foreignKey: 'channel_id' },
            { targetEntity: 'messages', type: 'one-to-many', foreignKey: 'channel_id' },
          ],
        },
        {
          name: 'channel_members',
          description: 'Junction mapping users to chat channels',
          fields: [
            { name: 'channel_id', type: 'uuid', isPrimary: true, isForeign: true, references: 'channels.id' },
            { name: 'user_id', type: 'uuid', isPrimary: true, isForeign: true, references: 'users.id' },
            { name: 'role', type: 'string' }, // admin, member
            { name: 'joined_at', type: 'timestamp' },
          ],
          relations: [],
        },
        {
          name: 'messages',
          description: 'Real-time WebSocket & archived messages',
          fields: [
            { name: 'id', type: 'uuid', isPrimary: true },
            { name: 'channel_id', type: 'uuid', isForeign: true, references: 'channels.id' },
            { name: 'sender_id', type: 'uuid', isForeign: true, references: 'users.id' },
            { name: 'content', type: 'string' },
            { name: 'attachment_s3_key', type: 'string', nullable: true },
            { name: 'created_at', type: 'timestamp' },
          ],
          relations: [{ targetEntity: 'reactions', type: 'one-to-many', foreignKey: 'message_id' }],
        },
        {
          name: 'reactions',
          description: 'Emoji reactions on messages',
          fields: [
            { name: 'id', type: 'uuid', isPrimary: true },
            { name: 'message_id', type: 'uuid', isForeign: true, references: 'messages.id' },
            { name: 'user_id', type: 'uuid', isForeign: true, references: 'users.id' },
            { name: 'emoji', type: 'string' },
            { name: 'created_at', type: 'timestamp' },
          ],
          relations: [],
        },
      ];

    case 'ai_rag':
      return [
        {
          name: 'workspaces',
          description: 'Tenant isolation boundary for RAG knowledge bases',
          fields: [
            { name: 'id', type: 'uuid', isPrimary: true },
            { name: 'name', type: 'string' },
            { name: 'plan_tier', type: 'string' },
            { name: 'created_at', type: 'timestamp' },
          ],
          relations: [{ targetEntity: 'documents', type: 'one-to-many', foreignKey: 'workspace_id' }],
        },
        {
          name: 'documents',
          description: 'Ingested source documents (PDFs, Markdown, Web pages)',
          fields: [
            { name: 'id', type: 'uuid', isPrimary: true },
            { name: 'workspace_id', type: 'uuid', isForeign: true, references: 'workspaces.id' },
            { name: 'title', type: 'string' },
            { name: 's3_raw_uri', type: 'string' },
            { name: 'total_chunks', type: 'integer' },
            { name: 'status', type: 'string' }, // pending, indexed, failed
            { name: 'created_at', type: 'timestamp' },
          ],
          relations: [{ targetEntity: 'document_chunks', type: 'one-to-many', foreignKey: 'document_id' }],
        },
        {
          name: 'document_chunks',
          description: 'Tokenized chunks stored with pgvector embeddings',
          fields: [
            { name: 'id', type: 'uuid', isPrimary: true },
            { name: 'document_id', type: 'uuid', isForeign: true, references: 'documents.id' },
            { name: 'chunk_index', type: 'integer' },
            { name: 'content', type: 'string' },
            { name: 'embedding', type: 'vector' }, // 1536d / 3072d vector
            { name: 'metadata_json', type: 'jsonb' },
          ],
          relations: [],
        },
        {
          name: 'query_logs',
          description: 'Telemetry and prompt/response tracking',
          fields: [
            { name: 'id', type: 'uuid', isPrimary: true },
            { name: 'workspace_id', type: 'uuid', isForeign: true, references: 'workspaces.id' },
            { name: 'user_prompt', type: 'string' },
            { name: 'llm_response', type: 'string' },
            { name: 'tokens_consumed', type: 'integer' },
            { name: 'latency_ms', type: 'integer' },
            { name: 'created_at', type: 'timestamp' },
          ],
          relations: [],
        },
      ];

    case 'ecommerce':
      return [
        {
          name: 'customers',
          description: 'Registered shoppers and guest profiles',
          fields: [
            { name: 'id', type: 'uuid', isPrimary: true },
            { name: 'email', type: 'string' },
            { name: 'name', type: 'string' },
            { name: 'created_at', type: 'timestamp' },
          ],
          relations: [{ targetEntity: 'orders', type: 'one-to-many', foreignKey: 'customer_id' }],
        },
        {
          name: 'products',
          description: 'SKU catalog with stock levels',
          fields: [
            { name: 'id', type: 'uuid', isPrimary: true },
            { name: 'sku', type: 'string' },
            { name: 'title', type: 'string' },
            { name: 'price_cents', type: 'integer' },
            { name: 'stock_quantity', type: 'integer' },
            { name: 'category', type: 'string' },
          ],
          relations: [{ targetEntity: 'order_items', type: 'one-to-many', foreignKey: 'product_id' }],
        },
        {
          name: 'orders',
          description: 'Customer transactions and order fulfillment state',
          fields: [
            { name: 'id', type: 'uuid', isPrimary: true },
            { name: 'customer_id', type: 'uuid', isForeign: true, references: 'customers.id' },
            { name: 'status', type: 'string' }, // paid, processing, shipped, refunded
            { name: 'total_cents', type: 'integer' },
            { name: 'payment_intent_id', type: 'string' },
            { name: 'created_at', type: 'timestamp' },
          ],
          relations: [{ targetEntity: 'order_items', type: 'one-to-many', foreignKey: 'order_id' }],
        },
        {
          name: 'order_items',
          description: 'Line items within an order',
          fields: [
            { name: 'id', type: 'uuid', isPrimary: true },
            { name: 'order_id', type: 'uuid', isForeign: true, references: 'orders.id' },
            { name: 'product_id', type: 'uuid', isForeign: true, references: 'products.id' },
            { name: 'quantity', type: 'integer' },
            { name: 'unit_price_cents', type: 'integer' },
          ],
          relations: [],
        },
      ];

    case 'healthcare_hipaa':
      return [
        {
          name: 'patients',
          description: 'HIPAA protected health information (PHI) profile',
          fields: [
            { name: 'id', type: 'uuid', isPrimary: true },
            { name: 'mrn', type: 'string' }, // Medical Record Number
            { name: 'first_name_encrypted', type: 'string' },
            { name: 'last_name_encrypted', type: 'string' },
            { name: 'dob_encrypted', type: 'string' },
            { name: 'created_at', type: 'timestamp' },
          ],
          relations: [
            { targetEntity: 'consultations', type: 'one-to-many', foreignKey: 'patient_id' },
            { targetEntity: 'medical_records', type: 'one-to-many', foreignKey: 'patient_id' },
          ],
        },
        {
          name: 'providers',
          description: 'Clinicians, physicians, and specialists',
          fields: [
            { name: 'id', type: 'uuid', isPrimary: true },
            { name: 'npi', type: 'string' },
            { name: 'full_name', type: 'string' },
            { name: 'specialty', type: 'string' },
          ],
          relations: [{ targetEntity: 'consultations', type: 'one-to-many', foreignKey: 'provider_id' }],
        },
        {
          name: 'consultations',
          description: 'Telehealth appointments and clinical encounters',
          fields: [
            { name: 'id', type: 'uuid', isPrimary: true },
            { name: 'patient_id', type: 'uuid', isForeign: true, references: 'patients.id' },
            { name: 'provider_id', type: 'uuid', isForeign: true, references: 'providers.id' },
            { name: 'scheduled_at', type: 'timestamp' },
            { name: 'status', type: 'string' },
            { name: 'webrtc_room_id', type: 'string' },
          ],
          relations: [{ targetEntity: 'clinical_notes', type: 'one-to-many', foreignKey: 'consultation_id' }],
        },
        {
          name: 'medical_records',
          description: 'Encrypted lab results and radiology imaging',
          fields: [
            { name: 'id', type: 'uuid', isPrimary: true },
            { name: 'patient_id', type: 'uuid', isForeign: true, references: 'patients.id' },
            { name: 'record_type', type: 'string' },
            { name: 's3_kms_arn', type: 'string' },
            { name: 'checksum_sha256', type: 'string' },
            { name: 'uploaded_at', type: 'timestamp' },
          ],
          relations: [],
        },
        {
          name: 'audit_logs',
          description: 'Immutable HIPAA access logs for all patient data access',
          fields: [
            { name: 'id', type: 'uuid', isPrimary: true },
            { name: 'actor_id', type: 'string' },
            { name: 'patient_id', type: 'uuid', isForeign: true, references: 'patients.id' },
            { name: 'action', type: 'string' }, // READ, EXPORT, MODIFY
            { name: 'ip_address', type: 'string' },
            { name: 'timestamp', type: 'timestamp' },
          ],
          relations: [],
        },
      ];

    default: // saas_b2b or general
      return [
        {
          name: 'tenants',
          description: 'Multi-tenant organization account',
          fields: [
            { name: 'id', type: 'uuid', isPrimary: true },
            { name: 'name', type: 'string' },
            { name: 'subdomain', type: 'string' },
            { name: 'subscription_status', type: 'string' },
            { name: 'created_at', type: 'timestamp' },
          ],
          relations: [
            { targetEntity: 'users', type: 'one-to-many', foreignKey: 'tenant_id' },
            { targetEntity: 'api_keys', type: 'one-to-many', foreignKey: 'tenant_id' },
          ],
        },
        {
          name: 'users',
          description: 'Team members with RBAC permissions',
          fields: [
            { name: 'id', type: 'uuid', isPrimary: true },
            { name: 'tenant_id', type: 'uuid', isForeign: true, references: 'tenants.id' },
            { name: 'email', type: 'string' },
            { name: 'role', type: 'string' }, // owner, admin, viewer
            { name: 'created_at', type: 'timestamp' },
          ],
          relations: [],
        },
        {
          name: 'api_keys',
          description: 'Programmatic API tokens with hashed secrets',
          fields: [
            { name: 'id', type: 'uuid', isPrimary: true },
            { name: 'tenant_id', type: 'uuid', isForeign: true, references: 'tenants.id' },
            { name: 'key_hash', type: 'string' },
            { name: 'name', type: 'string' },
            { name: 'last_used_at', type: 'timestamp', nullable: true },
          ],
          relations: [],
        },
        {
          name: 'audit_events',
          description: 'SOC2 compliant change auditing',
          fields: [
            { name: 'id', type: 'uuid', isPrimary: true },
            { name: 'tenant_id', type: 'uuid', isForeign: true, references: 'tenants.id' },
            { name: 'actor_email', type: 'string' },
            { name: 'event_name', type: 'string' },
            { name: 'details_json', type: 'jsonb' },
            { name: 'created_at', type: 'timestamp' },
          ],
          relations: [],
        },
      ];
  }
}
