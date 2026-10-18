'use client';

import React, { useState } from 'react';
import { 
  FleetCompatibilitySummary, 
  CompatibilityInspectionResult, 
  CompatibilityStatus 
} from '@/lib/compatibility/types';
import { 
  Cpu, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Terminal, 
  Boxes, 
  Server, 
  Layers, 
  ArrowRight, 
  Copy, 
  Check, 
  Sparkles, 
  ShieldCheck, 
  Info,
  ExternalLink
} from 'lucide-react';
import Link from 'next/link';

interface RuntimeCompatibilityCardProps {
  initialSummary: FleetCompatibilitySummary;
}

export function RuntimeCompatibilityCard({ initialSummary }: RuntimeCompatibilityCardProps) {
  const [filterType, setFilterType] = useState<'all' | 'ec2_instance' | 'ecs_service'>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string>(initialSummary.inspections[0]?.resourceId || '');
  const [copiedCommand, setCopiedCommand] = useState<string | null>(null);

  const filteredInspections = initialSummary.inspections.filter((item) => {
    if (filterType !== 'all' && item.resourceType !== filterType) return false;
    if (filterStatus !== 'all' && item.status !== filterStatus) return false;
    return true;
  });

  const selectedItem = initialSummary.inspections.find((i) => i.resourceId === selectedId) || filteredInspections[0];

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCommand(id);
    setTimeout(() => setCopiedCommand(null), 2000);
  };

  const getStatusBadge = (status: CompatibilityStatus) => {
    switch (status) {
      case 'certified_arm64_ready':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            100% Graviton Ready
          </span>
        );
      case 'requires_multiarch_build':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            Build Required
          </span>
        );
      case 'incompatible_x86_native':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
            <XCircle className="w-3.5 h-3.5 text-rose-400" />
            x86 Native Blocker
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Fleet Scorecard Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900/95 to-emerald-950/40 border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1 rounded bg-emerald-500/20 text-emerald-400">
                <Cpu className="w-4 h-4" />
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Level 5 No-Ops Architecture Guard
              </span>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              ARM64 &amp; Graviton Runtime Compatibility Scanner
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Deep binary and container inspection. Confirms Node.js, Python, Java, and Docker OCI manifest readiness to eliminate architecture crashes.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-4 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Fleet Readiness</span>
              <span className="text-2xl font-black text-cyan-400">
                {initialSummary.overallFleetReadinessPct}%
              </span>
            </div>
            <div className="px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center">
              <span className="text-[10px] uppercase font-bold text-emerald-400 block">Graviton Ready</span>
              <span className="text-2xl font-black text-emerald-400">
                {initialSummary.certifiedArm64ReadyCount}
              </span>
            </div>
            <div className="px-4 py-2 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Potential Savings</span>
              <span className="text-2xl font-black text-emerald-400">
                ${initialSummary.totalGravitonSavingsMonthlyUsd.toFixed(0)}<span className="text-xs font-normal text-slate-400">/mo</span>
              </span>
            </div>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Workload:</span>
            <div className="flex items-center bg-slate-950/80 rounded-xl p-1 border border-slate-800 text-xs">
              <button
                onClick={() => setFilterType('all')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  filterType === 'all' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                All ({initialSummary.inspections.length})
              </button>
              <button
                onClick={() => setFilterType('ec2_instance')}
                className={`px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 ${
                  filterType === 'ec2_instance' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Server className="w-3.5 h-3.5" />
                <span>EC2 Instances</span>
              </button>
              <button
                onClick={() => setFilterType('ecs_service')}
                className={`px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 ${
                  filterType === 'ecs_service' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Boxes className="w-3.5 h-3.5" />
                <span>ECS Containers</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Status:</span>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-slate-950/80 border border-slate-800 text-slate-300 text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:border-indigo-500"
            >
              <option value="all">All Statuses</option>
              <option value="certified_arm64_ready">100% Graviton Ready</option>
              <option value="requires_multiarch_build">Requires Build / Wheel</option>
              <option value="incompatible_x86_native">x86 Blockers</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Layout: Master-Detail List & Deep Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Workload Selector Cards */}
        <div className="lg:col-span-5 space-y-3">
          {filteredInspections.map((item) => {
            const isSelected = item.resourceId === (selectedItem?.resourceId || '');

            return (
              <button
                key={item.resourceId}
                onClick={() => setSelectedId(item.resourceId)}
                className={`w-full p-4 rounded-xl text-left transition-all border flex flex-col gap-2 ${
                  isSelected
                    ? 'bg-slate-800/90 border-emerald-500/60 shadow-lg shadow-emerald-950/20'
                    : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {item.resourceType === 'ec2_instance' ? (
                      <Server className="w-4 h-4 text-cyan-400" />
                    ) : (
                      <Boxes className="w-4 h-4 text-purple-400" />
                    )}
                    <span className="text-xs font-bold text-white truncate max-w-[180px]">
                      {item.resourceName}
                    </span>
                  </div>
                  {getStatusBadge(item.status)}
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400 mt-1">
                  <span className="truncate">
                    {item.resourceType === 'ec2_instance' ? (
                      <>
                        <span className="font-mono text-slate-300">{item.currentInstanceType}</span> &rarr;{' '}
                        <span className="font-mono text-emerald-400 font-semibold">{item.targetGravitonType}</span>
                      </>
                    ) : (
                      <span className="font-mono text-slate-300">Docker OCI Container</span>
                    )}
                  </span>
                  <span className="text-emerald-400 font-semibold font-mono">
                    +${item.monthlySavingsUsd.toFixed(1)}/mo
                  </span>
                </div>

                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden mt-1">
                  <div
                    className={`h-full transition-all duration-300 ${
                      item.status === 'certified_arm64_ready'
                        ? 'bg-emerald-500'
                        : item.status === 'requires_multiarch_build'
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                    }`}
                    style={{ width: `${item.readinessScore}%` }}
                  />
                </div>
              </button>
            );
          })}

          {filteredInspections.length === 0 && (
            <div className="p-8 text-center rounded-xl bg-slate-900/40 border border-slate-800 text-slate-400 text-xs">
              No workloads match the selected filter criteria.
            </div>
          )}
        </div>

        {/* Right Side: Deep Workload Inspection HUD */}
        {selectedItem && (
          <div className="lg:col-span-7 p-6 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  {getStatusBadge(selectedItem.status)}
                  <span className="text-xs text-slate-500">&bull;</span>
                  <span className="text-xs font-mono text-slate-400">{selectedItem.resourceId}</span>
                </div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <span>{selectedItem.resourceName}</span>
                </h3>
              </div>

              {selectedItem.status === 'certified_arm64_ready' && (
                <div className="flex items-center gap-2">
                  <Link
                    href="/gitops"
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5"
                  >
                    <span>Create GitOps PR</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>

            {/* Spec & Savings Summary Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Readiness Score
                </span>
                <span className="text-2xl font-black text-white mt-0.5 block">
                  {selectedItem.readinessScore}%
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Primary Runtime
                </span>
                <span className="text-sm font-bold text-cyan-400 mt-1 block truncate">
                  {selectedItem.primaryRuntime.toUpperCase()} {selectedItem.runtimeVersion || ''}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  OS / Platform
                </span>
                <span className="text-xs font-semibold text-slate-300 mt-1 block truncate" title={selectedItem.osDistribution}>
                  {selectedItem.osDistribution}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Graviton Savings
                </span>
                <span className="text-lg font-black text-emerald-400 mt-0.5 block">
                  +${selectedItem.monthlySavingsUsd.toFixed(1)}/mo
                </span>
              </div>
            </div>

            {/* Recommendation Narrative Box */}
            <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 text-xs space-y-1">
              <div className="font-semibold text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>Senior Cloud Architect Pre-Flight Verdict:</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                {selectedItem.recommendationSummary}
              </p>
            </div>

            {/* Binary / Package Dependencies Section */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-indigo-400" />
                <span>Binary &amp; Package Compatibility Analysis</span>
              </h4>

              {selectedItem.dependencies.length === 0 ? (
                <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30 flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                  <div className="text-xs text-emerald-300">
                    <p className="font-semibold text-white">Zero x86 Binary Lock-ins Detected</p>
                    <p className="text-slate-400 mt-0.5">
                      All inspected dependencies, packages, and shared libraries execute natively on ARM64 Graviton3.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {selectedItem.dependencies.map((dep, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-white bg-slate-800 px-2 py-0.5 rounded text-[11px]">
                            {dep.name}
                          </span>
                          <span
                            className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                              dep.severity === 'blocker'
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            }`}
                          >
                            {dep.severity}
                          </span>
                        </div>
                      </div>

                      <p className="text-slate-300">{dep.issueDescription}</p>

                      {dep.commandFix && (
                        <div className="relative mt-2">
                          <pre className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 font-mono text-[11px] text-cyan-300 overflow-x-auto">
                            {dep.commandFix}
                          </pre>
                          <button
                            onClick={() => copyToClipboard(dep.commandFix || '', `cmd-${idx}`)}
                            className="absolute right-2 top-2 p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition-all"
                            title="Copy command"
                          >
                            {copiedCommand === `cmd-${idx}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Docker Buildx Remediation Box for Containers */}
            {selectedItem.buildxRemediationSnippet && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                  <span>1-Click Docker Buildx Multi-Arch Recipe</span>
                </h4>
                <div className="relative">
                  <pre className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-slate-300 overflow-x-auto leading-relaxed">
                    {selectedItem.buildxRemediationSnippet}
                  </pre>
                  <button
                    onClick={() => copyToClipboard(selectedItem.buildxRemediationSnippet || '', 'buildx')}
                    className="absolute right-3 top-3 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs transition-all flex items-center gap-1.5"
                  >
                    {copiedCommand === 'buildx' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Script</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
