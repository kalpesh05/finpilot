import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { dispatchFinOpsAlert } from '@/lib/alerts/alert-dispatcher';

export const dynamic = 'force-dynamic';

/**
 * Handles GitHub Webhook events for pull_request actions (e.g. opened, closed, merged).
 * Automatically marks savings as realized when an infrastructure modernization PR is merged.
 */
export async function POST(req: NextRequest) {
  try {
    const event = req.headers.get('x-github-event') || 'pull_request';
    const payload = await req.json();

    if (event !== 'pull_request') {
      return NextResponse.json({ received: true, ignored: `Event '${event}' not handled` });
    }

    const { action, pull_request, repository } = payload;
    const prNumber = pull_request?.number;
    const isMerged = pull_request?.merged === true;
    const repoFullName = repository?.full_name; // "owner/repo"

    if (!prNumber) {
      return NextResponse.json({ error: 'Missing PR number in webhook payload' }, { status: 400 });
    }

    // Locate the dispatched PR in FinPilot database
    const dispatchedPr = await db.dispatchedGitPr.findFirst({
      where: { prNumber },
      include: { gitIntegration: true },
    });

    if (!dispatchedPr) {
      return NextResponse.json({
        received: true,
        message: `PR #${prNumber} does not belong to a FinPilot managed campaign`,
      });
    }

    if (action === 'closed' && isMerged) {
      // Mark PR as merged in database
      await db.dispatchedGitPr.update({
        where: { id: dispatchedPr.id },
        data: {
          status: 'merged',
          mergedAt: new Date(),
          verifiedAt: new Date(),
        },
      });

      // Log platform audit event
      await db.platformAuditLog.create({
        data: {
          tenantId: dispatchedPr.tenantId,
          action: 'gitops_pr_merged_savings_realized',
          status: 'success',
          apiEndpoint: `/api/webhooks/github`,
          initiatedBy: `github_user_${pull_request.merged_by?.login || 'unknown'}`,
          errorDetails: JSON.stringify({
            prNumber,
            service: dispatchedPr.serviceCategory,
            savingsUsd: dispatchedPr.monthlySavingsUsd,
          }),
        },
      });

      // Dispatch celebratory multi-channel alert
      await dispatchFinOpsAlert(dispatchedPr.tenantId, {
        id: `alert-pr-${prNumber}`,
        eventType: 'quick_win',
        severity: 'info',
        title: `🎉 FinPilot GitOps PR #${prNumber} Merged to Main!`,
        summary: `Terraform modernization for ${dispatchedPr.serviceCategory} was merged. Realized run-rate savings: +$${dispatchedPr.monthlySavingsUsd.toFixed(2)}/month (+$${(dispatchedPr.monthlySavingsUsd * 12).toFixed(2)}/year).`,
        financialImpactUsd: dispatchedPr.monthlySavingsUsd,
        ctaUrl: dispatchedPr.prUrl,
        ctaText: 'View Merged PR',
      }).catch((e: any) => console.error('Failed to dispatch PR merge alert:', e));

      return NextResponse.json({
        success: true,
        message: `PR #${prNumber} marked as merged. Monthly savings of $${dispatchedPr.monthlySavingsUsd} recorded.`,
      });
    }

    if (action === 'closed' && !isMerged) {
      await db.dispatchedGitPr.update({
        where: { id: dispatchedPr.id },
        data: { status: 'closed' },
      });

      return NextResponse.json({
        success: true,
        message: `PR #${prNumber} was closed without merging.`,
      });
    }

    return NextResponse.json({ received: true, action });
  } catch (err: any) {
    console.error('GitHub Webhook processing error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
