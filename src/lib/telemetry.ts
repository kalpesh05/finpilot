import { db } from './db';

export interface UsageEventInput {
  userId?: string | null;
  tenantId?: string | null;
  userEmail?: string | null;
  route: string;
  feature: string;
  action?: string;
  metadata?: Record<string, unknown>;
}

export interface ErrorLogInput {
  userId?: string | null;
  tenantId?: string | null;
  userEmail?: string | null;
  route: string;
  method?: string;
  statusCode?: number;
  message: string;
  stack?: string;
}

/**
 * Non-blocking usage telemetry writer. Never throws or delays caller response.
 */
export async function trackUsageEvent(input: UsageEventInput): Promise<void> {
  try {
    await db.usageEvent.create({
      data: {
        userId: input.userId || null,
        tenantId: input.tenantId || null,
        userEmail: input.userEmail || null,
        route: input.route.slice(0, 200),
        feature: input.feature.slice(0, 100),
        action: (input.action || 'view').slice(0, 60),
        metadataJson: input.metadata ? JSON.stringify(input.metadata).slice(0, 2000) : null,
      },
    });
  } catch {
    // Telemetry must never break user flows
  }
}

/**
 * Non-blocking error telemetry writer. Never throws.
 */
export async function logError(input: ErrorLogInput): Promise<void> {
  try {
    await db.errorLog.create({
      data: {
        userId: input.userId || null,
        tenantId: input.tenantId || null,
        userEmail: input.userEmail || null,
        route: input.route.slice(0, 200),
        method: (input.method || 'GET').slice(0, 16),
        statusCode: input.statusCode ?? 500,
        message: String(input.message || 'Unknown error').slice(0, 1000),
        stackSnippet: input.stack ? String(input.stack).slice(0, 2000) : null,
      },
    });
  } catch {
    // Telemetry must never break user flows
  }
}
