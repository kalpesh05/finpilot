'use client';

import React, { useState, useEffect } from 'react';
import {
  Cloud,
  Layers,
  Search,
  Filter,
  TrendingDown,
  ShieldCheck,
  Zap,
  Server,
  Database,
  HardDrive,
  Cpu,
  Loader2,
  ExternalLink,
  Coins,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { CrossCloudSummary, CrossCloudServiceSpend, CloudProviderId } from '@/lib/providers/cloud-provider';

export default function MultiCloudPage() {
  const [summary, setSummary] = useState<CrossCloudSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedProvider, setSelectedProvider] = useState<'all' | CloudProviderId>('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch('/api/multicloud');
        const data = await res.json();
        if (data.summary) {
          setSummary(data.summary);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center text-slate-500 space-x-2 text-xs">
        <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
        <span>Aggregating AWS, Google Cloud, and Microsoft Azure billing telemetry...</span>
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="max-w-5xl mx-auto p-8 text-center text-slate-400 text-xs">
        Unable to load multi-cloud telemetry.
      </div>
    );
  }

  const filteredServices = summary.services.filter((s) => {
    if (selectedProvider !== 'all' && s.provider !== selectedProvider) return false;
    if (searchTerm && !s.serviceName.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  });

  const filteredRecs = summary.recommendations.filter((r) => {
    if (selectedProvider !== 'all' && r.provider !== selectedProvider) return false;
    return true;
  });

  const getProviderBadge = (provider: CloudProviderId) => {
    switch (provider) {
      case 'aws':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-500/15 text-amber-400 border border-amber-500/30">
            AWS
          </span>
        );
      case 'gcp':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-500/15 text-blue-400 border border-blue-500/30">
            Google Cloud
          </span>
        );
      case 'azure':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
            Azure
          </span>
        );
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-32">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-indigo-950/40 via-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Cloud className="w-3.5 h-3.5" />
              <span>Multi-Cloud FinOps Telemetry (AWS &bull; GCP &bull; Azure)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Cross-Cloud Infrastructure Spend
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-2xl">
              Unified billing and FinOps visibility across your AWS, Google Cloud Platform, and Microsoft Azure workloads in a single consolidated pane of glass.
            </p>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 text-right space-y-0.5 shrink-0">
            <span className="text-[11px] font-semibold text-slate-400">Total Multi-Cloud Spend</span>
            <div className="text-2xl font-black text-white font-mono">
              ${summary.totalSpendUsd.toLocaleString()}
              <span className="text-xs text-slate-500 font-normal"> / mo</span>
            </div>
            <span className="text-[10px] text-emerald-400 font-semibold">3 Connected Cloud Providers</span>
          </div>
        </div>
      </div>

      {/* Cloud Provider Share Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* AWS Card */}
        <div
          onClick={() => setSelectedProvider(selectedProvider === 'aws' ? 'all' : 'aws')}
          className={`bg-slate-900 border rounded-2xl p-5 space-y-3 cursor-pointer transition-all ${
            selectedProvider === 'aws'
              ? 'border-amber-500 shadow-md ring-1 ring-amber-500/50 bg-amber-950/10'
              : 'border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Amazon Web Services (AWS)
            </span>
            <span className="text-xs font-bold font-mono text-slate-300">
              {summary.providerPercentages.aws}%
            </span>
          </div>
          <div className="text-2xl font-black text-white font-mono">
            ${summary.providerTotals.aws.toLocaleString()}
          </div>
          <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
            <div
              className="bg-amber-500 h-full rounded-full transition-all"
              style={{ width: `${summary.providerPercentages.aws}%` }}
            />
          </div>
          <span className="text-[11px] text-slate-500 block">Core compute, Aurora RDS & S3 data</span>
        </div>

        {/* GCP Card */}
        <div
          onClick={() => setSelectedProvider(selectedProvider === 'gcp' ? 'all' : 'gcp')}
          className={`bg-slate-900 border rounded-2xl p-5 space-y-3 cursor-pointer transition-all ${
            selectedProvider === 'gcp'
              ? 'border-blue-500 shadow-md ring-1 ring-blue-500/50 bg-blue-950/10'
              : 'border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-400">
              Google Cloud (GCP)
            </span>
            <span className="text-xs font-bold font-mono text-slate-300">
              {summary.providerPercentages.gcp}%
            </span>
          </div>
          <div className="text-2xl font-black text-white font-mono">
            ${summary.providerTotals.gcp.toLocaleString()}
          </div>
          <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
            <div
              className="bg-blue-500 h-full rounded-full transition-all"
              style={{ width: `${summary.providerPercentages.gcp}%` }}
            />
          </div>
          <span className="text-[11px] text-slate-500 block">BigQuery analytics, GKE & Vertex AI</span>
        </div>

        {/* Azure Card */}
        <div
          onClick={() => setSelectedProvider(selectedProvider === 'azure' ? 'all' : 'azure')}
          className={`bg-slate-900 border rounded-2xl p-5 space-y-3 cursor-pointer transition-all ${
            selectedProvider === 'azure'
              ? 'border-cyan-500 shadow-md ring-1 ring-cyan-500/50 bg-cyan-950/10'
              : 'border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
              Microsoft Azure
            </span>
            <span className="text-xs font-bold font-mono text-slate-300">
              {summary.providerPercentages.azure}%
            </span>
          </div>
          <div className="text-2xl font-black text-white font-mono">
            ${summary.providerTotals.azure.toLocaleString()}
          </div>
          <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
            <div
              className="bg-cyan-500 h-full rounded-full transition-all"
              style={{ width: `${summary.providerPercentages.azure}%` }}
            />
          </div>
          <span className="text-[11px] text-slate-500 block">Azure VMs, SQL Database & OpenAI</span>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-3">
        <div className="flex items-center space-x-2 text-xs font-semibold">
          <button
            onClick={() => setSelectedProvider('all')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              selectedProvider === 'all'
                ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            All Clouds ({summary.services.length})
          </button>
          <button
            onClick={() => setSelectedProvider('aws')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              selectedProvider === 'aws'
                ? 'bg-amber-600/20 text-amber-300 border border-amber-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            AWS
          </button>
          <button
            onClick={() => setSelectedProvider('gcp')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              selectedProvider === 'gcp'
                ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Google Cloud
          </button>
          <button
            onClick={() => setSelectedProvider('azure')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              selectedProvider === 'azure'
                ? 'bg-cyan-600/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Azure
          </button>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search service across clouds..."
            className="bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Services Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm space-y-4 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-indigo-400" />
            <h2 className="text-sm font-bold text-white">Cross-Cloud Services & Unit Spend</h2>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            Showing {filteredServices.length} active service streams
          </span>
        </div>

        <div className="overflow-x-auto border border-slate-800 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider border-b border-slate-800 font-semibold">
              <tr>
                <th className="py-3 px-4">Cloud Provider</th>
                <th className="py-3 px-4">Service Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Monthly Spend (USD)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 font-mono">
              {filteredServices.map((s, idx) => (
                <tr key={`${s.provider}-${s.serviceName}-${idx}`} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-4 font-sans font-medium">
                    {getProviderBadge(s.provider)}
                  </td>
                  <td className="py-3 px-4 font-sans font-bold text-white">
                    {s.serviceName}
                  </td>
                  <td className="py-3 px-4 capitalize text-slate-400">
                    {s.category}
                  </td>
                  <td className="py-3 px-4 text-right font-black text-slate-200">
                    ${s.amountUsd.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cross-Cloud Optimization Playbooks */}
      <div className="space-y-4">
        <div className="flex items-center space-x-2">
          <Zap className="w-4 h-4 text-emerald-400" />
          <h2 className="text-sm font-bold text-white">Cross-Cloud Optimization Recommendations</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRecs.map((rec) => (
            <div
              key={rec.id}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  {getProviderBadge(rec.provider)}
                  <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60">
                    +${rec.estimatedMonthlySavingsUsd}/mo savings
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white">{rec.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{rec.rationale}</p>
              </div>

              <div className="pt-2 border-t border-slate-800/80 text-[11px] font-mono text-slate-500">
                Target: <span className="text-slate-300">{rec.resourceTarget}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
