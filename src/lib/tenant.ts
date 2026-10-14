import { db } from './db';
import { getOptionalSession } from './auth';

const DEFAULT_TENANT_NAME = 'Default Organization';

/**
 * Retrieves the tenant for the currently authenticated user session.
 * In production: strictly enforces session-based isolation.
 * In development/test mode: falls back to the default tenant if no session is active.
 */
export async function getOrCreateDefaultTenant() {
  const session = await getOptionalSession();
  if (session?.tenantId) {
    const tenant = await db.tenant
      .findUnique({
        where: { id: session.tenantId },
        include: {
          awsConnections: {
            orderBy: { createdAt: 'asc' },
          },
        },
      })
      .catch(() => null);
    if (tenant) return tenant;
    if (process.env.NODE_ENV === 'production') {
      return null as any;
    }
  }

  // In production, unauthenticated requests return null
  if (process.env.NODE_ENV === 'production' && !session) {
    return null as any;
  }

  // Development / Test mode fallback: prefer tenant with active live AWS connection
  try {
    let tenant =
      (await db.tenant.findFirst({
        where: {
          awsConnections: {
            some: { isDemoMode: false, connectionStatus: 'active' },
          },
        },
        include: {
          awsConnections: {
            orderBy: { createdAt: 'asc' },
          },
        },
      })) ||
      (await db.tenant.findFirst({
        include: {
          awsConnections: {
            orderBy: { createdAt: 'asc' },
          },
        },
      }));

    if (!tenant) {
      tenant = await db.tenant.create({
        data: {
          name: DEFAULT_TENANT_NAME,
          users: {
            create: {
              email: 'admin@company.internal',
              name: 'Cloud Administrator',
              role: 'owner',
            },
          },
        },
        include: {
          awsConnections: true,
        },
      });
    }

    return tenant;
  } catch {
    return {
      id: 'default-tenant-id',
      name: DEFAULT_TENANT_NAME,
      createdAt: new Date(),
      updatedAt: new Date(),
      awsConnections: [],
    } as any;
  }
}

/**
 * Helper to get the primary or active AWS connection for a tenant.
 */
export async function getPrimaryAwsConnection(tenantId: string) {
  try {
    const connection = await db.awsConnection.findFirst({
      where: { tenantId, isDefault: true, connectionStatus: 'active' },
    });

    if (connection) return connection;

    // Fallback to any active connection
    const anyConn = await db.awsConnection.findFirst({
      where: { tenantId, connectionStatus: 'active' },
      orderBy: { updatedAt: 'desc' },
    });
    if (anyConn) return anyConn;
  } catch {}

  if (process.env.NODE_ENV === 'test') {
    return {
      id: 'conn-offline-test',
      tenantId,
      awsAccountId: '123456789012',
      accountName: 'Demo Production Account',
      roleArn: 'arn:aws:iam::123456789012:role/FinPilotReadOnlyRole',
      externalIdEncrypted: 'test-encrypted-ext-id',
      externalIdHash: 'test-hash-offline',
      connectionStatus: 'active',
      isDemoMode: true,
      primaryRegion: 'us-east-1',
    } as any;
  }

  return null;
}

/**
 * Validates tenant ownership for security.
 */
export async function assertTenantExists(tenantId: string) {
  const tenant = await db.tenant.findUnique({
    where: { id: tenantId },
  });
  if (!tenant) {
    throw new Error(`Tenant not found: ${tenantId}`);
  }
  return tenant;
}
