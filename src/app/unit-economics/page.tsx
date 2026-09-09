'use client';

import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  ShieldCheck,
  Percent,
  DollarSign,
  Users,
  Cpu,
  Layers,
  Search,
  Filter,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  FileCode,
  Terminal,
  Copy,
  Check,
  ArrowDownRight,
  ArrowUpRight,
  Database,
  Sliders,
  ExternalLink,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  UnitEconomicsSummary,
  TenantProfitabilityAudit,
} from '@/lib/unit-economics/types';
import { DataBoundary } from '@/lib/data-source/client-context';
import { useToast } from '@/lib/toast-context';

export default function UnitEconomicsPage() {
  const { addToast } = useToast();
  const [data, setData] = useState<UnitEconomicsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [healthFilter, setHealthFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'tenants' | 'features' | 'policy'>('tenants');
  const [selectedTenant, setSelectedTenant] = useState<TenantProfitabilityAudit | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date | null>(null);

  useEffect(() => {
    loadData(false);
  }, [healthFilter]);

  async function loadData(isManual = false) {
    setLoading(true);
    try {
      const res = await fetch(`/api/unit-economics?health=${healthFilter}`);
      const json = await res.json();
      if (json.success) {
        setData(json);
        setLastRefreshedAt(new Date());
        if (isManual) {
          addToast({
            message: 'Refreshed Unit Economics baseline data (8 mock customer accounts loaded)',
            type: 'success',
          });
        }
      }
    } catch (err) {
      console.error('Failed to load Unit Economics:', err);
      if (isManual) {
        addToast({ message: 'Failed to refresh data', type: 'error' });
      }
    } finally {
      setLoading(false);
    }
  }

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const getMarginBadge = (health: string, margin: number) => {
    switch (health) {
      case 'healthy':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3" /> {margin.toFixed(1)}% (Healthy)
          </span>
        );
      case 'warning':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <AlertTriangle className="w-3 h-3" /> {margin.toFixed(1)}% (Eroding)
          </span>
        );
      case 'critical':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <XCircle className="w-3 h-3" /> {margin.toFixed(1)}% (Loss)
          </span>
        );
      default:
        return null;
    }
  };

  const filteredTenants =
    data?.tenantAudits.filter((t) => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        t.tenantName.toLowerCase().includes(q) ||
        t.tenantId.toLowerCase().includes(q) ||
        t.planTier.toLowerCase().includes(q)
      );
    }) || [];

  const criticalCount =
    data?.tenantAudits.filter((t) => t.marginHealth === 'critical').length || 0;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
                FinOps Unit Economics & SaaS COGS Margin Analyzer
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Strict Read-Only AWS Guarantee
                </span>
                <span
                  className="text-xs font-medium px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 flex items-center gap-1.5"
                  title="Customer revenues and allocations are simulated demonstration baselines"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Simulated Demo Baseline
                </span>
              </h1>
              <p className="text-slate-400 text-sm mt-0.5">
                Translates cloud infrastructure spend into business unit costs, tracks SaaS gross margins, and flags subsidized unprofitable enterprise customers.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('policy')}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition shadow-lg shadow-indigo-600/20"
          >
            <ShieldAlert className="w-4 h-4" />
            Fair-Use Guardrails
          </button>
          <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2">
            {lastRefreshedAt && (
              <span className="text-[11px] text-slate-500 font-mono">
                Updated {lastRefreshedAt.toLocaleTimeString()}
              </span>
            )}
            <button
              onClick={() => loadData(true)}
              disabled={loading}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700/60 hover:bg-slate-800 text-slate-200 text-sm font-medium transition"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Top Financial Health Cockpit */}
      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Cloud Gross Margin */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 relative overflow-hidden backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <span>Cloud Hosting Gross Margin</span>
              <Percent className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-emerald-400">
                {data.grossMargin.grossMarginPercent}%
              </span>
              <span className="text-xs text-emerald-400 font-semibold uppercase tracking-wider">
                {data.grossMargin.marginStatus}
              </span>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-1.5 mt-3 overflow-hidden">
              <div
                className="h-1.5 rounded-full bg-emerald-500"
                style={{ width: `${Math.min(100, data.grossMargin.grossMarginPercent)}%` }}
              />
            </div>
            <div className="text-xs text-slate-400 mt-2">
              Benchmark: {data.grossMargin.industryBenchmarkPercent}% &bull; Outperforming by +{(data.grossMargin.grossMarginPercent - data.grossMargin.industryBenchmarkPercent).toFixed(1)}%
            </div>
          </div>

          {/* Monthly Recurring Revenue */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 relative overflow-hidden backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <span>Monthly Recurring Revenue (MRR)</span>
              <DollarSign className="w-4 h-4 text-blue-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white">
                ${data.grossMargin.monthlyRecurringRevenueUsd.toLocaleString()}
              </span>
              <span className="text-xs text-slate-400">/mo</span>
            </div>
            <div className="text-xs text-slate-400 mt-2">
              Gross Profit: <strong className="text-emerald-400">${data.grossMargin.grossProfitUsd.toLocaleString()}</strong>
            </div>
          </div>

          {/* Cloud Hosting COGS */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 relative overflow-hidden backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <span>Cloud Infrastructure COGS</span>
              <Cpu className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-indigo-300">
                ${data.grossMargin.totalCloudCogsUsd.toFixed(2)}
              </span>
              <span className="text-xs text-slate-400">/mo</span>
            </div>
            <div className="text-xs text-slate-400 mt-2">
              Consumes {( (data.grossMargin.totalCloudCogsUsd / data.grossMargin.monthlyRecurringRevenueUsd) * 100 ).toFixed(1)}% of top-line revenue
            </div>
          </div>

          {/* Unprofitable Tenants Alert */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 relative overflow-hidden backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <span>Subsidized Accounts</span>
              <XCircle className="w-4 h-4 text-rose-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-rose-400">
                {criticalCount}
              </span>
              <span className="text-xs text-rose-400 font-semibold">negative margin</span>
            </div>
            <div className="text-xs text-slate-400 mt-2">
              Consuming more infrastructure than subscription revenue pays for
            </div>
          </div>
        </div>
      )}

      {/* Unit Cost Metric Cards */}
      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.unitMetrics.map((m) => (
            <div
              key={m.key}
              className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-4 space-y-2 backdrop-blur-sm"
            >
              <div className="text-xs text-slate-400 font-medium">{m.label}</div>
              <div className="flex items-baseline justify-between">
                <div className="text-2xl font-bold text-white font-mono">
                  ${m.unitCostUsd < 0.01 ? m.unitCostUsd.toFixed(4) : m.unitCostUsd.toFixed(2)}
                  <span className="text-xs text-slate-400 font-normal ml-1">/ {m.unitName}</span>
                </div>
                <div
                  className={`flex items-center text-xs font-semibold ${
                    m.trendWeekOverWeekPercent <= 0 ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {m.trendWeekOverWeekPercent <= 0 ? (
                    <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />
                  ) : (
                    <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
                  )}
                  {Math.abs(m.trendWeekOverWeekPercent)}% WoW
                </div>
              </div>
              <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-800/60">
                Volume: {m.monthlyVolume.toLocaleString()} {m.unitName}s
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('tenants')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
            activeTab === 'tenants'
              ? 'bg-slate-800 text-white border border-slate-700'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Users className="w-4 h-4" />
          Customer Profitability & Margin Audits ({filteredTenants.length})
        </button>
        <button
          onClick={() => setActiveTab('features')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
            activeTab === 'features'
              ? 'bg-slate-800 text-white border border-slate-700'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Layers className="w-4 h-4" />
          Feature-Level Product COGS
        </button>
        <button
          onClick={() => setActiveTab('policy')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
            activeTab === 'policy'
              ? 'bg-slate-800 text-white border border-slate-700'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          Fair-Use Rate Limiting Guardrails
        </button>
      </div>

      {/* Tab 1: Customer Profitability Table */}
      {activeTab === 'tenants' && (
        <div className="space-y-4">
          {/* Filters & Search */}
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-slate-900/40 p-4 rounded-xl border border-slate-800">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Search tenant by name or plan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-400 w-full sm:w-auto">
              <Filter className="w-3.5 h-3.5" />
              <span>Margin Health:</span>
              <select
                value={healthFilter}
                onChange={(e) => setHealthFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
              >
                <option value="all">All Accounts</option>
                <option value="healthy">Healthy (&gt; 75%)</option>
                <option value="warning">Warning (20 - 75%)</option>
                <option value="critical">Critical (Negative Margin)</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <DataBoundary
            name="Customer Profitability Cohort"
            dataType="HARDCODED"
            environment="LOCAL"
            source="src/lib/unit-economics/cogs-engine.ts"
          >
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden backdrop-blur-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-300">
                  <thead className="bg-slate-950 text-slate-400 uppercase text-xs font-semibold tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="px-4 py-3.5">Customer / Tenant</th>
                      <th className="px-4 py-3.5">Plan Tier</th>
                      <th className="px-4 py-3.5">Monthly Revenue</th>
                      <th className="px-4 py-3.5">AWS Cloud Cost</th>
                      <th className="px-4 py-3.5">Net Profit</th>
                      <th className="px-4 py-3.5">Gross Margin</th>
                      <th className="px-4 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredTenants.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-slate-500 text-sm">
                          No customers match the selected filter.
                        </td>
                      </tr>
                    ) : (
                      filteredTenants.map((t) => (
                        <tr
                          key={t.tenantId}
                          className="hover:bg-slate-800/40 transition group"
                        >
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-white">{t.tenantName}</div>
                            <div className="text-xs text-slate-500 font-mono">{t.tenantId}</div>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-slate-800 text-slate-300 border border-slate-700">
                              {t.planTier}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-slate-200">
                            ${t.monthlyRevenueUsd.toFixed(2)}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-slate-300">
                            ${t.attributedCloudCostUsd.toFixed(2)}
                          </td>
                          <td className="px-4 py-3.5 font-mono font-semibold">
                            <span className={t.netGrossProfitUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                              ${t.netGrossProfitUsd.toFixed(2)}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            {getMarginBadge(t.marginHealth, t.grossMarginPercent)}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <button
                              onClick={() => setSelectedTenant(t)}
                              className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-indigo-300 border border-slate-700 transition"
                            >
                              Remediate
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </DataBoundary>
        </div>
      )}

      {/* Tab 2: Feature COGS */}
      {activeTab === 'features' && data && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.featureCogs.map((f) => (
              <div
                key={f.featureId}
                className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-sm space-y-4"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-white text-base">{f.featureName}</h3>
                    <p className="text-xs text-slate-400 mt-1">{f.description}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-extrabold text-white font-mono">
                      ${f.monthlyCostUsd.toFixed(2)}
                    </div>
                    <div className="text-xs text-indigo-400 font-semibold">
                      {f.percentOfTotalSpend}% of total spend
                    </div>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                  <div
                    className="h-2 rounded-full bg-gradient-to-r from-indigo-500 to-blue-500"
                    style={{ width: `${f.percentOfTotalSpend}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between pt-2 border-t border-slate-800/80 text-xs">
                  <div className="space-y-1">
                    <span className="text-slate-500">Underlying AWS Stack:</span>
                    <div className="flex flex-wrap gap-1">
                      {f.awsServices.map((svc) => (
                        <span
                          key={svc}
                          className="px-2 py-0.5 rounded text-[11px] font-mono bg-slate-950 border border-slate-800 text-slate-300"
                        >
                          {svc}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="text-right space-y-1">
                    <span className="text-slate-500">Unit Cost Driver:</span>
                    <div className="font-semibold text-emerald-400 font-mono">
                      {f.unitMetricValue}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Fair-Use Policy & Rate Limiting */}
      {activeTab === 'policy' && (
        <div className="space-y-6">
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-indigo-400" />
                  API Gateway Fair-Use Throttling Policy (AWS API Gateway Usage Plan)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Protect SaaS gross margins against unthrottled scraping loops and noisy neighbor abuse.
                </p>
              </div>
              <button
                onClick={() =>
                  copyToClipboard(
                    JSON.stringify(
                      {
                        UsagePlanName: 'Enterprise-Tier-Fair-Use',
                        Throttle: { BurstLimit: 500, RateLimit: 250 },
                        Quota: { Limit: 5000000, Period: 'MONTH' },
                      },
                      null,
                      2
                    ),
                    'policy-json'
                  )
                }
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition"
              >
                {copiedId === 'policy-json' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy Policy
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-indigo-300 overflow-x-auto">
{`{
  "UsagePlanName": "SaaS-Growth-Tier-Fair-Use",
  "Description": "Automated FinOps Fair-Use Throttling to enforce >= 75% Gross Margin",
  "Throttle": {
    "BurstLimit": 500,
    "RateLimit": 250.0
  },
  "Quota": {
    "Limit": 5000000,
    "Period": "MONTH"
  },
  "OverageBilling": {
    "Enabled": true,
    "PricePerMillion": 45.00
  }
}`}
            </pre>
          </div>
        </div>
      )}

      {/* Tenant Remediation Modal */}
      {selectedTenant && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white">{selectedTenant.tenantName}</h3>
                <span className="text-xs font-mono text-slate-400">
                  {selectedTenant.tenantId} &bull; {selectedTenant.planTier} Tier
                </span>
              </div>
              <button
                onClick={() => setSelectedTenant(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                &times;
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg">
                <span className="text-slate-500">Subscription MRR</span>
                <div className="text-base font-bold text-white font-mono mt-0.5">
                  ${selectedTenant.monthlyRevenueUsd.toFixed(2)}
                </div>
              </div>
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg">
                <span className="text-slate-500">Attributed Cloud COGS</span>
                <div className="text-base font-bold text-rose-400 font-mono mt-0.5">
                  ${selectedTenant.attributedCloudCostUsd.toFixed(2)}
                </div>
              </div>
            </div>

            <div className="p-3.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl space-y-1.5">
              <div className="text-xs font-semibold text-indigo-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> FinOps Pricing & Margin Remediation:
              </div>
              <p className="text-xs text-indigo-200 leading-relaxed">
                {selectedTenant.suggestedRemediation}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setSelectedTenant(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium rounded-lg transition"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
