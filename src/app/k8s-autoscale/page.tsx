'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Boxes,
  Cpu,
  Zap,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Check,
  Server,
  Sliders,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Clock,
  Layers,
  FileCode,
  Flame,
  ArrowUpRight,
  HelpCircle,
} from 'lucide-react';
import {
  ClusterAutoscaleReport,
  WorkloadProfile,
  AutoscaleSimulationParams,
  AutoscaleSimulationResult,
  generateHpaYaml,
  generateVpaYaml,
  generateHelmValues,
  generateKarpenterCrds,
} from '@/lib/kubernetes/autoscale-engine';
import SubNavTabs from '@/components/SubNavTabs';

const K8S_SUB_TABS = [
  { label: 'Pod Unit Economics', href: '/kubernetes', icon: Boxes },
  { label: 'Autoscale Simulator', href: '/k8s-autoscale', icon: Zap },
  { label: 'Fleet Headroom & Karpenter', href: '/k8s-headroom', icon: Server, badge: 'Karpenter', badgeColor: 'blue' as const },
];

export default function K8sAutoscalePage() {
  const [report, setReport] = useState<ClusterAutoscaleReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [simParams, setSimParams] = useState<AutoscaleSimulationParams>({
    trafficMultiplier: 1.0,
    spotPercentage: 70,
    enableOffPeakScaleDown: true,
    targetCpuUtilization: 75,
  });
  const [simulation, setSimulation] = useState<AutoscaleSimulationResult | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [selectedWorkload, setSelectedWorkload] = useState<WorkloadProfile | null>(null);
  const [activeCodeTab, setActiveCodeTab] = useState<'hpa' | 'vpa' | 'helm' | 'karpenter'>('hpa');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadReport() {
      try {
        const res = await fetch('/api/kubernetes/autoscale');
        const data = await res.json();
        if (data.success && data.report) {
          setReport(data.report);
          setSimulation(data.report.defaultSimulation);
          setSelectedWorkload(data.report.workloads[0]);
        }
      } catch (err) {
        console.error('Failed to load autoscale report:', err);
      } finally {
        setLoading(false);
      }
    }
    loadReport();
  }, []);

  const handleSimulate = async (newParams: Partial<AutoscaleSimulationParams>) => {
    const updated = { ...simParams, ...newParams };
    setSimParams(updated);
    setSimulating(true);

    try {
      const res = await fetch('/api/kubernetes/autoscale', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      const data = await res.json();
      if (data.success && data.simulation) {
        setSimulation(data.simulation);
      }
    } catch (err) {
      console.error('Simulation error:', err);
    } finally {
      setSimulating(false);
    }
  };

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-3 text-slate-400">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
        <p className="text-sm font-medium">Ingesting pod telemetry & calculating HPA/VPA right-sizing...</p>
      </div>
    );
  }

  if (!report || !simulation) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4 text-center">
        <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-white">Autoscale Telemetry Unavailable</h2>
        <p className="text-sm text-slate-400 mt-2">Could not compute cluster right-sizing report.</p>
      </div>
    );
  }

  const getCodeSnippet = () => {
    if (activeCodeTab === 'karpenter') return generateKarpenterCrds();
    if (!selectedWorkload) return '';
    if (activeCodeTab === 'hpa') return generateHpaYaml(selectedWorkload, simParams.targetCpuUtilization);
    if (activeCodeTab === 'vpa') return generateVpaYaml(selectedWorkload);
    if (activeCodeTab === 'helm') return generateHelmValues(selectedWorkload);
    return '';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Kubernetes Sub-Navigation Hub */}
      <SubNavTabs tabs={K8S_SUB_TABS} />

      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 via-blue-950/20 to-slate-900 p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                <Boxes className="w-3.5 h-3.5" />
                <span>EKS Right-Sizing Sentinel</span>
              </span>
              <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <ShieldCheck className="w-3 h-3" />
                <span>100% Read-Only Safety</span>
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Kubernetes Autoscaling & Node Right-Sizing Simulator
            </h1>
            <p className="text-sm text-slate-400 max-w-2xl">
              Eliminate pod CPU/RAM bloat, prevent OOMKilled outages, and simulate dynamic traffic surges with automated HPA v2, VPA, and Karpenter Spot consolidation.
            </p>
          </div>

          <div className="flex items-center space-x-3 shrink-0">
            <Link
              href="/kubernetes"
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all"
            >
              <Server className="w-4 h-4 text-slate-400" />
              <span>Kubernetes FinOps Map</span>
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Metric Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Container Spend</span>
            <Server className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-white tracking-tight">
            ${report.totalMonthlySpendUsd.toLocaleString()}<span className="text-xs text-slate-500 font-normal">/mo</span>
          </p>
          <p className="text-[11px] text-slate-400">Across {report.workloads.length} microservices + node fleet</p>
        </div>

        <div className="bg-slate-900/60 border border-amber-900/30 rounded-xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-amber-400">
            <span>Overprovisioned Pod Waste</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-amber-300 tracking-tight">
            ${report.totalPodWasteUsd.toLocaleString()}<span className="text-xs text-amber-500/70 font-normal">/mo</span>
          </p>
          <p className="text-[11px] text-slate-400">Avg CPU eff: {report.averageCpuEfficiencyPercent}% • Mem: {report.averageMemoryEfficiencyPercent}%</p>
        </div>

        <div className="bg-slate-900/60 border border-emerald-900/30 rounded-xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-emerald-400">
            <span>Net Achievable Savings</span>
            <TrendingDown className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-emerald-400 tracking-tight">
            ${report.totalAchievableSavingsUsd.toLocaleString()}<span className="text-xs text-emerald-500/70 font-normal">/mo</span>
          </p>
          <p className="text-[11px] text-emerald-300/80">${report.annualizedSavingsUsd.toLocaleString()}/yr annualized return</p>
        </div>

        <div className="bg-slate-900/60 border border-cyan-900/30 rounded-xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-cyan-400">
            <span>Karpenter Consolidation</span>
            <Zap className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-2xl font-bold text-cyan-300 tracking-tight">
            {report.binPacking.consolidationReductionPercent}% Cut
          </p>
          <p className="text-[11px] text-slate-400">From {report.binPacking.currentFleet.nodeCount} nodes down to {report.binPacking.recommendedFleet.nodeCount} Spot nodes</p>
        </div>
      </div>

      {/* Simulator Control Cockpit */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/15 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Dynamic Traffic & Autoscaling Simulator</h2>
              <p className="text-xs text-slate-400">Test how your EKS cluster cost responds to traffic surges and aggressive right-sizing</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-[11px] font-mono text-slate-400">
              {simulating ? 'Recalculating...' : 'Live Model Active'}
            </span>
          </div>
        </div>

        {/* Sliders Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Traffic Multiplier */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-medium">Traffic Load Surge</span>
              <span className="text-blue-400 font-bold font-mono">{simParams.trafficMultiplier}x</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="5.0"
              step="0.25"
              value={simParams.trafficMultiplier}
              onChange={(e) => handleSimulate({ trafficMultiplier: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>0.5x (Night)</span>
              <span>1.0x (Normal)</span>
              <span>5.0x (Spike)</span>
            </div>
          </div>

          {/* Spot Node Mix */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-medium">Spot Instance Mix</span>
              <span className="text-cyan-400 font-bold font-mono">{simParams.spotPercentage}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={simParams.spotPercentage}
              onChange={(e) => handleSimulate({ spotPercentage: parseInt(e.target.value) })}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>0% (On-Demand)</span>
              <span>70% (Balanced)</span>
              <span>100% (Pure Spot)</span>
            </div>
          </div>

          {/* Target CPU Utilization */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-medium">HPA Target CPU</span>
              <span className="text-indigo-400 font-bold font-mono">{simParams.targetCpuUtilization}%</span>
            </div>
            <input
              type="range"
              min="50"
              max="90"
              step="5"
              value={simParams.targetCpuUtilization}
              onChange={(e) => handleSimulate({ targetCpuUtilization: parseInt(e.target.value) })}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>50% (Conservative)</span>
              <span>75% (Recommended)</span>
              <span>90% (Aggressive)</span>
            </div>
          </div>

          {/* Off-Peak Downscaling Toggle */}
          <div className="space-y-2 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-medium">Off-Peak Scale-Down</span>
              <span className={`text-[11px] font-bold ${simParams.enableOffPeakScaleDown ? 'text-emerald-400' : 'text-slate-500'}`}>
                {simParams.enableOffPeakScaleDown ? 'Enabled (-32%)' : 'Disabled'}
              </span>
            </div>
            <button
              onClick={() => handleSimulate({ enableOffPeakScaleDown: !simParams.enableOffPeakScaleDown })}
              className={`w-full py-2 px-3 rounded-lg text-xs font-semibold border transition-all flex items-center justify-center space-x-2 ${
                simParams.enableOffPeakScaleDown
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
                  : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{simParams.enableOffPeakScaleDown ? 'Active (Nights & Weekends)' : 'Inactive (24/7 Full Capacity)'}</span>
            </button>
            <p className="text-[10px] text-slate-500">Auto-scales non-prod and batch replicas to 1 during off-hours.</p>
          </div>
        </div>

        {/* Simulation Output Banner */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1">
            <span className="text-[11px] text-slate-400">Simulated Node Fleet</span>
            <p className="text-lg font-bold text-white font-mono">
              {simulation.simulatedNodeCount} Nodes <span className="text-xs text-slate-500 font-normal">({simulation.simulatedVcpusRequired} vCPUs)</span>
            </p>
            <span className="text-[10px] text-slate-500">Down from 10 on-demand nodes</span>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] text-slate-400">Simulated Monthly Spend</span>
            <p className="text-lg font-bold text-white font-mono">
              ${simulation.simulatedMonthlySpendUsd.toLocaleString()}
            </p>
            <span className="text-[10px] text-slate-500">Baseline was ${simulation.baselineMonthlySpendUsd.toLocaleString()}/mo</span>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] text-emerald-400 font-medium">Net Monthly FinOps Savings</span>
            <p className="text-lg font-bold text-emerald-400 font-mono">
              ${simulation.monthlyNetSavingsUsd.toLocaleString()}/mo <span className="text-xs">(-{simulation.savingsPercentage}%)</span>
            </p>
            <span className="text-[10px] text-emerald-500/70">Spot: ${simulation.spotShareUsd} • On-Demand: ${simulation.onDemandShareUsd}</span>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] text-indigo-400 font-medium">12-Month Projected Value</span>
            <p className="text-lg font-bold text-indigo-300 font-mono">
              ${simulation.annualizedSavingsUsd.toLocaleString()}
            </p>
            <span className="text-[10px] text-indigo-400/70">Net ROI without application code changes</span>
          </div>
        </div>
      </div>

      {/* Karpenter Fleet Comparison Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900/90 to-slate-950 border border-slate-800 rounded-2xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 mb-1">
              <Zap className="w-3 h-3" />
              <span>Karpenter NodePool Consolidation</span>
            </div>
            <h3 className="text-lg font-bold text-white">Current Static ASG vs Right-Sized Karpenter Fleet</h3>
            <p className="text-xs text-slate-400">Karpenter observes pending pods and bins workloads onto right-sized Spot Graviton instances in seconds.</p>
          </div>
          <button
            onClick={() => setActiveCodeTab('karpenter')}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-600/30 transition-all shrink-0"
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>Inspect Karpenter CRD</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Current Static Fleet */}
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Current Node Group (Static ASG)</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300">100% On-Demand</span>
            </div>
            <div className="text-sm font-semibold text-white">
              {report.binPacking.currentFleet.nodeCount}x {report.binPacking.currentFleet.nodeFamily}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono">
              <div className="bg-slate-900 p-2 rounded border border-slate-800">
                <span className="text-slate-500 block text-[10px]">vCPUs</span>
                <span className="text-slate-200">{report.binPacking.currentFleet.totalVcpus}</span>
              </div>
              <div className="bg-slate-900 p-2 rounded border border-slate-800">
                <span className="text-slate-500 block text-[10px]">RAM</span>
                <span className="text-slate-200">{report.binPacking.currentFleet.totalMemoryGb} GB</span>
              </div>
              <div className="bg-slate-900 p-2 rounded border border-slate-800">
                <span className="text-slate-500 block text-[10px]">Monthly</span>
                <span className="text-rose-400 font-bold">${report.binPacking.currentFleet.monthlyCostUsd}</span>
              </div>
            </div>
          </div>

          {/* Recommended Karpenter Fleet */}
          <div className="bg-cyan-950/20 border border-cyan-800/40 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">Right-Sized Karpenter Spot Fleet</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300">Graviton3 + Spot</span>
            </div>
            <div className="text-sm font-semibold text-white">
              {report.binPacking.recommendedFleet.nodeCount}x {report.binPacking.recommendedFleet.nodeFamily}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono">
              <div className="bg-slate-900/80 p-2 rounded border border-cyan-900/30">
                <span className="text-slate-500 block text-[10px]">vCPUs</span>
                <span className="text-cyan-300">{report.binPacking.recommendedFleet.totalVcpus}</span>
              </div>
              <div className="bg-slate-900/80 p-2 rounded border border-cyan-900/30">
                <span className="text-slate-500 block text-[10px]">RAM</span>
                <span className="text-cyan-300">{report.binPacking.recommendedFleet.totalMemoryGb} GB</span>
              </div>
              <div className="bg-slate-900/80 p-2 rounded border border-cyan-900/30">
                <span className="text-slate-500 block text-[10px]">Monthly</span>
                <span className="text-emerald-400 font-bold">${report.binPacking.recommendedFleet.monthlyCostUsd}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Workloads Table & Right-Sizing Cockpit */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white">Workload Resource Allocation & Bloat Audit</h3>
            <p className="text-xs text-slate-400">P95 telemetry compared against container requests to diagnose overprovisioning and OOM hazards.</p>
          </div>
          <span className="text-xs font-mono text-slate-400 bg-slate-900 px-3 py-1 rounded-lg border border-slate-800">
            {report.workloads.length} Deployments Tracked
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/60">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-800">
              <tr>
                <th className="px-4 py-3.5">Deployment / Namespace</th>
                <th className="px-4 py-3.5">Replicas</th>
                <th className="px-4 py-3.5">CPU (Req vs P95)</th>
                <th className="px-4 py-3.5">Memory (Req vs P95)</th>
                <th className="px-4 py-3.5">Bloat Status</th>
                <th className="px-4 py-3.5">Monthly Spend</th>
                <th className="px-4 py-3.5">Actionable Savings</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {report.workloads.map((w) => {
                const isSelected = selectedWorkload?.id === w.id;
                return (
                  <tr
                    key={w.id}
                    onClick={() => setSelectedWorkload(w)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-600/10' : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-white">{w.deploymentName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{w.namespace}</div>
                    </td>
                    <td className="px-4 py-3.5 font-mono">
                      <span className="text-slate-200">{w.currentReplicas}</span>
                      <span className="text-slate-500 mx-1">→</span>
                      <span className="text-blue-400 font-bold">{w.recommendedReplicasMin}-{w.recommendedReplicasMax}</span>
                    </td>
                    <td className="px-4 py-3.5 font-mono">
                      <div className="text-slate-300">{w.cpuRequestCores} cores req</div>
                      <div className="text-[11px] text-slate-500">P95: {w.cpuP95UsageCores} cores ({w.cpuBloatPercent}% bloat)</div>
                    </td>
                    <td className="px-4 py-3.5 font-mono">
                      <div className="text-slate-300">{w.memoryRequestMb} MB req</div>
                      <div className="text-[11px] text-slate-500">P95: {w.memoryP95UsageMb} MB ({w.memoryBloatPercent}% bloat)</div>
                    </td>
                    <td className="px-4 py-3.5">
                      {w.status === 'severely_overprovisioned' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                          Severely Bloated
                        </span>
                      )}
                      {w.status === 'moderate_bloat' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                          Moderate Bloat
                        </span>
                      )}
                      {w.status === 'underprovisioned_oom_risk' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-red-600/20 text-red-300 border border-red-500/30 animate-pulse">
                          OOMKilled Hazard
                        </span>
                      )}
                      {w.status === 'optimal' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          Optimal
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-300">
                      ${w.monthlyCostUsd}
                    </td>
                    <td className="px-4 py-3.5 font-mono font-bold text-emerald-400">
                      +${w.monthlySavingsUsd}/mo
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedWorkload(w);
                        }}
                        className="inline-flex items-center space-x-1 px-2.5 py-1 rounded text-[11px] font-medium bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 border border-blue-500/20 transition-all"
                      >
                        <FileCode className="w-3 h-3" />
                        <span>Manifests</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manifest & Helm Generation Console */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="bg-slate-950 px-6 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600/20 flex items-center justify-center text-blue-400 border border-blue-500/30">
              <FileCode className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">
                Production Manifest & Values Generator
                {selectedWorkload && activeCodeTab !== 'karpenter' && (
                  <span className="text-blue-400 font-mono ml-2">({selectedWorkload.deploymentName})</span>
                )}
              </h4>
              <p className="text-[11px] text-slate-400">Deploy zero-downtime right-sizing with battle-tested Kubernetes specs</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {/* Tabs */}
            <div className="flex rounded-lg bg-slate-900 p-1 border border-slate-800 text-xs">
              <button
                onClick={() => setActiveCodeTab('hpa')}
                className={`px-3 py-1 rounded-md font-medium transition-all ${
                  activeCodeTab === 'hpa' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                HPA v2
              </button>
              <button
                onClick={() => setActiveCodeTab('vpa')}
                className={`px-3 py-1 rounded-md font-medium transition-all ${
                  activeCodeTab === 'vpa' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                VPA v1
              </button>
              <button
                onClick={() => setActiveCodeTab('helm')}
                className={`px-3 py-1 rounded-md font-medium transition-all ${
                  activeCodeTab === 'helm' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Helm Values
              </button>
              <button
                onClick={() => setActiveCodeTab('karpenter')}
                className={`px-3 py-1 rounded-md font-medium transition-all ${
                  activeCodeTab === 'karpenter' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Karpenter CRD
              </button>
            </div>

            {/* Copy Button */}
            <button
              onClick={() => handleCopy(getCodeSnippet())}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <div className="p-6 bg-slate-950/80">
          <pre className="text-xs font-mono text-slate-300 overflow-x-auto p-4 rounded-xl bg-slate-950 border border-slate-800/80 leading-relaxed max-h-96">
            <code>{getCodeSnippet()}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
