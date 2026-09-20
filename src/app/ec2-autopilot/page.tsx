'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/PageHeader';
import {
  Server,
  Cpu,
  Zap,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  TrendingDown,
  DollarSign,
  Clock,
  Sparkles,
  Copy,
  Check,
  Terminal,
  FileCode,
  RotateCcw,
  Network,
  Globe,
  RefreshCw,
  Layers,
  ChevronRight,
  Sliders,
  CheckSquare,
} from 'lucide-react';
import {
  Ec2InstanceInventory,
  ModernizationOption,
  MigrationBlueprint,
  HumanVsAgentRoi,
  MigrationStrategyType,
} from '@/lib/ec2-modernizer/types';

interface FleetItem extends Ec2InstanceInventory {
  modernization: {
    amdOption: ModernizationOption;
    gravitonOption: ModernizationOption;
    recommended: MigrationStrategyType;
  };
}

interface ModernizerData {
  fleet: FleetItem[];
  summary: {
    totalInstances: number;
    intelCount: number;
    amdCount: number;
    gravitonCount: number;
    totalMonthlySpend: number;
    potentialAmdSavingsMonthly: number;
    potentialGravitonSavingsMonthly: number;
    gravitonSavingsPct: number;
  };
  roi: HumanVsAgentRoi;
}

