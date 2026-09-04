'use client';

import React, { useState, useEffect } from 'react';
import {
  Layers,
  Shield,
  TrendingDown,
  Coins,
  ArrowLeftRight,
  Sliders,
  Download,
  FileCode,
  Copy,
  Check,
  Building2,
  RefreshCw,
  Info,
  Server,
  Network,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  FileText,
  X,
  PieChart,
  DollarSign,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import {
  SplitMethod,
  CostCategoriesSummary,
  SplitAllocation,
  SharedCostItem,
  CostCategoryRule,
} from '@/lib/cost-categories/types';
import {
  generateCostCategoryTerraform,
  generateCostCategoryCli,
} from '@/lib/cost-categories/cost-categories-engine';

export default function CostCategoriesPage() {
  const [summary, setSummary] = useState<CostCategoriesSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [splitMethod, setSplitMethod] = useState<SplitMethod>('proportional_spend');
  const [viewMode, setViewMode] = useState<'chargeback' | 'showback'>('chargeback');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    fetchSummary(splitMethod);
  }, [splitMethod]);

  const fetchSummary = async (method: SplitMethod) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/cost-categories?splitMethod=${method}`);
      const data = await res.json();
      if (data.success) {
        setSummary(data);
      }
    } catch (err) {
      console.error('Failed to fetch cost categories summary:', err);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const downloadCsvLedger = () => {
    window.location.href = `/api/cost-categories?splitMethod=${splitMethod}&format=csv`;
  };

  const activeDef = summary?.activeDefinition;

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 p-6 lg:p-8">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-indigo-500/20 via-blue-500/20 to-cyan-500/20 border border-indigo-500/30 shadow-lg shadow-indigo-500/10">
              <Layers className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  AWS Cost Categories & Chargeback
                </h1>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/25 font-semibold">
                  Proportional Allocator
                </span>
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Map raw accounts and tags into organizational business units, and redistribute shared platform clusters & enterprise support via mathematical chargeback splits.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Mode Toggle (Showback vs Chargeback) */}
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-1 text-xs">
            <button
              onClick={() => setViewMode('chargeback')}
              className={`px-3 py-1 rounded-md font-semibold transition-all ${
                viewMode === 'chargeback'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Chargeback (Ledger)
            </button>
            <button
              onClick={() => setViewMode('showback')}
              className={`px-3 py-1 rounded-md font-semibold transition-all ${
                viewMode === 'showback'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Showback (Audit)
            </button>
          </div>

          <button
            onClick={() => setIsDrawerOpen(true)}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-all"
          >
            <FileCode className="w-3.5 h-3.5 text-purple-400" />
            Terraform IaC
          </button>

          <button
            onClick={downloadCsvLedger}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md shadow-emerald-500/20 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            Export ERP CSV
          </button>
        </div>
      </div>

      {/* ── Key Performance Indicators (KPIs) ───────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {/* Total Monthly Spend */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-slate-800/80 relative overflow-hidden group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Total Organization Spend</span>
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
              ${summary?.totalSpendUsd?.toLocaleString() || '28,450.00'}
            </span>
            <span className="text-xs text-slate-400 font-medium">/ month</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Across 9 AWS member accounts
          </div>
        </div>

        {/* Shared Platform Overhead */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-indigo-500/30 relative overflow-hidden group hover:border-indigo-500/50 transition-all">
          <div className="flex items-center justify-between text-xs text-indigo-400 font-medium">
            <span>Shared Platform Overhead</span>
            <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400">
              <Network className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-indigo-400 tracking-tight">
              ${summary?.totalSharedSpendUsd?.toLocaleString() || '7,250.00'}
            </span>
            <span className="text-xs text-indigo-400/80 font-medium">/ month</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-indigo-400/80">
            <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 font-bold">
              {summary?.sharedOverheadPercentage || 25.5}%
            </span>
            <span>of total cloud bill redistributed</span>
          </div>
        </div>

        {/* Direct Engineering Spend */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-slate-800/80 relative overflow-hidden group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Direct Engineering Spend</span>
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
              ${summary?.totalDirectSpendUsd?.toLocaleString() || '21,200.00'}
            </span>
            <span className="text-xs text-slate-400 font-medium">/ month</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Dedicated workload resources
          </div>
        </div>

        {/* Unallocated Dark Spend */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-amber-500/30 relative overflow-hidden group hover:border-amber-500/50 transition-all">
          <div className="flex items-center justify-between text-xs text-amber-400 font-medium">
            <span>Unallocated / Dark Spend</span>
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-amber-400 tracking-tight">
              ${summary?.unallocatedSpendUsd?.toLocaleString() || '1,060.00'}
            </span>
            <span className="text-xs text-amber-400/80 font-medium">/ month</span>
          </div>
          <div className="mt-2 text-xs text-amber-400/80">
            Untagged resources in suspense
          </div>
        </div>
      </div>

      {/* ── Interactive Split Chargeback Method Selector ───────────────────────── */}
      <div className="mt-8 p-5 rounded-xl bg-[#0c1220] border border-slate-800/80 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-400" />
              Shared Platform Cost Split Method
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Select how the $7,250.00/mo shared platform overhead (EKS core, Enterprise support, TGW) is allocated across business units.
            </p>
          </div>
          <span className="text-xs px-2.5 py-1 rounded bg-slate-900 text-slate-300 border border-slate-800 font-mono">
            Active: {splitMethod === 'proportional_spend' ? 'Spend-Proportional' : splitMethod === 'fixed_percentage' ? 'Fixed 50/30/20' : 'Equal Division'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(summary?.availableSplitMethods || []).map((method) => (
            <button
              key={method.id}
              onClick={() => setSplitMethod(method.id)}
              className={`p-3.5 rounded-xl border text-left transition-all ${
                splitMethod === method.id
                  ? 'bg-indigo-950/40 border-indigo-500/70 shadow-md shadow-indigo-500/10'
                  : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span
                  className={`text-xs font-bold ${
                    splitMethod === method.id ? 'text-indigo-400' : 'text-slate-300'
                  }`}
                >
                  {method.name}
                </span>
                {splitMethod === method.id && (
                  <CheckCircle2 className="w-4 h-4 text-indigo-400" />
                )}
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {method.description}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* ── Fully Loaded Business Unit Allocation Table ────────────────────────── */}
      <div className="mt-8">
        <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-cyan-400" />
          Departmental Fully Loaded Cost Ledger
        </h2>

        <div className="bg-[#0c1220] border border-slate-800/80 rounded-xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-900/80 border-b border-slate-800 text-slate-400 font-medium">
                  <th className="py-3 px-4">Business Unit / Department</th>
                  <th className="py-3 px-4 text-right">Direct Spend</th>
                  <th className="py-3 px-4 text-right">Allocated Shared</th>
                  <th className="py-3 px-4 text-right">Fully Loaded Total</th>
                  <th className="py-3 px-4 text-right">% of Total Bill</th>
                  <th className="py-3 px-4 w-60">Direct vs Shared Proportion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {(activeDef?.allocations || []).map((alloc) => {
                  const directPct = Math.round(
                    (alloc.directSpendUsd / (alloc.fullyLoadedSpendUsd || 1)) * 100
                  );
                  const sharedPct = 100 - directPct;

                  return (
                    <tr
                      key={alloc.categoryValue}
                      className="hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white flex items-center gap-2">
                          <Building2
                            className={`w-3.5 h-3.5 ${
                              alloc.isUnallocated ? 'text-amber-400' : 'text-blue-400'
                            }`}
                          />
                          {alloc.categoryValue}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {alloc.isUnallocated
                            ? 'Suspense Account • Needs FinOps Tagging'
                            : `Effective Split Share: ${alloc.effectiveSplitPercentage}%`}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right font-mono text-slate-200">
                        ${alloc.directSpendUsd.toLocaleString()}
                      </td>

                      <td className="py-3 px-4 text-right font-mono text-indigo-400">
                        +${alloc.allocatedSharedSpendUsd.toLocaleString()}
                      </td>

                      <td className="py-3 px-4 text-right font-mono font-bold text-white text-sm">
                        ${alloc.fullyLoadedSpendUsd.toLocaleString()}
                      </td>

                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-300">
                        {alloc.percentageOfTotal}%
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden flex">
                            <div
                              className="h-full bg-blue-500"
                              style={{ width: `${directPct}%` }}
                              title={`Direct: ${directPct}%`}
                            />
                            <div
                              className="h-full bg-indigo-500"
                              style={{ width: `${sharedPct}%` }}
                              title={`Shared: ${sharedPct}%`}
                            />
                          </div>
                          <span className="text-[10px] font-mono text-slate-400 w-12 text-right">
                            {directPct}% D
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-900/90 font-bold text-white border-t border-slate-700">
                  <td className="py-3 px-4">Consolidated Organization Total</td>
                  <td className="py-3 px-4 text-right font-mono">
                    ${summary?.totalDirectSpendUsd.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-indigo-400">
                    +${summary?.totalSharedSpendUsd.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-base text-emerald-400">
                    ${summary?.totalSpendUsd.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono">100.0%</td>
                  <td className="py-3 px-4 text-xs text-slate-400">
                    100% Balanced Ledger
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>

      {/* ── Shared Platform Pool Details & Rule Precedence ───────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        {/* Shared Cost Pool Breakdown */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-slate-800/80 shadow-xl">
          <h3 className="text-sm font-semibold text-white mb-1 flex items-center gap-2">
            <Network className="w-4 h-4 text-indigo-400" />
            Shared Platform Cost Pool Breakdown ($7,250.00/mo)
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Common infrastructure resources pooled and redistributed across all business units.
          </p>

          <div className="divide-y divide-slate-800/60">
            {(activeDef?.sharedCostPool || []).map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-xs text-white">{item.name}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{item.category}</div>
                  <div className="text-[10px] text-slate-400 mt-1">{item.description}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono font-bold text-sm text-indigo-400">
                    ${item.monthlyCostUsd.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {Math.round(
                      (item.monthlyCostUsd / (summary?.totalSharedSpendUsd || 1)) * 100
                    )}
                    % of shared
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Rule Hierarchy & Matching Precedence */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-slate-800/80 shadow-xl">
          <h3 className="text-sm font-semibold text-white mb-1 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Cost Category Evaluation Rules (AWS Native)
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Rules are evaluated in priority order. Unmatched resources fall into Default Dark Spend.
          </p>

          <div className="space-y-3">
            {(activeDef?.rules || []).map((rule) => (
              <div
                key={rule.id}
                className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center font-mono text-[10px] font-bold">
                      P{rule.priority}
                    </span>
                    <span className="font-semibold text-xs text-white">{rule.name}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 ml-7">
                    Match: <code className="text-cyan-300 font-mono">tag:{rule.matchingKey}</code> IN{' '}
                    <span className="text-slate-300 font-mono">
                      [{rule.matchingValues.join(', ')}]
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                    &rarr; {rule.targetValue.split(' ')[0]}
                  </span>
                </div>
              </div>
            ))}

            <div className="p-3 rounded-lg bg-slate-900 border border-amber-500/30 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center font-mono text-[10px] font-bold">
                    DEF
                  </span>
                  <span className="font-semibold text-xs text-amber-300">
                    Default Fallback Bucket (No Match)
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1 ml-7">
                  Captures any cloud cost record without a valid BusinessUnit tag.
                </div>
              </div>
              <div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  &rarr; Unallocated
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Slide-Over Drawer for Terraform & AWS CLI ──────────────────────────── */}
      {isDrawerOpen && activeDef && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-2xl bg-[#0c1220] border-l border-slate-800 h-full overflow-y-auto p-6 flex flex-col justify-between shadow-2xl">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <FileCode className="w-5 h-5 text-purple-400" />
                  <h3 className="text-lg font-bold text-white">
                    AWS Cost Category IaC Definition
                  </h3>
                </div>
                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Terraform Blueprint */}
              <div className="mt-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                    <FileCode className="w-4 h-4 text-purple-400" />
                    <span>Terraform aws_ce_cost_category</span>
                  </div>
                  <button
                    onClick={() =>
                      copyToClipboard(
                        generateCostCategoryTerraform(activeDef),
                        'tf-category'
                      )
                    }
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                  >
                    {copiedKey === 'tf-category' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Terraform</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-3.5 rounded-lg bg-black/70 border border-slate-800 font-mono text-[11px] text-slate-200 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                  {generateCostCategoryTerraform(activeDef)}
                </pre>
              </div>

              {/* AWS CLI Command */}
              <div className="mt-5">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                    <Sliders className="w-4 h-4 text-cyan-400" />
                    <span>AWS CLI Command</span>
                  </div>
                  <button
                    onClick={() =>
                      copyToClipboard(generateCostCategoryCli(activeDef), 'cli-category')
                    }
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                  >
                    {copiedKey === 'cli-category' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy CLI</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-3 rounded-lg bg-black/70 border border-slate-800 font-mono text-[11px] text-cyan-300 overflow-x-auto whitespace-pre-wrap">
                  {generateCostCategoryCli(activeDef)}
                </pre>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Shield className="w-4 h-4 text-emerald-400" />
                <span>Strict Read-Only AWS Guarantee</span>
              </div>
              <button
                onClick={() => setIsDrawerOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
