'use client';

import React, { useState, useEffect } from 'react';
import {
  ArrowLeftRight,
  Shield,
  Zap,
  TrendingDown,
  Database,
  Layers,
  Terminal,
  Copy,
  Check,
  Search,
  ExternalLink,
  Info,
  Server,
  Network,
  Cloud,
  Globe,
  Radio,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  FileCode,
  ChevronRight,
  X,
  Code2,
  Activity,
  HardDrive,
  RefreshCw,
} from 'lucide-react';
import {
  TransferCategory,
  TransferFlow,
  TopTalkerResource,
  CategoryBreakdown,
  FlowLogQueryTemplate,
  DataTransferSummary,
} from '@/lib/data-transfer/types';

export default function DataTransferPage() {
  const [summary, setSummary] = useState<DataTransferSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<TransferCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFlow, setSelectedFlow] = useState<TransferFlow | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'flows' | 'top_talkers' | 'flow_logs'>('flows');

  useEffect(() => {
    fetchSummary();
  }, []);

  const fetchSummary = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/data-transfer');
      const data = await res.json();
      if (data.success) {
        setSummary(data);
      }
    } catch (err) {
      console.error('Failed to fetch data transfer summary:', err);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const filteredFlows = (summary?.flows || []).filter((f) => {
    if (selectedCategory !== 'all' && f.category !== selectedCategory) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        f.sourceResource.toLowerCase().includes(q) ||
        f.destination.toLowerCase().includes(q) ||
        f.sourceVpcId.toLowerCase().includes(q) ||
        f.recommendationTitle.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const getCategoryBadge = (cat: TransferCategory) => {
    switch (cat) {
      case 'nat_gateway':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
            <Radio className="w-3 h-3" /> NAT Gateway
          </span>
        );
      case 'cross_az':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
            <ArrowLeftRight className="w-3 h-3" /> Cross-AZ
          </span>
        );
      case 'internet_egress':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
            <Globe className="w-3 h-3" /> Internet Egress
          </span>
        );
      case 'cross_region':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
            <Globe className="w-3 h-3" /> Cross-Region
          </span>
        );
      case 'transit_gateway':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/30">
            <Network className="w-3 h-3" /> Transit Gateway
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 p-6 lg:p-8">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-cyan-500/20 via-blue-500/20 to-indigo-500/20 border border-cyan-500/30 shadow-lg shadow-cyan-500/10">
              <ArrowLeftRight className="w-6 h-6 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  AWS Data Transfer Cost Radar
                </h1>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 font-semibold">
                  Egress Topology
                </span>
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Deconstruct hidden AWS networking charges: NAT Gateway fees, Cross-AZ microservices, and Internet egress with 1-click Gateway Endpoints & Topology Routing.
              </p>
              {summary?.awsAccountId && (
                <div className="flex items-center gap-2 mt-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    AWS Account: {summary.awsAccountName || 'Active Account'} ({summary.awsAccountId})
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-400">
            <Shield className="w-4 h-4 text-emerald-400" />
            <span className="font-medium text-slate-200">Strict Read-Only Guarantee</span>
          </div>
          <button
            onClick={fetchSummary}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-500/20 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Radar
          </button>
        </div>
      </div>

      {/* ── Key Performance Indicators (KPIs) ───────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {/* Total Monthly Spend */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-slate-800/80 relative overflow-hidden group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Total Transfer Spend</span>
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
              ${summary?.totalSpendUsd?.toLocaleString() || '3,001.00'}
            </span>
            <span className="text-xs text-slate-400 font-medium">/ month</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
            <span>Across</span>
            <span className="font-semibold text-slate-300">
              {summary?.flows?.length || 9} active network flows
            </span>
          </div>
        </div>

        {/* Potential Recoverable Savings */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-emerald-500/30 relative overflow-hidden group hover:border-emerald-500/50 transition-all">
          <div className="flex items-center justify-between text-xs text-emerald-400 font-medium">
            <span>Recoverable Optimization</span>
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-emerald-400 tracking-tight">
              ${summary?.totalPotentialSavingsUsd?.toLocaleString() || '2,169.65'}
            </span>
            <span className="text-xs text-emerald-400/80 font-medium">/ month</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-400/80">
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 font-bold">
              {summary?.savingsPercentage || 72.3}%
            </span>
            <span>reduction via Endpoints & CDN</span>
          </div>
        </div>

        {/* Total Egress Volume */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-slate-800/80 relative overflow-hidden group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Total Bandwidth Volume</span>
            <div className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400">
              <Globe className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
              {summary?.totalVolumeTb || '74.10'} TB
            </span>
            <span className="text-xs text-slate-400 font-medium">/ month</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
            <span>Total:</span>
            <span className="font-semibold text-slate-300">
              {summary?.totalVolumeGb?.toLocaleString() || '74,100'} GB
            </span>
          </div>
        </div>

        {/* High-Fee NAT Processing */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-rose-500/30 relative overflow-hidden group hover:border-rose-500/50 transition-all">
          <div className="flex items-center justify-between text-xs text-rose-400 font-medium">
            <span>High-Fee NAT Processing</span>
            <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400">
              <Radio className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-rose-400 tracking-tight">
              ${summary?.highFeeNatSpendUsd?.toLocaleString() || '1,008.00'}
            </span>
            <span className="text-xs text-rose-400/80 font-medium">/ month</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-rose-400/80">
            <span className="font-semibold text-white">
              {((summary?.highFeeNatVolumeGb || 22400) / 1024).toFixed(1)} TB
            </span>
            <span>processed at $0.045/GB</span>
          </div>
        </div>
      </div>

      {/* ── Category Breakdown Cards (5 Networking Pillars) ────────────────── */}
      <div className="mt-8">
        <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
          <Sliders className="w-4 h-4 text-cyan-400" />
          Transfer Categories & Optimization Opportunities
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {summary &&
            Object.values(summary.categories).map((cat) => (
              <div
                key={cat.category}
                onClick={() =>
                  setSelectedCategory(selectedCategory === cat.category ? 'all' : cat.category)
                }
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  selectedCategory === cat.category
                    ? 'bg-blue-950/30 border-blue-500/60 shadow-lg shadow-blue-500/10'
                    : 'bg-[#0c1220] border-slate-800/80 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-300 truncate">
                    {cat.name.split(' ')[0]} {cat.name.split(' ')[1]}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-bold bg-slate-800 text-slate-300">
                    {cat.percentageOfSpend}%
                  </span>
                </div>

                <div className="text-lg font-bold text-white">
                  ${cat.totalCostUsd.toLocaleString()}
                </div>

                <div className="text-[11px] text-slate-400 mt-0.5">
                  {(cat.totalVolumeGb / 1024).toFixed(1)} TB transferred
                </div>

                {/* Savings bar */}
                <div className="mt-3 pt-2.5 border-t border-slate-800/80">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Savings:</span>
                    <span className="text-emerald-400 font-semibold">
                      ${cat.potentialSavingsUsd.toLocaleString()}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full mt-1.5 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{
                        width: `${Math.min(
                          100,
                          (cat.potentialSavingsUsd / (cat.totalCostUsd || 1)) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* ── Sub-Navigation Tabs ──────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 mt-8 border-b border-slate-800/80 pb-3">
        <button
          onClick={() => setActiveTab('flows')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'flows'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          Network Transfer Flows ({filteredFlows.length})
        </button>

        <button
          onClick={() => setActiveTab('top_talkers')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'top_talkers'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Radio className="w-3.5 h-3.5" />
          Top Talker Infrastructure ({summary?.topTalkers?.length || 7})
        </button>

        <button
          onClick={() => setActiveTab('flow_logs')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'flow_logs'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Terminal className="w-3.5 h-3.5" />
          VPC Flow Log SQL Sandbox
        </button>
      </div>

      {/* ── TAB 1: Transfer Flows Matrix ────────────────────────────────────── */}
      {activeTab === 'flows' && (
        <div className="mt-6">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-4">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search resources, VPCs, destinations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#0c1220] border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  selectedCategory === 'all'
                    ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30 font-semibold'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                All Categories ({summary?.flows?.length || 9})
              </button>
              {(
                ['nat_gateway', 'cross_az', 'internet_egress', 'cross_region', 'transit_gateway'] as TransferCategory[]
              ).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                    selectedCategory === cat
                      ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30 font-semibold'
                      : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {cat === 'nat_gateway' && 'NAT Gateway'}
                  {cat === 'cross_az' && 'Cross-AZ'}
                  {cat === 'internet_egress' && 'Internet Out'}
                  {cat === 'cross_region' && 'Cross-Region'}
                  {cat === 'transit_gateway' && 'Transit GW'}
                </button>
              ))}
            </div>
          </div>

          {/* Flows Table */}
          <div className="bg-[#0c1220] border border-slate-800/80 rounded-xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-900/80 border-b border-slate-800 text-slate-400 font-medium">
                    <th className="py-3 px-4">Source Resource</th>
                    <th className="py-3 px-4">Traffic Destination</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-right">Monthly Volume</th>
                    <th className="py-3 px-4 text-right">Unit Rate</th>
                    <th className="py-3 px-4 text-right">Current Spend</th>
                    <th className="py-3 px-4 text-right">Potential Savings</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredFlows.map((flow) => (
                    <tr
                      key={flow.id}
                      className="hover:bg-slate-800/30 transition-colors group"
                    >
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white flex items-center gap-1.5">
                          <Server className="w-3.5 h-3.5 text-slate-400" />
                          {flow.sourceResource}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {flow.sourceType} • {flow.sourceAvailabilityZone}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-300 flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5 text-slate-400" />
                          {flow.destination}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                          {flow.sourceVpcId}
                        </div>
                      </td>

                      <td className="py-3 px-4">{getCategoryBadge(flow.category)}</td>

                      <td className="py-3 px-4 text-right font-mono text-slate-200">
                        {(flow.monthlyVolumeGb / 1024).toFixed(2)} TB
                        <div className="text-[10px] text-slate-500">
                          {flow.monthlyVolumeGb.toLocaleString()} GB
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right font-mono text-slate-400">
                        ${flow.ratePerGb.toFixed(3)}/GB
                      </td>

                      <td className="py-3 px-4 text-right font-mono font-bold text-white">
                        ${flow.monthlyCostUsd.toFixed(2)}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="font-mono font-bold text-emerald-400">
                          ${flow.potentialSavingsUsd.toFixed(2)}
                        </div>
                        <div className="text-[10px] text-emerald-400/80 font-medium">
                          -{flow.savingsPercentage}%
                        </div>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => setSelectedFlow(flow)}
                          className="px-2.5 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600 text-blue-400 hover:text-white border border-blue-500/30 text-xs font-semibold transition-all flex items-center gap-1 mx-auto"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredFlows.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500">
                        No network transfer flows match the specified criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 2: Top Talker Infrastructure ────────────────────────────────── */}
      {activeTab === 'top_talkers' && (
        <div className="mt-6 space-y-4">
          <div className="bg-[#0c1220] border border-slate-800/80 rounded-xl overflow-hidden shadow-xl p-5">
            <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <Radio className="w-4 h-4 text-cyan-400" />
              Heavy Data Transfer Generators (Ranked by Outbound Volume)
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              These specific network interfaces and endpoints account for the majority of AWS data transfer line items. Addressing the top 3 will yield over 80% of identified savings.
            </p>

            <div className="divide-y divide-slate-800/60">
              {(summary?.topTalkers || []).map((talker, idx) => (
                <div
                  key={talker.resourceId}
                  className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4 group hover:bg-slate-800/20 rounded-lg px-2 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center font-mono text-xs font-bold shrink-0">
                      {idx + 1}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-white">
                          {talker.resourceName}
                        </span>
                        <span className="font-mono text-xs text-slate-400">
                          ({talker.resourceId})
                        </span>
                        {talker.riskLevel === 'high' && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                            HIGH SPEND
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-3">
                        <span>{talker.resourceType}</span>
                        <span>•</span>
                        <span>VPC: {talker.vpcId}</span>
                        <span>•</span>
                        <span>Zone: {talker.availabilityZone}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 justify-between md:justify-end">
                    <div className="text-right">
                      <div className="text-xs text-slate-400">Monthly Volume</div>
                      <div className="font-mono font-bold text-white text-sm">
                        {(talker.monthlyBytesGb / 1024).toFixed(2)} TB
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-slate-400">Monthly Cost</div>
                      <div className="font-mono font-bold text-rose-400 text-sm">
                        ${talker.monthlyCostUsd.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 3: Flow Logs Sandbox ────────────────────────────────────────── */}
      {activeTab === 'flow_logs' && (
        <div className="mt-6 space-y-4">
          <div className="bg-[#0c1220] border border-slate-800/80 rounded-xl p-5 shadow-xl">
            <h3 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
              <Terminal className="w-4 h-4 text-cyan-400" />
              Production VPC Flow Logs Diagnostic Queries
            </h3>
            <p className="text-xs text-slate-400 mb-6">
              Run these pre-built SQL and Log Insights queries directly in Amazon Athena or CloudWatch Logs Insights to verify your high-volume transfer endpoints in real time.
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {(summary?.diagnosticQueries || []).map((diag, index) => (
                <div
                  key={index}
                  className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <h4 className="text-xs font-semibold text-white">{diag.title}</h4>
                      <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold uppercase bg-slate-800 text-cyan-400 border border-slate-700">
                        {diag.engine}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mb-3">{diag.description}</p>
                    <pre className="p-3 rounded-lg bg-black/60 border border-slate-800/80 font-mono text-[11px] text-cyan-300/90 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                      {diag.query}
                    </pre>
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-800/80 flex justify-end">
                    <button
                      onClick={() => copyToClipboard(diag.query, `diag-${index}`)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors"
                    >
                      {copiedKey === `diag-${index}` ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-slate-400" />
                          <span>Copy Query</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Remediation Drawer / Slide-Over ─────────────────────────────────── */}
      {selectedFlow && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-2xl bg-[#0c1220] border-l border-slate-800 h-full overflow-y-auto p-6 flex flex-col justify-between shadow-2xl">
            <div>
              {/* Drawer Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-yellow-400" />
                  <h3 className="text-lg font-bold text-white">Flow Remediation Playbook</h3>
                </div>
                <button
                  onClick={() => setSelectedFlow(null)}
                  className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Recommendation Title */}
              <div className="mt-5 p-4 rounded-xl bg-blue-950/20 border border-blue-500/30">
                <div className="text-xs font-bold text-blue-400 uppercase tracking-wider">
                  Recommended Architecture Patch
                </div>
                <div className="text-base font-bold text-white mt-1">
                  {selectedFlow.recommendationTitle}
                </div>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  {selectedFlow.recommendationDetail}
                </p>
              </div>

              {/* Financial Impact Metric Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Current Spend</div>
                  <div className="text-base font-bold text-white mt-0.5">
                    ${selectedFlow.monthlyCostUsd.toFixed(2)}/mo
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Optimized Spend</div>
                  <div className="text-base font-bold text-cyan-400 mt-0.5">
                    ${selectedFlow.optimizedCostUsd.toFixed(2)}/mo
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-900 border border-emerald-500/30">
                  <div className="text-[11px] text-emerald-400 font-medium">Monthly Savings</div>
                  <div className="text-base font-bold text-emerald-400 mt-0.5">
                    ${selectedFlow.potentialSavingsUsd.toFixed(2)}/mo
                  </div>
                </div>
              </div>

              {/* Terraform Snippet */}
              <div className="mt-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                    <FileCode className="w-4 h-4 text-purple-400" />
                    <span>Terraform IaC Blueprint</span>
                  </div>
                  <button
                    onClick={() =>
                      copyToClipboard(selectedFlow.terraformSnippet, 'tf-drawer')
                    }
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                  >
                    {copiedKey === 'tf-drawer' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Terraform</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-3.5 rounded-lg bg-black/70 border border-slate-800 font-mono text-[11px] text-slate-200 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                  {selectedFlow.terraformSnippet}
                </pre>
              </div>

              {/* AWS CLI Command */}
              <div className="mt-5">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                    <Terminal className="w-4 h-4 text-cyan-400" />
                    <span>AWS CLI 1-Click Operational Command</span>
                  </div>
                  <button
                    onClick={() =>
                      copyToClipboard(selectedFlow.cliRemediation, 'cli-drawer')
                    }
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                  >
                    {copiedKey === 'cli-drawer' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy CLI</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-3 rounded-lg bg-black/70 border border-slate-800 font-mono text-[11px] text-cyan-300 overflow-x-auto whitespace-pre-wrap">
                  {selectedFlow.cliRemediation}
                </pre>
              </div>

              {/* Athena Diagnostic Query */}
              <div className="mt-5">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                    <Code2 className="w-4 h-4 text-emerald-400" />
                    <span>Amazon Athena Flow Log Validation Query</span>
                  </div>
                  <button
                    onClick={() =>
                      copyToClipboard(selectedFlow.athenaDiagnosticQuery, 'athena-drawer')
                    }
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                  >
                    {copiedKey === 'athena-drawer' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy SQL</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-3 rounded-lg bg-black/70 border border-slate-800 font-mono text-[11px] text-emerald-300/90 overflow-x-auto whitespace-pre-wrap">
                  {selectedFlow.athenaDiagnosticQuery}
                </pre>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-8 pt-4 border-t border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Shield className="w-4 h-4 text-emerald-400" />
                <span>Non-Mutating Safe Evaluation</span>
              </div>
              <button
                onClick={() => setSelectedFlow(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
