'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Trash2,
  Database,
  HardDrive,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';

interface QuickWinItem {
  id: string;
  title: string;
  description: string;
  monthlySavings: string;
  actionLabel: string;
  actionHref: string;
  badge: string;
  badgeColor: string;
  icon: React.ElementType;
  completed?: boolean;
}

const QUICK_WINS: QuickWinItem[] = [
  {
    id: 'qw-1',
    title: 'Purge Zombie Cloud Waste',
    description: 'Unattached EBS volumes, idle Elastic IPs, and orphaned snapshots costing $380.00/mo.',
    monthlySavings: '+$380.00/mo',
    actionLabel: 'Launch Safe Cleaner',
    actionHref: '/cleanup',
    badge: 'Zero Downtime',
    badgeColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    icon: Trash2,
  },
  {
    id: 'qw-2',
    title: 'Tune RDS IOPS & Dev Multi-AZ',
    description: 'Convert prod-analytics-dw io1 storage to gp3 and eliminate non-prod Multi-AZ standbys.',
    monthlySavings: '+$694.00/mo',
    actionLabel: 'Tune Databases',
    actionHref: '/database-tuner',
    badge: 'Storage & DB',
    badgeColor: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    icon: Database,
  },
  {
    id: 'qw-3',
    title: 'Enact S3 Lifecycle & MPU Abort Rules',
    description: 'Purge 5.8 TB ghost multipart uploads and transition aging objects to Standard-IA & Glacier.',
    monthlySavings: '+$1,428.60/mo',
    actionLabel: 'Apply S3 Lifecycle',
    actionHref: '/storage-lens',
    badge: '43.5% S3 Cut',
    badgeColor: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    icon: HardDrive,
  },
  {
    id: 'qw-4',
    title: 'Activate Monte Carlo Budget Siren',
    description: 'Simulate 90-day stochastic burn rates and enforce warning/breach threshold notifications.',
    monthlySavings: 'Deficit Siren',
    actionLabel: 'View Forecast',
    actionHref: '/forecast',
    badge: 'Governance',
    badgeColor: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    icon: TrendingUp,
  },
];

export default function QuickWinsActionDeck() {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-blue-950/20 to-slate-900 border border-blue-500/30 p-5 shadow-xl shadow-blue-950/20 relative overflow-hidden">
      {/* Background glow accent */}
      <div className="absolute -right-16 -top-16 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white tracking-tight">
                Tailored FinOps Action Path &bull; Immediate Quick Wins
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                +$2,502.60/mo Identified
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Execute these 4 high-impact steps to capture instant ROI without affecting application uptime
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-auto">
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-white px-2.5 py-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <span>{isCollapsed ? 'Show Action Path' : 'Collapse'}</span>
            {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Step Cards Grid */}
      {!isCollapsed && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5 mt-4">
          {QUICK_WINS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between p-4 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition-all group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center text-[10px] font-bold font-mono">
                      {idx + 1}
                    </span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${item.badgeColor}`}>
                      {item.badge}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-blue-400 shrink-0" />
                    <h3 className="text-xs font-bold text-white group-hover:text-blue-300 transition-colors">
                      {item.title}
                    </h3>
                  </div>

                  <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-emerald-400">
                    {item.monthlySavings}
                  </span>
                  <Link
                    href={item.actionHref}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-400 hover:text-blue-300 group-hover:translate-x-0.5 transition-transform"
                  >
                    <span>{item.actionLabel}</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
