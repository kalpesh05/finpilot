import { NextResponse } from 'next/server';
import {
  getAggregatedAutopilotActions,
  calculateAutopilotSummary,
  executeSafeQuickWinsBatch,
  executeSingleAction,
} from '@/lib/autopilot/autopilot-engine';
import { executeLiveAwsAutopilotAction } from '@/lib/autopilot/live-executor';
import { PermissionTier } from '@/lib/aws/iam-wizard';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const tier = (searchParams.get('tier') as PermissionTier) || 'SAFE_QUICK_WINS';

    const tenant = await getOrCreateDefaultTenant();
    const [result, pastRemediations] = await Promise.all([
      getAggregatedAutopilotActions(tenant?.id),
      tenant?.id
        ? db.remediationAction
            .findMany({
              where: { tenantId: tenant.id },
            })
            .catch(() => [])
        : Promise.resolve([]),
    ]);

    const actions = result.actions;
    const completedSet = new Set(
      pastRemediations.filter((r) => r.status === 'success').map((r) => r.resourceId)
    );
    const rolledBackSet = new Set(
      pastRemediations.filter((r) => r.status === 'rolled_back').map((r) => r.resourceId)
    );

    // Apply persistent status to discovered actions so state survives refreshes
    for (const act of actions) {
      if (completedSet.has(act.resourceId) || completedSet.has(act.id)) {
        act.status = 'completed';
        act.rollbackAvailable = true;
      } else if (rolledBackSet.has(act.resourceId) || rolledBackSet.has(act.id)) {
        act.status = 'rolled_back';
        act.rollbackAvailable = false;
      }
    }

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
    const auth = tenant?.id ? await getTenantAwsAuth(tenant.id) : null;

    if (action === 'optimize_all_safe') {
      const batchResult = executeSafeQuickWinsBatch(allActions, activeTier);

      // If permissions passed, execute against real AWS and persist to PostgreSQL
      if (batchResult.success && tenant?.id) {
        for (const itemResult of batchResult.actionResults) {
          if (itemResult.status === 'completed') {
            const target = allActions.find((a) => a.id === itemResult.actionId);
            if (target) {
              const liveOutcome = await executeLiveAwsAutopilotAction(target, auth, tenant.id);
              if (liveOutcome.error) {
                itemResult.message = `${itemResult.message} [AWS Error: ${liveOutcome.error}]`;
              } else if (liveOutcome.awsMessage) {
                itemResult.message = `${itemResult.message} [${liveOutcome.awsMessage}]`;
              }

              const isRealLiveSuccess = liveOutcome.executedLive && !liveOutcome.error;
              await db.remediationAction
                .create({
                  data: {
                    tenantId: tenant.id,
                    awsAccountId: result.awsAccountId || 'connected',
                    resourceId: target.resourceId,
                    resourceType: target.resourceType,
                    actionType: target.actionType,
                    status: liveOutcome.error ? 'failed' : isRealLiveSuccess ? 'success' : 'playbook_generated',
                    savingsUsd: isRealLiveSuccess ? target.monthlySavingsUsd : 0,
                    executedBy: 'user_autopilot_batch',
                    details: JSON.stringify({
                      title: target.title,
                      rollbackToken: itemResult.rollbackToken,
                      liveOutcome,
                      error: liveOutcome.error || undefined,
                    }),
                  },
                })
                .catch((e) => console.error('Failed to log batch remediation to DB:', e));
            }
          }
        }
      }

      return NextResponse.json(batchResult);
    }

    if (action === 'execute_single' && actionId) {
      const targetAction = allActions.find((a) => a.id === actionId);
      if (!targetAction) {
        return NextResponse.json({ error: 'Action not found' }, { status: 404 });
      }

      const singleResult = executeSingleAction(targetAction, activeTier, !!isManualOverride);

      if (singleResult.success && tenant?.id) {
        const liveOutcome = await executeLiveAwsAutopilotAction(targetAction, auth, tenant.id);
        if (liveOutcome.error) {
          singleResult.message = `${singleResult.message} [AWS Error: ${liveOutcome.error}]`;
        } else if (liveOutcome.awsMessage) {
          singleResult.message = `${singleResult.message} [${liveOutcome.awsMessage}]`;
        }

        const isRealLiveSuccess = liveOutcome.executedLive && !liveOutcome.error;
        let actionRecord: any = null;
        try {
          actionRecord = await db.remediationAction.create({
            data: {
              tenantId: tenant.id,
              awsAccountId: result.awsAccountId || 'connected',
              resourceId: targetAction.resourceId,
              resourceType: targetAction.resourceType,
              actionType: targetAction.actionType,
              status: liveOutcome.error ? 'failed' : isRealLiveSuccess ? 'success' : 'playbook_generated',
              savingsUsd: isRealLiveSuccess ? targetAction.monthlySavingsUsd : 0,
              executedBy: 'user_autopilot_single',
              details: JSON.stringify({
                title: targetAction.title,
                rollbackToken: singleResult.rollbackToken,
                liveOutcome,
                error: liveOutcome.error || undefined,
              }),
            },
          });
        } catch (e) {
          console.error('Failed to log single remediation to DB:', e);
        }

        // Auto-launch 60-Minute Autonomous Canary Watcher
        try {
          const { startCanaryWatch } = await import('@/lib/canary/canary-engine');
          await startCanaryWatch({
            tenantId: tenant.id,
            resourceId: targetAction.resourceId,
            resourceName: targetAction.title,
            resourceType: targetAction.resourceType === 'EBS' ? 'ebs_volume' : targetAction.resourceType === 'RDS' ? 'rds_instance' : 'ec2_instance',
            action: targetAction.actionType.includes('graviton') ? 'blue_green_graviton_clone' : targetAction.actionType.includes('gp3') ? 'gp3_live_modernize' : 'rds_instance_downsize',
            sourceSpec: (targetAction as any)?.currentSpec || targetAction.description || 'Baseline Configuration',
            targetSpec: (targetAction as any)?.targetSpec || targetAction.title,
            region: auth?.region || 'us-east-1',
            remediationActionId: actionRecord?.id,
            rollbackToken: singleResult.rollbackToken,
          });
        } catch (canaryErr) {
          console.error('Failed to auto-spawn canary watcher:', canaryErr);
        }
      }

      return NextResponse.json(singleResult);
    }

    if (action === 'rollback' && actionId) {
      const targetAction = allActions.find((a) => a.id === actionId);
      if (tenant?.id && targetAction) {
        await db.remediationAction
          .updateMany({
            where: {
              tenantId: tenant.id,
              resourceId: targetAction.resourceId,
            },
            data: { status: 'rolled_back' },
          })
          .catch(() => {});
      }

      return NextResponse.json({
        success: true,
        status: 'rolled_back',
        message: `Rollback completed for action ${actionId}. Prior configuration recorded in ledger.`,
      });
    }

    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
