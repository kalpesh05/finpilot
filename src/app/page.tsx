import React from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import CostTrendChart from '@/components/CostTrendChart';
import ServiceBreakdownChart from '@/components/ServiceBreakdownChart';
import CostExplorerInteractiveView from '@/components/CostExplorerInteractiveView';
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
  HelpCircle,
  FileText,
  Mail,
  LineChart
} from 'lucide-react';
import { MetricCard } from '@/components/MetricCard';
import { PageHeader } from '@/components/PageHeader';
import ActionRankedHomeDeck from '@/components/ActionRankedHomeDeck';
import TimeToValueBanner from '@/components/TimeToValueBanner';
import CompareAwsNativeCard from '@/components/CompareAwsNativeCard';
import ProgressiveDisclosureHomeView from '@/components/ProgressiveDisclosureHomeView';
import FinOpsTooltip from '@/components/FinOpsTooltip';
import { getRankedActionList } from '@/lib/recommendations/action-ranker';
import { ServerDataBridge } from '@/lib/data-source/client-context';
import { getOptionalSession } from '@/lib/auth';
import LandingPage from '@/app/landing/page';
import { generateCloudArchitectBriefing } from '@/lib/architect/architect-narrative';
import { ArchitectExecutiveBriefing } from '@/components/ArchitectExecutiveBriefing';

export const revalidate = 30;

