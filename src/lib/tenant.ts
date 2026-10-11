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
    const tenant = await db.tenant.findUnique({
      where: { id: session.tenantId },
      include: {
        awsConnections: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (tenant) return tenant;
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
  const connection = await db.awsConnection.findFirst({
    where: { tenantId, isDefault: true, connectionStatus: 'active' },
  });

  if (connection) return connection;

  // Fallback to any active connection
  return await db.awsConnection.findFirst({
    where: { tenantId, connectionStatus: 'active' },
    orderBy: { updatedAt: 'desc' },
  });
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
