'use client';

import React, { useState, useEffect } from 'react';
import {
  Database,
  HardDrive,
  TrendingDown,
  DollarSign,
  Layers,
  Trash2,
  Clock,
  ShieldCheck,
  FileCode,
  Sliders,
  Copy,
  Check,
  X,
  RefreshCw,
  Sparkles,
  AlertTriangle,
  Archive,
  ArrowRight,
  ShieldAlert,
  HelpCircle,
  FileText,
} from 'lucide-react';
import {
  StorageLensSummary,
  S3BucketInsight,
  StorageClassDistribution,
} from '@/lib/storage-lens/types';
import {
  generateTerraformLifecycleRules,
  generateTerraformIntelligentTiering,
  generateCliLifecycleCommand,
} from '@/lib/storage-lens/lens-engine';

export default function StorageLensPage() {
  const [summary, setSummary] = useState<StorageLensSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [iaDays, setIaDays] = useState<number>(30);
  const [glacierDays, setGlacierDays] = useState<number>(90);
  const [deepArchiveDays, setDeepArchiveDays] = useState<number>(180);
  const [abortMpuDays, setAbortMpuDays] = useState<number>(7);
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'tf-lifecycle' | 'tf-tiering' | 'cli'>('tf-lifecycle');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    fetchStorageSummary();
  }, [iaDays, glacierDays, deepArchiveDays, abortMpuDays]);

  const fetchStorageSummary = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        iaDays: iaDays.toString(),
        glacierDays: glacierDays.toString(),
        deepArchiveDays: deepArchiveDays.toString(),
        abortMpuDays: abortMpuDays.toString(),
      });
      const res = await fetch(`/api/storage-lens?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setSummary(data);
      }
    } catch (err) {
      console.error('Failed to fetch storage lens data:', err);
    } finally {
      setLoading(false);
    }
  };

  const resetToBaseline = () => {
    setIaDays(30);
    setGlacierDays(90);
    setDeepArchiveDays(180);
    setAbortMpuDays(7);
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  // Filter buckets based on selected pill
  const allBuckets = summary?.buckets || [];
  const highSavingsCount = allBuckets.filter((b) => b.savingsPercent >= 40).length;
  const hasMpuCount = allBuckets.filter((b) => (b.incompleteMpuCount || 0) > 0 || b.incompleteMpuWasteGb > 0).length;
  const missingLifecycleCount = allBuckets.filter((b) => !b.hasLifecyclePolicy && !b.isEmpty).length;
  const emptyBucketsCount = allBuckets.filter((b) => b.isEmpty || (b.totalObjectsCount === 0 && (b.totalStorageBytes ?? b.totalStorageTb) === 0)).length;

  const filteredBuckets = allBuckets.filter((b) => {
    if (selectedFilter === 'high_savings') return b.savingsPercent >= 40;
    if (selectedFilter === 'has_mpu') return (b.incompleteMpuCount || 0) > 0 || b.incompleteMpuWasteGb > 0;
    if (selectedFilter === 'missing_lifecycle') return !b.hasLifecyclePolicy && !b.isEmpty;
    if (selectedFilter === 'empty_buckets') return b.isEmpty || (b.totalObjectsCount === 0 && (b.totalStorageBytes ?? b.totalStorageTb) === 0);
    return true;
  });

  const stdDist = summary?.storageClassDistribution?.find((d) => d.storageClass === 'STANDARD');
  const iaDist = summary?.storageClassDistribution?.find((d) => d.storageClass === 'STANDARD_IA');
  const glacierDist = summary?.storageClassDistribution?.find((d) => d.storageClass === 'GLACIER_IR');
  const deepDist = summary?.storageClassDistribution?.find((d) => d.storageClass === 'DEEP_ARCHIVE');
  const wasteDist = summary?.storageClassDistribution?.find((d) => d.storageClass === 'ONEZONE_IA');
  const totalWasteCostUsd = Number(((summary?.incompleteMpuCostUsd || 0) + (summary?.noncurrentVersionsCostUsd || 0)).toFixed(2));

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 p-6 lg:p-8">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-amber-500/20 via-orange-500/20 to-red-500/20 border border-amber-500/30 shadow-lg shadow-amber-500/10">
              <Database className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  S3 Storage Class & Lifecycle Autopilot
                </h1>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/25 font-semibold">
                  Storage Lens & MPU Cleaner
                </span>
                {(summary as any)?.isLiveAws && (
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 font-semibold">
                    Live AWS: {(summary as any)?.accountName || (summary as any)?.awsAccountId}
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Storage class distribution analytics, abandoned multipart upload purging, and automated lifecycle transition modeling.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsDrawerOpen(true)}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-all"
          >
            <FileCode className="w-3.5 h-3.5 text-purple-400" />
            Terraform S3 Lifecycle
          </button>
          <button
            onClick={fetchStorageSummary}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-500/20 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Re-simulate
          </button>
        </div>
      </div>

      {/* ── Top 4 KPI Metrics ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {/* Total Storage Monitored */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-slate-800/80 relative overflow-hidden group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Total Monitored S3 Storage</span>
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
              <HardDrive className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-white tracking-tight font-mono">
              {summary?.formattedTotalStorage || (summary ? `${summary.totalStorageTb} TB` : '—')}
            </span>
            <span className="text-xs text-slate-400">
              across {summary?.totalBucketsCount ?? 0} buckets
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            {summary ? `${summary.totalObjectsCount.toLocaleString()} active objects indexed` : 'Loading S3 telemetry...'}
            {summary?.emptyBucketsCount ? ` • ${summary.emptyBucketsCount} empty` : ''}
          </div>
        </div>

        {/* Current Monthly Spend */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-slate-800/80 relative overflow-hidden group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Current Monthly S3 Spend</span>
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-amber-400 tracking-tight font-mono">
              ${summary ? summary.currentMonthlySpendUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'}
            </span>
            <span className="text-xs text-slate-400">/mo</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            {stdDist?.percentage ?? 100}% on S3 Standard • {missingLifecycleCount} missing lifecycle
          </div>
        </div>

        {/* Recoverable Lifecycle Savings */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-emerald-500/30 relative overflow-hidden group hover:border-emerald-500/50 transition-all">
          <div className="flex items-center justify-between text-xs text-emerald-400 font-medium">
            <span>Recoverable Lifecycle Savings</span>
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-emerald-400 tracking-tight font-mono">
              +${summary ? summary.netMonthlySavingsUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'}
            </span>
            <span className="text-xs text-emerald-400/70">/mo</span>
          </div>
          <div className="mt-2 flex items-center gap-1 text-xs text-emerald-400 font-semibold">
            <span>{summary?.savingsPercentage ?? 0}% cut</span>
            <span className="text-slate-400 font-normal">
              (${summary ? summary.annualizedSavingsUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0'}/yr)
            </span>
          </div>
        </div>

        {/* Incomplete Multipart & Version Waste */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-rose-500/30 relative overflow-hidden group hover:border-rose-500/50 transition-all">
          <div className="flex items-center justify-between text-xs text-rose-400 font-medium">
            <span>Ghost MPU & Version Waste</span>
            <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400">
              <Trash2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-rose-400 tracking-tight font-mono">
              {summary?.formattedTotalWaste || `${summary?.incompleteMpuWasteGb ?? 0} GB`}
            </span>
            <span className="text-xs text-rose-400/70">(${totalWasteCostUsd.toFixed(2)}/mo)</span>
          </div>
          <div className="mt-2 text-xs text-rose-400/80">
            {summary?.totalIncompleteMpuCount ?? 0} orphaned multipart uploads across {hasMpuCount} buckets
          </div>
        </div>
      </div>

      {/* ── Storage Class Distribution Visualizer ─────────────────────────────── */}
      <div className="mt-8 bg-[#0c1220] border border-slate-800/80 rounded-xl p-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-400" />
              S3 Organization Storage Class Distribution
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {summary?.formattedTotalStorage || `${summary?.totalStorageTb ?? 0} TB`} total footprint across Standard ($0.025/GB), IA ($0.0125/GB), Glacier IR ($0.004/GB), and Deep Archive ($0.00099/GB).
            </p>
          </div>
        </div>

        {/* Horizontal Stacked Bar */}
        <div className="w-full h-5 bg-slate-900 rounded-full overflow-hidden flex border border-slate-800 mb-4">
          <div style={{ width: `${stdDist?.percentage ?? 100}%` }} className="bg-amber-500 h-full" title="Standard" />
          <div style={{ width: `${iaDist?.percentage ?? 0}%` }} className="bg-blue-500 h-full" title="Standard-IA" />
          <div style={{ width: `${glacierDist?.percentage ?? 0}%` }} className="bg-cyan-400 h-full" title="Glacier Instant" />
          <div style={{ width: `${deepDist?.percentage ?? 0}%` }} className="bg-indigo-500 h-full" title="Deep Archive" />
          <div style={{ width: `${wasteDist?.percentage ?? 0}%` }} className="bg-rose-500 h-full" title="Waste" />
        </div>

        {/* Distribution Details Legend Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-2">
          {(summary?.storageClassDistribution || []).map((dist) => (
            <div key={dist.storageClass} className="p-3 rounded-lg bg-slate-900/60 border border-slate-800/80">
              <div className="flex items-center gap-1.5 text-xs text-slate-300 font-semibold truncate">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    dist.storageClass === 'STANDARD'
                      ? 'bg-amber-500'
                      : dist.storageClass === 'STANDARD_IA'
                      ? 'bg-blue-500'
                      : dist.storageClass === 'GLACIER_IR'
                      ? 'bg-cyan-400'
                      : dist.storageClass === 'DEEP_ARCHIVE'
                      ? 'bg-indigo-500'
                      : 'bg-rose-500'
                  }`}
                />
                <span className="truncate">{dist.label}</span>
              </div>
              <div className="mt-2 text-sm font-bold text-white font-mono">
                {dist.formattedVolume || `${dist.volumeTb} TB`} ({dist.percentage}%)
              </div>
              <div className="mt-1 text-[11px] text-slate-400 flex justify-between">
                <span>${dist.ratePerGbUsd}/GB</span>
                <span className="text-slate-300 font-medium">${dist.monthlyCostUsd.toLocaleString()}/mo</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Interactive Lifecycle Autopilot Simulator ─────────────────────────── */}
      <div className="mt-8 p-5 rounded-xl bg-[#0c1220] border border-slate-800/80 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-amber-400" />
              Interactive S3 Lifecycle Policy Autopilot Simulator
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Tune transition aging thresholds and evaluate immediate run-rate savings across all {summary?.totalBucketsCount ?? 0} discovered S3 buckets.
            </p>
          </div>
          <button
            onClick={resetToBaseline}
            className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 text-xs font-semibold transition-colors"
          >
            Reset to Best-Practice Defaults
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Transition to Standard-IA */}
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span className="text-slate-300">Transition to Standard-IA</span>
                <span className="font-mono font-bold text-blue-400">{iaDays} Days</span>
              </div>
              <p className="text-[11px] text-slate-500 mb-4">
                Reduces storage fee by 45% ($0.0125/GB).
              </p>
            </div>
            <input
              type="range"
              min="15"
              max="90"
              step="5"
              value={iaDays}
              onChange={(e) => setIaDays(parseInt(e.target.value))}
              className="w-full accent-blue-500"
            />
          </div>

          {/* Transition to Glacier Instant */}
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span className="text-slate-300">Glacier Instant Retrieval</span>
                <span className="font-mono font-bold text-cyan-400">{glacierDays} Days</span>
              </div>
              <p className="text-[11px] text-slate-500 mb-4">
                Reduces storage fee by 82.6% ($0.004/GB).
              </p>
            </div>
            <input
              type="range"
              min="60"
              max="180"
              step="10"
              value={glacierDays}
              onChange={(e) => setGlacierDays(parseInt(e.target.value))}
              className="w-full accent-cyan-500"
            />
          </div>

          {/* Transition to Deep Archive */}
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span className="text-slate-300">Glacier Deep Archive</span>
                <span className="font-mono font-bold text-indigo-400">{deepArchiveDays} Days</span>
              </div>
              <p className="text-[11px] text-slate-500 mb-4">
                Maximum savings: 95.7% cut ($0.00099/GB).
              </p>
            </div>
            <input
              type="range"
              min="90"
              max="365"
              step="15"
              value={deepArchiveDays}
              onChange={(e) => setDeepArchiveDays(parseInt(e.target.value))}
              className="w-full accent-indigo-500"
            />
          </div>

          {/* Abort Incomplete Multipart Uploads */}
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span className="text-slate-300">Abort Incomplete MPUs</span>
                <span className="font-mono font-bold text-rose-400">{abortMpuDays} Days</span>
              </div>
              <p className="text-[11px] text-slate-500 mb-4">
                Purges {summary?.totalIncompleteMpuCount ?? 0} abandoned multipart uploads (saves ${summary?.incompleteMpuCostUsd?.toFixed(2) ?? '0.00'}/mo).
              </p>
            </div>
            <input
              type="range"
              min="1"
              max="14"
              step="1"
              value={abortMpuDays}
              onChange={(e) => setAbortMpuDays(parseInt(e.target.value))}
              className="w-full accent-rose-500"
            />
          </div>
        </div>
      </div>

      {/* ── S3 Bucket Inventory & Waste Inspector ─────────────────────────────── */}
      <div className="mt-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-amber-400" />
              S3 Bucket Inventory & Waste Inspector
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Sorted by real CloudWatch & S3 storage footprint, object count, versioning state, and active incomplete multipart uploads.
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg p-1 text-xs">
            <button
              onClick={() => setSelectedFilter('all')}
              className={`px-3 py-1 rounded font-semibold transition-all ${
                selectedFilter === 'all'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              All Buckets ({allBuckets.length})
            </button>
            <button
              onClick={() => setSelectedFilter('high_savings')}
              className={`px-3 py-1 rounded font-semibold transition-all ${
                selectedFilter === 'high_savings'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              High Savings ({highSavingsCount})
            </button>
            <button
              onClick={() => setSelectedFilter('has_mpu')}
              className={`px-3 py-1 rounded font-semibold transition-all ${
                selectedFilter === 'has_mpu'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Active MPU Waste ({hasMpuCount})
            </button>
            <button
              onClick={() => setSelectedFilter('missing_lifecycle')}
              className={`px-3 py-1 rounded font-semibold transition-all ${
                selectedFilter === 'missing_lifecycle'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Missing Lifecycle ({missingLifecycleCount})
            </button>
            {emptyBucketsCount > 0 && (
              <button
                onClick={() => setSelectedFilter('empty_buckets')}
                className={`px-3 py-1 rounded font-semibold transition-all ${
                  selectedFilter === 'empty_buckets'
                    ? 'bg-slate-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Empty ({emptyBucketsCount})
              </button>
            )}
          </div>
        </div>

        {/* Buckets Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBuckets.length === 0 ? (
            <div className="col-span-full py-12 px-4 text-center rounded-xl bg-slate-900/30 border border-slate-800">
              <Database className="w-8 h-8 text-slate-600 mx-auto mb-3" />
              <div className="text-sm font-medium text-slate-300">No S3 storage buckets match this filter</div>
              <div className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Switch filter tabs above to view all {allBuckets.length} discovered S3 buckets in your AWS account.
              </div>
            </div>
          ) : (
            filteredBuckets.map((b) => (
              <div
                key={b.bucketName}
                className="p-5 rounded-xl bg-[#0c1220] border border-slate-800/80 hover:border-slate-700 transition-all flex flex-col justify-between shadow-lg"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-white font-mono truncate" title={b.bucketName}>
                        {b.bucketName}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-400">
                        <span>{b.region}</span>
                        <span>•</span>
                        <span>{b.totalObjectsCount.toLocaleString()} objects</span>
                        <span>•</span>
                        <span>Versioning: {b.versioningStatus || 'Disabled'}</span>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider border ${
                        b.isEmpty
                          ? 'bg-slate-800 text-slate-300 border-slate-700'
                          : b.hasLifecyclePolicy
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      }`}
                    >
                      {b.isEmpty ? 'Empty (0 B)' : b.hasLifecyclePolicy ? 'Lifecycle Active' : 'No Lifecycle'}
                    </span>
                  </div>

                  {/* Storage & Spend Numbers */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-lg bg-slate-900/60 border border-slate-800 text-xs mb-4">
                    <div>
                      <div className="text-[11px] text-slate-500">Storage Size</div>
                      <div className="text-sm font-bold text-white font-mono mt-0.5">
                        {b.formattedSize || `${b.totalStorageTb} TB`}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Current Spend</div>
                      <div className="text-sm font-bold text-amber-400 font-mono mt-0.5">
                        ${b.currentMonthlySpendUsd.toFixed(2)}/mo
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Potential Savings</div>
                      <div className="text-sm font-bold text-emerald-400 font-mono mt-0.5">
                        +${b.monthlySavingsUsd.toFixed(2)} ({b.savingsPercent}%)
                      </div>
                    </div>
                  </div>

                  {/* Waste Indicators */}
                  <div className="space-y-1.5 text-[11px] mb-4">
                    {(b.incompleteMpuWasteGb > 0 || (b.incompleteMpuCount || 0) > 0) && (
                      <div className="flex justify-between items-center text-rose-400 bg-rose-950/20 p-2 rounded border border-rose-500/30">
                        <span className="flex items-center gap-1.5">
                          <Trash2 className="w-3.5 h-3.5" />
                          Incomplete Multipart Uploads ({b.incompleteMpuCount || 1} active):
                        </span>
                        <span className="font-mono font-bold">
                          {b.incompleteMpuWasteGb} GB (${b.incompleteMpuCostUsd.toFixed(2)}/mo)
                        </span>
                      </div>
                    )}

                    {b.noncurrentVersionsTb > 0 && (
                      <div className="flex justify-between items-center text-indigo-300 bg-indigo-950/20 p-2 rounded border border-indigo-500/30">
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          Superseded Noncurrent Versions:
                        </span>
                        <span className="font-mono font-bold">
                          {b.noncurrentVersionsTb} TB (${b.noncurrentVersionsCostUsd.toFixed(2)}/mo)
                        </span>
                      </div>
                    )}

                    {b.isEmpty && (
                      <div className="flex justify-between items-center text-slate-300 bg-slate-900/60 p-2 rounded border border-slate-700/60">
                        <span className="flex items-center gap-1.5">
                          <Archive className="w-3.5 h-3.5 text-slate-400" />
                          Unused / Empty Bucket:
                        </span>
                        <span className="font-mono text-slate-400">0 Objects (0 B)</span>
                      </div>
                    )}
                  </div>

                  {/* Recommendation */}
                  <div className="p-3 rounded-lg bg-black/40 border border-slate-800/80 text-xs">
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">
                      Recommended Optimization:
                    </div>
                    <div className="text-slate-200 mt-1 leading-relaxed">
                      {b.primaryOptimizationAction}
                    </div>
                  </div>
                </div>

                {/* Card Footer CLI Copy */}
                <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 font-mono">
                    Recommended: {b.isEmpty ? 'DELETE_EMPTY_BUCKET' : b.recommendedTier}
                  </span>

                  <button
                    onClick={() => copyToClipboard(b.remediationSnippet, `cli-${b.bucketName}`)}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold border border-slate-700 transition-colors flex items-center gap-1"
                  >
                    {copiedKey === `cli-${b.bucketName}` ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy CLI Playbook</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ── Slide-Over Drawer for IaC Blueprints ──────────────────────────────── */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-2xl bg-[#0c1220] border-l border-slate-800 h-full overflow-y-auto p-6 flex flex-col justify-between shadow-2xl">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <FileCode className="w-5 h-5 text-purple-400" />
                  <h3 className="text-lg font-bold text-white">
                    S3 Storage Lifecycle IaC Blueprints
                  </h3>
                </div>
                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Tabs */}
              <div className="flex items-center gap-2 mt-4 pb-2 border-b border-slate-800/80 text-xs font-semibold">
                <button
                  onClick={() => setDrawerTab('tf-lifecycle')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    drawerTab === 'tf-lifecycle'
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Terraform Lifecycle
                </button>
                <button
                  onClick={() => setDrawerTab('tf-tiering')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    drawerTab === 'tf-tiering'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Intelligent-Tiering
                </button>
                <button
                  onClick={() => setDrawerTab('cli')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    drawerTab === 'cli'
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  AWS CLI
                </button>
              </div>

              {/* Drawer Tab Content */}
              <div className="mt-4">
                {drawerTab === 'tf-lifecycle' && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-slate-300 font-semibold">
                        Terraform S3 Lifecycle Configuration
                      </span>
                      <button
                        onClick={() =>
                          copyToClipboard(
                            generateTerraformLifecycleRules(summary?.lifecycleConfig || {
                              transitionIaDays: 30,
                              transitionGlacierDays: 90,
                              transitionDeepArchiveDays: 180,
                              expireNoncurrentVersionDays: 30,
                              abortIncompleteMpuDays: 7,
                            }),
                            'tf-lifecycle'
                          )
                        }
                        className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                      >
                        {copiedKey === 'tf-lifecycle' ? (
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
                    <pre className="p-3.5 rounded-lg bg-black/70 border border-slate-800 font-mono text-[11px] text-slate-200 overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-[380px]">
                      {generateTerraformLifecycleRules(summary?.lifecycleConfig || {
                        transitionIaDays: 30,
                        transitionGlacierDays: 90,
                        transitionDeepArchiveDays: 180,
                        expireNoncurrentVersionDays: 30,
                        abortIncompleteMpuDays: 7,
                      })}
                    </pre>
                  </div>
                )}

                {drawerTab === 'tf-tiering' && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-slate-300 font-semibold">
                        Terraform S3 Intelligent-Tiering
                      </span>
                      <button
                        onClick={() =>
                          copyToClipboard(
                            generateTerraformIntelligentTiering(),
                            'tf-tiering'
                          )
                        }
                        className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                      >
                        {copiedKey === 'tf-tiering' ? (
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
                    <pre className="p-3.5 rounded-lg bg-black/70 border border-slate-800 font-mono text-[11px] text-slate-200 overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-[380px]">
                      {generateTerraformIntelligentTiering()}
                    </pre>
                  </div>
                )}

                {drawerTab === 'cli' && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-slate-300 font-semibold">
                        AWS CLI S3 Lifecycle Policy Update
                      </span>
                      <button
                        onClick={() =>
                          copyToClipboard(generateCliLifecycleCommand(), 'cli-lifecycle')
                        }
                        className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                      >
                        {copiedKey === 'cli-lifecycle' ? (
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
                      {generateCliLifecycleCommand()}
                    </pre>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Strict Read-Only AWS Guarantee</span>
              </div>
              <button
                onClick={() => setIsDrawerOpen(false)}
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
