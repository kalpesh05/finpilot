'use client';

import React, { useState } from 'react';
import { 
  CloudArchitectBriefing, 
  ArchitectureTierSummary, 
  RoadmapActionItem 
} from '@/lib/architect/architect-narrative';
import Link from 'next/link';
import { 
  Compass, 
  ShieldCheck, 
  TrendingDown, 
  Layers, 
  Zap, 
  Calendar, 
  Clock, 
  DollarSign, 
  Check, 
  Copy, 
  ChevronRight, 
  Sparkles, 
  Server, 
  Database, 
  Network, 
  Globe,
  GitPullRequest
} from 'lucide-react';

interface ArchitectExecutiveBriefingProps {
  briefing: CloudArchitectBriefing;
  onOpenEc2Modal?: () => void;
}

export function ArchitectExecutiveBriefing({ briefing, onOpenEc2Modal }: ArchitectExecutiveBriefingProps) {
  const [activePhase, setActivePhase] = useState<'day1' | 'week1' | 'month1'>('day1');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyCommand = (cmd: string, id: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getTierIcon = (name: string) => {
    switch (name) {
      case 'Edge & Ingress Tier': return <Globe className="w-4 h-4 text-cyan-400" />;
      case 'Compute & Runtime Tier': return <Server className="w-4 h-4 text-indigo-400" />;
      case 'Persistence & Data Tier': return <Database className="w-4 h-4 text-emerald-400" />;
      case 'Networking & Data Transfer': return <Network className="w-4 h-4 text-amber-400" />;
      default: return <Layers className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Card */}
      <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900/90 to-indigo-950/40 border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Compass className="w-48 h-48 text-indigo-400" />
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1 rounded bg-indigo-500/20 text-indigo-400">
                <Sparkles className="w-4 h-4" />
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                Autonomous Cloud Architecture Report
              </span>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              State of Your Cloud: Executive Architecture Briefing
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Principal DevOps assessment, cross-service correlation, and automated 3-phase modernization plan.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Architectural Health</span>
              <div className="text-xl font-extrabold text-cyan-400 flex items-center justify-center gap-1">
                <span>{briefing.overallHealthScore}</span>
                <span className="text-xs text-slate-500 font-normal">/100</span>
              </div>
            </div>

            <div className="px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center">
              <span className="text-[10px] uppercase font-bold text-emerald-400 block">Recoverable Cloud Waste</span>
              <div className="text-xl font-extrabold text-emerald-400">
                +${briefing.totalPotentialSavingsUsd.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                <span className="text-xs font-normal text-emerald-300">/mo ({briefing.savingsPercentage}%)</span>
              </div>
            </div>
          </div>
        </div>

        {/* 3-Paragraph Senior Architect Narrative */}
        <div className="mt-5 space-y-4">
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
              Application Topology & Active Footprint
            </div>
            <p className="text-xs md:text-sm text-slate-200 leading-relaxed">
              {briefing.executiveNarrative.systemOverview}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
              Architectural Inefficiencies & Cross-Service Leakage
            </div>
            <p className="text-xs md:text-sm text-slate-200 leading-relaxed">
              {briefing.executiveNarrative.inefficiencyAnalysis}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              Strategic Modernization Verdict
            </div>
            <p className="text-xs md:text-sm text-slate-200 leading-relaxed">
              {briefing.executiveNarrative.strategicVerdict}
            </p>
          </div>
        </div>

        {/* 4 Architectural Tier Radar */}
        <div className="mt-6 pt-5 border-t border-slate-800">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Architectural Tier Breakdown
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {Object.values(briefing.tiers).map((tier: ArchitectureTierSummary) => (
              <div 
                key={tier.name}
                className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getTierIcon(tier.name)}
                      <span className="text-xs font-semibold text-white">{tier.name}</span>
                    </div>
                    <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${
                      tier.healthScore >= 80 ? 'bg-emerald-500/10 text-emerald-400' :
                      tier.healthScore >= 65 ? 'bg-cyan-500/10 text-cyan-400' :
                      'bg-amber-500/10 text-amber-400'
                    }`}>
                      {tier.healthScore}/100
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed mb-3">
                    {tier.keyObservation}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[11px]">
                  <span className="text-slate-500">{tier.resourceCount} Resources</span>
                  <span className="font-semibold text-slate-300">${tier.monthlyCostUsd}/mo</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3-Phase Action Roadmap */}
      <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-400" />
              <h3 className="text-lg font-bold text-white">3-Phase Principal DevOps Action Roadmap</h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Sequenced by risk and dependency: Instant zero-downtime wins first, followed by controlled blue/green upgrades and financial commitments.
            </p>
          </div>

          {/* Phase Switcher Tabs */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-950/80 border border-slate-800 self-start sm:self-auto">
            <button
              onClick={() => setActivePhase('day1')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activePhase === 'day1'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Day 1 (Instant Wins)
            </button>
            <button
              onClick={() => setActivePhase('week1')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activePhase === 'week1'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Week 1 (Modernize)
            </button>
            <button
              onClick={() => setActivePhase('month1')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activePhase === 'month1'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Month 1 (Commitments)
            </button>
          </div>
        </div>

        {/* Phase Action Cards */}
        <div className="space-y-3">
          {briefing.roadmap[activePhase].map((item: RoadmapActionItem) => (
            <div
              key={item.id}
              className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-slate-700/80 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                    {item.service}
                  </span>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    item.risk === 'Zero Downtime' 
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                  }`}>
                    {item.risk}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    ~{item.effortHours}h engineering
                  </span>
                </div>

                <h4 className="text-sm font-semibold text-white">
                  {item.title}
                </h4>

                <p className="text-xs text-slate-400 leading-relaxed">
                  {item.rationale}
                </p>
              </div>

              <div className="flex md:flex-col items-center md:items-end justify-between md:justify-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-800">
                <div className="text-right">
                  <span className="text-sm font-bold text-emerald-400 block">
                    +${item.monthlySavingsUsd.toFixed(2)}/mo
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    ${item.annualSavingsUsd.toFixed(2)}/yr run-rate
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {item.id === 'act-week1-02' && onOpenEc2Modal && (
                    <button
                      onClick={onOpenEc2Modal}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition-all inline-flex items-center gap-1.5"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      Launch Cloner
                    </button>
                  )}

                  <Link
                    href="/gitops"
                    className="px-2.5 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 text-xs font-medium border border-cyan-500/30 transition-all inline-flex items-center gap-1.5"
                    title="Open ready-to-merge Pull Request in GitOps Center"
                  >
                    <GitPullRequest className="w-3.5 h-3.5" />
                    <span>Create PR</span>
                  </Link>

                  <button
                    onClick={() => copyCommand(item.cliOrTerraform, item.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-all inline-flex items-center gap-1.5"
                    title="Copy CLI or Terraform snippet"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-400" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
