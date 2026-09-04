'use client';

import React, { useState, useEffect } from 'react';
import {
  ArrowLeftRight,
  ShieldCheck,
  TrendingDown,
  DollarSign,
  Cloud,
  CheckCircle2,
  AlertTriangle,
  Server,
  Database,
  HardDrive,
  Globe,
  Sliders,
  Code,
  Copy,
  Check,
  Zap,
  Clock,
  ExternalLink,
  ChevronRight,
  FileCode,
  Layers,
  Sparkles,
  ArrowRight,
  CheckSquare,
} from 'lucide-react';
import {
  InstanceMapping,
  MigrationEconomics,
  ProviderTcoBreakdown,
  TcoComparisonSummary,
  WorkloadCommitment,
  WorkloadProfile,
} from '@/lib/migration/types';

export default function MigrationTcoPage() {
  const [data, setData] = useState<TcoComparisonSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);

  // Interactive workload sizing state
  const [instanceCount, setInstanceCount] = useState<number>(12);
  const [instanceMappingId, setInstanceMappingId] = useState<string>('general-standard');
  const [blockStorageTb, setBlockStorageTb] = useState<number>(4);
  const [objectStorageTb, setObjectStorageTb] = useState<number>(12);
  const [internetEgressTbMonth, setInternetEgressTbMonth] = useState<number>(6);
  const [commitmentPeriod, setCommitmentPeriod] = useState<WorkloadCommitment>('1_year');

  // UI tabs & states
  const [activeTab, setActiveTab] = useState<'comparison' | 'instances' | 'storage' | 'economics' | 'terraform'>('comparison');
  const [selectedTerraformCloud, setSelectedTerraformCloud] = useState<'gcp' | 'azure'>('gcp');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    loadDefaultTco();
  }, []);

  async function loadDefaultTco() {
    setLoading(true);
    try {
      const res = await fetch('/api/migration');
      const json = await res.json();
      if (json.success) {
        setData(json);
        setInstanceCount(json.workload.instanceCount);
        setInstanceMappingId(json.workload.instanceMappingId);
        setBlockStorageTb(json.workload.blockStorageTb);
        setObjectStorageTb(json.workload.objectStorageTb);
        setInternetEgressTbMonth(json.workload.internetEgressTbMonth);
        setCommitmentPeriod(json.workload.commitmentPeriod);
      }
    } catch (err) {
      console.error('Failed to load migration TCO:', err);
    } finally {
      setLoading(false);
    }
  }

  async function recalculateTco(overrides?: Partial<WorkloadProfile>) {
    setCalculating(true);
    try {
      const payload: WorkloadProfile = {
        instanceCount: overrides?.instanceCount ?? instanceCount,
        instanceMappingId: overrides?.instanceMappingId ?? instanceMappingId,
        blockStorageTb: overrides?.blockStorageTb ?? blockStorageTb,
        objectStorageTb: overrides?.objectStorageTb ?? objectStorageTb,
        internetEgressTbMonth: overrides?.internetEgressTbMonth ?? internetEgressTbMonth,
        commitmentPeriod: overrides?.commitmentPeriod ?? commitmentPeriod,
      };

      const res = await fetch('/api/migration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success && data) {
        setData({
          ...data,
          workload: json.workload,
          instanceDetails: json.instanceDetails,
          providers: json.providers,
          migrationEconomics: json.migrationEconomics,
          terraform: json.terraform,
        });
      }
    } catch (err) {
      console.error('Failed to recalculate migration TCO:', err);
    } finally {
      setCalculating(false);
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
              <ArrowLeftRight className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
                Multi-Cloud Migration & TCO Parity Calculator
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Strict Read-Only AWS Guarantee
                </span>
              </h1>
              <p className="text-slate-400 text-sm mt-0.5">
                Model AWS workloads against GCP and Azure with instance mapping, storage parity, 3-year TCO, and Terraform lift-and-shift code.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3 Provider TCO Comparative Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* AWS Card */}
        <div className="p-6 rounded-2xl bg-slate-900/80 border-2 border-amber-500/40 relative overflow-hidden shadow-lg shadow-amber-950/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-3 h-3 rounded-full bg-amber-400" />
              <span className="text-sm font-bold text-white uppercase tracking-wider">AWS Baseline</span>
            </div>
            <span className="text-xs px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30 font-semibold">
              Current Source
            </span>
          </div>

          <div className="mt-4">
            <span className="text-xs text-slate-400 block">Monthly Workload Spend</span>
            <div className="text-3xl font-bold text-white mt-1">
              ${data?.providers.aws.totalMonthlyUsd.toFixed(2) ?? '0.00'}
              <span className="text-xs text-slate-400 font-normal"> /mo</span>
            </div>
            <div className="text-xs text-slate-400 mt-1">
              3-Year TCO: <span className="font-semibold text-slate-200">${data?.providers.aws.threeYearTcoUsd.toLocaleString() ?? '0'}</span>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Compute ({data?.instanceDetails.aws.instanceType}):</span>
              <span className="font-medium text-slate-200">${data?.providers.aws.computeMonthlyUsd.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Storage (EBS + S3):</span>
              <span className="font-medium text-slate-200">${data?.providers.aws.storageMonthlyUsd.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Internet Egress:</span>
              <span className="font-medium text-slate-200">${data?.providers.aws.networkMonthlyUsd.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* GCP Card */}
        <div className="p-6 rounded-2xl bg-slate-900/80 border-2 border-blue-500/40 relative overflow-hidden shadow-lg shadow-blue-950/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-3 h-3 rounded-full bg-blue-400" />
              <span className="text-sm font-bold text-white uppercase tracking-wider">Google Cloud (GCP)</span>
            </div>
            <span
              className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                (data?.providers.gcp.variancePercentageVsAws ?? 0) <= 0
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
              }`}
            >
              {(data?.providers.gcp.variancePercentageVsAws ?? 0) > 0 ? '+' : ''}
              {data?.providers.gcp.variancePercentageVsAws}% vs AWS
            </span>
          </div>

          <div className="mt-4">
            <span className="text-xs text-slate-400 block">Monthly Workload Spend</span>
            <div className="text-3xl font-bold text-white mt-1">
              ${data?.providers.gcp.totalMonthlyUsd.toFixed(2) ?? '0.00'}
              <span className="text-xs text-slate-400 font-normal"> /mo</span>
            </div>
            <div className="text-xs text-slate-400 mt-1">
              3-Year TCO: <span className="font-semibold text-slate-200">${data?.providers.gcp.threeYearTcoUsd.toLocaleString() ?? '0'}</span>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Compute ({data?.instanceDetails.gcp.instanceType}):</span>
              <span className="font-medium text-slate-200">${data?.providers.gcp.computeMonthlyUsd.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Storage (PD + GCS):</span>
              <span className="font-medium text-slate-200">${data?.providers.gcp.storageMonthlyUsd.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Internet Egress:</span>
              <span className="font-medium text-slate-200">${data?.providers.gcp.networkMonthlyUsd.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Azure Card */}
        <div className="p-6 rounded-2xl bg-slate-900/80 border-2 border-cyan-500/40 relative overflow-hidden shadow-lg shadow-cyan-950/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-3 h-3 rounded-full bg-cyan-400" />
              <span className="text-sm font-bold text-white uppercase tracking-wider">Microsoft Azure</span>
            </div>
            <span
              className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                (data?.providers.azure.variancePercentageVsAws ?? 0) <= 0
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
              }`}
            >
              {(data?.providers.azure.variancePercentageVsAws ?? 0) > 0 ? '+' : ''}
              {data?.providers.azure.variancePercentageVsAws}% vs AWS
            </span>
          </div>

          <div className="mt-4">
            <span className="text-xs text-slate-400 block">Monthly Workload Spend</span>
            <div className="text-3xl font-bold text-white mt-1">
              ${data?.providers.azure.totalMonthlyUsd.toFixed(2) ?? '0.00'}
              <span className="text-xs text-slate-400 font-normal"> /mo</span>
            </div>
            <div className="text-xs text-slate-400 mt-1">
              3-Year TCO: <span className="font-semibold text-slate-200">${data?.providers.azure.threeYearTcoUsd.toLocaleString() ?? '0'}</span>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Compute ({data?.instanceDetails.azure.instanceType}):</span>
              <span className="font-medium text-slate-200">${data?.providers.azure.computeMonthlyUsd.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Storage (Disks + Blob):</span>
              <span className="font-medium text-slate-200">${data?.providers.azure.storageMonthlyUsd.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Internet Egress:</span>
              <span className="font-medium text-slate-200">${data?.providers.azure.networkMonthlyUsd.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Workload Sizer Cockpit */}
      <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Sliders className="w-5 h-5 text-cyan-400" />
              Interactive Workload Sizer & Commitment Modeling
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Adjust instance sizing, storage footprints, and reservation periods to calculate live multi-cloud cost parity.
            </p>
          </div>

          {calculating && (
            <span className="text-xs text-cyan-400 flex items-center gap-1.5 animate-pulse">
              <Sparkles className="w-3.5 h-3.5" /> Recalculating...
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Workload Profile Dropdown */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 block">Workload Family</label>
            <select
              value={instanceMappingId}
              onChange={(e) => {
                setInstanceMappingId(e.target.value);
                recalculateTco({ instanceMappingId: e.target.value });
              }}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-medium text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              {data?.catalog.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.categoryDisplayName} ({cat.vCpu} vCPU, {cat.ramGb}GB RAM)
                </option>
              ))}
            </select>
          </div>

          {/* Instance Count Slider */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-slate-300">VM Instance Count</span>
              <span className="font-bold text-cyan-400">{instanceCount} VMs</span>
            </div>
            <input
              type="range"
              min="1"
              max="100"
              value={instanceCount}
              onChange={(e) => setInstanceCount(Number(e.target.value))}
              onMouseUp={() => recalculateTco({ instanceCount })}
              className="w-full accent-cyan-500"
            />
          </div>

          {/* Block Storage Slider */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-slate-300">Block Storage (EBS / Disks)</span>
              <span className="font-bold text-cyan-400">{blockStorageTb} TB</span>
            </div>
            <input
              type="range"
              min="0"
              max="50"
              step="1"
              value={blockStorageTb}
              onChange={(e) => setBlockStorageTb(Number(e.target.value))}
              onMouseUp={() => recalculateTco({ blockStorageTb })}
              className="w-full accent-cyan-500"
            />
          </div>

          {/* Object Storage Slider */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-slate-300">Object Storage (S3 / GCS)</span>
              <span className="font-bold text-cyan-400">{objectStorageTb} TB</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="2"
              value={objectStorageTb}
              onChange={(e) => setObjectStorageTb(Number(e.target.value))}
              onMouseUp={() => recalculateTco({ objectStorageTb })}
              className="w-full accent-cyan-500"
            />
          </div>
        </div>

        {/* Commitment Period Selection */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-800">
          <span className="text-xs font-semibold text-slate-300">Commitment Tier (Savings Plans / CUD / Reserved Instances):</span>
          <div className="flex items-center gap-2">
            {[
              { id: 'on_demand', label: 'On-Demand (0% Commit)' },
              { id: '1_year', label: '1-Year Commit (~35% off)' },
              { id: '3_year', label: '3-Year Commit (~55% off)' },
            ].map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  setCommitmentPeriod(c.id as WorkloadCommitment);
                  recalculateTco({ commitmentPeriod: c.id as WorkloadCommitment });
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  commitmentPeriod === c.id
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                    : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Tab Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('comparison')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'comparison'
              ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <ArrowLeftRight className="w-4 h-4" />
          TCO Parity Analysis
        </button>

        <button
          onClick={() => setActiveTab('economics')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'economics'
              ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <DollarSign className="w-4 h-4 text-emerald-400" />
          Migration Friction & Payback
        </button>

        <button
          onClick={() => setActiveTab('instances')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'instances'
              ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Server className="w-4 h-4" />
          Instance Mapping Matrix ({data?.catalog.length ?? 6})
        </button>

        <button
          onClick={() => setActiveTab('storage')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'storage'
              ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Database className="w-4 h-4" />
          Storage & Network Parity
        </button>

        <button
          onClick={() => setActiveTab('terraform')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'terraform'
              ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Code className="w-4 h-4" />
          Cross-Cloud Terraform IaC
        </button>
      </div>

      {/* TAB 1: TCO PARITY ANALYSIS */}
      {activeTab === 'comparison' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-white">3-Year Cumulative Total Cost of Ownership (TCO)</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Comparison across 36 operating months modeling compute, block disks, object storage, and outbound internet bandwidth under {commitmentPeriod.replace('_', ' ')} discount pricing.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-xs text-amber-400 font-semibold block">AWS Total Cost (36 Mo)</span>
                <span className="text-2xl font-bold text-white mt-1 block">
                  ${data?.providers.aws.threeYearTcoUsd.toLocaleString()}
                </span>
                <span className="text-[11px] text-slate-400 mt-1 block">Baseline operating reference</span>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-xs text-blue-400 font-semibold block">Google Cloud Total (36 Mo)</span>
                <span className="text-2xl font-bold text-white mt-1 block">
                  ${data?.providers.gcp.threeYearTcoUsd.toLocaleString()}
                </span>
                <span className={`text-[11px] font-semibold mt-1 block ${(data?.providers.gcp.variancePercentageVsAws ?? 0) <= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {(data?.providers.gcp.variancePercentageVsAws ?? 0) <= 0 ? 'Savings: ' : 'Cost Premium: '}
                  {Math.abs(data?.providers.gcp.variancePercentageVsAws ?? 0)}% vs AWS
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-xs text-cyan-400 font-semibold block">Azure Total Cost (36 Mo)</span>
                <span className="text-2xl font-bold text-white mt-1 block">
                  ${data?.providers.azure.threeYearTcoUsd.toLocaleString()}
                </span>
                <span className={`text-[11px] font-semibold mt-1 block ${(data?.providers.azure.variancePercentageVsAws ?? 0) <= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {(data?.providers.azure.variancePercentageVsAws ?? 0) <= 0 ? 'Savings: ' : 'Cost Premium: '}
                  {Math.abs(data?.providers.azure.variancePercentageVsAws ?? 0)}% vs AWS
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MIGRATION FRICTION & PAYBACK */}
      {activeTab === 'economics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* GCP Migration Economics */}
            <div className="p-6 rounded-2xl bg-slate-900/70 border border-blue-500/30 space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase text-blue-400 tracking-wider">Target: Google Cloud</span>
                  <span className={`text-xs px-2.5 py-0.5 rounded font-semibold ${data?.migrationEconomics.gcp.isEconomicallyViable ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' : 'bg-amber-500/15 text-amber-400'}`}>
                    {data?.migrationEconomics.gcp.isEconomicallyViable ? 'Economically Viable' : 'Longer Payback Period'}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-white mt-1">AWS to GCP Migration Payback</h3>

                <div className="grid grid-cols-2 gap-3 my-4 p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-xs">
                  <div>
                    <span className="text-slate-400 block">Total Migration Friction:</span>
                    <span className="text-base font-bold text-rose-400">
                      ${data?.migrationEconomics.gcp.totalMigrationFrictionCostUsd.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Estimated Payback:</span>
                    <span className="text-base font-bold text-emerald-400">
                      {data?.migrationEconomics.gcp.paybackMonths === 999 ? 'N/A' : `${data?.migrationEconomics.gcp.paybackMonths} Months`}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-slate-300">
                  <div className="flex justify-between border-b border-slate-800 pb-1.5">
                    <span className="text-slate-400">AWS Data Transfer Out Egress:</span>
                    <span>${data?.migrationEconomics.gcp.dataTransferEgressCostUsd.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800 pb-1.5">
                    <span className="text-slate-400">Parallel Dual-Run Buffer (1 Mo):</span>
                    <span>${data?.migrationEconomics.gcp.parallelRunBufferCostUsd.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800 pb-1.5">
                    <span className="text-slate-400">Engineering Setup Hours (40h):</span>
                    <span>${data?.migrationEconomics.gcp.estimatedEngineeringCostUsd.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between pt-1">
                    <span className="text-slate-400 font-bold">36-Month Net Projected ROI:</span>
                    <span className={`font-bold ${(data?.migrationEconomics.gcp.threeYearNetSavingsUsd ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      ${data?.migrationEconomics.gcp.threeYearNetSavingsUsd.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Azure Migration Economics */}
            <div className="p-6 rounded-2xl bg-slate-900/70 border border-cyan-500/30 space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase text-cyan-400 tracking-wider">Target: Microsoft Azure</span>
                  <span className={`text-xs px-2.5 py-0.5 rounded font-semibold ${data?.migrationEconomics.azure.isEconomicallyViable ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' : 'bg-amber-500/15 text-amber-400'}`}>
                    {data?.migrationEconomics.azure.isEconomicallyViable ? 'Economically Viable' : 'Longer Payback Period'}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-white mt-1">AWS to Azure Migration Payback</h3>

                <div className="grid grid-cols-2 gap-3 my-4 p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-xs">
                  <div>
                    <span className="text-slate-400 block">Total Migration Friction:</span>
                    <span className="text-base font-bold text-rose-400">
                      ${data?.migrationEconomics.azure.totalMigrationFrictionCostUsd.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Estimated Payback:</span>
                    <span className="text-base font-bold text-emerald-400">
                      {data?.migrationEconomics.azure.paybackMonths === 999 ? 'N/A' : `${data?.migrationEconomics.azure.paybackMonths} Months`}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-slate-300">
                  <div className="flex justify-between border-b border-slate-800 pb-1.5">
                    <span className="text-slate-400">AWS Data Transfer Out Egress:</span>
                    <span>${data?.migrationEconomics.azure.dataTransferEgressCostUsd.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800 pb-1.5">
                    <span className="text-slate-400">Parallel Dual-Run Buffer (1 Mo):</span>
                    <span>${data?.migrationEconomics.azure.parallelRunBufferCostUsd.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800 pb-1.5">
                    <span className="text-slate-400">Engineering Setup Hours (40h):</span>
                    <span>${data?.migrationEconomics.azure.estimatedEngineeringCostUsd.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between pt-1">
                    <span className="text-slate-400 font-bold">36-Month Net Projected ROI:</span>
                    <span className={`font-bold ${(data?.migrationEconomics.azure.threeYearNetSavingsUsd ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      ${data?.migrationEconomics.azure.threeYearNetSavingsUsd.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: INSTANCE MAPPING MATRIX */}
      {activeTab === 'instances' && (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800 font-medium uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Workload Tier</th>
                  <th className="py-3.5 px-4">Specs</th>
                  <th className="py-3.5 px-4">AWS Instance</th>
                  <th className="py-3.5 px-4">GCP Equivalent</th>
                  <th className="py-3.5 px-4">Azure Equivalent</th>
                  <th className="py-3.5 px-4 text-right">Rates (OD / 1Y / 3Y)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {data?.catalog.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-4 px-4 font-semibold text-white">
                      {c.categoryDisplayName}
                      <span className="text-[11px] text-slate-400 block font-normal">{c.description}</span>
                    </td>
                    <td className="py-4 px-4 font-mono text-slate-300">
                      {c.vCpu} vCPU, {c.ramGb}GB
                    </td>
                    <td className="py-4 px-4 font-mono text-amber-400 font-semibold">
                      {c.aws.instanceType}
                    </td>
                    <td className="py-4 px-4 font-mono text-blue-400 font-semibold">
                      {c.gcp.instanceType}
                    </td>
                    <td className="py-4 px-4 font-mono text-cyan-400 font-semibold">
                      {c.azure.instanceType}
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-slate-300">
                      <div className="text-amber-300">AWS: ${c.aws.onDemandHourlyUsd} / ${c.aws.oneYearHourlyUsd} / ${c.aws.threeYearHourlyUsd}</div>
                      <div className="text-blue-300">GCP: ${c.gcp.onDemandHourlyUsd} / ${c.gcp.oneYearHourlyUsd} / ${c.gcp.threeYearHourlyUsd}</div>
                      <div className="text-cyan-300">AZ: ${c.azure.onDemandHourlyUsd} / ${c.azure.oneYearHourlyUsd} / ${c.azure.threeYearHourlyUsd}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: STORAGE & NETWORK PARITY */}
      {activeTab === 'storage' && (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800 font-medium uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Storage Category</th>
                  <th className="py-3.5 px-4">AWS Tier & Rate</th>
                  <th className="py-3.5 px-4">Google Cloud Tier & Rate</th>
                  <th className="py-3.5 px-4">Azure Tier & Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {data?.storageParity.map((s) => (
                  <tr key={s.category} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-4 px-4 font-semibold text-white">
                      {s.name}
                    </td>
                    <td className="py-4 px-4 font-mono text-amber-300">
                      {s.aws.tierName} (${s.aws.costPerGbMonthUsd}/GB-mo)
                    </td>
                    <td className="py-4 px-4 font-mono text-blue-300">
                      {s.gcp.tierName} (${s.gcp.costPerGbMonthUsd}/GB-mo)
                    </td>
                    <td className="py-4 px-4 font-mono text-cyan-300">
                      {s.azure.tierName} (${s.azure.costPerGbMonthUsd}/GB-mo)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: CROSS-CLOUD TERRAFORM IAC */}
      {activeTab === 'terraform' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSelectedTerraformCloud('gcp')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all ${
                  selectedTerraformCloud === 'gcp'
                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                Google Cloud (GCP) HCL
              </button>
              <button
                onClick={() => setSelectedTerraformCloud('azure')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all ${
                  selectedTerraformCloud === 'azure'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                Microsoft Azure HCL
              </button>
            </div>

            <button
              onClick={() => {
                const code =
                  selectedTerraformCloud === 'gcp'
                    ? data?.terraform.gcpHcl
                    : data?.terraform.azureHcl;
                if (code) copyToClipboard(code, 'tf-code');
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition-all inline-flex items-center gap-1.5"
            >
              {copiedId === 'tf-code' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied HCL
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-400" /> Copy Terraform
                </>
              )}
            </button>
          </div>

          <div className="relative">
            <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 overflow-x-auto max-h-96 whitespace-pre">
              {selectedTerraformCloud === 'gcp'
                ? data?.terraform.gcpHcl
                : data?.terraform.azureHcl}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
