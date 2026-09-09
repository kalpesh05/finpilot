import { NextResponse } from 'next/server';
import { DataSourceMetadata, DataSourceType, DeliveryType, EnvironmentType } from './types';

export interface DataSourceServerMeta {
  id?: string;
  name?: string;
  dataType: DataSourceType;
  environment: EnvironmentType;
  source: string;
  origin?: DataSourceType;
  delivery?: DeliveryType;
  endpoint?: string;
  details?: Record<string, any>;
}

const IS_DEV = process.env.NODE_ENV !== 'production';

/**
 * Attaches development-only data observability headers to a NextResponse.
 * Completely bypassed/no-op in production.
 */
export function withDataSourceMeta(
  res: NextResponse,
  meta: DataSourceServerMeta
): NextResponse {
  if (!IS_DEV) return res;

  try {
    res.headers.set('x-finpilot-data-type', meta.dataType);
    res.headers.set('x-finpilot-env', meta.environment);
    res.headers.set('x-finpilot-source', encodeURIComponent(meta.source));
    res.headers.set('x-finpilot-delivery', meta.delivery || 'LIVE');

    const serialized = JSON.stringify({
      id: meta.id || `ds-${Date.now()}`,
      name: meta.name || meta.source,
      dataType: meta.dataType,
      environment: meta.environment,
      source: meta.source,
      delivery: meta.delivery || 'LIVE',
      origin: meta.origin,
      endpoint: meta.endpoint,
      details: meta.details,
      timestamp: new Date().toISOString(),
    });

    res.headers.set('x-finpilot-meta', Buffer.from(serialized).toString('base64'));
  } catch (err) {
    // Fail-safe: Never block API responses if header serialization fails
    console.error('Failed to attach data source headers:', err);
  }

  return res;
}

/**
 * Helper to produce a JSON response with attached data source metadata.
 */
export function jsonWithDataSourceMeta<T = any>(
  body: T,
  meta: DataSourceServerMeta,
  init?: ResponseInit
): NextResponse<T> {
  const response = NextResponse.json(body, init);
  return withDataSourceMeta(response, meta) as NextResponse<T>;
}
