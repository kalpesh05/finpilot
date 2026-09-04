import React from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import CostTrendChart from '@/components/CostTrendChart';
import ServiceBreakdownChart from '@/components/ServiceBreakdownChart';
import PlaybookCard from '@/components/PlaybookCard';
import {
  TrendingDown,
  TrendingUp,
  DollarSign,
  Zap,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  Clock,
  Sparkles,
  Layers,
  HelpCircle
} from 'lucide-react';

export const revalidate = 0;

export default async function DashboardPage() {
  const tenant = await getOrCreateDefaultTenant();

  const connection = await db.awsConnection.findFirst({
    where: { tenantId: tenant.id, isDefault: true },
  }) || await db.awsConnection.findFirst({
    where: { tenantId: tenant.id },
  });

  const isConnected = connection && connection.connectionStatus === 'active';

  // Fetch metrics if connected
  const [costSnapshots, forecast, recommendations, budgets] = await Promise.all([
    db.costDailySnapshot.findMany({
      where: { tenantId: tenant.id },
      orderBy: { usageDate: 'asc' },
    }),
    db.costForecast.findFirst({
      where: { tenantId: tenant.id },
      orderBy: { updatedAt: 'desc' },
    }),
    db.computeRecommendation.findMany({
      where: { tenantId: tenant.id, isActive: true },
      orderBy: { estimatedMonthlySavingsUsd: 'desc' },
    }),
    db.budgetCache.findMany({
      where: { tenantId: tenant.id },
    }),
  ]);

  // Compute spend stats
  const totalSpend30Days = costSnapshots.reduce((acc, curr) => acc + curr.amountUsd, 0);
  const totalMonthlySavings = recommendations.reduce((acc, curr) => acc + curr.estimatedMonthlySavingsUsd, 0);
  const quickWinsCount = recommendations.filter((r) => r.category === 'quick_win' || r.category === 'idle').length;

  return (
    <div className="space-y-8">
      {/* Top Banner / Welcome if not connected */}
      {!isConnected ? (
        <div className="bg-gradient-to-r from-blue-950/80 via-indigo-950/60 to-gray-950 border border-blue-800/40 rounded-2xl p-8 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="max-w-2xl space-y-4 relative z-10">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/15 text-blue-400 border border-blue-500/30">
              <ShieldCheck className="w-4 h-4" />
              <span>Zero-Credential Architecture &bull; 100% Read-Only</span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              Actionable AWS Cost Intelligence & DevOps Decision Platform
            </h1>
            <p className="text-sm text-gray-300 leading-relaxed">
              Connect your AWS account via a secure cross-account role. We never request or store access keys. 
              Get immediate visibility into cost drivers, zero-downtime quick wins (gp2 to gp3, idle resources), 
              and ready-to-run DevOps playbooks.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <Link
                href="/connect"
                className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/25 transition-all"
              >
                <span>Connect Your AWS Account</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <form action="/api/demo" method="POST">
                <button
                  type="submit"
                  className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Load Demo Dataset (Instant Preview)</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      ) : (
        /* Connected Header & Support Tier Notification */
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-2xl font-bold text-white tracking-tight">AWS Cost & DevOps Overview</h1>
                {connection.isDemoMode && (
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    Demo Mode
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-400 mt-1">
                Account: <span className="font-mono text-gray-300">{connection.awsAccountId || 'Connected Account'}</span> &bull; 
                Role: <span className="font-mono text-gray-300">{connection.roleArn.split('/').pop()}</span> &bull; 
                Last Sync: {connection.lastSyncAt ? new Date(connection.lastSyncAt).toLocaleTimeString() : 'Just now'}
              </p>
            </div>

            <Link
              href="/devops"
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-600/30 transition-colors"
            >
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              <span>Explore ${Math.round(totalMonthlySavings).toLocaleString()}/mo in DevOps Savings</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Support-Tier Awareness Banner (Graceful Degradation per acceptance criteria) */}
          <div
            className={`p-3.5 rounded-xl border flex items-start space-x-3 text-xs ${
              connection.supportTier === 'basic_developer'
                ? 'bg-amber-950/30 border-amber-800/40 text-amber-200'
                : 'bg-gray-900/60 border-gray-800 text-gray-300'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5 flex-1">
              <span className="font-semibold text-white">
                Detected Support Plan: {connection.supportTier === 'business_enterprise' ? 'AWS Business / Enterprise' : 'AWS Basic / Developer'}
              </span>
              <p className="text-gray-400">
                {connection.supportTier === 'business_enterprise'
                  ? 'All optimization signals, Compute Optimizer rightsizing, and health checks are fully active.'
                  : 'Cost Explorer, Compute Optimizer, and DevOps Quick Wins are fully active. Personalized AWS Health maintenance alerts and full Trusted Advisor checks require an AWS Business/Enterprise support plan.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Spend */}
        <div className="bg-gray-900/80 border border-gray-800 rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>30-Day Total Spend</span>
            <DollarSign className="w-4 h-4 text-blue-400" />
          </div>
          <div className="space-y-1">
            <span className="text-2xl font-bold text-white tracking-tight">
              ${totalSpend30Days.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <p className="text-[11px] text-gray-500">Unblended AWS billing</p>
          </div>
        </div>

        {/* Projected Month-End */}
        <div className="bg-gray-900/80 border border-gray-800 rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>Projected Month-End</span>
            <Clock className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="space-y-1">
            <span className="text-2xl font-bold text-white tracking-tight">
              ${(forecast?.meanValue || totalSpend30Days * 1.05).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <p className="text-[11px] text-gray-500">Cost Explorer ML forecast estimate</p>
          </div>
        </div>

        {/* Optimization Savings */}
        <div className="bg-gray-900/80 border border-gray-800 rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>Identified Savings</span>
            <TrendingDown className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="space-y-1">
            <div className="flex items-baseline space-x-1">
              <span className="text-2xl font-bold text-emerald-400 tracking-tight">
                ${totalMonthlySavings.toFixed(2)}
              </span>
              <span className="text-xs text-gray-400">/mo</span>
            </div>
            <p className="text-[11px] text-emerald-500/90 font-medium">
              ${(totalMonthlySavings * 12).toLocaleString(undefined, { maximumFractionDigits: 0 })} /yr potential savings
            </p>
          </div>
        </div>

        {/* Actionable Playbooks Count */}
        <div className="bg-gray-900/80 border border-gray-800 rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>Actionable Opportunities</span>
            <Zap className="w-4 h-4 text-amber-400" />
          </div>
          <div className="space-y-1">
            <span className="text-2xl font-bold text-white tracking-tight">
              {recommendations.length}
            </span>
            <p className="text-[11px] text-amber-400/90 font-medium">
              {quickWinsCount} zero-downtime quick wins
            </p>
          </div>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Spend Trend Chart (2 cols) */}
        <div className="lg:col-span-2 bg-gray-900/80 border border-gray-800 rounded-xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-white">Daily Spend Trend</h2>
              <p className="text-xs text-gray-400">Last 30 days aggregated daily AWS spend</p>
            </div>
            <span className="text-xs font-mono text-gray-400 bg-gray-800 px-2.5 py-1 rounded">
              Granularity: Daily
            </span>
          </div>
          <CostTrendChart data={costSnapshots} />
        </div>

        {/* Spend by Top AWS Services (1 col) */}
        <div className="bg-gray-900/80 border border-gray-800 rounded-xl p-6 shadow-sm space-y-4">
          <div>
            <h2 className="text-sm font-bold text-white">Spend by AWS Service</h2>
            <p className="text-xs text-gray-400">Top cost drivers across your architecture</p>
          </div>
          <ServiceBreakdownChart data={costSnapshots} />
        </div>
      </div>

      {/* Budget Tracking Section */}
      {budgets.length > 0 && (
        <div className="bg-gray-900/80 border border-gray-800 rounded-xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-white">AWS Budgets & Threshold Health</h2>
              <p className="text-xs text-gray-400">Real-time spend vs budget limits configured in AWS</p>
            </div>
            <span className="text-xs text-gray-400">
              {budgets.filter((b) => b.status === 'ALARM').length > 0 ? (
                <span className="text-rose-400 font-semibold flex items-center space-x-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>1 Budget In Alarm</span>
                </span>
              ) : (
                <span className="text-emerald-400 font-semibold">All Budgets Normal</span>
              )}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {budgets.map((b) => {
              const isAlarm = b.status === 'ALARM' || b.thresholdPercent >= 100;
              return (
                <div key={b.id} className="bg-gray-950/70 border border-gray-800/80 rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">{b.budgetName}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isAlarm
                          ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                          : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      }`}
                    >
                      {b.thresholdPercent.toFixed(1)}% ({b.status})
                    </span>
                  </div>
                  <div className="w-full bg-gray-800 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${isAlarm ? 'bg-rose-500' : 'bg-blue-500'}`}
                      style={{ width: `${Math.min(b.thresholdPercent, 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-400 font-mono">
                    <span>Actual: ${b.actualSpend.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    <span>Limit: ${b.budgetLimit.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Top Recommendations Preview */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Top High-Impact DevOps & FinOps Recommendations</h2>
            <p className="text-xs text-gray-400">
              Ranked by dollar savings. Out-of-the-box CLI, Terraform, and Console execution playbooks included.
            </p>
          </div>
          <Link
            href="/devops"
            className="text-xs font-semibold text-blue-400 hover:text-blue-300 flex items-center space-x-1"
          >
            <span>View All ({recommendations.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {recommendations.slice(0, 3).map((item) => (
            <PlaybookCard key={item.id} item={item} />
          ))}
        </div>
      </div>
    </div>
  );
}
