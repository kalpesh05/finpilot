import React from 'react';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import PlaybookCard from '@/components/PlaybookCard';
import {
  Zap,
  TrendingDown,
  ShieldCheck,
  CheckCircle2,
  Sliders,
  Sparkles,
  Info
} from 'lucide-react';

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
    <div className="space-y-8">
      {/* Page Header & FinOps Banner */}
      <div className="bg-gradient-to-r from-emerald-950/50 via-gray-900 to-gray-950 border border-emerald-800/40 rounded-2xl p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              <span>DevOps Decision Platform & FinOps Copilot</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Cost-Optimization & Architecture Modernization
            </h1>
            <p className="text-sm text-gray-300 leading-relaxed">
              Synthesized recommendations from AWS Compute Optimizer, EBS storage analyzers, and architectural best-practices. 
              Each recommendation includes estimated \$ savings, risk assessment, and out-of-the-box CLI, Terraform, and Console execution playbooks.
            </p>
          </div>

          <div className="bg-gray-950/80 border border-gray-800 rounded-xl p-5 min-w-[220px] text-right space-y-1 shrink-0">
            <span className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Total Recoverable Spend</span>
            <div className="text-3xl font-extrabold text-emerald-400">
              ${totalMonthlySavings.toFixed(2)}
              <span className="text-xs font-normal text-gray-400"> /mo</span>
            </div>
            <div className="text-xs text-emerald-500/90 font-medium">
              ${totalAnnualSavings.toLocaleString(undefined, { maximumFractionDigits: 0 })} /year in recurring savings
            </div>
          </div>
        </div>
      </div>

      {/* Highlights / Metric Badges */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gray-900/70 border border-gray-800 rounded-xl p-4 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <div className="text-sm font-bold text-white">
              ${quickWinSavings.toFixed(2)} /mo
            </div>
            <div className="text-xs text-gray-400">
              {quickWins.length} Zero-Downtime Quick Wins (gp3 upgrades)
            </div>
          </div>
        </div>

        <div className="bg-gray-900/70 border border-gray-800 rounded-xl p-4 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
            <Sliders className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <div className="text-sm font-bold text-white">
              {rightsizing.length} Compute Targets
            </div>
            <div className="text-xs text-gray-400">
              Overprovisioned EC2, Graviton & Lambda tuning
            </div>
          </div>
        </div>

        <div className="bg-gray-900/70 border border-gray-800 rounded-xl p-4 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <div className="text-sm font-bold text-white">
              {idle.length + architecture.length} Architecture & Idle Fixes
            </div>
            <div className="text-xs text-gray-400">
              Orphaned EBS volumes, idle EIPs & VPC endpoints
            </div>
          </div>
        </div>
      </div>

      {/* Instructions & Advisory-Only Guarantee */}
      <div className="bg-blue-950/20 border border-blue-900/40 rounded-xl p-4 flex items-start space-x-3 text-xs text-blue-300">
        <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-white">Strict Advisory Principle:</strong> We never make automated changes to your AWS infrastructure. 
          Each card provides ready-to-use Terraform, AWS CLI, or Console instructions that your engineering team can review, test, and safely apply during standard deployment cycles.
        </p>
      </div>

      {/* Recommendations List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">
            All Optimization Playbooks ({recommendations.length})
          </h2>
          <span className="text-xs text-gray-400">
            Sorted by highest monthly savings
          </span>
        </div>

        {recommendations.length === 0 ? (
          <div className="bg-gray-900/50 border border-gray-800 rounded-xl p-12 text-center text-gray-400 text-sm">
            No active optimization recommendations detected. If your account was just connected, initial recommendation ingestion may take a few minutes.
          </div>
        ) : (
          <div className="space-y-4">
            {recommendations.map((item) => (
              <PlaybookCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
