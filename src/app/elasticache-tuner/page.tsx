'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/PageHeader';
import {
  Server,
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
  HardDrive,
  Database,
  ArrowRight,
} from 'lucide-react';
import {
  ElastiCacheCluster,
  ElastiCacheOptimization,
  ElastiCacheFleetSummary,
} from '@/lib/elasticache/types';

interface ClusterItem extends ElastiCacheCluster {
  optimization: ElastiCacheOptimization;
}

export default function ElastiCacheTunerPage() {
  const [clusters, setClusters] = useState<ClusterItem[]>([]);
  const [summary, setSummary] = useState<ElastiCacheFleetSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCluster, setSelectedCluster] = useState<ClusterItem | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activePlaybookTab, setActivePlaybookTab] = useState<'cli' | 'terraform'>('cli');

  useEffect(() => {
    fetchClusters();
  }, []);

  async function fetchClusters() {
    setLoading(true);
    try {
      const res = await fetch('/api/elasticache-tuner');
      const json = await res.json();
      if (json.success) {
        setClusters(json.clusters);
        setSummary(json.summary);
        if (json.clusters.length > 0) {
          setSelectedCluster(json.clusters[0]);
        }
      }
    } catch (err) {
      console.error('Failed to fetch ElastiCache clusters:', err);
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
        <p className="text-slate-400 text-sm">Scanning ElastiCache Clusters & Memory Watermarks...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-24">
      {/* Page Header */}
      <PageHeader
        badge="In-Memory Cache Optimization"
        badgeIcon={<Server className="w-3.5 h-3.5 text-emerald-400" />}
        badgeVariant="emerald"
        title="Amazon ElastiCache Performance & Cost Tuner"
        description="Autonomous optimization engine for Redis & Memcached clusters. Detects underutilized memory, upgrades nodes to Graviton3 (cache.r7g), models NVMe SSD Data Tiering (saving up to 60%), and de-provisions non-prod Multi-AZ standby replicas."
      />

      {/* Hero Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
            <span>Cache Clusters</span>
            <Server className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">{summary.totalClusters}</span>
            <span className="text-xs text-slate-400">({summary.totalNodes} Nodes)</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            {summary.clusterDistribution.redis} Redis &bull; {summary.clusterDistribution.memcached} Memcached
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
            <span>Monthly Spend</span>
            <Database className="w-4 h-4 text-blue-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">${summary.totalMonthlySpendUsd}</span>
            <span className="text-xs text-slate-400">/mo</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Current in-memory fleet baseline
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
            <span>Graviton Adoption</span>
            <Cpu className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-400">{summary.gravitonAdoptionPercent}%</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Target: 100% on Graviton3 (cache.r7g)
          </div>
        </div>

        <div className="bg-gradient-to-br from-emerald-950/40 via-slate-900/60 to-teal-950/40 border border-emerald-800/40 rounded-xl p-5">
          <div className="flex items-center justify-between text-emerald-300 text-xs font-semibold uppercase tracking-wider">
            <span>Identified Savings</span>
            <Sparkles className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-400">${summary.potentialMonthlySavingsUsd}/mo</span>
            <span className="text-xs text-slate-300">
              (-{Math.round((summary.potentialMonthlySavingsUsd / summary.totalMonthlySpendUsd) * 100)}%)
            </span>
          </div>
          <div className="mt-2 text-xs text-emerald-300/80 font-mono">
            ${summary.potentialAnnualSavingsUsd.toLocaleString()}/year net impact
          </div>
        </div>
      </div>

      {/* Main Studio: Clusters on Left, Tuning Recommendations on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Cluster Fleet (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Server className="w-4 h-4 text-emerald-400" />
            <span>Active Cache Fleet ({clusters.length})</span>
          </h3>

          <div className="space-y-3">
            {clusters.map((c) => {
              const isSelected = selectedCluster?.clusterId === c.clusterId;
              const hasRecs = c.optimization.recommendations.length > 0;

              return (
                <div
                  key={c.clusterId}
                  onClick={() => setSelectedCluster(c)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-950/30 border-emerald-500/50 shadow-lg shadow-emerald-950/30'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white text-sm">{c.name}</span>
                        <span className="text-xs font-mono text-slate-500">{c.clusterId}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs">
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                          {c.nodeType}
                        </span>
                        <span className="text-slate-400">&bull;</span>
                        <span className="text-slate-400">{c.numNodes} nodes ({c.totalMemoryGib}GB)</span>
                        <span className="text-slate-400">&bull;</span>
                        <span className="text-slate-300 font-medium">${c.monthlyCostUsd}/mo</span>
                      </div>
                    </div>

                    {hasRecs && (
                      <div className="text-right">
                        <span className="text-emerald-400 text-xs font-bold font-mono block">
                          -${c.optimization.totalPotentialMonthlySavingsUsd}/mo
                        </span>
                        <span className="text-[11px] text-slate-400">save</span>
                      </div>
                    )}
                  </div>

                  {/* Utilization Progress Bars */}
                  <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-2 text-xs">
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                        <span>Peak Memory: {c.peakMemoryPercent}%</span>
                        <span>{Math.round((c.peakMemoryPercent / 100) * c.totalMemoryGib)}GB / {c.totalMemoryGib}GB</span>
                      </div>
                      <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            c.peakMemoryPercent > 80
                              ? 'bg-amber-400'
                              : c.peakMemoryPercent < 30
                              ? 'bg-blue-400'
                              : 'bg-emerald-400'
                          }`}
                          style={{ width: `${c.peakMemoryPercent}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                      <span className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${c.isGraviton ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                        <span>{c.isGraviton ? 'Graviton3' : 'x86 Legacy'}</span>
                      </span>

                      {c.multiAzEnabled && (
                        <span className="px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[10px]">
                          Multi-AZ Replica
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Recommendations & Playbooks (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {selectedCluster && (
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <h4 className="text-sm font-bold text-white">
                    Tuning Playbooks for <span className="font-mono text-emerald-400">{selectedCluster.name}</span>
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">
                    Cluster ID: <span className="font-mono text-slate-300">{selectedCluster.clusterId}</span> &bull; Total Memory: <span className="text-slate-300">{selectedCluster.totalMemoryGib} GB</span>
                  </p>
                </div>

                <div className="flex items-center bg-slate-950 rounded-lg p-1 border border-slate-800 text-xs">
                  <button
                    onClick={() => setActivePlaybookTab('cli')}
                    className={`px-3 py-1 rounded font-medium transition-colors ${
                      activePlaybookTab === 'cli' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    AWS CLI
                  </button>
                  <button
                    onClick={() => setActivePlaybookTab('terraform')}
                    className={`px-3 py-1 rounded font-medium transition-colors ${
                      activePlaybookTab === 'terraform' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Terraform
                  </button>
                </div>
              </div>

              {selectedCluster.optimization.recommendations.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                  <p className="font-semibold text-white">Cluster is Fully Optimized!</p>
                  <p className="text-slate-500">Already utilizing Graviton3 with optimal memory sizing.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {selectedCluster.optimization.recommendations.map((rec, idx) => (
                    <div key={idx} className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white">{rec.title}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            Save ${rec.monthlySavingsUsd}/mo (-{rec.savingsPercent}%)
                          </span>
                        </div>
                        <span className="text-[11px] font-medium text-slate-400">
                          {rec.risk}
                        </span>
                      </div>

                      <p className="text-xs text-slate-400 leading-relaxed">{rec.description}</p>

                      <div className="relative mt-2">
                        <pre className="p-3 bg-slate-900 border border-slate-800 rounded-md text-xs font-mono text-emerald-400 overflow-x-auto">
                          {activePlaybookTab === 'cli' ? rec.cliPlaybook : rec.terraformPlaybook}
                        </pre>
                        <button
                          onClick={() => copyToClipboard(activePlaybookTab === 'cli' ? rec.cliPlaybook : rec.terraformPlaybook, `rec-${idx}`)}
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
    </div>
  );
}
