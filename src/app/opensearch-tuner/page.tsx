'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/PageHeader';
import {
  Search,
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
  Sliders,
  FileCode,
} from 'lucide-react';
import {
  OpenSearchDomain,
  OpenSearchOptimization,
  OpenSearchFleetSummary,
} from '@/lib/opensearch/types';
import EmptyState from '@/components/EmptyState';

interface DomainItem extends OpenSearchDomain {
  optimization: OpenSearchOptimization;
}

export default function OpenSearchTunerPage() {
  const [domains, setDomains] = useState<DomainItem[]>([]);
  const [summary, setSummary] = useState<OpenSearchFleetSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDomain, setSelectedDomain] = useState<DomainItem | null>(null);
  const [awsAccount, setAwsAccount] = useState<{ id?: string; name?: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'cli' | 'terraform' | 'ism'>('cli');

  useEffect(() => {
    fetchDomains();
  }, []);

  async function fetchDomains() {
    setLoading(true);
    try {
      const res = await fetch('/api/opensearch-tuner');
      const json = await res.json();
      if (json.success) {
        setDomains(json.domains);
        setSummary(json.summary);
        if (json.awsAccountId) {
          setAwsAccount({ id: json.awsAccountId, name: json.awsAccountName });
        }
        if (json.domains.length > 0) {
          setSelectedDomain(json.domains[0]);
        }
      }
    } catch (err) {
      console.error('Failed to fetch OpenSearch domains:', err);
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
        <RefreshCw className="w-8 h-8 text-amber-400 animate-spin" />
        <p className="text-slate-400 text-sm">Auditing OpenSearch Clusters & Index Lifecycles...</p>
      </div>
    );
  }

  if (domains.length === 0) {
    return (
      <div className="space-y-8 pb-24">
        <PageHeader
          badge="Search & Analytics FinOps"
          badgeIcon={<Search className="w-3.5 h-3.5 text-amber-400" />}
          badgeVariant="amber"
          title="Amazon OpenSearch Performance & Cost Tuner"
          description="Autonomous storage tiering and search cluster optimizer. Identifies expensive historical log data stored on hot SSDs, automates Index State Management (ISM) rollover to UltraWarm and Cold Storage, and upgrades nodes to Graviton3 (r7g.search)."
        />

        <EmptyState
          icon={Search}
          iconColor="text-amber-400"
          iconBg="bg-amber-500/10 border-amber-500/20"
          title="No OpenSearch Domains Detected"
          description="No active Amazon OpenSearch or Elasticsearch Service domains were found in your connected AWS account and region. Zero OpenSearch infrastructure costs are being incurred."
          primaryAction={{
            label: 'Check AWS Connections',
            href: '/connect',
          }}
          secondaryAction={{
            label: 'Refresh Domains',
            onClick: () => fetchDomains(),
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-24">
      {/* Page Header */}
      <PageHeader
        badge="Search & Analytics FinOps"
        badgeIcon={<Search className="w-3.5 h-3.5 text-amber-400" />}
        badgeVariant="amber"
        title="Amazon OpenSearch Performance & Cost Tuner"
        description="Autonomous storage tiering and search cluster optimizer. Identifies expensive historical log data stored on hot SSDs, automates Index State Management (ISM) rollover to UltraWarm and Cold Storage (slashing storage fees by up to 90%), and upgrades nodes to Graviton3 (r7g.search)."
      />

      {awsAccount?.id && (
        <div className="flex items-center gap-2 -mt-4">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            AWS Account: {awsAccount.name || 'Active Account'} ({awsAccount.id})
          </span>
        </div>
      )}

      {/* Hero Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
            <span>Search Domains</span>
            <Search className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">{summary.totalDomains}</span>
            <span className="text-xs text-slate-400">({summary.totalNodes} Nodes)</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            {summary.totalStorageTb} TB Managed Storage
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
            <span>Monthly Spend</span>
            <Database className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">${summary.totalMonthlySpendUsd}</span>
            <span className="text-xs text-slate-400">/mo</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            OpenSearch compute & hot EBS storage
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
            <span>UltraWarm Adoption</span>
            <Layers className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-cyan-400">{summary.ultraWarmAdoptionPercent}%</span>
            <span className="text-xs text-slate-400">&bull; {summary.gravitonAdoptionPercent}% Graviton</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Target: 100% UltraWarm on older indices
          </div>
        </div>

        <div className="bg-gradient-to-br from-amber-950/40 via-slate-900/60 to-orange-950/40 border border-amber-800/40 rounded-xl p-5">
          <div className="flex items-center justify-between text-amber-300 text-xs font-semibold uppercase tracking-wider">
            <span>Identified Savings</span>
            <Sparkles className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-400">${summary.potentialMonthlySavingsUsd}/mo</span>
            <span className="text-xs text-slate-300">
              (-{Math.round((summary.potentialMonthlySavingsUsd / summary.totalMonthlySpendUsd) * 100)}%)
            </span>
          </div>
          <div className="mt-2 text-xs text-amber-300/80 font-mono">
            ${summary.potentialAnnualSavingsUsd.toLocaleString()}/year net impact
          </div>
        </div>
      </div>

      {/* Main Studio: Domains on Left, Recommendations on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Domain List (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Search className="w-4 h-4 text-amber-400" />
            <span>OpenSearch Domains ({domains.length})</span>
          </h3>

          <div className="space-y-3">
            {domains.map((d) => {
              const isSelected = selectedDomain?.domainId === d.domainId;
              const hasRecs = d.optimization.recommendations.length > 0;
              const hotTb = Math.round((d.storage.hotStorageGb / 1024) * 10) / 10;

              return (
                <div
                  key={d.domainId}
                  onClick={() => setSelectedDomain(d)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-amber-950/30 border-amber-500/50 shadow-lg shadow-amber-950/30'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white text-sm">{d.domainName}</span>
                        <span className="text-xs font-mono text-slate-500">{d.engineVersion}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs">
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                          {d.topology.dataNodeCount}x {d.topology.dataNodeType}
                        </span>
                        <span className="text-slate-400">&bull;</span>
                        <span className="text-slate-300 font-medium">${d.monthlyCostUsd}/mo</span>
                      </div>
                      {d.domainArn && (
                        <div className="text-[10px] font-mono text-slate-400 truncate max-w-[260px] mt-1">
                          {d.domainArn}
                        </div>
                      )}
                    </div>

                    {hasRecs && (
                      <div className="text-right">
                        <span className="text-emerald-400 text-xs font-bold font-mono block">
                          -${d.optimization.totalPotentialMonthlySavingsUsd}/mo
                        </span>
                        <span className="text-[11px] text-slate-400">save</span>
                      </div>
                    )}
                  </div>

                  {/* Storage breakdown bar */}
                  <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-2 text-xs">
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                        <span>Storage: {hotTb} TB (Hot SSD)</span>
                        <span>{d.hasIsmPolicy ? 'ISM Active' : 'No ISM Policy'}</span>
                      </div>
                      <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden flex">
                        <div
                          className="h-full bg-amber-500"
                          style={{ width: '100%' }}
                          title="Hot Storage (Expensive SSD)"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                      <span className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${d.topology.isDataGraviton ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                        <span>{d.topology.isDataGraviton ? 'Graviton3' : 'x86 Intel'}</span>
                      </span>

                      {d.topology.masterNodeCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">
                          {d.topology.masterNodeCount} Dedicated Masters
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Recommendations & ISM Playbooks (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {selectedDomain && (
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <h4 className="text-sm font-bold text-white">
                    Optimization Playbooks for <span className="font-mono text-amber-400">{selectedDomain.domainName}</span>
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">
                    Hot Storage: <span className="text-slate-300 font-mono">{Math.round(selectedDomain.storage.hotStorageGb / 1024)} TB</span> &bull; Data Nodes: <span className="text-slate-300 font-mono">{selectedDomain.topology.dataNodeCount}x {selectedDomain.topology.dataNodeType}</span>
                  </p>
                </div>

                <div className="flex items-center bg-slate-950 rounded-lg p-1 border border-slate-800 text-xs">
                  <button
                    onClick={() => setActiveTab('cli')}
                    className={`px-3 py-1 rounded font-medium transition-colors ${
                      activeTab === 'cli' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    AWS CLI
                  </button>
                  <button
                    onClick={() => setActiveTab('terraform')}
                    className={`px-3 py-1 rounded font-medium transition-colors ${
                      activeTab === 'terraform' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Terraform
                  </button>
                  <button
                    onClick={() => setActiveTab('ism')}
                    className={`px-3 py-1 rounded font-medium transition-colors ${
                      activeTab === 'ism' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    ISM Policy JSON
                  </button>
                </div>
              </div>

              {selectedDomain.optimization.recommendations.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                  <p className="font-semibold text-white">Cluster is Fully Optimized!</p>
                  <p className="text-slate-500">UltraWarm active with Graviton3 compute.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {selectedDomain.optimization.recommendations.map((rec, idx) => (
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
                        <pre className="p-3 bg-slate-900 border border-slate-800 rounded-md text-xs font-mono text-amber-400 overflow-x-auto">
                          {activeTab === 'cli'
                            ? rec.cliPlaybook
                            : activeTab === 'terraform'
                            ? rec.terraformPlaybook
                            : rec.ismJsonPolicy || rec.cliPlaybook}
                        </pre>
                        <button
                          onClick={() => {
                            const code =
                              activeTab === 'cli'
                                ? rec.cliPlaybook
                                : activeTab === 'terraform'
                                ? rec.terraformPlaybook
                                : rec.ismJsonPolicy || rec.cliPlaybook;
                            copyToClipboard(code, `rec-${idx}`);
                          }}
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
