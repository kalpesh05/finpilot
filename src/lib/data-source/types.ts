export type EnvironmentType =
  | 'LOCAL'
  | 'DEVELOPMENT'
  | 'STAGING'
  | 'PRODUCTION'
  | 'UNKNOWN';

export type DataSourceType =
  | 'REAL'
  | 'DEVELOPMENT'
  | 'STAGING'
  | 'MOCK'
  | 'DUMMY'
  | 'HARDCODED'
  | 'FIXTURE'
  | 'GENERATED'
  | 'CACHE'
  | 'FALLBACK'
  | 'MIXED'
  | 'UNKNOWN';

export type DeliveryType =
  | 'LIVE'
  | 'CACHE_HIT'
  | 'MEMORY_CACHE'
  | 'DB_SNAPSHOT'
  | 'IN_MEMORY'
  | 'STATIC_BUNDLE';

export interface DataSourceMetadata {
  id: string; // Unique identifier for the source or request
  name: string; // Human-friendly label (e.g., "Customer COGS Audit", "AWS Daily Cost Snapshots")
  component?: string; // Optional component or UI section name
  dataType: DataSourceType; // REAL | MOCK | HARDCODED | GENERATED | etc.
  environment: EnvironmentType; // LOCAL | DEVELOPMENT | STAGING | PRODUCTION | UNKNOWN
  source: string; // Detailed origin (e.g. "cogs-engine.ts", "AWS Cost Explorer (us-east-1)", "SQLite: costDailySnapshot")
  origin?: DataSourceType; // Original source if delivered via cache
  delivery: DeliveryType; // LIVE | CACHE_HIT | DB_SNAPSHOT | IN_MEMORY | STATIC_BUNDLE
  endpoint?: string; // Optional API endpoint (e.g., "/api/unit-economics")
  timestamp?: string; // ISO 8601 string
  latencyMs?: number; // Request duration if fetched
  statusCode?: number; // HTTP status code if applicable
  details?: Record<string, any>; // Safe non-sensitive context (record counts, service names, etc.)
}

export interface PageDataSourceSummary {
  route: string;
  overallStatus: DataSourceType;
  primaryEnvironment: EnvironmentType;
  totalSources: number;
  sourcesByType: Record<DataSourceType, number>;
  sources: DataSourceMetadata[];
}
