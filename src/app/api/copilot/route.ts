import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth';
import { processCopilotQuery } from '@/lib/ai/copilot-engine';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized: Session required' }, { status: 401 });
    }
    const { message, route, history } = await req.json();

    if (!message || typeof message !== 'string') {
      return NextResponse.json({ error: 'Valid message prompt is required' }, { status: 400 });
    }

    const response = await processCopilotQuery(session.tenantId, message, {
      route: typeof route === 'string' ? route : undefined,
      history: Array.isArray(history) ? history : undefined,
    });

    // Optional lightweight audit log
    await db.platformAuditLog.create({
      data: {
        tenantId: session.tenantId,
        action: 'AI_COPILOT_QUERY',
        status: 'success',
        initiatedBy: session.email || 'User',
        apiEndpoint: '/api/copilot',
      },
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      ...response,
    });
  } catch (error: any) {
    console.error('AI Copilot error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
