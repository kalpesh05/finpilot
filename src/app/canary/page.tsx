import React from 'react';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getCanarySummary } from '@/lib/canary/canary-engine';
import { CanaryWatcherCard } from '@/components/CanaryWatcherCard';
import { PageHeader } from '@/components/PageHeader';
import { Radio, ArrowRight, ShieldCheck, GitPullRequest, Activity } from 'lucide-react';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function CanaryPage() {
  const tenant = await getOrCreateDefaultTenant();
  const summary = await getCanarySummary(tenant.id);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Autonomous Canary Watcher"
        badgeIcon={<Radio className="w-3.5 h-3.5 text-indigo-400" />}
        badgeVariant="indigo"
        title="60-Minute Autonomous Canary Watcher & Self-Healing Guard"
        description="Eliminate post-deployment human monitoring. FinPilot continuously observes CloudWatch p99 latency, 5xx error spikes, and target group health for 60 minutes, automatically triggering a zero-downtime rollback in under 45 seconds if any safety threshold is breached."
        rightWidget={
          <div className="flex items-center gap-2">
            <Link
              href="/gitops"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 transition-all flex items-center gap-1.5"
            >
              <GitPullRequest className="w-3.5 h-3.5 text-emerald-400" />
              <span>GitOps PR Center</span>
            </Link>
            <Link
              href="/health-events"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 transition-all flex items-center gap-1.5"
            >
              <Activity className="w-3.5 h-3.5 text-rose-400" />
              <span>Health Sentinel</span>
            </Link>
          </div>
        }
      />

      <CanaryWatcherCard initialSummary={summary} />
    </div>
  );
}