export default function Ec2AutopilotPage() {
  const [data, setData] = useState<ModernizerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedInstance, setSelectedInstance] = useState<FleetItem | null>(null);
  const [selectedStrategy, setSelectedStrategy] = useState<MigrationStrategyType>('cross_arch_graviton');
  const [blueprint, setBlueprint] = useState<MigrationBlueprint | null>(null);
  const [generatingBlueprint, setGeneratingBlueprint] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [blueprintTab, setBlueprintTab] = useState<'steps' | 'terraform' | 'cloudinit' | 'rollback'>('steps');

  useEffect(() => {
    fetchFleetData();
  }, []);

  async function fetchFleetData() {
    setLoading(true);
    try {
      const res = await fetch('/api/ec2-modernizer');
      const json = await res.json();
      if (json.success) {
        setData(json);
        if (json.fleet && json.fleet.length > 0) {
          const first = json.fleet[0];
          setSelectedInstance(first);
          fetchBlueprint(first.instanceId, first.modernization.recommended);
        }
      }
    } catch (err) {
      console.error('Failed to fetch EC2 fleet:', err);
    } finally {
      setLoading(false);
    }
  }

  async function fetchBlueprint(instanceId: string, strategy: MigrationStrategyType) {
    setGeneratingBlueprint(true);
    try {
      const res = await fetch('/api/ec2-modernizer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instanceId, strategy }),
      });
      const json = await res.json();
      if (json.success) {
        setBlueprint(json.blueprint);
        setSelectedStrategy(strategy);
      }
    } catch (err) {
      console.error('Failed to generate blueprint:', err);
    } finally {
      setGeneratingBlueprint(false);
    }
  }

  function handleSelectInstance(inst: FleetItem) {
    setSelectedInstance(inst);
    fetchBlueprint(inst.instanceId, inst.modernization.recommended);
  }

  function handleSwitchStrategy(strat: MigrationStrategyType) {
    if (!selectedInstance) return;
    fetchBlueprint(selectedInstance.instanceId, strat);
  }

  function copyToClipboard(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  }

  if (loading || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <RefreshCw className="w-8 h-8 text-blue-400 animate-spin" />
        <p className="text-slate-400 text-sm">Scanning EC2 Fleet & Mapping Ingress Topology...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-24">
      {/* Page Header */}
      <PageHeader
        badge="Autonomous Compute Modernization"
        badgeIcon={<Server className="w-3.5 h-3.5 text-blue-400" />}
        badgeVariant="blue"
        title="EC2 Modernization & Graviton Migration Autopilot"
        description="Autonomous cloud decision engine that differentiates In-Place AMD (t3a) from Cross-Architecture Graviton (t4g/c7g). Automatically extracts running host state via SSM, re-binds Route 53 & ALB traffic, and guarantees zero-downtime execution with 99% less time and cost than human architects."
      />

      {/* Hero Stats & Fleet Architecture Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
            <span>Fleet Fleet Architecture</span>
            <Cpu className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">{data.summary.totalInstances}</span>
            <span className="text-xs text-slate-400">Instances</span>
          </div>
          <div className="mt-2 text-xs flex gap-2">
            <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono">
              {data.summary.intelCount} Intel
            </span>
            <span className="px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono">
              {data.summary.amdCount} AMD
            </span>
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
              {data.summary.gravitonCount} Graviton
            </span>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
            <span>Option A: In-Place AMD</span>
            <span className="text-blue-400 font-mono text-xs">t3 &rarr; t3a</span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-blue-400">${data.summary.potentialAmdSavingsMonthly}/mo</span>
            <span className="text-xs text-slate-400 font-medium">(10% cut)</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Same x86_64 arch &bull; In-place resize &bull; 2 min reboot
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
            <span>Option B: Graviton ARM64</span>
            <span className="text-emerald-400 font-mono text-xs">t3 &rarr; t4g</span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-400">${data.summary.potentialGravitonSavingsMonthly}/mo</span>
            <span className="text-xs text-emerald-400 font-semibold font-mono">(-{data.summary.gravitonSavingsPct}%)</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            ARM64 chip &bull; Zero-Downtime cutover &bull; +40% perf
          </div>
        </div>

        <div className="bg-gradient-to-br from-indigo-950/40 via-slate-900/60 to-purple-950/40 border border-indigo-800/40 rounded-xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between text-indigo-300 text-xs font-semibold uppercase tracking-wider">
            <span>Agent vs. Human ROI</span>
            <Sparkles className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">${data.roi.netSavingsYearOneUsd.toLocaleString()}</span>
            <span className="text-xs text-indigo-300">Year 1 Net</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            {data.roi.humanArchitectDays} days consultant labor &rarr; {data.roi.agentExecutionMinutes}m autopilot
          </div>
        </div>
      </div>

      {/* Human Architect vs. FinPilot Autonomous Agent Comparison Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900/90 to-blue-950/30 border border-slate-800 rounded-2xl p-6">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center space-x-2 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Zap className="w-3 h-3" />
              <span>Autonomous Cloud Architect Intelligence</span>
            </div>
            <h3 className="text-lg font-bold text-white">
              Why an Intelligent Agent Outperforms Human Architects on EC2 Modernization
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Human architects often take weeks reviewing architecture, make manual errors (like running invalid cross-architecture attribute commands), and charge thousands in consulting fees. FinPilot scans the live network ingress (Route 53 records, ALB target groups, Elastic IPs), audits installed packages via SSM, and generates zero-downtime canary switchover plans in seconds.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full lg:w-auto text-xs">
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 text-center">
              <span className="text-slate-400 block mb-1">Human Architect</span>
              <span className="text-rose-400 font-bold text-base block font-mono">{data.roi.humanArchitectDays} Days</span>
              <span className="text-slate-500 text-[11px]">${data.roi.humanLaborCostUsd.toLocaleString()} consulting</span>
            </div>
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 text-center">
              <span className="text-slate-400 block mb-1">FinPilot Agent</span>
              <span className="text-emerald-400 font-bold text-base block font-mono">{data.roi.agentExecutionMinutes} Mins</span>
              <span className="text-emerald-500 text-[11px]">$0 manual fee</span>
            </div>
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 text-center col-span-2 sm:col-span-1">
              <span className="text-slate-400 block mb-1">Downtime Risk</span>
              <span className="text-emerald-400 font-bold text-base block">Zero (Canary)</span>
              <span className="text-slate-500 text-[11px]">72h 1-click rollback</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Studio: Fleet Selector on Left, Interactive Migration Blueprint on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Active Fleet Inventory (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Server className="w-4 h-4 text-blue-400" />
              <span>Target EC2 Fleet ({data.fleet.length})</span>
            </h3>
            <span className="text-xs text-slate-400">Select instance to plan</span>
          </div>

          <div className="space-y-3">
            {data.fleet.map((inst) => {
              const isSelected = selectedInstance?.instanceId === inst.instanceId;
              const rec = inst.modernization.recommended;
              const recLabel = rec === 'in_place_amd' ? 'AMD (t3a)' : 'Graviton (t4g)';
              const savings = rec === 'in_place_amd'
                ? inst.modernization.amdOption.monthlySavingsUsd
                : inst.modernization.gravitonOption.monthlySavingsUsd;

              return (
                <div
                  key={inst.instanceId}
                  onClick={() => handleSelectInstance(inst)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-blue-950/30 border-blue-500/50 shadow-lg shadow-blue-950/40'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white text-sm">{inst.name}</span>
                        <span className="text-xs font-mono text-slate-500">{inst.instanceId}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs">
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                          {inst.instanceType}
                        </span>
                        <span className="text-slate-400">&bull;</span>
                        <span className="text-slate-400">{inst.vCpu} vCPU, {inst.memoryGib}GB</span>
                        <span className="text-slate-400">&bull;</span>
                        <span className="text-slate-300 font-medium">${inst.monthlyCostUsd}/mo</span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-emerald-400 text-xs font-bold font-mono block">
                        -${savings}/mo
                      </span>
                      <span className="text-[11px] text-slate-400">save</span>
                    </div>
                  </div>

                  {/* Ingress badge & Workload */}
                  <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 text-slate-400">
                      {inst.ingress.type === 'alb' && <Globe className="w-3.5 h-3.5 text-cyan-400" />}
                      {inst.ingress.type === 'route53' && <Network className="w-3.5 h-3.5 text-indigo-400" />}
                      {inst.ingress.type === 'elastic_ip' && <Zap className="w-3.5 h-3.5 text-amber-400" />}
                      {inst.ingress.type === 'internal_only' && <Layers className="w-3.5 h-3.5 text-slate-400" />}
                      <span className="truncate max-w-[200px]">{inst.ingress.summary}</span>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                        rec === 'in_place_amd'
                          ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                          : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      }`}
                    >
                      &rarr; {recLabel}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Interactive Migration Blueprint & Strategy Toggle (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {selectedInstance && (
            <>
              {/* Strategy Switcher */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Modernization Strategy for <span className="text-white font-mono">{selectedInstance.name}</span>
                  </div>
                  {generatingBlueprint && (
                    <RefreshCw className="w-3.5 h-3.5 text-blue-400 animate-spin" />
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Strategy A: In-Place AMD */}
                  <div
                    onClick={() => handleSwitchStrategy('in_place_amd')}
                    className={`p-3.5 rounded-lg border transition-all cursor-pointer ${
                      selectedStrategy === 'in_place_amd'
                        ? 'bg-blue-950/40 border-blue-500 text-white'
                        : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-blue-400">Option A: In-Place AMD</span>
                      <span className="text-xs font-mono font-bold text-emerald-400">
                        -${selectedInstance.modernization.amdOption.monthlySavingsUsd}/mo
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-300 font-mono">
                      {selectedInstance.instanceType} &rarr; {selectedInstance.modernization.amdOption.targetInstanceType}
                    </div>
                    <p className="mt-2 text-[11px] text-slate-400 leading-normal">
                      Same x86_64 arch. 1-click in-place modify-instance-attribute. Keeps IP, root volume, and binaries.
                    </p>
                  </div>

                  {/* Strategy B: Graviton ARM64 */}
                  <div
                    onClick={() => handleSwitchStrategy('cross_arch_graviton')}
                    className={`p-3.5 rounded-lg border transition-all cursor-pointer ${
                      selectedStrategy === 'cross_arch_graviton'
                        ? 'bg-emerald-950/40 border-emerald-500 text-white'
                        : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-emerald-400">Option B: Graviton ARM64</span>
                      <span className="text-xs font-mono font-bold text-emerald-400">
                        -${selectedInstance.modernization.gravitonOption.monthlySavingsUsd}/mo
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-300 font-mono">
                      {selectedInstance.instanceType} &rarr; {selectedInstance.modernization.gravitonOption.targetInstanceType}
                    </div>
                    <p className="mt-2 text-[11px] text-slate-400 leading-normal">
                      ARM64 architecture. Spins up new instance, replicates packages via SSM, and cuts over Route 53 / ALB.
                    </p>
                  </div>
                </div>
              </div>

              {/* Blueprint Display */}
              {blueprint && (
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-5">
                  {/* Blueprint Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">Autonomous Execution Blueprint</span>
                        <span className="px-2 py-0.5 rounded-full text-xs font-mono bg-blue-500/10 text-blue-400 border border-blue-500/20">
                          {blueprint.strategy === 'in_place_amd' ? 'In-Place x86' : 'Cross-Arch Graviton'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Ingress Type: <span className="text-slate-300 font-semibold uppercase">{blueprint.ingressType}</span> &bull; Estimated Monthly Savings: <span className="text-emerald-400 font-mono font-bold">${blueprint.monthlySavingsUsd}/mo</span>
                      </p>
                    </div>

                    {/* Navigation Tabs */}
                    <div className="flex items-center bg-slate-950 rounded-lg p-1 border border-slate-800 text-xs">
                      <button
                        onClick={() => setBlueprintTab('steps')}
                        className={`px-3 py-1 rounded font-medium transition-colors ${
                          blueprintTab === 'steps' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Execution Plan
                      </button>
                      <button
                        onClick={() => setBlueprintTab('terraform')}
                        className={`px-3 py-1 rounded font-medium transition-colors ${
                          blueprintTab === 'terraform' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Terraform
                      </button>
                      {blueprint.cloudInitScript && (
                        <button
                          onClick={() => setBlueprintTab('cloudinit')}
                          className={`px-3 py-1 rounded font-medium transition-colors ${
                            blueprintTab === 'cloudinit' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Cloud-Init
                        </button>
                      )}
                      <button
                        onClick={() => setBlueprintTab('rollback')}
                        className={`px-3 py-1 rounded font-medium transition-colors ${
                          blueprintTab === 'rollback' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Rollback
                      </button>
                    </div>
                  </div>

                  {/* Tab 1: Execution Steps */}
                  {blueprintTab === 'steps' && (
                    <div className="space-y-4">
                      {blueprint.steps.map((step, idx) => (
                        <div key={idx} className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-4 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-blue-400 uppercase tracking-wider">
                              {step.phase}
                            </span>
                            <span className="text-xs text-slate-500 font-mono">Step {idx + 1} of {blueprint.steps.length}</span>
                          </div>
                          <h4 className="text-sm font-semibold text-white">{step.title}</h4>
                          <p className="text-xs text-slate-400 leading-relaxed">{step.description}</p>

                          {step.command && (
                            <div className="relative mt-2">
                              <pre className="p-3 bg-slate-900 border border-slate-800 rounded-md text-xs font-mono text-slate-200 overflow-x-auto">
                                {step.command}
                              </pre>
                              <button
                                onClick={() => copyToClipboard(step.command!, `cmd-${idx}`)}
                                className="absolute top-2 right-2 p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                                title="Copy Command"
                              >
                                {copiedKey === `cmd-${idx}` ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          )}

                          {step.verification && (
                            <div className="mt-1 flex items-center gap-1.5 text-xs text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                              <span>{step.verification}</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Tab 2: Terraform */}
                  {blueprintTab === 'terraform' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Infrastructure-as-Code for {blueprint.targetType}</span>
                        <button
                          onClick={() => copyToClipboard(blueprint.terraformCode, 'tf')}
                          className="inline-flex items-center space-x-1 text-blue-400 hover:text-blue-300 font-medium"
                        >
                          {copiedKey === 'tf' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedKey === 'tf' ? 'Copied' : 'Copy Terraform'}</span>
                        </button>
                      </div>
                      <pre className="p-4 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-emerald-400 overflow-x-auto">
                        {blueprint.terraformCode}
                      </pre>
                    </div>
                  )}

                  {/* Tab 3: Cloud-Init */}
                  {blueprintTab === 'cloudinit' && blueprint.cloudInitScript && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Automated ARM64 Host User-Data & Package Replicator</span>
                        <button
                          onClick={() => copyToClipboard(blueprint.cloudInitScript!, 'ci')}
                          className="inline-flex items-center space-x-1 text-blue-400 hover:text-blue-300 font-medium"
                        >
                          {copiedKey === 'ci' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedKey === 'ci' ? 'Copied' : 'Copy Script'}</span>
                        </button>
                      </div>
                      <pre className="p-4 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-cyan-400 overflow-x-auto">
                        {blueprint.cloudInitScript}
                      </pre>
                    </div>
                  )}

                  {/* Tab 4: Rollback */}
                  {blueprintTab === 'rollback' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>1-Click Emergency Rollback Script (72-Hour Safety Window)</span>
                        <button
                          onClick={() => copyToClipboard(blueprint.rollbackScript, 'rb')}
                          className="inline-flex items-center space-x-1 text-rose-400 hover:text-rose-300 font-medium"
                        >
                          {copiedKey === 'rb' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedKey === 'rb' ? 'Copied' : 'Copy Rollback'}</span>
                        </button>
                      </div>
                      <pre className="p-4 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-rose-400 overflow-x-auto">
                        {blueprint.rollbackScript}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
