import React from 'react';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getSleepWakeSummary, generateEventBridgeTerraform } from '@/lib/sleep-wake/scheduler-engine';
import { SleepWakeSchedulerCard } from '@/components/SleepWakeSchedulerCard';
import { PageHeader } from '@/components/PageHeader';
import { Moon, ArrowRight, GitPullRequest, Server } from 'lucide-react';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function SleepWakePage() {
  const tenant = await getOrCreateDefaultTenant();
  const summary = await getSleepWakeSummary(tenant.id);
  const terraformConfig = generateEventBridgeTerraform(summary.resources);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Autonomous SRE Scheduler"
        badgeIcon={<Moon className="w-3.5 h-3.5 text-indigo-400" />}
        badgeVariant="indigo"
        title="Dev/Staging Off-Hours Sleep/Wake Scheduler"
        description="Automated AWS EventBridge schedule engine halting non-production EC2, RDS, and ECS services during nights and weekends. Recovers 108 idle hours every week to slash non-prod spend by ~64.3%."
        rightWidget={
          <div className="flex items-center gap-2">
            <Link
              href="/ec2-autopilot"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 transition-all flex items-center gap-1.5"
            >
              <Server className="w-3.5 h-3.5 text-cyan-400" />
              <span>EC2 Modernizer</span>
            </Link>
            <Link
              href="/gitops"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm transition-all flex items-center gap-1.5"
            >
              <GitPullRequest className="w-3.5 h-3.5" />
              <span>GitOps PR Center</span>
            </Link>
          </div>
        }
      />

      <SleepWakeSchedulerCard
        initialSummary={summary}
        initialTerraformConfig={terraformConfig}
      />
    </div>
  );
}
