import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();

    const connection = await db.awsConnection.findFirst({
      where: { tenantId: tenant.id, isDefault: true },
    }) || await db.awsConnection.findFirst({
      where: { tenantId: tenant.id },
    });

    const auditLogs = await db.platformAuditLog.findMany({
      where: { tenantId: tenant.id },
      orderBy: { timestamp: 'desc' },
      take: 25,
    });

    return NextResponse.json({
      tenantName: tenant.name,
      connection,
      auditLogs,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST() {
  try {
    const tenant = await getOrCreateDefaultTenant();

    const connection = await db.awsConnection.findFirst({
      where: { tenantId: tenant.id, isDefault: true },
    }) || await db.awsConnection.findFirst({
      where: { tenantId: tenant.id },
    });

    if (connection) {
      // Set to disconnected immediately stopping all future polling jobs
      await db.awsConnection.update({
        where: { id: connection.id },
        data: {
          connectionStatus: 'disconnected',
          isDemoMode: false,
        },
      });

      // Immutable audit log
      await db.platformAuditLog.create({
        data: {
          tenantId: tenant.id,
          action: 'disconnect_account',
          status: 'success',
          apiEndpoint: 'local:disconnect',
          initiatedBy: 'user_action',
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Account successfully disconnected and background polling halted.',
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
