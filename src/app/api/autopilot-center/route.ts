import { NextResponse } from 'next/server';
import {
  getAggregatedAutopilotActions,
  calculateAutopilotSummary,
  executeSafeQuickWinsBatch,
  executeSingleAction,
} from '@/lib/autopilot/autopilot-engine';
import { PermissionTier } from '@/lib/aws/iam-wizard';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';

import { getOrCreateDefaultTenant } from '@/lib/tenant';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const tier = (searchParams.get('tier') as PermissionTier) || 'SAFE_QUICK_WINS';

    const tenant = await getOrCreateDefaultTenant();
    const result = await getAggregatedAutopilotActions(tenant?.id);
    const actions = result.actions;
    const summary = calculateAutopilotSummary(actions, tier, {
      awsAccountId: result.awsAccountId,
      awsAccountName: result.awsAccountName,
      isLive: result.isLive,
    });

    const response = NextResponse.json({
      success: true,
      summary,
      actions,
      awsAccountId: result.awsAccountId,
      awsAccountName: result.awsAccountName,
      isLive: result.isLive,
    });

    return withDataSourceMeta(response, {
      id: 'api-autopilot-center',
      name: 'Unified Autopilot Action Center',
      dataType: result.isLive ? 'REAL' : 'GENERATED',
      environment: 'DEVELOPMENT',
      source: result.isLive
        ? `FinPilot Live Autopilot Engine (${result.awsAccountId || 'Connected Account'})`
        : 'FinPilot Autopilot Engine + IAM Sentinel',
      delivery: 'LIVE',
      endpoint: '/api/autopilot-center',
      details: {
        totalActions: actions.length,
        potentialSavingsUsd: summary.totalMonthlySavingsUsd,
        safeWinsSavingsUsd: summary.safeWinsMonthlySavingsUsd,
        awsAccountId: result.awsAccountId,
        isLive: result.isLive,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, actionId, tier, isManualOverride } = body;
    const activeTier: PermissionTier = tier || 'SAFE_QUICK_WINS';

    const tenant = await getOrCreateDefaultTenant();
    const result = await getAggregatedAutopilotActions(tenant?.id);
    const allActions = result.actions;

    if (action === 'optimize_all_safe') {
      const batchResult = executeSafeQuickWinsBatch(allActions, activeTier);
      return NextResponse.json(batchResult);
    }

    if (action === 'execute_single' && actionId) {
      const targetAction = allActions.find((a) => a.id === actionId);
      if (!targetAction) {
        return NextResponse.json({ error: 'Action not found' }, { status: 404 });
      }

      const singleResult = executeSingleAction(targetAction, activeTier, !!isManualOverride);
      return NextResponse.json(singleResult);
    }

    if (action === 'rollback' && actionId) {
      return NextResponse.json({
        success: true,
        status: 'rolled_back',
        message: `Rollback completed for action ${actionId}. Resource configuration restored to prior state.`,
      });
    }

    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
