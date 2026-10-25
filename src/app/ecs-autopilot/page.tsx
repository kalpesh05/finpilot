'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/PageHeader';
import {
  Boxes,
  Zap,
  TrendingDown,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Copy,
  Check,
  Cpu,
  RefreshCw,
  Clock,
  Sparkles,
  Server,
  ArrowRight,
  Sliders,
} from 'lucide-react';
import {
  EcsService,
  EcsOptimization,
  EcsFleetSummary,
} from '@/lib/ecs/types';
import { EcsEc2ModernizationView } from '@/components/ecs/EcsEc2ModernizationView';

interface ServiceItem extends EcsService {
  optimization: EcsOptimization;
}

export default function EcsAutopilotPage() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [summary, setSummary] = useState<EcsFleetSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'cli' | 'terraform'>('cli');
  const [viewMode, setViewMode] = useState<'ec2_modernizer' | 'fargate_services'>('ec2_modernizer');

  useEffect(() => {
    fetchEcsData();
  }, []);

  async function fetchEcsData() {
    setLoading(true);
    try {
      const res = await fetch('/api/ecs-autopilot');
      const json = await res.json();
      if (json.success) {
        setServices(json.services);
        setSummary(json.summary);
        if (json.services.length > 0) {
          setSelectedService(json.services[0]);
        }
      }
    } catch (err) {
      console.error('Failed to fetch ECS services:', err);
    } finally {
      setLoading(false);
    }
  }

  function copyToClipboard(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  }

  if (loading || !summary) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <RefreshCw className="w-8 h-8 text-blue-400 animate-spin" />
        <p className="text-slate-400 text-sm">Auditing ECS Task Definitions & Telemetry...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-24">
      {/* Page Header */}
      <PageHeader
        badge="Container FinOps Autopilot"
        badgeIcon={<Boxes className="w-3.5 h-3.5 text-blue-400" />}
        badgeVariant="blue"
        title="Amazon ECS & AWS Fargate Autopilot"
        description="Autonomous container optimization engine. Analyzes CloudWatch CPU/RAM telemetry vs task definition allocations, generates safe Fargate Spot capacity provider splits (saving up to 70%), and modernizes containers to ARM64 Graviton."
      />

      {/* Hero Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
            <span>ECS Services</span>
            <Boxes className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">{summary.totalServices}</span>
            <span className="text-xs text-slate-400">({summary.totalTasks} Tasks)</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Across Production & Staging Fleets
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
            <span>Monthly Spend</span>
            <Server className="w-4 h-4 text-blue-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">${summary.totalMonthlySpendUsd}</span>
            <span className="text-xs text-slate-400">/mo</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Active container resource baseline
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
            <span>Spot & Graviton</span>
            <Cpu className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-indigo-400">{summary.fargateSpotAdoptionPercent}% Spot</span>
            <span className="text-xs text-slate-400">&bull; {summary.gravitonAdoptionPercent}% ARM64</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Target: 70% Spot &bull; 100% Graviton
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-950/40 via-slate-900/60 to-indigo-950/40 border border-blue-800/40 rounded-xl p-5">
          <div className="flex items-center justify-between text-blue-300 text-xs font-semibold uppercase tracking-wider">
            <span>Potential Savings</span>
            <Sparkles className="w-4 h-4 text-blue-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-400">${summary.potentialMonthlySavingsUsd}/mo</span>
            <span className="text-xs text-slate-300">
              (-{Math.round((summary.potentialMonthlySavingsUsd / summary.totalMonthlySpendUsd) * 100)}%)
            </span>
          </div>
          <div className="mt-2 text-xs text-blue-300/80 font-mono">
            ${summary.potentialAnnualSavingsUsd.toLocaleString()}/year net impact
          </div>
        </div>
      </div>

      {/* Mode Switcher: EC2 Modernizer vs Fargate Rightsizing */}
      <div className="flex border-b border-slate-800 gap-8">
        <button
          onClick={() => setViewMode('ec2_modernizer')}
          className={`pb-3.5 text-sm font-semibold transition-all flex items-center gap-2 border-b-2 ${
            viewMode === 'ec2_modernizer'
              ? 'border-blue-500 text-blue-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Server className="w-4 h-4" />
          <span>EC2 Cluster Modernizer (AMD & Graviton)</span>
          <span className="px-2 py-0.5 text-[11px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-full">
            Autonomous
          </span>
        </button>

        <button
          onClick={() => setViewMode('fargate_services')}
          className={`pb-3.5 text-sm font-semibold transition-all flex items-center gap-2 border-b-2 ${
            viewMode === 'fargate_services'
              ? 'border-blue-500 text-blue-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Boxes className="w-4 h-4" />
          <span>Fargate Services & Rightsizing ({services.length})</span>
        </button>
      </div>

      {viewMode === 'ec2_modernizer' ? (
        <EcsEc2ModernizationView onSwitchToFargate={() => setViewMode('fargate_services')} />
      ) : (
        /* Main Studio: Services on Left, Rightsizing Playbooks on Right */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Services Fleet (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Boxes className="w-4 h-4 text-blue-400" />
              <span>Fargate Services ({services.length})</span>
            </h3>

          <div className="space-y-3">
            {services.map((svc) => {
              const isSelected = selectedService?.serviceArn === svc.serviceArn;
              const hasRecs = svc.optimization.recommendations.length > 0;
              const cpuVcpu = parseInt(svc.taskDefinition.cpu, 10) / 1024;
              const memoryGb = parseInt(svc.taskDefinition.memory, 10) / 1024;

              return (
                <div
                  key={svc.serviceArn}
                  onClick={() => setSelectedService(svc)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-blue-950/30 border-blue-500/50 shadow-lg shadow-blue-950/30'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white text-sm">{svc.serviceName}</span>
                        <span className="text-xs font-mono text-slate-500">{svc.clusterName}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs">
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                          {cpuVcpu} vCPU &bull; {memoryGb} GB
                        </span>
                        <span className="text-slate-400">&bull;</span>
                        <span className="text-slate-400">{svc.desiredCount} tasks</span>
                        <span className="text-slate-400">&bull;</span>
                        <span className="text-slate-300 font-medium">${svc.monthlyCostUsd}/mo</span>
                      </div>
                    </div>

                    {hasRecs && (
                      <div className="text-right">
                        <span className="text-emerald-400 text-xs font-bold font-mono block">
                          -${svc.optimization.totalPotentialMonthlySavingsUsd}/mo
                        </span>
                        <span className="text-[11px] text-slate-400">save</span>
                      </div>
                    )}
                  </div>

                  {/* Telemetry meters */}
                  <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-2 text-xs">
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                        <span>Peak CPU: {svc.telemetry.peakCpuPercent}%</span>
                        <span>Peak RAM: {svc.telemetry.peakMemoryMb}MB / {memoryGb * 1024}MB</span>
                      </div>
                      <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            svc.telemetry.peakCpuPercent < 25
                              ? 'bg-amber-400'
                              : 'bg-emerald-400'
                          }`}
                          style={{ width: `${Math.max(svc.telemetry.peakCpuPercent, 10)}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                      <span className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${svc.taskDefinition.cpuArchitecture === 'ARM64' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                        <span>{svc.taskDefinition.cpuArchitecture === 'ARM64' ? 'Graviton ARM64' : 'x86_64'}</span>
                      </span>

                      <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[10px]">
                        {svc.capacityStrategy.currentSpotPercent}% Spot
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Recommendations & Playbooks (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {selectedService && (
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <h4 className="text-sm font-bold text-white">
                    Autopilot Recommendations for <span className="font-mono text-blue-400">{selectedService.serviceName}</span>
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">
                    Task Family: <span className="font-mono text-slate-300">{selectedService.taskDefinition.family}:{selectedService.taskDefinition.revision}</span> &bull; Current Tasks: <span className="text-slate-300">{selectedService.desiredCount}</span>
                  </p>
                </div>

                <div className="flex items-center bg-slate-950 rounded-lg p-1 border border-slate-800 text-xs">
                  <button
                    onClick={() => setActiveTab('cli')}
                    className={`px-3 py-1 rounded font-medium transition-colors ${
                      activeTab === 'cli' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    AWS CLI
                  </button>
                  <button
                    onClick={() => setActiveTab('terraform')}
                    className={`px-3 py-1 rounded font-medium transition-colors ${
                      activeTab === 'terraform' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Terraform
                  </button>
                </div>
              </div>

              {selectedService.optimization.recommendations.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                  <p className="font-semibold text-white">Service is Highly Optimized!</p>
                  <p className="text-slate-500">Running on ARM64 Graviton with balanced Fargate Spot capacity.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {selectedService.optimization.recommendations.map((rec, idx) => (
                    <div key={idx} className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white">{rec.title}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            Save ${rec.monthlySavingsUsd}/mo (-{rec.savingsPercent}%)
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-400 leading-relaxed">{rec.description}</p>

                      <div className="relative mt-2">
                        <pre className="p-3 bg-slate-900 border border-slate-800 rounded-md text-xs font-mono text-cyan-400 overflow-x-auto">
                          {activeTab === 'cli' ? rec.cliCommand : rec.terraformHcl}
                        </pre>
                        <button
                          onClick={() => copyToClipboard(activeTab === 'cli' ? rec.cliCommand : rec.terraformHcl, `rec-${idx}`)}
                          className="absolute top-2 right-2 p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                          title="Copy Code"
                        >
                          {copiedKey === `rec-${idx}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
}
