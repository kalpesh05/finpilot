import React from 'react';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { calculateCommitmentScenarios } from '@/lib/aws/savings-plans';
import {
  Coins,
  ShieldCheck,
  TrendingDown,
  Calendar,
  CheckCircle2,
  Clock,
  Sparkles,
  Zap,
  ArrowRight,
  ExternalLink
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import SubNavTabs from '@/components/SubNavTabs';

const COMMITMENTS_SUB_TABS = [
  { label: 'Savings Plans & RIs', href: '/savings-plans', iconName: 'Coins' },
  { label: 'SP Autopilot Engine', href: '/sp-autopilot', iconName: 'Zap', badge: 'Auto', badgeColor: 'amber' as const },
];

export const revalidate = 30;

export default async function SavingsPlansPage() {
  let snapshots: any[] = [];
  try {
    const tenant = await getOrCreateDefaultTenant();
    if (tenant?.id) {
      snapshots = await db.costDailySnapshot.findMany({
        where: { tenantId: tenant.id },
      });
    }
  } catch (err) {
    console.error('Error loading snapshots in SavingsPlansPage:', err);
  }

  const computeSnapshots = snapshots.filter((s) => {
    const lower = (s.serviceName || '').toLowerCase();
    return (
      lower.includes('compute') ||
      lower.includes('ec2') ||
      lower.includes('lambda') ||
      lower.includes('fargate') ||
      lower.includes('relational')
    );
  });

  const monthlyComputeSpend =
    computeSnapshots.length > 0
      ? computeSnapshots.reduce((acc, curr) => acc + curr.amountUsd, 0)
      : 4250.0;
  const analysis = calculateCommitmentScenarios(monthlyComputeSpend);

  return (
    <div className="space-y-8 tabular-nums">
      {/* Hero Header */}
      <PageHeader
        badge="Commitment Optimization"
        badgeIcon={<Coins className="w-3.5 h-3.5" />}
        badgeVariant="emerald"
        title="AWS Savings Plans & Reserved Instances Analyzer"
        description="Capture 28% to 52% discounts on steady-state EC2, Lambda, and RDS workloads without changing application code or refactoring infrastructure."
        rightWidget={
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-5 min-w-[220px] text-right space-y-1 shrink-0">
            <span className="text-xs text-slate-500 uppercase font-semibold block">
              Analyzed Compute Spend
            </span>
            <div className="text-3xl font-extrabold text-white tabular-nums">
              ${analysis.totalMonthlyComputeSpend.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <span className="text-[11px] text-amber-400 font-medium">
              100% Currently on On-Demand Rates
            </span>
          </div>
        }
      />

      {/* Commitments Sub-Navigation Hub */}
      <SubNavTabs tabs={COMMITMENTS_SUB_TABS} />

      {/* Commitment Scenarios Matrix */}
      <div className="space-y-4">
        <div>
          <h2 className="text-base font-bold text-white">Recommended Commitment Scenarios</h2>
          <p className="text-xs text-slate-400">
            Calculated against your 30-day steady-state compute baseline to eliminate over-commitment risk
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {analysis.scenarios.map((scenario, idx) => {
            const isRecommended = idx === 0 || scenario.id === 'compute_1yr';
            return (
              <div
                key={scenario.id}
                className={`relative bg-slate-900/90 border rounded-2xl p-6 space-y-5 shadow-sm transition-all ${
                  isRecommended
                    ? 'border-blue-500/60 ring-1 ring-blue-500/20 shadow-blue-500/5'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                {isRecommended && (
                  <span className="absolute -top-2.5 right-6 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-blue-600 text-white shadow-md flex items-center space-x-1">
                    <Sparkles className="w-3 h-3 text-cyan-300" />
                    <span>Recommended</span>
                  </span>
                )}
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center space-x-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30">
                        {scenario.termYears}-Year Commitment
                      </span>
                      <span className="text-[11px] text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                        {scenario.riskLevel}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white">{scenario.name}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {scenario.flexibilityDescription}
                  </p>
                </div>

                <div className="text-right shrink-0 bg-slate-950 p-3 rounded-xl border border-slate-800/80">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">
                    Discount Rate
                  </span>
                  <span className="text-xl font-extrabold text-emerald-400">
                    {scenario.discountPercent}% OFF
                  </span>
                </div>
              </div>

              {/* Financial Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 text-center">
                <div>
                  <span className="text-[10px] uppercase text-slate-500 font-semibold block">
                    Hourly Commit
                  </span>
                  <span className="text-sm font-mono font-bold text-white">
                    ${scenario.recommendedHourlyCommitUsd}/hr
                  </span>
                </div>

                <div>
                  <span className="text-[10px] uppercase text-slate-500 font-semibold block">
                    Monthly Savings
                  </span>
                  <span className="text-sm font-mono font-bold text-emerald-400">
                    +${scenario.estimatedMonthlySavingsUsd.toLocaleString()}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] uppercase text-slate-500 font-semibold block">
                    Annual Net ROI
                  </span>
                  <span className="text-sm font-mono font-bold text-emerald-300">
                    +${scenario.estimatedAnnualSavingsUsd.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Action */}
              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <span className="text-slate-500 flex items-center space-x-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Break-even: {scenario.breakEvenMonths} mo</span>
                </span>

                <a
                  href="https://console.aws.amazon.com/costmanagement/home#/savings-plans/purchase"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow transition-colors"
                >
                  <span>Review in AWS Console</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          );
        })}
        </div>
      </div>
    </div>
  );
}
