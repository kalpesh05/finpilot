'use client';

import React, { useState, useEffect } from 'react';
import {
  Coins,
  ShieldCheck,
  TrendingDown,
  Percent,
  Calendar,
  Layers,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Code,
  Terminal,
  Copy,
  Check,
  RefreshCw,
  Info,
  ShieldAlert,
  BarChart3,
  Sliders,
  DollarSign,
  Clock,
  ChevronRight,
  FileCode,
  Zap,
} from 'lucide-react';
import {
  SpSimulationResult,
  CommitmentStrategyType,
  CommitmentTerm,
  HourlyComputePoint,
} from '@/lib/sp-autopilot/types';
import { simulateSavingsPlans } from '@/lib/sp-autopilot/commitment-engine';
import SubNavTabs from '@/components/SubNavTabs';

const COMMITMENTS_SUB_TABS = [
  { label: 'Savings Plans & RIs', href: '/savings-plans', icon: Coins },
  { label: 'SP Autopilot Engine', href: '/sp-autopilot', icon: Zap, badge: 'Auto', badgeColor: 'amber' as const },
];

export default function SpAutopilotPage() {
  const [data, setData] = useState<SpSimulationResult>(() => simulateSavingsPlans('balanced', '1yr_partial_upfront'));
  const [loading, setLoading] = useState(false);
  const [strategy, setStrategy] = useState<CommitmentStrategyType>('balanced');
  const [term, setTerm] = useState<CommitmentTerm>('1yr_partial_upfront');
  const [activeTab, setActiveTab] = useState<'profile' | 'downside' | 'ladder' | 'iac'>('profile');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    loadSimulation();
  }, [strategy, term]);

  async function loadSimulation() {
    setLoading(true);
    try {
      const res = await fetch(`/api/sp-autopilot?strategy=${strategy}&term=${term}`);
      const json = await res.json();
      if (json.success) {
        setData(json);
      }
    } catch (err) {
      console.error('Failed to load SP Autopilot simulation:', err);
    } finally {
      setLoading(false);
    }
  }

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const getVerdictBadge = (verdict: string) => {
    switch (verdict) {
      case 'optimal':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Optimal ROI
          </span>
        );
      case 'profitable':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
            Net Positive
          </span>
        );
      case 'marginal':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            Marginal Gain
          </span>
        );
      case 'loss':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
            Waste Loss
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <Coins className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
                Savings Plans & RI Auto-Purchaser Simulator
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Strict Read-Only AWS Guarantee
                </span>
              </h1>
              <p className="text-slate-400 text-sm mt-0.5">
                Evaluates 24-hour compute distributions, models downside waste sensitivity, and designs staggered quarterly purchase ladders without executing cloud purchase orders.
              </p>
              {data?.awsAccountId && (
                <div className="flex items-center gap-2 mt-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    AWS Account: {data.awsAccountName || 'Active Account'} ({data.awsAccountId})
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('iac')}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-slate-950 text-sm font-semibold transition shadow-lg shadow-amber-600/20"
          >
            <Code className="w-4 h-4" />
            Export IaC & CLI
          </button>
          <button
            onClick={loadSimulation}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700/60 hover:bg-slate-800 text-slate-200 text-sm font-medium transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Re-Simulate
          </button>
        </div>
      </div>

      {/* Commitments Sub-Navigation Hub */}
      <SubNavTabs tabs={COMMITMENTS_SUB_TABS} />

      {/* Top Financial KPIs */}
      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Hourly Commit */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 relative overflow-hidden backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <span>Optimal Hourly Commit</span>
              <Coins className="w-4 h-4 text-amber-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-amber-400">
                ${data.activeStrategy.recommendedHourlyCommitUsd.toFixed(2)}
              </span>
              <span className="text-xs text-slate-400">/hr</span>
            </div>
            <div className="text-xs text-slate-400 mt-2">
              Covers ${data.activeStrategy.monthlyOnDemandEquivalentUsd.toFixed(0)}/mo on-demand baseline
            </div>
          </div>

          {/* Monthly Net Savings */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 relative overflow-hidden backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <span>Projected Net Savings</span>
              <TrendingDown className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-emerald-400">
                ${data.activeStrategy.netMonthlySavingsUsd.toFixed(0)}
              </span>
              <span className="text-xs text-slate-400">/mo</span>
            </div>
            <div className="text-xs text-emerald-400/90 mt-2 font-medium">
              ${data.activeStrategy.annualSavingsUsd.toLocaleString()} / year run-rate reduction
            </div>
          </div>

          {/* Compute Coverage Target */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 relative overflow-hidden backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <span>Target Compute Coverage</span>
              <Percent className="w-4 h-4 text-blue-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white">
                {data.activeStrategy.targetCoveragePercent}%
              </span>
              <span className="text-xs text-slate-400">of mean compute</span>
            </div>
            <div className="text-xs text-slate-400 mt-2">
              {100 - data.activeStrategy.targetCoveragePercent}% buffer absorbs surge traffic
            </div>
          </div>

          {/* Break-Even Timeline */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 relative overflow-hidden backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <span>Break-Even Payback</span>
              <Clock className="w-4 h-4 text-purple-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-purple-300">
                {data.activeStrategy.breakEvenMonths.toFixed(1)}
              </span>
              <span className="text-xs text-slate-400">months</span>
            </div>
            <div className="text-xs text-slate-400 mt-2">
              {data.activeStrategy.discountPercent}% blended discount rate
            </div>
          </div>
        </div>
      )}

      {/* Strategy & Term Selectors */}
      <div className="space-y-4">
        {/* Strategy Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              id: 'conservative',
              name: 'Conservative Strategy',
              sub: 'Zero Waste Risk Floor',
              badge: 'P10 Night Floor',
              badgeColor: 'border-blue-500/30 text-blue-400 bg-blue-500/10',
              desc: 'Anchors commitment to minimum night trough. Eliminates risk of unused commitment even in a major traffic decline.',
            },
            {
              id: 'balanced',
              name: 'Balanced Strategy (Recommended)',
              sub: 'Optimal ROI & Protection',
              badge: 'P25 Baseline Floor',
              badgeColor: 'border-emerald-500/30 text-emerald-400 bg-emerald-500/10',
              desc: 'Anchors commitment to P25 baseline. Generates strong monthly net dollar savings while protecting against normal seasonal drops.',
            },
            {
              id: 'aggressive',
              name: 'Aggressive Strategy',
              sub: 'Maximum Dollar Coverage',
              badge: 'Median Usage Floor',
              badgeColor: 'border-amber-500/30 text-amber-400 bg-amber-500/10',
              desc: 'Anchors commitment to median usage. Best suited for high-growth workloads with stable or expanding compute footprints.',
            },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setStrategy(item.id as CommitmentStrategyType)}
              className={`text-left p-5 rounded-xl border transition-all relative ${
                strategy === item.id
                  ? 'bg-slate-900 border-amber-500 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500'
                  : 'bg-slate-900/40 border-slate-800 hover:bg-slate-900 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-white text-base">{item.name}</span>
                <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${item.badgeColor}`}>
                  {item.badge}
                </span>
              </div>
              <p className="text-xs text-slate-400 mb-3">{item.desc}</p>
              {data && data.strategies[item.id as CommitmentStrategyType] && (
                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs">
                  <span className="text-slate-400">
                    Commit: <strong className="text-amber-400">${data.strategies[item.id as CommitmentStrategyType].recommendedHourlyCommitUsd}/hr</strong>
                  </span>
                  <span className="text-slate-400">
                    Saves: <strong className="text-emerald-400">${data.strategies[item.id as CommitmentStrategyType].netMonthlySavingsUsd}/mo</strong>
                  </span>
                </div>
              )}
            </button>
          ))}
        </div>

        {/* Term & Payment Options */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-900/40 p-2 rounded-xl border border-slate-800">
          <span className="text-xs font-semibold text-slate-400 px-3 uppercase tracking-wider">
            Commitment Term:
          </span>
          {[
            { id: '1yr_no_upfront', label: '1-Year No Upfront (28% Disc)' },
            { id: '1yr_partial_upfront', label: '1-Year Partial Upfront (34% Disc)' },
            { id: '3yr_partial_upfront', label: '3-Year Partial Upfront (52% Disc)' },
            { id: '3yr_all_upfront', label: '3-Year All Upfront (56% Disc)' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTerm(t.id as CommitmentTerm)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                term === t.id
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
            activeTab === 'profile'
              ? 'bg-slate-800 text-white border border-slate-700'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          24h Compute Hourly Profile & Coverage
        </button>
        <button
          onClick={() => setActiveTab('downside')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
            activeTab === 'downside'
              ? 'bg-slate-800 text-white border border-slate-700'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          Downside Waste Sensitivity Stress-Test
        </button>
        <button
          onClick={() => setActiveTab('ladder')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
            activeTab === 'ladder'
              ? 'bg-slate-800 text-white border border-slate-700'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Calendar className="w-4 h-4" />
          Quarterly Laddered Purchase Schedule
        </button>
        <button
          onClick={() => setActiveTab('iac')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
            activeTab === 'iac'
              ? 'bg-slate-800 text-white border border-slate-700'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Code className="w-4 h-4" />
          Terraform & AWS CLI Payloads
        </button>
      </div>

      {/* Tab 1: 24h Hourly Profile */}
      {activeTab === 'profile' && data && (
        <div className="space-y-6">
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-amber-400" />
                  Hourly Compute Load & Savings Coverage Distribution
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Simulates a typical 24-hour business cycle. The solid bar represents covered compute under discount rate, while the transparent top indicates uncovered surge demand billed at standard on-demand rates.
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded bg-emerald-500" />
                  <span className="text-slate-300">Discounted SP Coverage</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded bg-slate-700" />
                  <span className="text-slate-300">Peak On-Demand Overflow</span>
                </div>
              </div>
            </div>

            {/* 24-Hour Visual Bars */}
            <div className="grid grid-cols-12 md:grid-cols-24 gap-1 items-end h-64 pt-6 pb-2 border-b border-slate-800">
              {data.hourlyProfile.map((pt) => {
                const maxSpend = data.baselineHourlyPeakUsd * 1.1;
                const coveredHeight = (pt.committedCoverageUsd / maxSpend) * 100;
                const overflowHeight = (pt.uncoveredOnDemandUsd / maxSpend) * 100;

                return (
                  <div key={pt.hour} className="flex flex-col items-center h-full justify-end group relative">
                    {/* Hover Tooltip */}
                    <div className="absolute bottom-full mb-2 hidden group-hover:flex flex-col p-2 bg-slate-900 border border-slate-700 text-[11px] rounded-lg shadow-xl z-20 whitespace-nowrap">
                      <div className="font-bold text-white">{pt.label}</div>
                      <div className="text-slate-300">Total Spend: ${pt.onDemandCostUsd.toFixed(2)}/hr</div>
                      <div className="text-emerald-400">Covered: ${pt.committedCoverageUsd.toFixed(2)}/hr</div>
                      {pt.uncoveredOnDemandUsd > 0 && (
                        <div className="text-slate-400">Overflow: ${pt.uncoveredOnDemandUsd.toFixed(2)}/hr</div>
                      )}
                      <div className="text-blue-400">Utilization: {pt.utilizationPercent}%</div>
                    </div>

                    {/* Stacked Bar */}
                    <div className="w-full flex flex-col items-center justify-end h-full">
                      {/* Overflow Bar */}
                      {overflowHeight > 0 && (
                        <div
                          className="w-full rounded-t bg-slate-700/80 group-hover:bg-slate-600 transition"
                          style={{ height: `${overflowHeight}%` }}
                        />
                      )}
                      {/* Covered Bar */}
                      <div
                        className="w-full bg-emerald-500 group-hover:bg-emerald-400 transition"
                        style={{ height: `${coveredHeight}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono mt-2">
                      {pt.hour % 3 === 0 ? `${pt.hour}h` : ''}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Baseline Reference Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-4 border-t border-slate-800 text-xs">
              <div>
                <div className="text-slate-500">P10 Safe Night Floor</div>
                <div className="font-bold text-slate-200 mt-0.5">${data.baselineHourlyP10Usd.toFixed(2)} / hr</div>
              </div>
              <div>
                <div className="text-slate-500">P25 Baseline Floor</div>
                <div className="font-bold text-slate-200 mt-0.5">${data.baselineHourlyP25Usd.toFixed(2)} / hr</div>
              </div>
              <div>
                <div className="text-slate-500">Median Compute Spend</div>
                <div className="font-bold text-slate-200 mt-0.5">${data.baselineHourlyMedianUsd.toFixed(2)} / hr</div>
              </div>
              <div>
                <div className="text-slate-500">Peak Daytime Surge</div>
                <div className="font-bold text-slate-200 mt-0.5">${data.baselineHourlyPeakUsd.toFixed(2)} / hr</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Downside Sensitivity */}
      {activeTab === 'downside' && data && (
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-sm space-y-4">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-400" />
              Downside Waste Sensitivity Stress-Test
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Evaluates financial returns if company application traffic decreases by 15%, 30%, or 50%. A well-engineered Savings Plan maintains positive net dollar savings even under moderate downturns.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-950 text-slate-400 uppercase text-xs font-semibold tracking-wider border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3">Traffic Scenario</th>
                  <th className="px-4 py-3">Simulated Monthly Spend</th>
                  <th className="px-4 py-3">Unused Waste Exposure</th>
                  <th className="px-4 py-3">Net Monthly Dollar Savings</th>
                  <th className="px-4 py-3">Effective Savings %</th>
                  <th className="px-4 py-3 text-right">Verdict</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {data.downsideMatrix.map((sc) => (
                  <tr key={sc.trafficDropPercent} className="hover:bg-slate-800/30 transition">
                    <td className="px-4 py-3.5 font-semibold text-white">
                      {sc.label}
                      <div className="text-xs text-slate-500 font-normal">
                        {sc.trafficDropPercent === 0 ? 'Normal operations' : `${sc.trafficDropPercent}% workload reduction`}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-200">
                      ${sc.simulatedComputeMonthlyUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`font-mono ${sc.monthlyWasteUsd > 0 ? 'text-amber-400' : 'text-slate-500'}`}>
                        ${sc.monthlyWasteUsd.toFixed(2)}/mo
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`font-bold font-mono ${sc.netMonthlySavingsUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        ${sc.netMonthlySavingsUsd >= 0 ? '+' : ''}${sc.netMonthlySavingsUsd.toFixed(2)}/mo
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-white">
                      {sc.effectiveSavingsRatePercent}%
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {getVerdictBadge(sc.verdict)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Quarterly Laddered Schedule */}
      {activeTab === 'ladder' && data && (
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-amber-400" />
                Quarterly Staggered Purchase Ladder
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Best Practice: Spreading commitments across 4 staggered tranches eliminates the cliff expiration hazard where 100% of discounts vanish simultaneously.
              </p>
            </div>
            <span className="text-xs px-2.5 py-1 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/30">
              Anti-Cliff Expiration Protection
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            {data.purchaseLadder.map((tranche) => (
              <div
                key={tranche.trancheId}
                className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-3 relative overflow-hidden"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded bg-amber-500/10 text-amber-400 font-bold text-xs border border-amber-500/20">
                    {tranche.quarter}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    Starts: {tranche.targetEffectiveDate}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="text-slate-400 text-xs">Commitment Allocation</div>
                  <div className="text-2xl font-extrabold text-white font-mono">
                    ${tranche.commitmentHourlyUsd.toFixed(2)} <span className="text-xs text-slate-400 font-normal">/hr</span>
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-800 text-xs">
                  <div className="flex justify-between text-slate-300">
                    <span className="text-slate-500">Term:</span>
                    <span>{tranche.termYears}-Year ({tranche.paymentOption})</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span className="text-slate-500">Monthly Savings:</span>
                    <span className="text-emerald-400 font-semibold">+${tranche.estimatedMonthlySavingsUsd.toFixed(0)}/mo</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span className="text-slate-500">Expires:</span>
                    <span className="font-mono text-slate-400">{tranche.expirationDate}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: IaC & CLI Payloads */}
      {activeTab === 'iac' && data && (
        <div className="space-y-6">
          {/* AWS CLI Payload */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-amber-400" />
                  AWS CLI Non-Mutating Dry-Run Command
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Inspect or execute via terminal with precise commitment parameters.
                </p>
              </div>
              <button
                onClick={() => copyToClipboard(data.awsCliCommand, 'cli-command')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition"
              >
                {copiedId === 'cli-command' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy CLI
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-slate-300 overflow-x-auto">
              {data.awsCliCommand}
            </pre>
          </div>

          {/* Terraform HCL */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <FileCode className="w-5 h-5 text-amber-400" />
                  Terraform Infrastructure as Code Block
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Production-ready Terraform module snippet for managing commitments declaratively in git.
                </p>
              </div>
              <button
                onClick={() => copyToClipboard(data.terraformSnippet, 'tf-snippet')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition"
              >
                {copiedId === 'tf-snippet' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy HCL
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-amber-300 overflow-x-auto">
              {data.terraformSnippet}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
