import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import {
  getQuotaSummary,
  generateSlackAlertPayload,
  generateTeamsAdaptiveCard,
} from '@/lib/quotas/quota-engine';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const body = await req.json();

    const { teamId, thresholdType = 'soft_warning' } = body;
    const summary = getQuotaSummary();
    const team = summary.teams.find((t) => t.id === teamId);

    if (!team) {
      return NextResponse.json(
        { success: false, error: `Team not found for ID: ${teamId}` },
        { status: 404 }
      );
    }

    const slackPayload = generateSlackAlertPayload(
      team,
      thresholdType === 'hard_breach' ? 'hard_breach' : 'soft_warning'
    );
    const teamsCard = generateTeamsAdaptiveCard(
      team,
      thresholdType === 'hard_breach' ? 'hard_breach' : 'soft_warning'
    );

    return NextResponse.json({
      success: true,
      tenantId: tenant.id,
      teamId: team.id,
      teamName: team.teamName,
      thresholdType,
      dispatchedAt: new Date().toISOString(),
      slackChannel: team.slackChannel,
      slackPayload: JSON.parse(slackPayload),
      teamsPayload: JSON.parse(teamsCard),
      message: `Test alert simulated successfully for ${team.teamName} on ${team.slackChannel}`,
    });
  } catch (error: any) {
    console.error('Error in POST /api/quotas/test-alert:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
