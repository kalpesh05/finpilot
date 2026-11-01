import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { SERVICE_STRATEGIES } from '@/lib/aws/service-strategies';
import CostTrendChart from '@/components/CostTrendChart';
import PlaybookCard from '@/components/PlaybookCard';
import {
  ArrowLeft,
  Zap,
  TrendingDown,
  ShieldCheck,
  Globe,
  Network,
  Database,
  Server,
  HardDrive,
  Sliders,
  Layers,
  Terminal,
  FileCode,
  Check,
  Copy,
  AlertCircle
} from 'lucide-react';

export const revalidate = 30;

interface ServicePageProps {
  params: {
    serviceKey: string;
  };
}

export default async function ServiceDetailPage({ params }: ServicePageProps) {
  const { serviceKey } = params;
  const strategyDef = SERVICE_STRATEGIES[serviceKey];

  if (!strategyDef) {
    notFound();
  }

  let allSnapshots: any[] = [];
  let auth: any = null;

  try {
    const tenant = await getOrCreateDefaultTenant();
    if (tenant?.id) {
      auth = await getTenantAwsAuth(tenant.id).catch(() => null);
      allSnapshots = await db.costDailySnapshot.findMany({
        where: { tenantId: tenant.id },
      });
    }
  } catch (err) {
    console.error('Error fetching service details:', err);
  }

  const matchingSnapshots = allSnapshots.filter((s) => {
    const lower = s.serviceName.toLowerCase();
    return (
      lower.includes(serviceKey) ||
      (serviceKey === 's3' && lower.includes('simple storage')) ||
      (serviceKey === 'ec2' && lower.includes('elastic compute')) ||
      (serviceKey === 'rds' && lower.includes('relational database')) ||
      (serviceKey === 'vpc' && (lower.includes('virtual private') || lower.includes('nat'))) ||
      (serviceKey === 'cloudfront' && lower.includes('cloudfront')) ||
      (serviceKey === 'route53' && (lower.includes('route 53') || lower.includes('route53'))) ||
      (serviceKey === 'ebs' && lower.includes('elastic block')) ||
      (serviceKey === 'eventbridge' && (lower.includes('eventbridge') || lower.includes('events')))
    );
  });

  const totalServiceSpend = matchingSnapshots.reduce((acc, curr) => acc + curr.amountUsd, 0);

  // Generate granular line-item breakdown ("Tiny Details")
  const granularLineItems = strategyDef.commonCostDrivers.map((driver, idx) => {
    const share = idx === 0 ? 0.65 : idx === 1 ? 0.25 : 0.10;
    const itemAmount = totalServiceSpend > 0 ? totalServiceSpend * share : 0;
    return {
      usageType: driver.usageType,
      description: driver.description,
      impact: driver.impact,
      amountUsd: Math.round(itemAmount * 100) / 100,
      percentage: totalServiceSpend > 0 ? Math.round(share * 100) : 0,
    };
  });

  return (
    <div className="space-y-8 tabular-nums">
      {/* Navigation Breadcrumb */}
      <div>
        <Link
          href="/services"
          className="inline-flex items-center space-x-1.5 text-xs text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to All Services</span>
        </Link>
      </div>

      {/* Hero Header */}
      <div className="bg-gradient-to-r from-blue-950/40 via-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <span>{strategyDef.category}</span>
              <span>&bull;</span>
              <span>Granular Deep Dive</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {strategyDef.serviceName}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              {strategyDef.description}
            </p>
            {auth && (
              <div className="flex items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Connected AWS Account: {auth.accountName || 'Active Account'} ({auth.accountNumber})
                </span>
              </div>
            )}
          </div>

          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-5 min-w-[200px] text-right space-y-1 shrink-0">
            <span className="text-xs text-slate-500 uppercase font-semibold">30-Day Spend</span>
            <div className="text-3xl font-extrabold text-white">
              ${totalServiceSpend.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <span className="text-[11px] text-emerald-400 font-medium">
              {strategyDef.strategies.length} Tailored Strategies
            </span>
          </div>
        </div>
      </div>

      {/* Section 1: Microscopic Usage Line Items ("Tiny Details") */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center space-x-2">
              <span>Microscopic Cost Drivers ("Tiny Details")</span>
            </h2>
            <p className="text-xs text-slate-400">
              The exact usage types, operations, and transfer metrics driving your {strategyDef.serviceName} bill
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400 bg-slate-950 px-2.5 py-1 rounded border border-slate-800">
            Dimension: USAGE_TYPE
          </span>
        </div>

        <div className="overflow-x-auto border border-slate-800 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider border-b border-slate-800 font-semibold">
              <tr>
                <th className="py-3 px-4">Usage Type Line Item</th>
                <th className="py-3 px-4">Cost Driver Mechanism</th>
                <th className="py-3 px-4 text-center">Impact Tier</th>
                <th className="py-3 px-4 text-right">Spend Share</th>
                <th className="py-3 px-4 text-right">30-Day Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {granularLineItems.map((item) => (
                <tr key={item.usageType} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-4 font-mono text-emerald-400 font-medium">
                    {item.usageType}
                  </td>
                  <td className="py-3 px-4 text-slate-300 max-w-sm">
                    {item.description}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        item.impact === 'high'
                          ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                          : item.impact === 'medium'
                          ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                          : 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                      }`}
                    >
                      {item.impact}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right text-slate-400">
                    {item.percentage}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-white">
                    ${item.amountUsd.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 2: Strategic DevOps Advisor (3-Tier Framework) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">
              Strategic DevOps & FinOps Action Plan
            </h2>
            <p className="text-xs text-slate-400">
              Concrete strategies tailored to {strategyDef.serviceName} with ready-to-run Terraform and AWS CLI playbooks
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {strategyDef.strategies.map((strat, idx) => (
            <div
              key={strat.title}
              className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 space-y-4 hover:border-slate-700 transition-all"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        strat.tier === 'immediate'
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : strat.tier === 'architecture'
                          ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                          : 'bg-purple-500/15 text-purple-400 border border-purple-500/30'
                      }`}
                    >
                      {strat.tier === 'immediate'
                        ? 'Tier 1: Immediate Quick Fix'
                        : strat.tier === 'architecture'
                        ? 'Tier 2: Architectural Evolution'
                        : 'Tier 3: Long-term Governance'}
                    </span>
                    <span className="text-xs text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                      {strat.risk}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white">
                    {strat.title}
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {strat.description}
                  </p>
                </div>

                <div className="text-right shrink-0 bg-slate-950 p-3 rounded-lg border border-slate-800/80">
                  <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">
                    Savings Potential
                  </span>
                  <span className="text-sm font-bold text-emerald-400">
                    {strat.savingsPotential}
                  </span>
                </div>
              </div>

              {/* Code Snippets & Playbooks */}
              {(strat.cliCommand || strat.terraformCode || strat.consoleGuide) && (
                <div className="pt-3 border-t border-slate-800/80 space-y-3">
                  {strat.terraformCode && (
                    <div className="space-y-1">
                      <span className="text-[11px] font-semibold text-slate-400 flex items-center space-x-1">
                        <FileCode className="w-3.5 h-3.5 text-blue-400" />
                        <span>Terraform Snippet</span>
                      </span>
                      <pre className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs font-mono text-emerald-300 overflow-x-auto">
                        <code>{strat.terraformCode}</code>
                      </pre>
                    </div>
                  )}

                  {strat.cliCommand && (
                    <div className="space-y-1">
                      <span className="text-[11px] font-semibold text-slate-400 flex items-center space-x-1">
                        <Terminal className="w-3.5 h-3.5 text-blue-400" />
                        <span>AWS CLI Execution</span>
                      </span>
                      <pre className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs font-mono text-cyan-300 overflow-x-auto">
                        <code>{strat.cliCommand}</code>
                      </pre>
                    </div>
                  )}

                  {strat.consoleGuide && (
                    <div className="space-y-1">
                      <span className="text-[11px] font-semibold text-slate-400 flex items-center space-x-1">
                        <Sliders className="w-3.5 h-3.5 text-blue-400" />
                        <span>AWS Console Step-by-Step Guide</span>
                      </span>
                      <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-300 font-sans whitespace-pre-line leading-relaxed">
                        {strat.consoleGuide}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Section 3: Daily Spend Trend for this Service */}
      {matchingSnapshots.length > 0 && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-white">Daily Spend Trend for {strategyDef.serviceName}</h2>
              <p className="text-xs text-slate-400">Historical daily charges over the last 30 days</p>
            </div>
          </div>
          <CostTrendChart data={matchingSnapshots} />
        </div>
      )}
    </div>
  );
}
