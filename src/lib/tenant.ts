import { db } from './db';

const DEFAULT_TENANT_NAME = 'Default Organization';

/**
 * Retrieves or initializes the default active tenant with all connected AWS accounts.
 */
export async function getOrCreateDefaultTenant() {
  let tenant = await db.tenant.findFirst({
    include: {
      awsConnections: {
        orderBy: { createdAt: 'asc' },
      },
    },
  });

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
