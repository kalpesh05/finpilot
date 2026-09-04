import React from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { SERVICE_STRATEGIES, getServiceStrategyKey } from '@/lib/aws/service-strategies';
import {
  Layers,
  ArrowRight,
  TrendingDown,
  ShieldCheck,
  Zap,
  Globe,
  Network,
  HardDrive,
  Server,
  Database,
  Sliders,
  Sparkles
} from 'lucide-react';

export const revalidate = 0;

export default async function ServicesCatalogPage() {
  const tenant = await getOrCreateDefaultTenant();

  // Aggregate spend by service from cost snapshots
  const snapshots = await db.costDailySnapshot.findMany({
    where: { tenantId: tenant.id },
  });

  const totalSpend = snapshots.reduce((acc, curr) => acc + curr.amountUsd, 0);

  const serviceSpendMap = new Map<string, number>();
  for (const item of snapshots) {
    const curr = serviceSpendMap.get(item.serviceName) || 0;
    serviceSpendMap.set(item.serviceName, curr + item.amountUsd);
  }

  // Sorted list of active services
  const activeServices = Array.from(serviceSpendMap.entries())
    .map(([serviceName, amountUsd]) => {
      const serviceKey = getServiceStrategyKey(serviceName);
      const strategyDef = SERVICE_STRATEGIES[serviceKey];
      return {
        serviceName,
        serviceKey,
        amountUsd: Math.round(amountUsd * 100) / 100,
        percentage: totalSpend > 0 ? (amountUsd / totalSpend) * 100 : 0,
        strategyDef,
      };
    })
    .sort((a, b) => b.amountUsd - a.amountUsd);

  // If no services or small set, also list all available strategic services so user can explore
  const catalogKeys = Object.keys(SERVICE_STRATEGIES);

  const getIcon = (key: string) => {
    switch (key) {
      case 'cloudfront':
        return <Globe className="w-5 h-5 text-cyan-400" />;
      case 'route53':
        return <Network className="w-5 h-5 text-indigo-400" />;
      case 's3':
        return <Database className="w-5 h-5 text-emerald-400" />;
      case 'ec2':
        return <Server className="w-5 h-5 text-blue-400" />;
      case 'rds':
        return <HardDrive className="w-5 h-5 text-purple-400" />;
      case 'vpc':
        return <Globe className="w-5 h-5 text-amber-400" />;
      case 'lambda':
        return <Zap className="w-5 h-5 text-orange-400" />;
      case 'cloudwatch':
        return <Sliders className="w-5 h-5 text-rose-400" />;
      default:
        return <Layers className="w-5 h-5 text-slate-400" />;
    }
  };

  return (
    <div className="space-y-8 pb-24">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-950/40 via-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-6 sm:p-8">
        <div className="max-w-2xl space-y-2">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <Layers className="w-3.5 h-3.5" />
            <span>Per-Service FinOps Intelligence</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            AWS Services Deep Analyzer
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            Examine the microscopic line items driving your bill for each AWS service. 
            Select any service below to view granular usage quantities, API call frequencies, and tailored 3-tier architectural strategies.
          </p>
        </div>
      </div>

      {/* Active Services Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">
            Active Services in Your Architecture ({activeServices.length})
          </h2>
          <span className="text-xs text-slate-500">
            Click any service for tiny details & strategy
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeServices.map((svc) => (
            <Link
              key={svc.serviceName}
              href={`/services/${svc.serviceKey !== 'other' ? svc.serviceKey : 'ec2'}`}
              className="group bg-slate-900/90 border border-slate-800 hover:border-blue-500/50 rounded-xl p-5 shadow-sm transition-all duration-200 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center group-hover:scale-105 transition-transform">
                    {getIcon(svc.serviceKey)}
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                    {svc.strategyDef?.category || 'AWS Service'}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors truncate">
                    {svc.strategyDef?.serviceName || svc.serviceName}
                  </h3>
                  <p className="text-xs text-slate-400 line-clamp-2 mt-1">
                    {svc.strategyDef?.description || 'Active service in your AWS account'}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex items-end justify-between">
                <div>
                  <span className="text-xs text-slate-500 block">30-Day Spend</span>
                  <span className="text-lg font-extrabold text-white">
                    ${svc.amountUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <span className="text-[11px] text-slate-500 ml-1">
                    ({svc.percentage.toFixed(1)}%)
                  </span>
                </div>

                <div className="flex items-center space-x-1 text-xs font-semibold text-blue-400 group-hover:text-blue-300">
                  <span>Deep Analyze</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Strategic Playbook Catalog for All Key Services */}
      <div className="space-y-4 pt-6">
        <div className="flex items-center justify-between border-t border-slate-800 pt-6">
          <div>
            <h2 className="text-base font-bold text-white">
              Strategic FinOps Library by Service
            </h2>
            <p className="text-xs text-slate-400">
              Explore best-practice architectural patterns and cost-reduction playbooks for every core AWS service.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {catalogKeys.map((key) => {
            const def = SERVICE_STRATEGIES[key];
            return (
              <Link
                key={key}
                href={`/services/${key}`}
                className="bg-slate-900/60 border border-slate-800 hover:border-slate-700 rounded-lg p-3 text-center space-y-2 group transition-colors"
              >
                <div className="w-8 h-8 rounded-lg bg-slate-950 mx-auto flex items-center justify-center">
                  {getIcon(key)}
                </div>
                <div>
                  <div className="text-xs font-semibold text-white group-hover:text-blue-400 transition-colors truncate">
                    {def.serviceName.split(' ')[0]} {def.serviceName.split(' ')[1] || ''}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {def.strategies.length} Strategies
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
