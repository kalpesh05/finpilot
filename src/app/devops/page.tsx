import React from 'react';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import PlaybookCard from '@/components/PlaybookCard';
import PlaybookList from '@/components/PlaybookList';
import {
  Zap,
  TrendingDown,
  ShieldCheck,
  CheckCircle2,
  Sliders,
  Sparkles,
  Info
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { MetricCard } from '@/components/MetricCard';

export const revalidate = 0;

export default async function DevOpsHubPage() {
  const tenant = await getOrCreateDefaultTenant();

  const recommendations = await db.computeRecommendation.findMany({
    where: { tenantId: tenant.id, isActive: true },
    orderBy: { estimatedMonthlySavingsUsd: 'desc' },
  });

  const totalMonthlySavings = recommendations.reduce(
    (acc, curr) => acc + curr.estimatedMonthlySavingsUsd,
    0
  );
  const totalAnnualSavings = totalMonthlySavings * 12;

  const quickWins = recommendations.filter((r) => r.category === 'quick_win');
  const quickWinSavings = quickWins.reduce(
    (acc, curr) => acc + curr.estimatedMonthlySavingsUsd,
    0
  );

  const rightsizing = recommendations.filter((r) => r.category === 'rightsizing');
  const idle = recommendations.filter((r) => r.category === 'idle');
  const architecture = recommendations.filter((r) => r.category === 'architecture');

  return (
    <div className="space-y-8 tabular-nums">
      {/* Page Header & FinOps Banner */}
      <PageHeader
        badge="DevOps Decision Platform & FinOps Copilot"
        badgeIcon={<Zap className="w-3.5 h-3.5 text-emerald-400" />}
        badgeVariant="emerald"
        title="Cost-Optimization & Architecture Modernization"
        description="Synthesized recommendations from AWS Compute Optimizer, EBS storage analyzers, and architectural best-practices. Each recommendation includes estimated $ savings, risk assessment, and out-of-the-box CLI, Terraform, and Console execution playbooks."
        rightWidget={
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-5 min-w-[220px] text-right space-y-1 shrink-0">
            <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Total Recoverable Spend</span>
            <div className="text-3xl font-extrabold text-emerald-400 tabular-nums">
              ${totalMonthlySavings.toFixed(2)}
              <span className="text-xs font-normal text-slate-400"> /mo</span>
            </div>
            <div className="text-xs text-emerald-500/90 font-medium tabular-nums">
              ${totalAnnualSavings.toLocaleString(undefined, { maximumFractionDigits: 0 })} /yr recurring savings
            </div>
          </div>
        }
      />

      {/* Highlights / Metric Badges */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricCard
          label="Quick Wins (gp3 upgrades)"
          value={`$${quickWinSavings.toFixed(2)} /mo`}
          icon={<Zap className="w-4 h-4" />}
          colorVariant="emerald"
          subtext={`${quickWins.length} Zero-Downtime Volume Modernizations`}
        />

        <MetricCard
          label="Compute Targets"
          value={`${rightsizing.length} Targets`}
          icon={<Sliders className="w-4 h-4" />}
          colorVariant="blue"
          subtext="Overprovisioned EC2, Graviton & Lambda tuning"
        />

        <MetricCard
          label="Architecture & Idle Fixes"
          value={`${idle.length + architecture.length} Targets`}
          icon={<Sparkles className="w-4 h-4" />}
          colorVariant="amber"
          subtext="Orphaned EBS volumes, idle EIPs & VPC endpoints"
        />
      </div>

      {/* Instructions & Advisory-Only Guarantee */}
      <div className="bg-blue-950/20 border border-blue-900/40 rounded-xl p-4 flex items-start space-x-3 text-xs text-blue-300">
        <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-white">Strict Advisory Principle:</strong> We never make automated changes to your AWS infrastructure. 
          Each card provides ready-to-use Terraform, AWS CLI, or Console instructions that your engineering team can review, test, and safely apply during standard deployment cycles.
        </p>
      </div>

      {/* Recommendations List with Category Filter */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">
            Optimization & Modernization Playbooks ({recommendations.length})
          </h2>
          <span className="text-xs text-slate-400">
            Sorted by highest monthly ROI
          </span>
        </div>

        <PlaybookList initialRecommendations={recommendations} />
      </div>
    </div>
  );
}
