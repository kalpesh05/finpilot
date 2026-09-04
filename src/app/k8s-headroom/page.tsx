'use client';

import React, { useState, useEffect } from 'react';
import {
  Boxes,
  ShieldCheck,
  Percent,
  DollarSign,
  TrendingDown,
  Cpu,
  Server,
  Layers,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Copy,
  Check,
  Terminal,
  FileCode,
  ArrowRight,
  Sparkles,
  Info,
  ShieldAlert,
} from 'lucide-react';
import {
  ClusterHeadroomSummary,
  NodePoolHeadroom,
} from '@/lib/k8s-headroom/types';
import SubNavTabs from '@/components/SubNavTabs';

const K8S_SUB_TABS = [
  { label: 'Pod Unit Economics', href: '/kubernetes', icon: Boxes },
  { label: 'Autoscale Simulator', href: '/k8s-autoscale', icon: Boxes },
  { label: 'Fleet Headroom & Karpenter', href: '/k8s-headroom', icon: Server, badge: 'Karpenter', badgeColor: 'blue' as const },
];

export default function K8sHeadroomPage() {
  const [data, setData] = useState<ClusterHeadroomSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'pools' | 'consolidation' | 'karpenter'>('pools');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch('/api/k8s-headroom');
      const json = await res.json();
      if (json.success) {
        setData(json);
      }
    } catch (err) {
      console.error('Failed to load K8s headroom data:', err);
    } finally {
      setLoading(false);
    }
  }

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
              <Boxes className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
                Container Fleet Rightsizing & K8s Headroom Optimizer
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Strict Read-Only AWS Guarantee
                </span>
              </h1>
              <p className="text-slate-400 text-sm mt-0.5">
                Simulates bin-packing efficiency across worker node pools, eliminates stranded CPU/RAM slack, and generates automated Karpenter v1 consolidation playbooks.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('karpenter')}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold transition shadow-lg shadow-cyan-600/20"
          >
            <Sparkles className="w-4 h-4" />
            Karpenter v1 CRD
          </button>
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700/60 hover:bg-slate-800 text-slate-200 text-sm font-medium transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Kubernetes Sub-Navigation Hub */}
      <SubNavTabs tabs={K8S_SUB_TABS} />

      {/* Top Headroom Cockpit */}
      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Bin-Packing Efficiency */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 relative overflow-hidden backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <span>Bin-Packing Efficiency</span>
              <Percent className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span
                className={`text-3xl font-extrabold ${
                  data.overallBinPackingEfficiencyPercent >= 80
                    ? 'text-emerald-400'
                    : data.overallBinPackingEfficiencyPercent >= 60
                    ? 'text-blue-400'
                    : 'text-amber-400'
                }`}
              >
                {data.overallBinPackingEfficiencyPercent}%
              </span>
              <span className="text-xs text-slate-400">weighted cores</span>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-1.5 mt-3 overflow-hidden">
              <div
                className={`h-1.5 rounded-full ${
                  data.overallBinPackingEfficiencyPercent >= 80
                    ? 'bg-emerald-500'
                    : data.overallBinPackingEfficiencyPercent >= 60
                    ? 'bg-blue-500'
                    : 'bg-amber-500'
                }`}
                style={{ width: `${data.overallBinPackingEfficiencyPercent}%` }}
              />
            </div>
            <div className="text-xs text-slate-400 mt-2">
              Target: 85% &bull; Safe buffer: {data.safeBufferPercent}%
            </div>
          </div>

          {/* Wasted Slack Headroom */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 relative overflow-hidden backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <span>Wasted Slack Headroom</span>
              <DollarSign className="w-4 h-4 text-rose-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-rose-400">
                ${data.totalWastedHeadroomUsd.toFixed(2)}
              </span>
              <span className="text-xs text-slate-400">/mo</span>
            </div>
            <div className="text-xs text-slate-400 mt-2">
              {Math.round((data.totalWastedHeadroomUsd / (data.totalMonthlyComputeUsd || 1)) * 100)}% of total ${data.totalMonthlyComputeUsd.toFixed(2)} compute spent on empty slack
            </div>
          </div>

          {/* Recoverable Savings */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 relative overflow-hidden backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <span>Consolidation Savings</span>
              <TrendingDown className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-emerald-400">
                ${data.consolidation.monthlySavingsUsd.toFixed(0)}
              </span>
              <span className="text-xs text-slate-400">/mo</span>
            </div>
            <div className="text-xs text-emerald-400 font-medium mt-2">
              ${data.consolidation.annualSavingsUsd.toLocaleString()} / year via Karpenter
            </div>
          </div>

          {/* Drainable Nodes */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 relative overflow-hidden backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <span>Drainable Excess Nodes</span>
              <Server className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white">
                {data.excessDrainableNodes}
              </span>
              <span className="text-xs text-slate-400">of {data.totalNodes} nodes</span>
            </div>
            <div className="text-xs text-slate-400 mt-2">
              Rightsizes cluster from {data.totalNodes} to {data.consolidation.targetNodeCount} nodes
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('pools')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
            activeTab === 'pools'
              ? 'bg-slate-800 text-white border border-slate-700'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Layers className="w-4 h-4" />
          Worker Node Pools & Headroom Slack
        </button>
        <button
          onClick={() => setActiveTab('consolidation')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
            activeTab === 'consolidation'
              ? 'bg-slate-800 text-white border border-slate-700'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <TrendingDown className="w-4 h-4" />
          Bin-Packing & Progressive Drain Sequence
        </button>
        <button
          onClick={() => setActiveTab('karpenter')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
            activeTab === 'karpenter'
              ? 'bg-slate-800 text-white border border-slate-700'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <FileCode className="w-4 h-4" />
          Karpenter v1 CRD & Autoscaler Flags
        </button>
      </div>

      {/* Tab 1: Node Pools Headroom */}
      {activeTab === 'pools' && data && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {data.nodePools.map((pool) => (
              <div
                key={pool.poolName}
                className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-sm space-y-5"
              >
                {/* Title & Badge */}
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-white text-base">{pool.poolName}</h3>
                    <div className="text-xs text-slate-400 font-mono mt-0.5">
                      {pool.nodeCount}x {pool.instanceType} ({pool.arch})
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      pool.binPackingEfficiencyScorePercent >= 80
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : pool.binPackingEfficiencyScorePercent >= 50
                        ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                        : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                    }`}
                  >
                    {pool.binPackingEfficiencyScorePercent}% Packed
                  </span>
                </div>

                {/* Costs */}
                <div className="grid grid-cols-2 gap-3 p-3 bg-slate-950 border border-slate-800/80 rounded-lg text-xs">
                  <div>
                    <span className="text-slate-500">Monthly Cost</span>
                    <div className="text-base font-bold text-white font-mono mt-0.5">
                      ${pool.monthlyCostUsd.toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500">Wasted Slack</span>
                    <div className="text-base font-bold text-rose-400 font-mono mt-0.5">
                      ${pool.wastedSlackSpendUsd.toFixed(2)}
                    </div>
                  </div>
                </div>

                {/* CPU Allocation Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Cpu className="w-3.5 h-3.5 text-cyan-400" /> CPU Allocation ({pool.totalCpuCores} vCPUs)
                    </span>
                    <span className="font-mono text-slate-300">
                      {pool.cpuUtilizationPercent}% requested &bull; {pool.allocatableCpuSlackPercent}% slack
                    </span>
                  </div>
                  <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden flex border border-slate-800">
                    <div
                      className="bg-cyan-500 h-2.5"
                      style={{ width: `${pool.cpuUtilizationPercent}%` }}
                      title="Allocated Pod Requests"
                    />
                    <div
                      className="bg-slate-700 h-2.5"
                      style={{ width: `${Math.min(15, pool.allocatableCpuSlackPercent)}%` }}
                      title="15% Safe Buffer"
                    />
                    <div
                      className="bg-rose-500/60 h-2.5"
                      style={{ width: `${Math.max(0, pool.allocatableCpuSlackPercent - 15)}%` }}
                      title="Wasted Slack Headroom"
                    />
                  </div>
                </div>

                {/* Memory Allocation Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Server className="w-3.5 h-3.5 text-indigo-400" /> Memory Allocation ({pool.totalMemoryGib} GiB)
                    </span>
                    <span className="font-mono text-slate-300">
                      {pool.memoryUtilizationPercent}% requested &bull; {pool.allocatableMemorySlackPercent}% slack
                    </span>
                  </div>
                  <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden flex border border-slate-800">
                    <div
                      className="bg-indigo-500 h-2.5"
                      style={{ width: `${pool.memoryUtilizationPercent}%` }}
                      title="Allocated Pod Requests"
                    />
                    <div
                      className="bg-slate-700 h-2.5"
                      style={{ width: `${Math.min(15, pool.allocatableMemorySlackPercent)}%` }}
                      title="15% Safe Buffer"
                    />
                    <div
                      className="bg-rose-500/60 h-2.5"
                      style={{ width: `${Math.max(0, pool.allocatableMemorySlackPercent - 15)}%` }}
                      title="Wasted Slack Headroom"
                    />
                  </div>
                </div>

                {/* P95 Telemetry */}
                <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-800/80 flex justify-between">
                  <span>Actual P95 Load:</span>
                  <span className="font-mono text-slate-400">
                    {pool.actualP95CpuCores} cores &bull; {pool.actualP95MemoryGib} GiB
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Bin-Packing & Progressive Drain Sequence */}
      {activeTab === 'consolidation' && data && (
        <div className="space-y-6">
          {/* Comparison Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-sm space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Current Fragmented State
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-white">
                  {data.consolidation.currentNodeCount} Nodes
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  (${data.consolidation.currentMonthlyCostUsd.toFixed(2)}/mo)
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Fragmented across 8x m5.2xlarge + 4x r6i.xlarge + 6x c6g.xlarge. Significant stranded CPU capacity in memory pools.
              </p>
            </div>

            <div className="bg-slate-900/60 border border-cyan-500/40 rounded-xl p-6 backdrop-blur-sm space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Rightsized Karpenter Consolidated State
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-cyan-300">
                  {data.consolidation.targetNodeCount} Nodes
                </span>
                <span className="text-xs text-emerald-400 font-mono">
                  (${data.consolidation.newMonthlyCostUsd.toFixed(2)}/mo)
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Consolidates into high-density Graviton c7g.2xlarge + m7g.2xlarge with Spot fallback. Saves ${data.consolidation.monthlySavingsUsd.toFixed(2)}/mo.
              </p>
            </div>
          </div>

          {/* Progressive Node Drain Table */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden backdrop-blur-sm">
            <div className="p-4 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Safe Progressive Node Drain Sequence (PDB Verified)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Drain worker nodes in sequence with zero downtime. PodDisruptionBudgets guarantee replica availability.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-300">
                <thead className="bg-slate-950 text-slate-400 uppercase text-xs font-semibold tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Step</th>
                    <th className="px-4 py-3">Target Worker Node</th>
                    <th className="px-4 py-3">Source Node Pool</th>
                    <th className="px-4 py-3">Pods to Evacuate</th>
                    <th className="px-4 py-3">Monthly Savings</th>
                    <th className="px-4 py-3 text-right">PDB Safety Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {data.consolidation.drainOrderSequence.map((step) => (
                    <tr key={step.stepNumber} className="hover:bg-slate-800/40 transition">
                      <td className="px-4 py-3.5 font-bold text-cyan-400 font-mono">
                        #{step.stepNumber}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-white text-xs">
                        {step.targetNode}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-300 font-mono">
                        {step.nodePool}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-200">
                        {step.podsToEvacuate} pods
                      </td>
                      <td className="px-4 py-3.5 font-mono text-emerald-400 font-semibold">
                        +${step.monthlySavingsDelta.toFixed(2)}/mo
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {step.safetyStatus === 'safe' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            <CheckCircle2 className="w-3 h-3" /> Safe to Drain
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            <AlertTriangle className="w-3 h-3" /> Check PDB
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Karpenter v1 CRD & Autoscaler Flags */}
      {activeTab === 'karpenter' && data && (
        <div className="space-y-6">
          {/* Karpenter v1 YAML */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <FileCode className="w-5 h-5 text-cyan-400" />
                  Karpenter v1 NodePool &amp; EC2NodeClass Manifest
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Production-ready Karpenter v1 CRD using <code className="text-cyan-300 font-mono">consolidationPolicy: WhenUnderutilized</code> for automated live bin-packing.
                </p>
              </div>
              <button
                onClick={() => copyToClipboard(data.karpenterNodePoolYaml, 'karpenter-yaml')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition"
              >
                {copiedId === 'karpenter-yaml' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy YAML
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-cyan-300 overflow-x-auto">
              {data.karpenterNodePoolYaml}
            </pre>
          </div>

          {/* Cluster Autoscaler Flags */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-cyan-400" />
                  Optimized Kubernetes Cluster Autoscaler Arguments
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Tune Cluster Autoscaler downscaling to avoid stranded empty nodes.
                </p>
              </div>
              <button
                onClick={() => copyToClipboard(data.clusterAutoscalerFlags, 'autoscaler-flags')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition"
              >
                {copiedId === 'autoscaler-flags' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy Flags
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-slate-300 overflow-x-auto">
              {data.clusterAutoscalerFlags}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
