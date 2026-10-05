'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Search,
  ArrowRight,
  Globe,
  Network,
  Database,
  Server,
  HardDrive,
  Zap,
  Sliders,
  Layers,
  Sparkles,
  Workflow,
  X
} from 'lucide-react';
import EmptyState from './EmptyState';

export interface ServiceItem {
  serviceName: string;
  serviceKey: string;
  amountUsd: number;
  percentage: number;
  strategyDef?: {
    serviceName: string;
    category?: string;
    description?: string;
    strategies?: any[];
  };
}

interface ServicesListProps {
  initialServices: ServiceItem[];
  catalogKeys: string[];
}

export default function ServicesList({
  initialServices,
  catalogKeys,
}: ServicesListProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredServices = useMemo(() => {
    if (!searchQuery.trim()) return initialServices;
    const q = searchQuery.toLowerCase().trim();
    return initialServices.filter((svc) => {
      const name = (svc.strategyDef?.serviceName || svc.serviceName).toLowerCase();
      const cat = (svc.strategyDef?.category || '').toLowerCase();
      const desc = (svc.strategyDef?.description || '').toLowerCase();
      return name.includes(q) || cat.includes(q) || desc.includes(q) || svc.serviceKey.includes(q);
    });
  }, [initialServices, searchQuery]);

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
      case 'eventbridge':
        return <Workflow className="w-5 h-5 text-purple-400" />;
      default:
        return <Layers className="w-5 h-5 text-slate-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white">
            Active Services in Your Architecture ({filteredServices.length} of {initialServices.length})
          </h2>
          <p className="text-xs text-slate-400">
            Click any service for line-item spend analysis and optimization playbooks
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter services by name, category..."
            className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Grid of Services */}
      {filteredServices.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredServices.map((svc) => (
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
                  <span className="text-lg font-extrabold text-white tabular-nums">
                    ${svc.amountUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <span className="text-[11px] text-slate-500 ml-1 tabular-nums">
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
      ) : (
        <EmptyState
          icon={Search}
          iconColor="text-slate-400"
          iconBg="bg-slate-800/50 border-slate-700/50"
          title="No Services Match Your Filter"
          description={`No active services found matching "${searchQuery}". Try searching for EC2, RDS, S3, CloudWatch, or clear the filter.`}
          primaryAction={{
            label: 'Clear Filter',
            onClick: () => setSearchQuery(''),
          }}
        />
      )}
    </div>
  );
}
