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
    const { message, route, history, sessionId } = await req.json();

    if (!message || typeof message !== 'string') {
      return NextResponse.json({ error: 'Valid message prompt is required' }, { status: 400 });
    }

    // If sessionId provided, record user message in database
    if (sessionId && typeof sessionId === 'string') {
      try {
        const titleSnippet = message.slice(0, 42).trim();
        await db.copilotChatSession.upsert({
          where: { id: sessionId },
          create: {
            id: sessionId,
            tenantId: session.tenantId,
            userId: session.userId,
            title: titleSnippet || 'New Conversation',
            route: typeof route === 'string' ? route : undefined,
          },
          update: {
            updatedAt: new Date(),
            route: typeof route === 'string' ? route : undefined,
          },
        });

        await db.copilotChatMessage.create({
          data: {
            sessionId,
            sender: 'user',
            text: message,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        });
      } catch (dbErr) {
        console.warn('Warning: Could not save user message to DB:', dbErr);
      }
    }

    const response = await processCopilotQuery(session.tenantId, message, {
      route: typeof route === 'string' ? route : undefined,
      history: Array.isArray(history) ? history : undefined,
    });

    // Save assistant reply to database
    if (sessionId && typeof sessionId === 'string') {
      try {
        await db.copilotChatMessage.create({
          data: {
            sessionId,
            sender: 'assistant',
            text: response.reply,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            provider: response.provider,
            codeSnippetJson: response.codeSnippet ? JSON.stringify(response.codeSnippet) : null,
            suggestionsJson: response.suggestions ? JSON.stringify(response.suggestions) : null,
            linksJson: response.referencedLinks ? JSON.stringify(response.referencedLinks) : null,
            verifiedFactsJson: response.verifiedFacts ? JSON.stringify(response.verifiedFacts) : null,
          },
        });

        await db.copilotChatSession.update({
          where: { id: sessionId },
          data: { updatedAt: new Date() },
        });
      } catch (dbErr) {
        console.warn('Warning: Could not save assistant response to DB:', dbErr);
      }
    }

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
