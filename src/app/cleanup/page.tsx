'use client';

import React, { useState, useEffect } from 'react';
import {
  Trash2,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Check,
  RefreshCw,
  HardDrive,
  Globe,
  Camera,
  Layers,
  Shield,
  FileText,
  DollarSign,
  TrendingDown,
  Terminal,
  Code,
  Zap,
  Clock,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  CheckSquare,
  Square,
  Download,
  AlertCircle,
} from 'lucide-react';
import {
  CleanupExecutionResult,
  CleanupScanSummary,
  CloudWasteItem,
  WasteCategory,
} from '@/lib/cleanup/types';
import { EvidenceProofBadge } from '@/components/EvidenceProofBadge';

export default function CloudWasteCleanupPage() {
  const [data, setData] = useState<CleanupScanSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<WasteCategory | 'all'>('all');
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'inventory' | 'policies' | 'playbooks'>('inventory');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simResult, setSimResult] = useState<CleanupExecutionResult | null>(null);
  const [modalScript, setModalScript] = useState<string | null>(null);
  const [selectedItemForRollback, setSelectedItemForRollback] = useState<CloudWasteItem | null>(null);
  const [isMultiRegion, setIsMultiRegion] = useState(false);

  useEffect(() => {
    loadScanData(false);
  }, []);

  async function loadScanData(multiRegion: boolean = isMultiRegion) {
    setLoading(true);
    try {
      const res = await fetch(`/api/cleanup${multiRegion ? '?multiRegion=true' : ''}`);
      const json = await res.json();
      if (json.success) {
        setData(json);
        // Select all items by default for convenience
        setSelectedItems(json.items.map((i: CloudWasteItem) => i.id));
      }
    } catch (err) {
      console.error('Failed to load cloud waste scan:', err);
    } finally {
      setLoading(false);
    }
  }

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const toggleItemSelection = (id: string) => {
    if (selectedItems.includes(id)) {
      setSelectedItems(selectedItems.filter((i) => i !== id));
    } else {
      setSelectedItems([...selectedItems, id]);
    }
  };

  const toggleSelectAll = () => {
    if (!data) return;
    if (selectedItems.length === data.items.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(data.items.map((i) => i.id));
    }
  };

  const handleSimulateCleanup = async () => {
    setIsSimulating(true);
    try {
      const res = await fetch('/api/cleanup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemIds: selectedItems }),
      });
      const json = await res.json();
      if (json.success) {
        setSimResult(json);
      }
    } catch (err) {
      console.error('Failed to execute safe dry-run simulation:', err);
    } finally {
      setIsSimulating(false);
    }
  };

  const filteredItems = data?.items.filter((item) => {
    if (selectedCategory === 'all') return true;
    return item.resourceType === selectedCategory;
  }) || [];

  const selectedWasteTotal = data?.items
    .filter((i) => selectedItems.includes(i.id))
    .reduce((sum, i) => sum + i.monthlyWasteCostUsd, 0) || 0;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8 space-y-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
                Cloud Waste Garbage Collector & Safe-Cleaner
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Strict Read-Only AWS Guarantee
                </span>
                {(data as any)?.isLiveAws && (
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400">
                    Live AWS: {(data as any)?.accountName || (data as any)?.awsAccountId}
                  </span>
                )}
              </h1>
              <p className="text-slate-400 text-sm mt-0.5">
                Automated scanner for zombie EBS volumes, idle Elastic IPs, orphaned snapshots, and stale load balancers.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => {
              const next = !isMultiRegion;
              setIsMultiRegion(next);
              loadScanData(next);
            }}
            disabled={loading}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all disabled:opacity-50 ${
              isMultiRegion
                ? 'bg-purple-500/20 border-purple-500/40 text-purple-300 shadow-lg shadow-purple-950/40'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Globe className={`w-3.5 h-3.5 ${isMultiRegion ? 'text-purple-400 animate-pulse' : 'text-slate-400'}`} />
            {isMultiRegion ? 'Multi-Region Active (10 Regions)' : 'Scan All Regions (Zombie Assets)'}
          </button>

          <button
            onClick={() => loadScanData(isMultiRegion)}
            disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-rose-400' : ''}`} />
            Re-Scan
          </button>
        </div>
      </div>

      {/* Simulation Result Success Banner */}
      {simResult && (
        <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 animate-in fade-in slide-in-from-top-2 duration-200 space-y-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 flex-shrink-0" />
              <div>
                <h3 className="text-base font-bold text-white">Safe Dry-Run Simulation Successful!</h3>
                <p className="text-xs text-emerald-300/90">{simResult.safetyGuarantee}</p>
              </div>
            </div>
            <button
              onClick={() => setSimResult(null)}
              className="text-xs text-emerald-400/70 hover:text-emerald-300 underline"
            >
              Dismiss
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
            <div className="p-3 rounded-xl bg-slate-950/60 border border-emerald-500/20">
              <span className="text-slate-400 block">Simulated Monthly Savings</span>
              <span className="text-lg font-bold text-emerald-400">+${simResult.monthlySavingsUsd.toFixed(2)}/mo</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-emerald-500/20">
              <span className="text-slate-400 block">Annual Recoverable Run-Rate</span>
              <span className="text-lg font-bold text-emerald-400">+${simResult.annualSavingsUsd.toFixed(2)}/yr</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-emerald-500/20">
              <span className="text-slate-400 block">Audit Log Reference</span>
              <span className="text-xs font-mono text-slate-300">{simResult.auditLogId}</span>
            </div>
          </div>

          <div className="pt-1 flex items-center justify-between">
            <span className="text-xs text-slate-400">
              Generated automated backup snapshot script for {simResult.itemsTargeted} resources.
            </span>
            <button
              onClick={() => setModalScript(simResult.batchScript)}
              className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-semibold border border-emerald-500/30 transition-all inline-flex items-center gap-1.5"
            >
              <Terminal className="w-3.5 h-3.5" />
              View Batch Playbook Script
            </button>
          </div>
        </div>
      )}

      {/* Sample Preview Banner when not connected to live AWS */}
      {!loading && !(data as any)?.isLiveAws && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <strong className="uppercase tracking-wider">Sample Preview Data:</strong>{' '}
            No live AWS account is connected. Waste items and savings below are illustrative demo examples.
          </div>
          <a
            href="/connect"
            className="shrink-0 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 font-semibold text-amber-100 text-center"
          >
            Connect Live AWS &rarr;
          </a>
        </div>
      )}

      {/* Top Stat KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Monthly Waste */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Monthly Burn Rate</span>
            <DollarSign className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2 min-w-0">
            <span className="text-2xl xl:text-3xl font-bold text-rose-400 tabular-nums truncate">
              {loading && !data ? '—' : `$${(data?.totalMonthlyWasteUsd ?? 0).toFixed(2)}`}
            </span>
            <span className="text-xs text-slate-400 shrink-0">/month</span>
          </div>
          <p className="mt-2 text-xs text-rose-300/80 flex items-center gap-1.5">
            <TrendingDown className="w-3.5 h-3.5 text-rose-400" />
            Recoverable without any production downtime
          </p>
        </div>

        {/* Annual Run-Rate Waste */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Annual Waste Projection</span>
            <DollarSign className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2 min-w-0">
            <span className="text-2xl xl:text-3xl font-bold text-amber-400 tabular-nums truncate">
              {loading && !data ? '—' : `$${(data?.totalAnnualWasteUsd ?? 0).toFixed(2)}`}
            </span>
            <span className="text-xs text-slate-400 shrink-0">/year</span>
          </div>
          <p className="mt-2 text-xs text-slate-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            Cumulates across orphaned AWS infrastructure
          </p>
        </div>

        {/* Total Zombie Resources */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Zombie Items Detected</span>
            <Trash2 className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl xl:text-3xl font-bold text-white tabular-nums">
              {loading && !data ? '—' : (data?.totalWasteItems ?? 0)}
            </span>
            <span className="text-xs text-slate-400">across 6 categories</span>
          </div>
          <p className="mt-2 text-xs text-slate-400 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            {loading && !data
              ? 'Scanning AWS resources...'
              : `${data?.items.filter((i) => i.riskLevel === 'safe').length ?? 0} rated "Safe" for immediate purge`}
          </p>
        </div>

        {/* Selected Savings */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Selected Target Savings</span>
            <Zap className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-emerald-400">${selectedWasteTotal.toFixed(2)}</span>
            <span className="text-xs text-slate-400">({selectedItems.length} selected)</span>
          </div>
          <p className="mt-2 text-xs text-emerald-300/80 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            Ready for safe dry-run simulation
          </p>
        </div>
      </div>

      {/* Main Tab Navigation & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('inventory')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              activeTab === 'inventory'
                ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Trash2 className="w-4 h-4" />
            Waste Inventory ({loading && !data ? '—' : (data?.items.length ?? 0)})
          </button>

          <button
            onClick={() => setActiveTab('policies')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              activeTab === 'policies'
                ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Clock className="w-4 h-4" />
            Retention Policies ({data?.policies.length ?? 3})
          </button>

          <button
            onClick={() => setActiveTab('playbooks')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              activeTab === 'playbooks'
                ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Code className="w-4 h-4" />
            Rollback Playbooks
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleSimulateCleanup}
            disabled={isSimulating || selectedItems.length === 0}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white text-xs font-semibold shadow-lg shadow-rose-900/30 transition-all disabled:opacity-50"
          >
            <Zap className={`w-4 h-4 ${isSimulating ? 'animate-spin' : ''}`} />
            Simulate Safe Dry-Run ({selectedItems.length})
          </button>

          <button
            onClick={() => {
              if (!data) return;
              const targetItems = data.items.filter((i) => selectedItems.includes(i.id));
              import('@/lib/cleanup/executor').then((mod) => {
                setModalScript(mod.generateBatchCleanupScript(targetItems));
              });
            }}
            disabled={selectedItems.length === 0}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-all disabled:opacity-50"
          >
            <Terminal className="w-4 h-4 text-amber-400" />
            Export Shell Script
          </button>
        </div>
      </div>

      {/* TAB 1: WASTE INVENTORY */}
      {activeTab === 'inventory' && (
        <div className="space-y-6">
          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all', label: 'All Categories', count: data?.totalWasteItems },
                { id: 'ebs_volume', label: 'Unattached EBS', count: data?.wasteCountByType.ebs_volume },
                { id: 'elastic_ip', label: 'Idle Elastic IPs', count: data?.wasteCountByType.elastic_ip },
                { id: 'ebs_snapshot', label: 'Orphaned Snapshots', count: data?.wasteCountByType.ebs_snapshot },
                { id: 'load_balancer', label: 'Zombie ALBs', count: data?.wasteCountByType.load_balancer },
                { id: 'security_group', label: 'Unused SGs', count: data?.wasteCountByType.security_group },
                { id: 'log_group', label: 'Stale Log Groups', count: data?.wasteCountByType.log_group },
              ].map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCategory(c.id as any)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    selectedCategory === c.id
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {c.label} ({c.count ?? 0})
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-400">
              <button
                onClick={toggleSelectAll}
                className="hover:text-white underline flex items-center gap-1.5"
              >
                {selectedItems.length === data?.items.length ? (
                  <>
                    <CheckSquare className="w-3.5 h-3.5 text-rose-400" /> Deselect All
                  </>
                ) : (
                  <>
                    <Square className="w-3.5 h-3.5" /> Select All ({data?.items.length})
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Waste Items Grid */}
          {filteredItems.length === 0 ? (
            <div className="py-16 px-6 text-center rounded-2xl bg-slate-900/40 border border-slate-800">
              <ShieldCheck className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-white">AWS Account Verified Clean</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                No orphaned EBS volumes, unattached Elastic IPs, or idle waste candidates were found in {((data as any)?.accountName || (data as any)?.awsAccountId) ? `account ${((data as any)?.accountName || (data as any)?.awsAccountId)}` : 'your connected AWS account'}. All provisioned resources are actively attached.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredItems.map((item) => {
                const isSelected = selectedItems.includes(item.id);
              return (
                <div
                  key={item.id}
                  className={`p-5 rounded-2xl bg-slate-900/70 border transition-all flex flex-col justify-between ${
                    isSelected
                      ? 'border-rose-500/40 shadow-sm shadow-rose-950/20'
                      : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div>
                    {/* Header line */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <button
                          onClick={() => toggleItemSelection(item.id)}
                          className="mt-0.5 text-rose-400 hover:text-rose-300 transition-colors"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-500" />
                          )}
                        </button>
                        <div>
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-400 uppercase">
                            {item.resourceType.replace('_', ' ')}
                          </span>
                          <h3 className="text-base font-bold text-white mt-1.5">
                            {item.resourceName}
                          </h3>
                          <div className="text-xs font-mono text-slate-400 mt-0.5">
                            {item.resourceId}
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-base font-bold text-rose-400">
                          ${item.monthlyWasteCostUsd.toFixed(2)}
                          <span className="text-[10px] text-slate-400 block font-normal">/mo waste</span>
                        </div>
                        <span
                          className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded inline-block mt-1 ${
                            item.riskLevel === 'safe'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : item.riskLevel === 'low'
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          }`}
                        >
                          {item.riskLevel} risk
                        </span>
                      </div>
                    </div>

                    {/* Detection Reason */}
                    <p className="text-xs text-slate-300 mt-3 leading-relaxed">
                      {item.detectionReason}
                    </p>

                    {/* Multi-Signal Evidence Badge */}
                    <div className="mt-2.5">
                      <EvidenceProofBadge 
                        evidenceProof={item.evidenceProof} 
                        resourceId={item.resourceId} 
                        resourceType={item.resourceType} 
                      />
                    </div>

                    {/* Metadata tags */}
                    <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 my-3 text-xs">
                      <div>
                        <span className="text-slate-500 block">Idle Age</span>
                        <span className="font-semibold text-slate-200">{item.ageDays} days</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Region</span>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-slate-200">{item.region}</span>
                          {(item as any).isSecondaryRegion && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                              Zombie Region
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                    <button
                      onClick={() => setSelectedItemForRollback(item)}
                      className="text-xs text-slate-400 hover:text-slate-200 font-medium inline-flex items-center gap-1.5"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      Rollback Guide
                    </button>

                    <button
                      onClick={() => copyToClipboard(item.cliDeleteCommand, item.id)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-all inline-flex items-center gap-1.5"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-slate-400" /> Copy CLI
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>
      )}

      {/* TAB 2: RETENTION POLICIES */}
      {activeTab === 'policies' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">Automated Garbage Collection Retention Windows</h2>
              <p className="text-xs text-slate-400">
                Configure lifecycle thresholds per environment to quarantine and safely purge temporary resources.
              </p>
            </div>
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Pre-Deletion Snapshots Enforced
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {data?.policies.map((pol) => (
              <div
                key={pol.id}
                className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono uppercase px-2.5 py-0.5 rounded bg-slate-800 text-amber-400 border border-slate-700">
                      {pol.environment}
                    </span>
                    <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Active
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-white">{pol.name}</h3>

                  <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 my-4 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Idle Age Ceiling:</span>
                      <span className="font-bold text-amber-400">{pol.maxAgeDays} Days</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Pre-Delete Snapshot:</span>
                      <span className="text-emerald-400 font-semibold">Required (100% Safe)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Quarantine Notice:</span>
                      <span className="text-slate-300">{pol.autoTagDaysBeforeDelete} Days prior</span>
                    </div>
                  </div>
                </div>

                <div className="text-xs text-slate-400 pt-2 border-t border-slate-800">
                  Target Scope: <span className="text-slate-200 font-medium">All Cloud Waste Types</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: ROLLBACK PLAYBOOKS */}
      {activeTab === 'playbooks' && (
        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              FinOps Zero-Risk Garbage Collection Protocol
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
              Cloud waste garbage collection adheres to the **AWS Well-Architected Operational Excellence** standard:
              Every volume deletion command is paired with an automated pre-deletion snapshot command. In the event of an inadvertent deletion, the resource can be re-provisioned in seconds directly from the snapshot ID recorded in the audit log.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-xs font-semibold text-white block mb-1">Step 1: Snapshot Isolation</span>
                <p className="text-xs text-slate-400">Automated tagged snapshot taken prior to any block storage destruction.</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-xs font-semibold text-white block mb-1">Step 2: Metadata CMDB Ledger</span>
                <p className="text-xs text-slate-400">Allocation IDs, IP addresses, and tags saved to audit trail before release.</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-xs font-semibold text-white block mb-1">Step 3: Instant Restoration</span>
                <p className="text-xs text-slate-400">Single-command volume recreation from snapshot with 0 data loss.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: BATCH CLEANUP SCRIPT */}
      {modalScript && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-mono uppercase text-rose-400 tracking-wider">
                  Automated Batch Script
                </span>
                <h3 className="text-lg font-bold text-white mt-1">
                  Cloud Waste Garbage Collection Playbook (`cleanup-batch.sh`)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Includes mandatory pre-deletion snapshots, interactive confirmations, and CLI deletions.
                </p>
              </div>
              <button
                onClick={() => setModalScript(null)}
                className="text-slate-400 hover:text-white text-xl font-bold p-1"
              >
                &times;
              </button>
            </div>

            <div className="relative">
              <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 overflow-x-auto max-h-80 whitespace-pre">
                {modalScript}
              </pre>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-emerald-400 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                100% Safe: Review before running in your terminal
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => copyToClipboard(modalScript, 'batch-script')}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-all inline-flex items-center gap-1.5"
                >
                  {copiedId === 'batch-script' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied Script
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-400" /> Copy to Clipboard
                    </>
                  )}
                </button>
                <button
                  onClick={() => setModalScript(null)}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-all"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ROLLBACK GUIDE DRAWER */}
      {selectedItemForRollback && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-mono uppercase text-emerald-400 tracking-wider">
                  Rollback & Backup Guide
                </span>
                <h3 className="text-lg font-bold text-white mt-1">
                  {selectedItemForRollback.resourceName}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  ID: <code className="text-slate-300">{selectedItemForRollback.resourceId}</code>
                </p>
              </div>
              <button
                onClick={() => setSelectedItemForRollback(null)}
                className="text-slate-400 hover:text-white text-xl font-bold p-1"
              >
                &times;
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400 block font-semibold mb-1">1. Pre-Deletion Backup Command:</span>
                <pre className="p-3 rounded-lg bg-slate-950 border border-slate-800 font-mono text-slate-300 overflow-x-auto whitespace-pre">
                  {selectedItemForRollback.preDeletionBackupCommand}
                </pre>
              </div>

              <div>
                <span className="text-slate-400 block font-semibold mb-1">2. CLI Deletion Command:</span>
                <pre className="p-3 rounded-lg bg-slate-950 border border-slate-800 font-mono text-rose-300 overflow-x-auto whitespace-pre">
                  {selectedItemForRollback.cliDeleteCommand}
                </pre>
              </div>

              <div>
                <span className="text-slate-400 block font-semibold mb-1">3. Rollback / Restoration Command:</span>
                <pre className="p-3 rounded-lg bg-slate-950 border border-slate-800 font-mono text-emerald-300 overflow-x-auto whitespace-pre">
                  {selectedItemForRollback.rollbackCommand}
                </pre>
              </div>

              <div>
                <span className="text-slate-400 block font-semibold mb-1">4. Terraform State Removal:</span>
                <pre className="p-3 rounded-lg bg-slate-950 border border-slate-800 font-mono text-amber-300 overflow-x-auto whitespace-pre">
                  {selectedItemForRollback.terraformSnippet}
                </pre>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedItemForRollback(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-all"
              >
                Close Guide
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
