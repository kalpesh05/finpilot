import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import {
  executeDatabaseMaintenance,
  retryDeadLetterMessage,
  retryAllDeadLetterMessages,
  purgeDeadLetterQueue,
} from '@/lib/admin/admin-engine';
import { getCurrentSession, hasPermission } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Session required' }, { status: 401 });
    }

    if (!hasPermission(session.role, 'manage_users')) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Superadmin privileges required to execute maintenance operations.' },
        { status: 403 }
      );
    }

    const tenant = await getOrCreateDefaultTenant();
    const body = await req.json();
    const { operation, messageId } = body;

    // Database Operations
    if (['vacuum', 'wal_checkpoint', 'integrity_check', 'reindex'].includes(operation)) {
      const result = await executeDatabaseMaintenance(operation);
      return NextResponse.json({
        success: result.success,
        type: 'database',
        result,
      });
    }

    // DLQ Operations
    if (operation === 'retry_dlq_one') {
      if (!messageId) {
        return NextResponse.json(
          { success: false, error: 'messageId is required' },
          { status: 400 }
        );
      }
      const res = retryDeadLetterMessage(messageId);
      return NextResponse.json(res);
    }

    if (operation === 'retry_dlq_all') {
      const res = retryAllDeadLetterMessages();
      return NextResponse.json(res);
    }

    if (operation === 'purge_dlq') {
      const res = purgeDeadLetterQueue();
      return NextResponse.json(res);
    }

    return NextResponse.json(
      { success: false, error: `Unknown operation: ${operation}` },
      { status: 400 }
    );
  } catch (error: any) {
    console.error('Error in POST /api/admin/operations:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