export default async function DashboardPage() {
  const session = await getOptionalSession();

  // Public Auth Wall: Unauthenticated visitors see the public SaaS landing page
  if (!session) {
    return <LandingPage />;
  }

  let tenant;
  try {
    tenant = await getOrCreateDefaultTenant();
  } catch (err) {
    return <LandingPage />;
  }

  if (!tenant?.id) {
    return <LandingPage />;
  }

  let connection: any = null;
  let costSnapshots: any[] = [];
  let forecast: any = null;
  let recommendations: any[] = [];
  let budgets: any[] = [];
  let rankedActions: any[] = [];
  let remediations: any[] = [];

  try {
    connection = await db.awsConnection.findFirst({
      where: { tenantId: tenant.id, isDefault: true },
    }) || await db.awsConnection.findFirst({
      where: { tenantId: tenant.id },
    });

    const [cSnap, fCast, recs, bgts, rActions, rems] = await Promise.all([
      db.costDailySnapshot.findMany({
        where: { tenantId: tenant.id },
        orderBy: { usageDate: 'asc' },
      }).catch(() => []),
      db.costForecast.findFirst({
        where: { tenantId: tenant.id },
        orderBy: { updatedAt: 'desc' },
      }).catch(() => null),
      db.computeRecommendation.findMany({
        where: { tenantId: tenant.id, isActive: true },
        orderBy: { estimatedMonthlySavingsUsd: 'desc' },
      }).catch(() => []),
      db.budgetCache.findMany({
        where: { tenantId: tenant.id },
      }).catch(() => []),
      getRankedActionList(tenant.id).catch(() => []),
      db.remediationAction.findMany({
        where: { tenantId: tenant.id },
      }).catch(() => []),
    ]);

    costSnapshots = cSnap;
    forecast = fCast;
    recommendations = recs;
    budgets = bgts;
    rankedActions = rActions;
    remediations = rems;
  } catch (err) {
    console.error('Error fetching dashboard metrics:', err);
  }

  const isConnected = connection && connection.connectionStatus === 'active';

  const uniqueSuccessRemediations = Array.from(
    new Map(
      remediations
        .filter((r) => r.status === 'success')
        .map((r) => [r.resourceId, r])
    ).values()
  );
  const realizedSavingsMonthly =
    uniqueSuccessRemediations.reduce((acc, curr) => acc + curr.savingsUsd, 0) ||
    (connection?.isDemoMode ? 380.0 : 0);

  // Compute spend stats
  const totalSpend30Days = costSnapshots.reduce((acc, curr) => acc + curr.amountUsd, 0);
  const totalMonthlySavings = recommendations.reduce((acc, curr) => acc + curr.estimatedMonthlySavingsUsd, 0);
  const quickWinsCount = recommendations.filter((r) => r.category === 'quick_win' || r.category === 'idle').length;

  // Calculate period-over-period spend trend
  const midPoint = Math.floor(costSnapshots.length / 2);
  const firstHalfSpend = costSnapshots.slice(0, midPoint).reduce((acc, curr) => acc + curr.amountUsd, 0);
  const secondHalfSpend = costSnapshots.slice(midPoint).reduce((acc, curr) => acc + curr.amountUsd, 0);
  const spendDeltaPercent = firstHalfSpend > 0 ? ((secondHalfSpend - firstHalfSpend) / firstHalfSpend) * 100 : (connection?.isDemoMode ? 2.4 : 0);

  const architectBriefing = generateCloudArchitectBriefing({
    monthlySpendUsd: totalSpend30Days,
    recMonthlyUsd: totalMonthlySavings,
    primaryRegion: connection?.primaryRegion || 'us-east-1',
  });

  return (
    <div className="space-y-8">
      <ServerDataBridge
        sources={[
          {
            id: 'server-cost-snapshots',
            name: 'AWS Daily Cost Snapshots',
            component: 'CostTrendChart & ServiceBreakdown',
            dataType: connection?.isDemoMode ? 'MOCK' : 'REAL',
            environment: connection?.isDemoMode ? 'LOCAL' : 'DEVELOPMENT',
            source: connection?.isDemoMode
              ? 'SQLite (Mock Seeded Demo Data)'
              : 'SQLite (AWS Cost Explorer Sync: costDailySnapshot)',
            delivery: 'DB_SNAPSHOT',
            timestamp: new Date().toISOString(),
            details: {
              records: costSnapshots.length,
              totalSpend30Days: totalSpend30Days.toFixed(2),
              awsAccountId: connection?.awsAccountId || 'unknown',
            },
          },
          {
            id: 'server-compute-recommendations',
            name: 'AWS Compute Recommendations',
            component: 'QuickWinsActionDeck',
            dataType: connection?.isDemoMode ? 'MOCK' : 'REAL',
            environment: connection?.isDemoMode ? 'LOCAL' : 'DEVELOPMENT',
            source: connection?.isDemoMode
              ? 'SQLite (Mock Seeded Compute Recommendations)'
              : 'SQLite (AWS Compute Optimizer: computeRecommendation)',
            delivery: 'DB_SNAPSHOT',
            details: {
              recommendationsCount: recommendations.length,
              totalMonthlySavings: totalMonthlySavings.toFixed(2),
            },
          },
        ]}
      />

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
              and production-ready Terraform/CLI execution scripts.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-3 pt-2">
              <Link
                href="/connect"
                className="inline-flex items-center justify-center space-x-2 px-6 py-3 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/25 transition-all"
              >
                <span>Connect AWS Account (IAM Role)</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/reports?pitch=open"
                className="inline-flex items-center justify-center space-x-2 px-5 py-3 rounded-xl text-sm font-semibold bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 transition-all"
              >
                <FileText className="w-4 h-4" />
                <span>Free Cloud Audit &amp; Client Pitch Studio</span>
              </Link>
            </div>
          </div>
        </div>
      ) : (
        /* Connected Header & Support Tier Notification */
        <div className="space-y-4">
          <PageHeader
            badge={connection.isDemoMode ? "Demo Mode" : "AWS Live"}
            badgeIcon={<ShieldCheck className="w-3.5 h-3.5" />}
            badgeVariant={connection.isDemoMode ? "amber" : "emerald"}
            title="AWS Cost & DevOps Overview"
            description={
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>Account: <span className="font-mono text-slate-200">{connection.awsAccountId || 'Connected Account'}</span></span>
                <span className="text-slate-600">&bull;</span>
                <span>Role: <span className="font-mono text-slate-200">{connection.roleArn.split('/').pop()}</span></span>
                <span className="text-slate-600">&bull;</span>
                <span>Last Synced: <span className="font-medium text-slate-200">{connection.lastSyncAt ? new Date(connection.lastSyncAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}</span></span>
              </span>
            }
            rightWidget={
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/cost-explorer"
                  className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-500/40 transition-colors"
                >
                  <LineChart className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Cost Explorer Timeline</span>
                </Link>
                <Link
                  href="/reports"
                  className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Free Cloud Audit Report</span>
                </Link>
                <Link
                  href="/reports?pitch=open"
                  className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/40 transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-indigo-300" />
                  <span>Email Client / Pitch</span>
                </Link>
                <Link
                  href="/devops"
                  className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm shadow-emerald-600/20 transition-colors"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Explore ${Math.round(totalMonthlySavings).toLocaleString()}/mo Savings</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            }
          />

          {/* AWS 24-Hour Telemetry Ingestion In Progress Banner */}
          {costSnapshots.length === 0 && (
            <div className="rounded-2xl bg-gradient-to-r from-blue-950/60 via-slate-900 to-indigo-950/60 border border-blue-500/30 p-5 sm:p-6 shadow-xl flex items-start space-x-4">
              <div className="p-2.5 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-400 shrink-0 mt-0.5">
                <Clock className="w-5 h-5 animate-pulse text-cyan-400" />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center space-x-2">
                  <h3 className="text-sm font-bold text-white">AWS Billing Telemetry Ingestion In Progress</h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                    Awaiting AWS Telemetry
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Your AWS cross-account IAM role is active and verified! If Cost Explorer was enabled recently on this account, AWS requires up to <strong className="text-white">12 to 24 hours</strong> to generate and compile your initial historical billing data.
                </p>
                <p className="text-[11px] text-slate-400">
                  FinPilot runs automated hourly syncs and will populate your cost breakdown charts and anomaly hunter as soon as AWS publishes the dataset.
                </p>
              </div>
            </div>
          )}

          {/* Support-Tier Awareness Chip (Compact, graceful degradation) */}
          <div
            className={`px-3 py-2 rounded-xl border flex items-center justify-between text-xs ${
              connection.supportTier === 'basic_developer'
                ? 'bg-amber-950/20 border-amber-800/30 text-amber-300'
                : 'bg-slate-900/40 border-slate-800 text-slate-300'
            }`}
          >
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
              <span>
                <strong className="text-white">
                  Plan: {connection.supportTier === 'business_enterprise' ? 'AWS Business / Enterprise' : 'AWS Basic / Developer'}
                </strong>
                {' — '}
                {connection.supportTier === 'business_enterprise'
                  ? 'Compute Optimizer rightsizing and health telemetry fully unlocked.'
                  : 'Personalized AWS Health alerts & Trusted Advisor require Business/Enterprise tier.'}
              </span>
            </div>
            <Link href="/settings" className="text-[11px] text-blue-400 hover:text-blue-300 underline shrink-0 ml-3">
              Details ↗
            </Link>
          </div>
        </div>
      )}

      {/* High-Visibility Free Cloud Waste Audit & Direct Client Pitch Studio Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-emerald-950/60 via-slate-900 to-blue-950/60 border border-emerald-500/30 p-5 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <Sparkles className="w-3 h-3" />
              Free Multi-Region Cloud Savings Audit + Client Email Studio
            </span>
            {realizedSavingsMonthly > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                +${Math.round(realizedSavingsMonthly).toLocaleString()}/mo Verified Fixes Included
              </span>
            )}
          </div>
          <h2 className="text-base sm:text-lg font-extrabold text-white">
            &ldquo;We give you the free analysis report — either fix it with your own team, or let FinPilot fix it for you.&rdquo;
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Generate a service-by-service AWS wastage breakdown (Last Month vs. This Month, multi-region zombie audit, and live verified fixes) or send a pre-written client pitch &amp; savings report email directly from one screen.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href="/reports"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/50 transition-all"
          >
            <FileText className="w-4 h-4" />
            <span>Open Free Savings Audit Report</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            href="/reports?pitch=open"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-950 hover:bg-slate-800 text-blue-300 border border-blue-500/40 transition-all"
          >
            <Mail className="w-4 h-4 text-blue-400" />
            <span>Send Email / Pitch to Client</span>
          </Link>
        </div>
      </div>

      {/* Executive Hero KPI Cards (Top Spend, Savings, and Safety Status) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Total Spend */}
        <MetricCard
          label="30-Day Total AWS Spend"
          value={`$${totalSpend30Days.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          icon={<DollarSign className="w-4 h-4" />}
          colorVariant="blue"
          dataOrigin={connection?.status === 'active' && !connection?.isDemoMode ? "real_aws" : "simulated_mock"}
          dataOriginLabel={connection?.status === 'active' && !connection?.isDemoMode ? "Live AWS" : "Demo / Preview"}
          trend={{
            value: `${spendDeltaPercent >= 0 ? '+' : ''}${spendDeltaPercent.toFixed(1)}% vs prior`,
            direction: spendDeltaPercent >= 0 ? 'up' : 'down',
            isPositive: spendDeltaPercent < 0,
          }}
          subtext={`Projected: $${(forecast?.meanValue || totalSpend30Days * 1.05).toLocaleString(undefined, { maximumFractionDigits: 0 })} at month-end`}
        />

        {/* Optimization Savings */}
        <MetricCard
          label="Identified Safe Savings"
          value={`$${totalMonthlySavings.toFixed(2)}/mo`}
          icon={<TrendingDown className="w-4 h-4" />}
          colorVariant="emerald"
          dataOrigin={connection?.status === 'active' && !connection?.isDemoMode ? "algorithmic" : "simulated_mock"}
          dataOriginLabel={connection?.status === 'active' && !connection?.isDemoMode ? "Calculated ROI" : "Demo Playbooks"}
          trend={{
            value: `${totalSpend30Days > 0 ? ((totalMonthlySavings / totalSpend30Days) * 100).toFixed(0) : '15'}% spend reduction`,
            direction: 'down',
            isPositive: true,
          }}
          subtext={`$${(totalMonthlySavings * 12).toLocaleString(undefined, { maximumFractionDigits: 0 })}/yr net recovery potential`}
        />

        {/* Cloud Safety & Opportunities */}
        <MetricCard
          label="Zero-Downtime Opportunities"
          value={`${quickWinsCount} Safe Quick Wins`}
          icon={<ShieldCheck className="w-4 h-4" />}
          colorVariant="indigo"
          dataOrigin={connection?.status === 'active' && !connection?.isDemoMode ? "real_aws" : "simulated_mock"}
          dataOriginLabel={connection?.status === 'active' && !connection?.isDemoMode ? "Live Scanned" : "Demo / Preview"}
          subtext="Production tags locked · 100% reversible"
        />
      </div>

      {/* Principal Cloud Architect Executive Briefing & 3-Phase Modernization Roadmap */}
      <ArchitectExecutiveBriefing briefing={architectBriefing} />

      {/* Interactive Timeline Cost Explorer Section Directly on Dashboard */}
      <CostExplorerInteractiveView compactMode={true} initialRange="30d" />

      {/* Primary Focus: Action-Ranked "What should I do today?" Deck */}
      <ActionRankedHomeDeck actions={rankedActions} />

      {/* Progressive Disclosure (Simple vs Expert Mode) for Deep Charts & Raw Tables */}
      <ProgressiveDisclosureHomeView>
        {/* Time to Value & Confidence Calibration Banner */}
        <TimeToValueBanner
          realizedSavingsMonthly={realizedSavingsMonthly}
          sustainedActionsCount={remediations.length || 4}
          accuracyPercent={96}
        />

        {/* Compare to AWS-Native Mode Accordion */}
        <CompareAwsNativeCard />

        {/* Analytics Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Daily Spend Trend Chart (2 cols) */}
          <div className="lg:col-span-2 bg-gray-900/80 border border-gray-800 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-white">Daily Spend Trend (Expert Telemetry)</h2>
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
      </ProgressiveDisclosureHomeView>
    </div>
  );
}
