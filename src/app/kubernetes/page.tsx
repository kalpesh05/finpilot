'use client';

import React, { useState, useEffect } from 'react';
import {
  Boxes,
  Cpu,
  Layers,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Check,
  Zap,
  Server,
  Terminal,
  ArrowUpRight,
  ShieldCheck,
  RefreshCw,
  Loader2
} from 'lucide-react';
import { KubernetesClusterSummary, KubernetesWorkloadAllocation } from '@/lib/aws/kubernetes-engine';

export default function KubernetesPage() {
  const [cluster, setCluster] = useState<KubernetesClusterSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedWorkload, setSelectedWorkload] = useState<KubernetesWorkloadAllocation | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch('/api/kubernetes');
        const data = await res.json();
        if (data.cluster) {
          setCluster(data.cluster);
          setSelectedWorkload(data.cluster.topWorkloads[0]);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center text-slate-500 space-x-2 text-xs">
        <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
        <span>Ingesting Kubernetes cluster topology & pod metrics...</span>
      </div>
    );
  }

  if (!cluster) {
    return (
      <div className="max-w-5xl mx-auto p-8 text-center text-slate-400 text-xs">
        No active Kubernetes clusters detected in this account.
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-32">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-950/40 via-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Boxes className="w-3.5 h-3.5" />
              <span>Kubernetes & Container Cost Allocation</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              EKS Pod-Level FinOps Engine
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-2xl">
              Break down monolithic EC2 node bills into granular per-namespace and per-pod unit economics. 
              Identify overprovisioned resource requests and reclaim idle cluster capacity.
            </p>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 text-right space-y-0.5 shrink-0 font-mono text-xs">
            <div className="text-slate-400">Cluster: <span className="text-white font-bold">{cluster.clusterName}</span></div>
            <div className="text-slate-400">EKS Version: <span className="text-blue-400">{cluster.kubernetesVersion}</span></div>
            <div className="text-slate-400">Nodes: <span className="text-emerald-400">{cluster.nodeCount} instances</span></div>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-1">
          <span className="text-xs font-semibold text-slate-400">Total Monthly Cluster Spend</span>
          <div className="text-2xl font-black text-white font-mono">
            ${cluster.totalMonthlySpendUsd.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-500">EC2 Node Group compute</span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-1">
          <span className="text-xs font-semibold text-slate-400">Allocated to Pods</span>
          <div className="text-2xl font-black text-emerald-400 font-mono">
            ${cluster.allocatedSpendUsd.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-500">Active container workloads</span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-1">
          <span className="text-xs font-semibold text-slate-400">Idle Headroom Waste</span>
          <div className="text-2xl font-black text-rose-400 font-mono">
            ${cluster.idleWasteUsd.toLocaleString()}
          </div>
          <span className="text-[11px] text-rose-400/80">Unallocated node capacity (28%)</span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-1">
          <span className="text-xs font-semibold text-slate-400">Overall Cluster Efficiency</span>
          <div className="text-2xl font-black text-blue-400 font-mono">
            {cluster.overallClusterEfficiencyPercent}%
          </div>
          <span className="text-[11px] text-slate-500">Actual vs Requested resources</span>
        </div>
      </div>

      {/* Namespace Cost Allocation */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-white">Cost Attribution by Kubernetes Namespace</h2>
          <p className="text-xs text-slate-400">
            Monthly spend distributed across production, staging, monitoring, and system namespaces
          </p>
        </div>

        {/* Distribution Progress Bar */}
        <div className="h-4 w-full bg-slate-950 rounded-full overflow-hidden flex">
          {cluster.namespaces.map((ns, idx) => {
            const colors = ['bg-blue-500', 'bg-emerald-500', 'bg-purple-500', 'bg-amber-500', 'bg-slate-600'];
            return (
              <div
                key={ns.name}
                style={{ width: `${ns.spendPercentage}%` }}
                title={`${ns.name}: $${ns.monthlyCostUsd}/mo (${ns.spendPercentage}%)`}
                className={`${colors[idx % colors.length]} transition-all`}
              />
            );
          })}
        </div>

        {/* Namespace Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 pt-2">
          {cluster.namespaces.map((ns, idx) => {
            const dotColors = ['bg-blue-400', 'bg-emerald-400', 'bg-purple-400', 'bg-amber-400', 'bg-slate-400'];
            return (
              <div
                key={ns.name}
                className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-1.5"
              >
                <div className="flex items-center space-x-1.5">
                  <span className={`w-2 h-2 rounded-full ${dotColors[idx % dotColors.length]}`} />
                  <span className="font-mono text-xs font-bold text-white truncate">{ns.name}</span>
                </div>
                <div className="font-mono text-sm font-bold text-slate-200">
                  ${ns.monthlyCostUsd.toLocaleString()}
                  <span className="text-[11px] text-slate-500 ml-1 font-normal">/mo</span>
                </div>
                <div className="text-[10px] text-slate-400 space-y-0.5">
                  <div>Pods: <span className="text-slate-300 font-semibold">{ns.podCount}</span></div>
                  <div>Efficiency: <span className="text-emerald-400 font-semibold">{ns.efficiencyScorePercent}%</span></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Top Workloads & Rightsizing Analyzer */}
      <div className="space-y-4">
        <div>
          <h2 className="text-sm font-bold text-white">Workload Rightsizing & Pod Unit Economics</h2>
          <p className="text-xs text-slate-400">
            Identify microservices requesting excessive CPU and RAM limits compared to actual peak consumption
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Workload Table */}
          <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Deployment</th>
                  <th className="py-3 px-4">Namespace</th>
                  <th className="py-3 px-4">Monthly Cost</th>
                  <th className="py-3 px-4">CPU Efficiency</th>
                  <th className="py-3 px-4 text-right">Potential Savings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {cluster.topWorkloads.map((w) => (
                  <tr
                    key={w.deploymentName}
                    onClick={() => setSelectedWorkload(w)}
                    className={`cursor-pointer transition-colors ${
                      selectedWorkload?.deploymentName === w.deploymentName
                        ? 'bg-blue-600/10'
                        : 'hover:bg-slate-800/30'
                    }`}
                  >
                    <td className="py-3 px-4 font-mono font-medium text-white">
                      {w.deploymentName}
                      <span className="text-[10px] text-slate-500 ml-1">({w.replicaCount} pods)</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400">{w.namespace}</td>
                    <td className="py-3 px-4 font-mono text-slate-200">${w.monthlyCostUsd}/mo</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-2">
                        <span className={`font-mono text-xs font-bold ${
                          w.cpuEfficiencyPercent < 40 ? 'text-rose-400' : 'text-emerald-400'
                        }`}>
                          {w.cpuEfficiencyPercent}%
                        </span>
                        {w.status === 'overprovisioned' && (
                          <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 font-semibold">
                            Waste
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-400">
                      {w.monthlySavingsUsd > 0 ? `+$${w.monthlySavingsUsd}/mo` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Rightsizing Patch Drawer */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3">
            {selectedWorkload ? (
              <>
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div>
                    <h3 className="text-xs font-bold text-white font-mono">{selectedWorkload.deploymentName}</h3>
                    <span className="text-[10px] text-slate-400">Kubernetes Resource Patch</span>
                  </div>
                  <button
                    onClick={() => handleCopy(selectedWorkload.yamlPatch)}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors flex items-center space-x-1 text-[11px]"
                  >
                    {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copied ? 'Copied' : 'Copy Patch'}</span>
                  </button>
                </div>

                <div className="text-xs text-slate-300 space-y-1">
                  <div>Current Requests: <code className="font-mono text-rose-300">{selectedWorkload.currentRequests.cpu} CPU / {selectedWorkload.currentRequests.memory} RAM</code></div>
                  <div>Recommended: <code className="font-mono text-emerald-300">{selectedWorkload.recommendedRequests.cpu} CPU / {selectedWorkload.recommendedRequests.memory} RAM</code></div>
                </div>

                <pre className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-[11px] font-mono text-emerald-300 overflow-x-auto leading-relaxed">
                  <code>{selectedWorkload.yamlPatch}</code>
                </pre>
              </>
            ) : (
              <div className="text-center text-slate-500 text-xs py-8">
                Select a workload from the table to view its recommended resource patch
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Karpenter NodePool Optimization */}
      <div className="bg-gradient-to-r from-emerald-950/20 via-slate-900 to-slate-950 border border-emerald-800/40 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
              <Zap className="w-4 h-4" />
              <span>Next-Gen Autoscaling: Karpenter JIT Graviton Spot</span>
            </div>
            <h3 className="text-base font-bold text-white">
              Migrate Static Node Groups to Karpenter Autoscaling
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
              {cluster.karpenterOptimization.description}
            </p>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-center shrink-0 space-y-0.5">
            <span className="text-[11px] font-semibold text-slate-400">Estimated Savings</span>
            <div className="text-xl font-black text-emerald-400 font-mono">
              +${cluster.karpenterOptimization.estimatedMonthlySavingsUsd}/mo
            </div>
            <span className="text-[10px] text-slate-500">~35% cluster reduction</span>
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-slate-800/80">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold flex items-center space-x-1">
              <Terminal className="w-3.5 h-3.5 text-blue-400" />
              <span>karpenter-nodepool.yaml (Ready to apply via kubectl)</span>
            </span>
            <button
              onClick={() => handleCopy(cluster.karpenterOptimization.karpenterNodePoolYaml)}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors flex items-center space-x-1 text-[11px]"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Copied' : 'Copy Manifest'}</span>
            </button>
          </div>

          <pre className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs font-mono text-cyan-300 overflow-x-auto leading-relaxed">
            <code>{cluster.karpenterOptimization.karpenterNodePoolYaml}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
