import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

/**
 * GET /api/copilot/sessions
 * Returns all chat sessions and messages for the authenticated tenant from the database.
 */
export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized: Session required' }, { status: 401 });
    }

    const dbSessions = await db.copilotChatSession.findMany({
      where: { tenantId: session.tenantId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: 50,
    });

    const formattedSessions = dbSessions.map((s) => ({
      id: s.id,
      title: s.title,
      route: s.route || undefined,
      createdAt: s.createdAt.toISOString(),
      updatedAt: s.updatedAt.toISOString(),
      messages: s.messages.map((m) => ({
        id: m.id,
        sender: m.sender as 'user' | 'assistant',
        text: m.text,
        timestamp: m.timestamp,
        provider: (m.provider as any) || undefined,
        codeSnippet: m.codeSnippetJson ? JSON.parse(m.codeSnippetJson) : undefined,
        suggestions: m.suggestionsJson ? JSON.parse(m.suggestionsJson) : undefined,
        referencedLinks: m.linksJson ? JSON.parse(m.linksJson) : undefined,
        verifiedFacts: m.verifiedFactsJson ? JSON.parse(m.verifiedFactsJson) : undefined,
      })),
    }));

    return NextResponse.json({
      success: true,
      sessions: formattedSessions,
      retentionPolicy: 'Active sessions stored securely in cloud DB. Retained for 30 days so you can resume anytime.',
    });
  } catch (error: any) {
    console.error('Error fetching copilot sessions from DB:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/**
 * POST /api/copilot/sessions
 * Creates or updates a session in the database.
 */
export async function POST(req: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized: Session required' }, { status: 401 });
    }

    const body = await req.json();
    const { id, title, route } = body;

    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'Session id is required' }, { status: 400 });
    }

    const existing = await db.copilotChatSession.findUnique({
      where: { id },
    });

    if (existing && existing.tenantId !== session.tenantId) {
      return NextResponse.json({ error: 'Forbidden: Session belongs to another tenant' }, { status: 403 });
    }

    const saved = existing
      ? await db.copilotChatSession.update({
          where: { id },
          data: {
            title: title || undefined,
            route: route || undefined,
            updatedAt: new Date(),
          },
        })
      : await db.copilotChatSession.create({
          data: {
            id,
            tenantId: session.tenantId,
            userId: session.userId,
            title: title || 'New Conversation',
            route: route || undefined,
          },
        });

    return NextResponse.json({ success: true, session: saved });
  } catch (error: any) {
    console.error('Error saving copilot session to DB:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/**
 * DELETE /api/copilot/sessions?id=...
 * Deletes a session from the database.
 */
export async function DELETE(req: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized: Session required' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Session id required' }, { status: 400 });
    }

    await db.copilotChatSession.deleteMany({
      where: { id, tenantId: session.tenantId },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting copilot session from DB:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
