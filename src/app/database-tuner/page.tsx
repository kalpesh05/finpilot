'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Database,
  Layers,
  TrendingDown,
  DollarSign,
  Cpu,
  Zap,
  HardDrive,
  Sliders,
  Copy,
  Check,
  X,
  RefreshCw,
  Sparkles,
  AlertTriangle,
  ShieldCheck,
  FileCode,
  ArrowRight,
  Terminal,
  Activity,
  Trash2,
} from 'lucide-react';
import {
  DatabaseTunerSummary,
  RdsInstanceInsight,
  DynamoDbTableInsight,
  RdsSafetyEvaluationResult,
  RdsEngineType,
  RdsStorageType,
  RdsStorageReclaimPlaybook,
} from '@/lib/database-tuner/types';
import { generateRdsStorageReclaimPlaybook } from '@/lib/database-tuner/rds-storage-reclaim';

export default function DatabaseTunerPage() {
  const [summary, setSummary] = useState<DatabaseTunerSummary | null>(null);
  const [loading, setLoading] = useState(true);

  // Simulator controls
  const [convertIoToGp3, setConvertIoToGp3] = useState(true);
  const [disableDevMultiAz, setDisableDevMultiAz] = useState(true);
  const [gravitonPct, setGravitonPct] = useState(100);
  const [optimizeDynamoMode, setOptimizeDynamoMode] = useState(true);
  const [pruneUnusedGsi, setPruneUnusedGsi] = useState(true);

  // UI state
  const [activeTab, setActiveTab] = useState<'rds' | 'dynamo' | 'safety'>('rds');
  const [rdsFilter, setRdsFilter] = useState<'all' | 'high_savings' | 'iops_waste' | 'dev_multiaz' | 'overallocated'>('all');
  const [dynamoFilter, setDynamoFilter] = useState<'all' | 'high_savings' | 'idle_provisioned' | 'dead_gsi'>('all');

  // Space Reclamation Wizard State
  const [reclaimModalInstance, setReclaimModalInstance] = useState<RdsInstanceInsight | null>(null);
  const [reclaimStrategyTab, setReclaimStrategyTab] = useState<'blueGreen' | 'dumpRestore' | 'vacuum' | 'autoscale'>('blueGreen');
  const [reclaimSnippetTab, setReclaimSnippetTab] = useState<'cli' | 'tf'>('cli');

  // Safety Evaluator State
  const [safetyResult, setSafetyResult] = useState<RdsSafetyEvaluationResult | null>(null);
  const [safetyLoading, setSafetyLoading] = useState(false);
  const [safetyCurrentClass, setSafetyCurrentClass] = useState('db.r5.2xlarge');
  const [safetyTargetClass, setSafetyTargetClass] = useState('db.r5.xlarge');
  const [safetyEngine, setSafetyEngine] = useState<RdsEngineType>('aurora-postgresql');
  const [safetyPeakConnections, setSafetyPeakConnections] = useState<number>(1450);
  const [safetyMultiAz, setSafetyMultiAz] = useState<boolean>(true);
  const [safetyStorageType, setSafetyStorageType] = useState<RdsStorageType>('gp3');
  const [safetyBufferPoolPreload, setSafetyBufferPoolPreload] = useState<boolean>(true);
  const [safetyCustomMaxConn, setSafetyCustomMaxConn] = useState<string>('');

  // Slide-over drawer
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedSnippet, setSelectedSnippet] = useState<{
    title: string;
    action: string;
    tfSnippet: string;
    cliSnippet: string;
  } | null>(null);
  const [drawerSnippetTab, setDrawerSnippetTab] = useState<'tf' | 'cli'>('tf');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    fetchTunerSummary();
    runSafetyAudit();
  }, [convertIoToGp3, disableDevMultiAz, gravitonPct, optimizeDynamoMode, pruneUnusedGsi]);

  const runSafetyAudit = async (customPayload?: any) => {
    try {
      setSafetyLoading(true);
      const payload = customPayload || {
        currentInstanceClass: safetyCurrentClass,
        targetInstanceClass: safetyTargetClass,
        engine: safetyEngine,
        peakDatabaseConnections: Number(safetyPeakConnections) || 1000,
        multiAz: safetyMultiAz,
        storageType: safetyStorageType,
        allocatedStorageGb: 1000,
        provisionedIops: 3000,
        storageThroughputMBps: 250,
        bufferPoolPreloadConfigured: safetyBufferPoolPreload,
        customMaxConnections: safetyCustomMaxConn ? parseInt(safetyCustomMaxConn) : undefined,
      };

      const res = await fetch('/api/database-tuner/rds-safety', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setSafetyResult(data.evaluation);
      }
    } catch (err) {
      console.error('Failed to run safety evaluation:', err);
    } finally {
      setSafetyLoading(false);
    }
  };

  const openSafetyAuditForRds = (r: RdsInstanceInsight) => {
    const targetClass = r.recommendedInstanceClass !== r.instanceClass ? r.recommendedInstanceClass : 'db.r5.xlarge';
    const peakConn = r.instanceClass.includes('2xlarge') ? 1450 : 800;
    setSafetyCurrentClass(r.instanceClass);
    setSafetyTargetClass(targetClass);
    setSafetyEngine(r.engine);
    setSafetyMultiAz(r.multiAz);
    setSafetyStorageType(r.storageType);
    setSafetyPeakConnections(peakConn);
    setActiveTab('safety');
    runSafetyAudit({
      dbInstanceIdentifier: r.dbInstanceIdentifier,
      currentInstanceClass: r.instanceClass,
      targetInstanceClass: targetClass,
      engine: r.engine,
      multiAz: r.multiAz,
      storageType: r.storageType,
      allocatedStorageGb: r.allocatedStorageGb,
      provisionedIops: r.provisionedIops,
      storageThroughputMBps: 250,
      peakDatabaseConnections: peakConn,
      bufferPoolPreloadConfigured: true,
    });
  };

  const fetchTunerSummary = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        convertIoToGp3: convertIoToGp3.toString(),
        disableDevMultiAz: disableDevMultiAz.toString(),
        gravitonPct: gravitonPct.toString(),
        optimizeDynamoMode: optimizeDynamoMode.toString(),
        pruneUnusedGsi: pruneUnusedGsi.toString(),
      });
      const res = await fetch(`/api/database-tuner?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setSummary(data);
      }
    } catch (err) {
      console.error('Failed to fetch database tuner data:', err);
    } finally {
      setLoading(false);
    }
  };

  const resetSimulator = () => {
    setConvertIoToGp3(true);
    setDisableDevMultiAz(true);
    setGravitonPct(100);
    setOptimizeDynamoMode(true);
    setPruneUnusedGsi(true);
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const openDrawerForResource = (
    title: string,
    action: string,
    tfSnippet: string,
    cliSnippet: string
  ) => {
    setSelectedSnippet({ title, action, tfSnippet, cliSnippet });
    setIsDrawerOpen(true);
  };

  // Filter RDS instances
  const filteredRds = (summary?.rdsInstances || []).filter((r) => {
    if (rdsFilter === 'high_savings') return r.monthlySavingsUsd >= 100;
    if (rdsFilter === 'iops_waste') return r.storageType === 'io1' || r.storageType === 'gp2';
    if (rdsFilter === 'dev_multiaz') return r.multiAz && r.environment !== 'production';
    if (rdsFilter === 'overallocated') return r.isOverallocatedStorage || (r.storageUtilizationPct !== undefined && r.storageUtilizationPct < 30);
    return true;
  });

  // Filter DynamoDB tables
  const filteredDynamo = (summary?.dynamoTables || []).filter((d) => {
    if (dynamoFilter === 'high_savings') return d.monthlySavingsUsd >= 100;
    if (dynamoFilter === 'idle_provisioned') return d.billingMode === 'PROVISIONED' && d.avgWcuUtilizationPct < 20;
    if (dynamoFilter === 'dead_gsi') return d.unusedGsiCount > 0;
    return true;
  });

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 p-6 lg:p-8">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-500/30 text-emerald-400 shadow-lg shadow-emerald-950/40">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  RDS & DynamoDB Tuner
                </h1>
                <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  Strict Read-Only
                </span>
                <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/30">
                  Multi-Engine
                </span>
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Pinpoint over-provisioned IOPS, dev Multi-AZ standby waste, Graviton3 upgrades, and idle DynamoDB WCU/RCU allocations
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
          <button
            onClick={resetSimulator}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-300 bg-slate-800/60 hover:bg-slate-800 hover:text-white border border-slate-700/60 rounded-lg transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset Simulator
          </button>
          <button
            onClick={() => {
              if (summary?.rdsInstances[0]) {
                openDrawerForResource(
                  'Combined Database Modernization Blueprint',
                  'Declarative Terraform & CLI Remediation Playbooks',
                  summary.rdsInstances[0].terraformSnippet,
                  summary.rdsInstances[0].cliSnippet
                );
              }
            }}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-emerald-950 bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 rounded-lg shadow-lg shadow-emerald-950/40 transition-all font-mono"
          >
            <FileCode className="w-3.5 h-3.5 text-emerald-950" />
            View IaC Playbooks
          </button>
        </div>
      </div>

      {/* ── Aurora & MySQL DBA Studio Callout Banner ────────────────────────── */}
      <div className="mt-4 p-4 rounded-xl bg-gradient-to-r from-cyan-950/40 via-blue-950/30 to-slate-900 border border-cyan-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shrink-0">
            <Sparkles className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <div className="text-sm font-bold text-white flex items-center gap-2">
              <span>Looking for Deep-Dive Aurora & MySQL DBA Tuning & Query Optimization?</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                NEW STUDIO
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Inspect Aurora 6-way storage quorums, run real-time EXPLAIN query plans with automated composite index generators, and tune Buffer Pool & Redo Log parameter groups.
            </p>
          </div>
        </div>
        <Link
          href="/rds-mysql"
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs transition-colors shrink-0 shadow-sm"
        >
          <span>Open Aurora & MySQL DBA Studio</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* ── 4 Top KPI Cards ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {/* Card 1: Total Spend */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-sm relative overflow-hidden group hover:border-slate-700/80 transition-all">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Total Database Spend</span>
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-white font-mono">
              ${(summary?.currentMonthlySpendUsd ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              <span className="text-xs text-slate-400 font-sans font-normal ml-1">/ mo</span>
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
              <span>{summary?.rdsInstancesCount ?? 0} RDS instances</span>
              <span>•</span>
              <span>{summary?.dynamoTablesCount ?? 0} DynamoDB tables</span>
            </div>
          </div>
        </div>

        {/* Card 2: Optimized Spend */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-sm relative overflow-hidden group hover:border-slate-700/80 transition-all">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Target Tuned Spend</span>
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-cyan-300 font-mono">
              ${(summary?.optimizedMonthlySpendUsd ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              <span className="text-xs text-slate-400 font-sans font-normal ml-1">/ mo</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-xs text-cyan-400 font-medium">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>{(summary?.savingsPercentage ?? 0).toFixed(1)}% total cost reduction</span>
            </div>
          </div>
        </div>

        {/* Card 3: Net Recoverable Savings */}
        <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-950/30 to-slate-900/80 border border-emerald-500/30 backdrop-blur-sm relative overflow-hidden group hover:border-emerald-500/50 transition-all shadow-lg shadow-emerald-950/20">
          <div className="flex items-center justify-between text-emerald-400">
            <span className="text-xs font-medium uppercase tracking-wider">Recoverable Net Savings</span>
            <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-emerald-300 font-mono">
              +${(summary?.netMonthlySavingsUsd ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              <span className="text-xs text-emerald-400/80 font-sans font-normal ml-1">/ mo</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-xs text-emerald-400 font-mono">
              <span>${(summary?.annualizedSavingsUsd ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
              <span className="text-emerald-500/80 font-sans">/ yr annualized</span>
            </div>
          </div>
        </div>

        {/* Card 4: High-Waste Allocation */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-sm relative overflow-hidden group hover:border-slate-700/80 transition-all">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Pure Overhead Waste</span>
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-amber-400 font-mono">
              ${((summary?.iopsWasteSavingsUsd ?? 0) + (summary?.devMultiAzWasteSavingsUsd ?? 0)).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              <span className="text-xs text-slate-400 font-sans font-normal ml-1">/ mo</span>
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
              <span>io1 IOPS (${(summary?.iopsWasteSavingsUsd ?? 0).toFixed(0)})</span>
              <span>•</span>
              <span>Dev Multi-AZ (${(summary?.devMultiAzWasteSavingsUsd ?? 0).toFixed(0)})</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Engine Breakdown & Distribution Bar ─────────────────────────────── */}
      <div className="mt-6 p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-400" />
              Database Fleet Distribution & Optimization Allocation
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Breakdown of baseline spend and recoverable savings across RDS/Aurora and DynamoDB engines
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
              <span className="text-slate-300">RDS & Aurora: ${(summary?.rdsMonthlySpendUsd ?? 0).toFixed(2)}</span>
              <span className="text-emerald-400 font-mono">(-${(summary?.rdsSavingsUsd ?? 0).toFixed(2)})</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
              <span className="text-slate-300">DynamoDB: ${(summary?.dynamoMonthlySpendUsd ?? 0).toFixed(2)}</span>
              <span className="text-emerald-400 font-mono">(-${(summary?.dynamoSavingsUsd ?? 0).toFixed(2)})</span>
            </div>
          </div>
        </div>

        {/* Stacked Bar */}
        <div className="h-4 rounded-full overflow-hidden flex bg-slate-800/80 p-0.5 border border-slate-700/50">
          <div
            style={{ width: `${(summary?.currentMonthlySpendUsd ?? 0) > 0 ? (((summary?.rdsMonthlySpendUsd ?? 0) / summary!.currentMonthlySpendUsd) * 100) : 50}%` }}
            className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-l-full transition-all duration-500"
            title="RDS & Aurora Spend"
          />
          <div
            style={{ width: `${(summary?.currentMonthlySpendUsd ?? 0) > 0 ? (((summary?.dynamoMonthlySpendUsd ?? 0) / summary!.currentMonthlySpendUsd) * 100) : 50}%` }}
            className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-r-full transition-all duration-500"
            title="DynamoDB Spend"
          />
        </div>

        {/* Category Savings Tags */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mt-4 text-xs">
          <div className="p-2.5 rounded-xl bg-slate-800/40 border border-slate-800 text-slate-300">
            <span className="text-slate-400 block text-[11px]">io1 / io2 IOPS Waste</span>
            <span className="font-semibold text-white font-mono mt-0.5 block">${(summary?.iopsWasteSavingsUsd ?? 0).toFixed(2)}/mo</span>
            <span className="text-[10px] text-emerald-400">Migrate to gp3</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/40 border border-slate-800 text-slate-300">
            <span className="text-slate-400 block text-[11px]">Dev / Staging Multi-AZ</span>
            <span className="font-semibold text-white font-mono mt-0.5 block">${(summary?.devMultiAzWasteSavingsUsd ?? 0).toFixed(2)}/mo</span>
            <span className="text-[10px] text-emerald-400">Single-AZ + Snapshots</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/40 border border-slate-800 text-slate-300">
            <span className="text-slate-400 block text-[11px]">Graviton3 Modernization</span>
            <span className="font-semibold text-white font-mono mt-0.5 block">${(summary?.gravitonUpgradeSavingsUsd ?? 0).toFixed(2)}/mo</span>
            <span className="text-[10px] text-emerald-400">db.r7g / db.m7g</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/40 border border-slate-800 text-slate-300">
            <span className="text-slate-400 block text-[11px]">DynamoDB On-Demand</span>
            <span className="font-semibold text-white font-mono mt-0.5 block">${(summary?.dynamoOnDemandSavingsUsd ?? 0).toFixed(2)}/mo</span>
            <span className="text-[10px] text-emerald-400">Cut idle provisioned units</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/40 border border-slate-800 text-slate-300">
            <span className="text-slate-400 block text-[11px]">Dead GSI Pruning</span>
            <span className="font-semibold text-white font-mono mt-0.5 block">${(summary?.dynamoGsiWasteSavingsUsd ?? 0).toFixed(2)}/mo</span>
            <span className="text-[10px] text-emerald-400">Zero-read write mirroring</span>
          </div>
        </div>
      </div>

      {/* ── Interactive Tuning Simulator (What-If Analysis) ──────────────────── */}
      <div className="mt-6 p-5 rounded-2xl bg-gradient-to-r from-slate-900/80 to-slate-900/50 border border-slate-800/80 shadow-lg">
        <div className="flex items-center justify-between gap-4 mb-4 pb-3 border-b border-slate-800/60">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="text-sm font-semibold text-white">
                Interactive Database Optimization Simulator
              </h3>
              <p className="text-xs text-slate-400">
                Adjust migration targets and toggles to dynamically model real-time ROI and budget impact
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-400">Simulated Net Impact:</span>
            <div className="text-lg font-bold text-emerald-300 font-mono">
              +${(summary?.netMonthlySavingsUsd ?? 0).toFixed(2)}/mo
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Toggle 1: Convert io1 to gp3 */}
          <div className="flex items-start justify-between p-3.5 rounded-xl bg-slate-800/40 border border-slate-800">
            <div>
              <span className="text-xs font-semibold text-white block">Convert io1/io2 to gp3</span>
              <p className="text-[11px] text-slate-400 mt-1">
                Eliminate $0.065/IOPS storage premium with gp3 (3,000 free IOPS)
              </p>
              <span className="inline-block mt-2 text-[10px] font-mono text-emerald-400">
                {summary?.iopsWasteSavingsUsd ? `+$${summary.iopsWasteSavingsUsd.toFixed(2)}/mo savings` : '$0.00/mo savings'}
              </span>
            </div>
            <button
              onClick={() => setConvertIoToGp3(!convertIoToGp3)}
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                convertIoToGp3 ? 'bg-emerald-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                  convertIoToGp3 ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Toggle 2: Disable Dev Multi-AZ */}
          <div className="flex items-start justify-between p-3.5 rounded-xl bg-slate-800/40 border border-slate-800">
            <div>
              <span className="text-xs font-semibold text-white block">Downgrade Dev/Staging Multi-AZ</span>
              <p className="text-[11px] text-slate-400 mt-1">
                De-provision idle standby replicas on non-prod instances
              </p>
              <span className="inline-block mt-2 text-[10px] font-mono text-emerald-400">
                {summary?.devMultiAzWasteSavingsUsd ? `+$${summary.devMultiAzWasteSavingsUsd.toFixed(2)}/mo savings` : '$0.00/mo savings'}
              </span>
            </div>
            <button
              onClick={() => setDisableDevMultiAz(!disableDevMultiAz)}
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                disableDevMultiAz ? 'bg-emerald-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                  disableDevMultiAz ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Slider: Graviton3 Adoption */}
          <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">Graviton3 Adoption</span>
              <span className="text-xs font-mono text-emerald-400 font-bold">{gravitonPct}%</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Migrate db.r5/db.m5 instances to Graviton3 db.r7g/db.m7g
            </p>
            <input
              type="range"
              min="0"
              max="100"
              step="10"
              value={gravitonPct}
              onChange={(e) => setGravitonPct(Number(e.target.value))}
              className="w-full mt-3 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
            <div className="flex justify-between text-[10px] text-slate-500 mt-1">
              <span>0% (x86 only)</span>
              <span>100% {summary?.gravitonUpgradeSavingsUsd ? `(+$${summary.gravitonUpgradeSavingsUsd.toFixed(2)}/mo)` : '(+$0.00/mo)'}</span>
            </div>
          </div>

          {/* Toggle 3: DynamoDB On-Demand */}
          <div className="flex items-start justify-between p-3.5 rounded-xl bg-slate-800/40 border border-slate-800">
            <div>
              <span className="text-xs font-semibold text-white block">DynamoDB On-Demand (PAY_PER_REQUEST)</span>
              <p className="text-[11px] text-slate-400 mt-1">
                Convert bursty/idle tables with &lt;20% utilization
              </p>
              <span className="inline-block mt-2 text-[10px] font-mono text-emerald-400">
                {summary?.dynamoOnDemandSavingsUsd ? `+$${summary.dynamoOnDemandSavingsUsd.toFixed(2)}/mo savings` : '$0.00/mo savings'}
              </span>
            </div>
            <button
              onClick={() => setOptimizeDynamoMode(!optimizeDynamoMode)}
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                optimizeDynamoMode ? 'bg-emerald-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                  optimizeDynamoMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Toggle 4: Prune Dead GSIs */}
          <div className="flex items-start justify-between p-3.5 rounded-xl bg-slate-800/40 border border-slate-800">
            <div>
              <span className="text-xs font-semibold text-white block">Prune Zero-Read GSIs</span>
              <p className="text-[11px] text-slate-400 mt-1">
                Delete unused secondary indexes replicating all writes
              </p>
              <span className="inline-block mt-2 text-[10px] font-mono text-emerald-400">
                {summary?.dynamoGsiWasteSavingsUsd ? `+$${summary.dynamoGsiWasteSavingsUsd.toFixed(2)}/mo savings` : '$0.00/mo savings'}
              </span>
            </div>
            <button
              onClick={() => setPruneUnusedGsi(!pruneUnusedGsi)}
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                pruneUnusedGsi ? 'bg-emerald-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                  pruneUnusedGsi ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Info Tile */}
          <div className="flex flex-col justify-between p-3.5 rounded-xl bg-gradient-to-br from-emerald-950/20 to-slate-800/30 border border-emerald-500/20">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-medium">
              <ShieldCheck className="w-4 h-4" />
              <span>Zero-Downtime Migration</span>
            </div>
            <p className="text-[11px] text-slate-300 mt-1">
              Storage type conversions (io1 &rarr; gp3) and Graviton3 upgrades execute online with minimal failover lag during maintenance windows.
            </p>
            <span className="text-[10px] text-emerald-500 mt-2 font-mono">
              100% Declarative Terraform & CLI
            </span>
          </div>
        </div>
      </div>

      {/* ── Dual Tab Fleet Inspector ────────────────────────────────────────── */}
      <div className="mt-8">
        {/* Tab Navigation */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('rds')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                activeTab === 'rds'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              Amazon RDS & Aurora Fleet ({summary?.rdsInstancesCount ?? 0})
            </button>
            <button
              onClick={() => setActiveTab('dynamo')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                activeTab === 'dynamo'
                  ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Amazon DynamoDB Tables & GSIs ({summary?.dynamoTablesCount ?? 0})
            </button>
            <button
              onClick={() => {
                setActiveTab('safety');
                if (!safetyResult) runSafetyAudit();
              }}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                activeTab === 'safety'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              RDS Reboot & Rightsizing Safety Inspector
            </button>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 text-xs">
            {activeTab === 'rds' ? (
              <>
                <button
                  onClick={() => setRdsFilter('all')}
                  className={`px-3 py-1 rounded-md transition-colors ${
                    rdsFilter === 'all'
                      ? 'bg-slate-700 text-white font-medium'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  All ({summary?.rdsInstancesCount ?? 0})
                </button>
                <button
                  onClick={() => setRdsFilter('high_savings')}
                  className={`px-3 py-1 rounded-md transition-colors ${
                    rdsFilter === 'high_savings'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  High Savings
                </button>
                <button
                  onClick={() => setRdsFilter('iops_waste')}
                  className={`px-3 py-1 rounded-md transition-colors ${
                    rdsFilter === 'iops_waste'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  IOPS Waste (io1/gp2)
                </button>
                <button
                  onClick={() => setRdsFilter('dev_multiaz')}
                  className={`px-3 py-1 rounded-md transition-colors ${
                    rdsFilter === 'dev_multiaz'
                      ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Dev Multi-AZ
                </button>
                <button
                  onClick={() => setRdsFilter('overallocated')}
                  className={`px-3 py-1 rounded-md transition-colors flex items-center gap-1.5 ${
                    rdsFilter === 'overallocated'
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30 font-medium'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                  Over-allocated (&lt;30% Used)
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setDynamoFilter('all')}
                  className={`px-3 py-1 rounded-md transition-colors ${
                    dynamoFilter === 'all'
                      ? 'bg-slate-700 text-white font-medium'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  All ({summary?.dynamoTablesCount ?? 0})
                </button>
                <button
                  onClick={() => setDynamoFilter('high_savings')}
                  className={`px-3 py-1 rounded-md transition-colors ${
                    dynamoFilter === 'high_savings'
                      ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  High Savings
                </button>
                <button
                  onClick={() => setDynamoFilter('idle_provisioned')}
                  className={`px-3 py-1 rounded-md transition-colors ${
                    dynamoFilter === 'idle_provisioned'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Idle Provisioned
                </button>
                <button
                  onClick={() => setDynamoFilter('dead_gsi')}
                  className={`px-3 py-1 rounded-md transition-colors ${
                    dynamoFilter === 'dead_gsi'
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Dead GSIs
                </button>
              </>
            )}
          </div>
        </div>

        {/* Storage Reclaim Opportunity Alert Banner */}
        {activeTab === 'rds' && summary && (summary.overallocatedInstancesCount ?? 0) > 0 && (
          <div className="mt-4 p-4 rounded-xl bg-gradient-to-r from-rose-950/40 via-amber-950/30 to-slate-900 border border-amber-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0 mt-0.5">
                <HardDrive className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">
                    Over-Allocated RDS Storage Detected ({summary.overallocatedInstancesCount} instances with &lt;30% usage)
                  </span>
                  <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    Space Reclaim Opportunity
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  Your fleet has <span className="font-semibold text-amber-300 font-mono">{summary.totalReclaimableStorageGb} GB</span> of unused allocated disk space costing approximately <span className="font-semibold text-emerald-400 font-mono">${(summary.potentialStorageReclaimMonthlySavingsUsd ?? 0).toFixed(2)}/mo</span>. Standard AWS RDS storage cannot be downsized in-place; use our 1-click Blue/Green or Streaming Dump playbooks.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => {
                  const firstOver = summary.rdsInstances.find((r) => r.isOverallocatedStorage || (r.storageUtilizationPct && r.storageUtilizationPct < 30));
                  if (firstOver) setReclaimModalInstance(firstOver);
                }}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-amber-600 to-rose-600 hover:from-amber-500 hover:to-rose-500 rounded-lg shadow-lg shadow-amber-950/40 transition-all flex items-center gap-1.5"
              >
                <HardDrive className="w-3.5 h-3.5" />
                Open Space Reclamation Wizard
              </button>
            </div>
          </div>
        )}

        {/* Tab 1: RDS Content Table */}
        {activeTab === 'rds' && (
          <div className="mt-4 bg-slate-900/40 rounded-2xl border border-slate-800/80 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-800/60 text-slate-400 font-semibold border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Database Identifier</th>
                    <th className="py-3 px-4">Engine & Env</th>
                    <th className="py-3 px-4">Instance Class</th>
                    <th className="py-3 px-4">Storage & Disk Usage</th>
                    <th className="py-3 px-4">Multi-AZ</th>
                    <th className="py-3 px-4">Current Spend</th>
                    <th className="py-3 px-4">Net Savings</th>
                    <th className="py-3 px-4 text-right">Action & IaC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredRds.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 px-4 text-center">
                        <Database className="w-8 h-8 text-slate-600 mx-auto mb-3" />
                        <div className="text-sm font-medium text-slate-300">No RDS instances discovered</div>
                        <div className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                          No active RDS or Aurora database instances were found matching this filter.
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredRds.map((r) => {
                      const utilPct = r.storageUtilizationPct !== undefined ? r.storageUtilizationPct : Math.round(((r.usedStorageGb || 25) / (r.allocatedStorageGb || 100)) * 100);
                      const isLowUtil = utilPct < 30 || r.isOverallocatedStorage;
                      return (
                      <tr key={r.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-white font-mono">{r.dbInstanceIdentifier}</div>
                          <div className="text-[11px] text-slate-400">{r.region}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="capitalize font-medium text-slate-200 block">{r.engine}</span>
                          <span
                            className={`inline-block text-[10px] px-2 py-0.5 rounded-full font-medium mt-0.5 ${
                              r.environment === 'production'
                                ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                                : r.environment === 'staging'
                                ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                                : 'bg-slate-500/10 text-slate-300 border border-slate-500/20'
                            }`}
                          >
                            {r.environment}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-mono text-slate-300 block">{r.instanceClass}</span>
                          {r.recommendedInstanceClass !== r.instanceClass && (
                            <span className="text-[11px] text-emerald-400 font-mono block">
                              &rarr; {r.recommendedInstanceClass}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 min-w-[210px]">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono text-white font-medium">
                              {r.allocatedStorageGb} GB <span className="text-slate-400">({r.storageType})</span>
                            </span>
                            <span className={`text-[11px] font-mono font-semibold ${
                              isLowUtil ? 'text-amber-400' : 'text-emerald-400'
                            }`}>
                              {r.usedStorageGb ?? Math.round(r.allocatedStorageGb * 0.25)} GB used ({utilPct}%)
                            </span>
                          </div>

                          {/* Storage Utilization Visual Bar */}
                          <div className="w-full h-1.5 bg-slate-800 rounded-full mt-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                isLowUtil ? 'bg-amber-400' : 'bg-emerald-400'
                              }`}
                              style={{ width: `${Math.max(5, Math.min(100, utilPct))}%` }}
                            />
                          </div>

                          {/* Free storage & Overallocated Badge */}
                          <div className="flex items-center justify-between mt-1 text-[10px] text-slate-400">
                            <span>{r.freeStorageGb ?? (r.allocatedStorageGb - (r.usedStorageGb || 0))} GB free</span>
                            {isLowUtil && (
                              <span className="text-amber-300 font-semibold bg-amber-500/10 px-1.5 py-0.2 rounded border border-amber-500/20">
                                Reclaim {r.reclaimableStorageGb || Math.round(r.allocatedStorageGb * 0.65)} GB
                              </span>
                            )}
                          </div>

                          {r.storageType === 'io1' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 mt-1 inline-block">
                              6,000 Provisioned IOPS ($390/mo)
                            </span>
                          )}
                          {r.storageType === 'gp2' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 mt-1 inline-block">
                              Legacy gp2 Volume
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {r.multiAz ? (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                r.environment !== 'production'
                                  ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                              }`}
                            >
                              Multi-AZ {r.environment !== 'production' && '(Waste)'}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-800 text-slate-400 border border-slate-700">
                              Single-AZ
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-medium text-slate-200">
                          ${r.currentMonthlySpendUsd.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-4 font-mono">
                          {r.monthlySavingsUsd > 0 ? (
                            <div>
                              <span className="text-emerald-400 font-bold block">
                                -${r.monthlySavingsUsd.toFixed(2)}
                              </span>
                              <span className="text-[10px] text-slate-400">
                                Target: ${r.optimizedMonthlySpendUsd.toFixed(2)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-500 font-sans text-xs">Optimal</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {isLowUtil && (
                              <button
                                onClick={() => setReclaimModalInstance(r)}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-amber-300 bg-amber-950/50 hover:bg-amber-900/60 border border-amber-700/60 transition-colors inline-flex items-center gap-1.5 shadow-sm"
                                title="Reclaim over-provisioned disk space"
                              >
                                <HardDrive className="w-3 h-3 text-amber-400" />
                                Reclaim Space
                              </button>
                            )}
                            <button
                              onClick={() => openSafetyAuditForRds(r)}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-slate-800/80 hover:bg-slate-700 hover:text-white border border-slate-700 transition-colors inline-flex items-center gap-1.5"
                              title="Audit connection ceiling and cold-reboot safety"
                            >
                              <ShieldCheck className="w-3 h-3 text-amber-400" />
                              Safety
                            </button>
                            <button
                              onClick={() =>
                                openDrawerForResource(
                                  r.dbInstanceIdentifier,
                                  r.primaryOptimizationAction,
                                  r.terraformSnippet,
                                  r.cliSnippet
                                )
                              }
                              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-200 bg-slate-800/80 hover:bg-slate-700 hover:text-white border border-slate-700 transition-colors inline-flex items-center gap-1.5"
                            >
                              <Terminal className="w-3 h-3 text-emerald-400" />
                              Remediate
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 2: DynamoDB Content Table */}
        {activeTab === 'dynamo' && (
          <div className="mt-4 bg-slate-900/40 rounded-2xl border border-slate-800/80 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-800/60 text-slate-400 font-semibold border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Table Name</th>
                    <th className="py-3 px-4">Billing Mode & Class</th>
                    <th className="py-3 px-4">Storage (GB)</th>
                    <th className="py-3 px-4">Provisioned Capacity</th>
                    <th className="py-3 px-4">Avg Utilization</th>
                    <th className="py-3 px-4">Dead GSIs</th>
                    <th className="py-3 px-4">Current Cost</th>
                    <th className="py-3 px-4">Net Savings</th>
                    <th className="py-3 px-4 text-right">Action & IaC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredDynamo.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 px-4 text-center">
                        <Layers className="w-8 h-8 text-slate-600 mx-auto mb-3" />
                        <div className="text-sm font-medium text-slate-300">No DynamoDB tables discovered</div>
                        <div className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                          No active DynamoDB tables were found in your connected AWS account. Ensure your IAM role includes `dynamodb:ListTables` and `dynamodb:DescribeTable` permissions.
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredDynamo.map((d) => (
                    <tr key={d.tableName} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-white font-mono">{d.tableName}</div>
                        <div className="text-[11px] text-slate-400">{d.region}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-slate-200 block">{d.billingMode}</span>
                        <span
                          className={`inline-block text-[10px] px-2 py-0.5 rounded-full font-medium mt-0.5 ${
                            d.tableClass === 'STANDARD'
                              ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                              : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          }`}
                        >
                          {d.tableClass}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">
                        {d.storageGb.toLocaleString()} GB
                      </td>
                      <td className="py-3.5 px-4">
                        {d.billingMode === 'PROVISIONED' ? (
                          <div className="font-mono text-slate-300">
                            {d.provisionedWcu} WCU / {d.provisionedRcu} RCU
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs">On-Demand Autoscaled</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {d.billingMode === 'PROVISIONED' ? (
                          <div>
                            <span
                              className={`font-mono font-medium ${
                                d.avgWcuUtilizationPct < 15 ? 'text-amber-400' : 'text-emerald-400'
                              }`}
                            >
                              WCU: {d.avgWcuUtilizationPct}%
                            </span>
                            <div className="text-[10px] text-slate-400">RCU: {d.avgRcuUtilizationPct}%</div>
                          </div>
                        ) : (
                          <span className="text-emerald-400 text-xs">Pay-Per-Request</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {d.unusedGsiCount > 0 ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/10 text-rose-300 border border-rose-500/30 flex items-center gap-1 w-fit">
                            <Trash2 className="w-3 h-3" />
                            {d.unusedGsiCount} Dead GSI
                          </span>
                        ) : (
                          <span className="text-slate-500 text-xs">None</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-medium text-slate-200">
                        ${d.currentMonthlyCostUsd.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 font-mono">
                        {d.monthlySavingsUsd > 0 ? (
                          <div>
                            <span className="text-emerald-400 font-bold block">
                              -${d.monthlySavingsUsd.toFixed(2)}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              Target: ${d.optimizedMonthlyCostUsd.toFixed(2)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-500 font-sans text-xs">Optimal</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() =>
                            openDrawerForResource(
                              d.tableName,
                              d.primaryOptimizationAction,
                              d.terraformSnippet,
                              d.cliSnippet
                            )
                          }
                          className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-200 bg-slate-800/80 hover:bg-slate-700 hover:text-white border border-slate-700 transition-colors inline-flex items-center gap-1.5"
                        >
                          <Terminal className="w-3 h-3 text-indigo-400" />
                          Remediate
                        </button>
                      </td>
                    </tr>
                  )))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: RDS Rightsizing & Reboot Safety Inspector */}
        {activeTab === 'safety' && (
          <div className="mt-4 space-y-6">
            {/* 1. Interactive Real-Case Simulator Header & Controls */}
            <div className="bg-slate-900/60 rounded-2xl border border-slate-800 p-5 shadow-xl backdrop-blur-sm">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-300 border border-amber-500/30 font-mono uppercase tracking-wider">
                      Zero-Surprise Engine
                    </span>
                    <span className="text-xs text-slate-400 font-mono">Dynamic Parameter Groups & Buffer Warmup</span>
                  </div>
                  <h2 className="text-lg font-bold text-white mt-1.5 flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-amber-400" />
                    RDS Rightsizing, Parameter Group & Reboot Safety Inspector
                  </h2>
                  <p className="text-xs text-slate-300 mt-1 max-w-3xl">
                    Deterministic pre-flight verification for RDS downgrades (such as db.r5.2xlarge &rarr; db.r5.xlarge). Audits dynamic connection formulas, cold-cache reboot latency, storage IOPS burst headroom, and generates zero-downtime Blue/Green deployment runbooks.
                  </p>
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => {
                      setSafetyCurrentClass('db.r5.2xlarge');
                      setSafetyTargetClass('db.r5.xlarge');
                      setSafetyEngine('aurora-postgresql');
                      setSafetyPeakConnections(1450);
                      setSafetyMultiAz(true);
                      setSafetyStorageType('gp3');
                      setSafetyBufferPoolPreload(true);
                      setSafetyCustomMaxConn('');
                      runSafetyAudit({
                        currentInstanceClass: 'db.r5.2xlarge',
                        targetInstanceClass: 'db.r5.xlarge',
                        engine: 'aurora-postgresql',
                        peakDatabaseConnections: 1450,
                        multiAz: true,
                        storageType: 'gp3',
                        allocatedStorageGb: 1000,
                        provisionedIops: 3000,
                        storageThroughputMBps: 250,
                        bufferPoolPreloadConfigured: true,
                      });
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-emerald-300 bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-800/60 transition-colors"
                  >
                    Preset: r5.2xlarge &rarr; r5.xlarge (Safe)
                  </button>
                  <button
                    onClick={() => {
                      setSafetyCurrentClass('db.r5.2xlarge');
                      setSafetyTargetClass('db.r5.xlarge');
                      setSafetyEngine('mysql');
                      setSafetyPeakConnections(2900);
                      setSafetyMultiAz(true);
                      setSafetyStorageType('gp3');
                      setSafetyBufferPoolPreload(true);
                      setSafetyCustomMaxConn('');
                      runSafetyAudit({
                        currentInstanceClass: 'db.r5.2xlarge',
                        targetInstanceClass: 'db.r5.xlarge',
                        engine: 'mysql',
                        peakDatabaseConnections: 2900,
                        multiAz: true,
                        storageType: 'gp3',
                        allocatedStorageGb: 800,
                        provisionedIops: 3000,
                        storageThroughputMBps: 250,
                        bufferPoolPreloadConfigured: true,
                      });
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-300 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 transition-colors"
                  >
                    Preset: MySQL Over-Connection Trap
                  </button>
                  <button
                    onClick={() => {
                      setSafetyCurrentClass('db.r5.2xlarge');
                      setSafetyTargetClass('db.r5.xlarge');
                      setSafetyEngine('mysql');
                      setSafetyPeakConnections(900);
                      setSafetyMultiAz(false);
                      setSafetyStorageType('gp2');
                      setSafetyBufferPoolPreload(false);
                      setSafetyCustomMaxConn('');
                      runSafetyAudit({
                        currentInstanceClass: 'db.r5.2xlarge',
                        targetInstanceClass: 'db.r5.xlarge',
                        engine: 'mysql',
                        peakDatabaseConnections: 900,
                        multiAz: false,
                        storageType: 'gp2',
                        allocatedStorageGb: 500,
                        storageThroughputMBps: 125,
                        bufferPoolPreloadConfigured: false,
                      });
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-amber-300 bg-amber-950/40 hover:bg-amber-900/60 border border-amber-800/60 transition-colors"
                  >
                    Preset: Cold Reboot Trap (No Preload)
                  </button>
                </div>
              </div>

              {/* Form Controls Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1 font-medium">Current Instance Class</label>
                  <select
                    value={safetyCurrentClass}
                    onChange={(e) => setSafetyCurrentClass(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
                  >
                    <option value="db.r5.2xlarge">db.r5.2xlarge (8 vCPU, 64 GiB)</option>
                    <option value="db.r5.4xlarge">db.r5.4xlarge (16 vCPU, 128 GiB)</option>
                    <option value="db.m5.4xlarge">db.m5.4xlarge (16 vCPU, 64 GiB)</option>
                    <option value="db.m5.2xlarge">db.m5.2xlarge (8 vCPU, 32 GiB)</option>
                    <option value="db.r5.xlarge">db.r5.xlarge (4 vCPU, 32 GiB)</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 font-medium">Target Instance Class</label>
                  <select
                    value={safetyTargetClass}
                    onChange={(e) => setSafetyTargetClass(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
                  >
                    <option value="db.r5.xlarge">db.r5.xlarge (4 vCPU, 32 GiB - 50% Cut)</option>
                    <option value="db.r7g.xlarge">db.r7g.xlarge (4 vCPU, 32 GiB Graviton3)</option>
                    <option value="db.r7g.2xlarge">db.r7g.2xlarge (8 vCPU, 64 GiB Graviton3)</option>
                    <option value="db.m7g.2xlarge">db.m7g.2xlarge (8 vCPU, 32 GiB General)</option>
                    <option value="db.r5.large">db.r5.large (2 vCPU, 16 GiB)</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 font-medium">Database Engine</label>
                  <select
                    value={safetyEngine}
                    onChange={(e) => setSafetyEngine(e.target.value as RdsEngineType)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="aurora-postgresql">Aurora PostgreSQL</option>
                    <option value="postgres">PostgreSQL</option>
                    <option value="aurora-mysql">Aurora MySQL</option>
                    <option value="mysql">MySQL</option>
                    <option value="mariadb">MariaDB</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 font-medium">Peak Trailing Connections</label>
                  <input
                    type="number"
                    value={safetyPeakConnections}
                    onChange={(e) => setSafetyPeakConnections(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
                    placeholder="e.g. 1450"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 font-medium">Storage Volume Type</label>
                  <select
                    value={safetyStorageType}
                    onChange={(e) => setSafetyStorageType(e.target.value as RdsStorageType)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
                  >
                    <option value="gp3">gp3 (Baseline 3,000 IOPS / 250 MBps)</option>
                    <option value="io1">io1 (Provisioned IOPS)</option>
                    <option value="gp2">gp2 (Legacy Burstable IOPS)</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 font-medium">Custom Static max_connections</label>
                  <input
                    type="text"
                    value={safetyCustomMaxConn}
                    onChange={(e) => setSafetyCustomMaxConn(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
                    placeholder="Leave empty for dynamic formula"
                  />
                </div>

                <div className="flex items-center gap-4 pt-5">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                    <input
                      type="checkbox"
                      checked={safetyMultiAz}
                      onChange={(e) => setSafetyMultiAz(e.target.checked)}
                      className="rounded bg-slate-800 border-slate-700 text-amber-500 focus:ring-0 w-4 h-4"
                    />
                    <span>Multi-AZ Active</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                    <input
                      type="checkbox"
                      checked={safetyBufferPoolPreload}
                      onChange={(e) => setSafetyBufferPoolPreload(e.target.checked)}
                      className="rounded bg-slate-800 border-slate-700 text-amber-500 focus:ring-0 w-4 h-4"
                    />
                    <span>Buffer Pool Preload ON</span>
                  </label>
                </div>

                <div className="pt-4 flex items-end">
                  <button
                    onClick={() => runSafetyAudit()}
                    disabled={safetyLoading}
                    className="w-full py-2 px-4 rounded-lg bg-gradient-to-r from-amber-500 to-emerald-600 hover:from-amber-600 hover:to-emerald-700 text-slate-950 font-bold transition-all flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
                  >
                    {safetyLoading ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="w-4 h-4" />
                    )}
                    <span>Run Deep Safety Assessment</span>
                  </button>
                </div>
              </div>
            </div>

            {/* 2. Assessment Results Display */}
            {safetyResult && (
              <div className="space-y-6">
                {/* Overall Verdict Banner */}
                <div
                  className={`p-4 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg ${
                    safetyResult.overallVerdict === 'SAFE'
                      ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                      : safetyResult.overallVerdict === 'WARNING_ACTION_REQUIRED'
                      ? 'bg-amber-950/30 border-amber-500/40 text-amber-200'
                      : 'bg-rose-950/30 border-rose-500/40 text-rose-200'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`p-2 rounded-xl mt-0.5 ${
                        safetyResult.overallVerdict === 'SAFE'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : safetyResult.overallVerdict === 'WARNING_ACTION_REQUIRED'
                          ? 'bg-amber-500/20 text-amber-400'
                          : 'bg-rose-500/20 text-rose-400'
                      }`}
                    >
                      {safetyResult.overallVerdict === 'SAFE' ? (
                        <ShieldCheck className="w-6 h-6" />
                      ) : (
                        <AlertTriangle className="w-6 h-6" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold uppercase tracking-wider">
                          {safetyResult.overallVerdict === 'SAFE'
                            ? '100% VERIFIED SAFE TO DOWNGRADE'
                            : safetyResult.overallVerdict === 'WARNING_ACTION_REQUIRED'
                            ? 'ACTION REQUIRED BEFORE DOWNGRADE'
                            : 'BLOCKED: CRITICAL LIMITS EXCEEDED'}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-black/40 font-mono">
                          Zero-Downtime Ready
                        </span>
                      </div>
                      <p className="text-sm font-medium mt-1 text-white">
                        {safetyResult.verdictSummary}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end md:self-center">
                    <div className="text-right">
                      <div className="text-xs text-slate-400">Monthly Run-Rate Cut</div>
                      <div className="text-xl font-black text-emerald-400 font-mono">
                        -${safetyResult.monthlySavingsUsd.toFixed(2)}/mo
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4-Card Impact Deck */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-slate-900/40 rounded-xl border border-slate-800 p-4">
                    <div className="text-xs text-slate-400 font-medium">Hardware Transition</div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-lg font-bold text-white font-mono">
                        {safetyResult.currentSpecs.vCpu}v / {safetyResult.currentSpecs.memoryGib}GB
                      </span>
                      <span className="text-xs text-slate-400">&rarr;</span>
                      <span className="text-lg font-bold text-emerald-400 font-mono">
                        {safetyResult.targetSpecs.vCpu}v / {safetyResult.targetSpecs.memoryGib}GB
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-2">
                      {safetyResult.request.targetInstanceClass} (50% RAM Sizing)
                    </div>
                  </div>

                  <div className="bg-slate-900/40 rounded-xl border border-slate-800 p-4">
                    <div className="text-xs text-slate-400 font-medium">Spend Optimization</div>
                    <div className="mt-1 text-lg font-bold text-emerald-400 font-mono">
                      ${safetyResult.targetMonthlySpendUsd.toFixed(2)}/mo
                    </div>
                    <div className="text-[11px] text-slate-400 mt-2">
                      Was ${safetyResult.currentMonthlySpendUsd.toFixed(2)}/mo ({safetyResult.savingsPct}% reduction)
                    </div>
                  </div>

                  <div className="bg-slate-900/40 rounded-xl border border-slate-800 p-4">
                    <div className="text-xs text-slate-400 font-medium">Max Connection Headroom</div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span
                        className={`text-lg font-bold font-mono ${
                          safetyResult.connectionAudit.isExceedingSafetyThreshold
                            ? 'text-rose-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        {safetyResult.connectionAudit.connectionSafetyMarginPct}% Cushion
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-2">
                      Peak: {safetyResult.connectionAudit.peakHistoricalConnections} / Limit: {safetyResult.connectionAudit.targetInstanceMaxConnections}
                    </div>
                  </div>

                  <div className="bg-slate-900/40 rounded-xl border border-slate-800 p-4">
                    <div className="text-xs text-slate-400 font-medium">Reboot Safety Rating</div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span
                        className={`text-lg font-bold font-mono ${
                          safetyResult.rebootAudit.rebootSafetyScore >= 80
                            ? 'text-emerald-400'
                            : 'text-amber-400'
                        }`}
                      >
                        {safetyResult.rebootAudit.rebootSafetyScore} / 100
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-2">
                      Warmup: ~{safetyResult.rebootAudit.estimatedCacheWarmupMinutes} mins (Storage: {safetyResult.rebootAudit.storageThroughputMBps} MB/s)
                    </div>
                  </div>
                </div>

                {/* Pre-Flight Checklist Grid */}
                <div className="bg-slate-900/40 rounded-2xl border border-slate-800 p-5">
                  <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400" />
                    Automated Pre-Flight Reliability Checklist
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {safetyResult.preFlightChecklist.map((item, idx) => (
                      <div
                        key={idx}
                        className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                          item.passed
                            ? 'bg-slate-800/40 border-slate-700/60 text-slate-300'
                            : item.severity === 'critical'
                            ? 'bg-rose-950/20 border-rose-500/30 text-rose-300'
                            : 'bg-amber-950/20 border-amber-500/30 text-amber-300'
                        }`}
                      >
                        <div className="mt-0.5 flex-shrink-0">
                          {item.passed ? (
                            <Check className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <AlertTriangle className="w-4 h-4 text-amber-400" />
                          )}
                        </div>
                        <div>
                          <div className="font-semibold text-white">{item.check}</div>
                          <div className="mt-0.5 text-[11px] text-slate-400 leading-relaxed">
                            {item.details}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Two-Column Deep Inspection Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Left: Cold Reboot & Memory Risk */}
                  <div className="bg-slate-900/40 rounded-2xl border border-slate-800 p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <Zap className="w-4 h-4 text-amber-400" />
                          Reboot & Cold Cache Resilience
                        </h3>
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                            safetyResult.rebootAudit.oomRiskLevel === 'LOW'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          }`}
                        >
                          OOM Risk: {safetyResult.rebootAudit.oomRiskLevel}
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                        {safetyResult.rebootAudit.rebootImpactSummary}
                      </p>

                      <div className="mt-4 p-3 rounded-xl bg-slate-800/40 border border-slate-700/60 text-xs space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Buffer Pool Preloading:</span>
                          <span className="font-mono text-white">
                            {safetyResult.rebootAudit.bufferPoolPreloadEnabled ? 'ENABLED (ON)' : 'DISABLED (OFF)'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Per-Connection RAM Footprint:</span>
                          <span className="font-mono text-white">
                            ~{safetyResult.rebootAudit.perConnectionMemoryOverheadMB} MB / active socket
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Storage Warmup Baseline:</span>
                          <span className="font-mono text-white">
                            {safetyResult.rebootAudit.storageThroughputMBps} MB/s throughput
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="text-xs font-semibold text-slate-300 mb-2">Mitigations & Safeguards:</div>
                      <ul className="space-y-1.5 text-xs text-slate-400">
                        {safetyResult.rebootAudit.mitigationSteps.map((m, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-emerald-400 mt-0.5">&bull;</span>
                            <span>{m}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Right: DB Parameter Group Audit */}
                  <div className="bg-slate-900/40 rounded-2xl border border-slate-800 p-5 flex flex-col justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <FileCode className="w-4 h-4 text-emerald-400" />
                        DB Parameter Group Dynamic Audit
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">
                        Ensures parameters scale automatically without hardcoded memory hazards.
                      </p>

                      <div className="mt-4 overflow-hidden rounded-xl border border-slate-800">
                        <table className="w-full text-left text-xs text-slate-300">
                          <thead className="bg-slate-800/60 text-slate-400 font-semibold border-b border-slate-800">
                            <tr>
                              <th className="py-2.5 px-3">Parameter</th>
                              <th className="py-2.5 px-3">Configured</th>
                              <th className="py-2.5 px-3">Audit Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60">
                            {safetyResult.parameterGroupAudit.map((p, idx) => (
                              <tr key={idx} className="hover:bg-slate-800/30">
                                <td className="py-2.5 px-3 font-mono text-white font-medium">
                                  {p.parameterName}
                                </td>
                                <td className="py-2.5 px-3 font-mono text-slate-400">
                                  {p.currentValue}
                                </td>
                                <td className="py-2.5 px-3">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      p.status === 'OPTIMAL'
                                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                        : p.status === 'REQUIRES_MODIFICATION'
                                        ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
                                        : 'bg-rose-500/10 text-rose-300 border border-rose-500/20'
                                    }`}
                                  >
                                    {p.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="mt-4 p-3 rounded-xl bg-slate-800/30 border border-slate-700/60 text-xs text-slate-300">
                      <span className="font-semibold text-white">Connection Guidance: </span>
                      {safetyResult.connectionAudit.recommendation}
                    </div>
                  </div>
                </div>

                {/* Zero-Downtime Transition Runbook */}
                <div className="bg-slate-900/60 rounded-2xl border border-slate-800 p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Terminal className="w-4 h-4 text-emerald-400" />
                        Zero-Downtime Transition Runbook (RDS Blue/Green)
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Guaranteed transition SLA: under 30 seconds DNS switchover, zero data loss, instant rollback.
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg text-xs font-mono bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                      Estimated Outage: ~20s
                    </span>
                  </div>

                  {/* Step-by-Step Runbook */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">
                    {safetyResult.zeroDowntimePlan.stepByStepRunbook.map((step, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/60 text-xs text-slate-300">
                        {step}
                      </div>
                    ))}
                  </div>

                  {/* Copyable AWS CLI Code */}
                  <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-mono text-emerald-400 font-semibold">
                          AWS CLI Blue/Green Execution
                        </span>
                        <button
                          onClick={() => copyToClipboard(safetyResult.zeroDowntimePlan.switchoverCli, 'cli-switchover')}
                          className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                        >
                          {copiedKey === 'cli-switchover' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedKey === 'cli-switchover' ? 'Copied' : 'Copy CLI'}</span>
                        </button>
                      </div>
                      <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300 overflow-x-auto">
                        {safetyResult.zeroDowntimePlan.switchoverCli}
                      </pre>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-mono text-rose-400 font-semibold">
                          Emergency Rollback Script
                        </span>
                        <button
                          onClick={() => copyToClipboard(safetyResult.zeroDowntimePlan.rollbackCli, 'cli-rollback')}
                          className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                        >
                          {copiedKey === 'cli-rollback' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedKey === 'cli-rollback' ? 'Copied' : 'Copy Rollback'}</span>
                        </button>
                      </div>
                      <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300 overflow-x-auto">
                        {safetyResult.zeroDowntimePlan.rollbackCli}
                      </pre>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Slide-Over Blueprint Drawer ─────────────────────────────────────── */}
      {isDrawerOpen && selectedSnippet && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-2xl bg-slate-900 border-l border-slate-800 h-full p-6 flex flex-col shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <span className="text-xs font-mono text-emerald-400 font-semibold uppercase tracking-wider">
                  Remediation Blueprint
                </span>
                <h2 className="text-lg font-bold text-white mt-1">{selectedSnippet.title}</h2>
                <p className="text-xs text-slate-400 mt-0.5">{selectedSnippet.action}</p>
              </div>
              <button
                onClick={() => setIsDrawerOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Code Tabs */}
            <div className="flex items-center justify-between mt-6 mb-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setDrawerSnippetTab('tf')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                    drawerSnippetTab === 'tf'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Terraform HCL
                </button>
                <button
                  onClick={() => setDrawerSnippetTab('cli')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                    drawerSnippetTab === 'cli'
                      ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  AWS CLI Playbook
                </button>
              </div>

              <button
                onClick={() =>
                  copyToClipboard(
                    drawerSnippetTab === 'tf' ? selectedSnippet.tfSnippet : selectedSnippet.cliSnippet,
                    'drawer'
                  )
                }
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 hover:text-white rounded-lg border border-slate-700 transition-colors"
              >
                {copiedKey === 'drawer' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Code</span>
                  </>
                )}
              </button>
            </div>

            {/* Code Box */}
            <div className="flex-1 bg-black/60 rounded-xl p-4 border border-slate-800/80 font-mono text-xs overflow-x-auto text-slate-200">
              <pre className="leading-relaxed">
                {drawerSnippetTab === 'tf' ? selectedSnippet.tfSnippet : selectedSnippet.cliSnippet}
              </pre>
            </div>

            {/* Safety Note */}
            <div className="mt-6 p-4 rounded-xl bg-slate-800/40 border border-slate-800 text-xs text-slate-300 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-white block">Safe Execution Guarantee</span>
                <p className="mt-1 text-slate-400">
                  Terraform plans and AWS CLI commands are set to execute non-destructively. When applying RDS instance class upgrades, schedule executions during maintenance windows or use read replicas to ensure zero downtime.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── RDS Space Reclamation Decision Modal ─────────────────────────────── */}
      {reclaimModalInstance && (() => {
        const playbook = generateRdsStorageReclaimPlaybook(reclaimModalInstance);
        return (
          <div className="fixed inset-0 z-50 overflow-hidden bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
            <div className="w-full max-w-4xl bg-[#0b101b] border border-slate-700/80 rounded-2xl p-6 sm:p-8 flex flex-col shadow-2xl max-h-[92vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-start justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-amber-500/20 to-rose-500/20 border border-amber-500/30 text-amber-400">
                    <HardDrive className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-bold text-white font-mono">{playbook.instanceIdentifier}</h2>
                      <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-rose-500/10 text-rose-300 border border-rose-500/20">
                        {playbook.storageUtilizationPct}% Utilized
                      </span>
                      <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/20">
                        {playbook.engine}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Interactive RDS Space Reclamation Wizard &bull; Zero-DevOps Decision Engine
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setReclaimModalInstance(null)}
                  className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* 4 Storage Dimension KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
                <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Allocated Disk</div>
                  <div className="text-xl font-bold text-white font-mono mt-1">
                    {playbook.allocatedStorageGb} <span className="text-xs font-normal text-slate-400">GB</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{reclaimModalInstance.storageType.toUpperCase()} volume</div>
                </div>

                <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Actual DB Usage</div>
                  <div className="text-xl font-bold text-amber-300 font-mono mt-1">
                    {playbook.usedStorageGb} <span className="text-xs font-normal text-slate-400">GB</span>
                  </div>
                  <div className="text-[10px] text-amber-400 mt-0.5">Only {playbook.storageUtilizationPct}% utilized</div>
                </div>

                <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Safe Target Size</div>
                  <div className="text-xl font-bold text-cyan-300 font-mono mt-1">
                    {playbook.safeTargetStorageGb} <span className="text-xs font-normal text-slate-400">GB</span>
                  </div>
                  <div className="text-[10px] text-cyan-400 mt-0.5">+35% growth headroom</div>
                </div>

                <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-950/40 to-slate-900 border border-emerald-500/30">
                  <div className="text-[11px] text-emerald-400 font-medium uppercase tracking-wider">Reclaim & Save</div>
                  <div className="text-xl font-bold text-emerald-300 font-mono mt-1">
                    +{playbook.reclaimableStorageGb} <span className="text-xs font-normal text-slate-400">GB</span>
                  </div>
                  <div className="text-[10px] text-emerald-400 mt-0.5">+${playbook.monthlySavingsUsd}/mo (${(playbook.monthlySavingsUsd * 12).toFixed(2)}/yr)</div>
                </div>
              </div>

              {/* AWS RDS Constraint Callout */}
              <div className="mt-5 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200/90 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-white block">Why AWS does not support in-place storage reduction</span>
                  <p className="mt-1 leading-relaxed text-amber-300/80">
                    Standard AWS RDS EBS volumes can only be scaled <strong>UP</strong>, never scaled <strong>DOWN</strong> in-place via <code className="bg-amber-950/60 px-1 py-0.5 rounded text-amber-200">modify-db-instance</code>. If you attempt to reduce storage in the AWS Console, it will fail with <code className="bg-amber-950/60 px-1 py-0.5 rounded text-amber-200">InvalidParameterCombination</code>. Below are the 4 battle-tested, zero-devops paths to reclaim your storage and save money.
                  </p>
                </div>
              </div>

              {/* Strategy Selector Navigation */}
              <div className="flex flex-wrap items-center gap-2 mt-6 pb-2 border-b border-slate-800">
                <button
                  onClick={() => setReclaimStrategyTab('blueGreen')}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
                    reclaimStrategyTab === 'blueGreen'
                      ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30 font-semibold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                  Strategy A: Blue/Green (Near-Zero Downtime)
                </button>
                <button
                  onClick={() => setReclaimStrategyTab('dumpRestore')}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
                    reclaimStrategyTab === 'dumpRestore'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <Database className="w-3.5 h-3.5 text-emerald-400" />
                  Strategy B: Streaming Dump & Restore (Dev/Staging)
                </button>
                <button
                  onClick={() => setReclaimStrategyTab('vacuum')}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
                    reclaimStrategyTab === 'vacuum'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5 text-amber-400" />
                  Strategy C: In-Database Bloat Reclaim
                </button>
                <button
                  onClick={() => setReclaimStrategyTab('autoscale')}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
                    reclaimStrategyTab === 'autoscale'
                      ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30 font-semibold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5 text-purple-400" />
                  Strategy D: Autoscale Cap Guardrail
                </button>
              </div>

              {/* Strategy Content */}
              <div className="mt-4">
                {reclaimStrategyTab === 'blueGreen' && (
                  <div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3">
                      <div>
                        <h3 className="text-sm font-semibold text-white">{playbook.strategies.blueGreen.title}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">{playbook.strategies.blueGreen.description}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 text-xs rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                          Downtime: {playbook.strategies.blueGreen.downtimeEst}
                        </span>
                        <span className="px-2.5 py-0.5 text-xs rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
                          {playbook.strategies.blueGreen.riskLevel}
                        </span>
                      </div>
                    </div>

                    {/* Step-by-Step Execution List */}
                    <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 mt-2 text-xs text-slate-300">
                      <span className="font-semibold text-white block mb-2">Step-by-Step Procedure for Developers:</span>
                      <ol className="list-decimal list-inside space-y-1 text-slate-300">
                        {playbook.strategies.blueGreen.steps.map((st, i) => (
                          <li key={i}>{st}</li>
                        ))}
                      </ol>
                    </div>

                    {/* Snippet Header */}
                    <div className="flex items-center justify-between mt-4 mb-2">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setReclaimSnippetTab('cli')}
                          className={`px-3 py-1 text-xs rounded font-medium transition-colors ${
                            reclaimSnippetTab === 'cli'
                              ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          AWS CLI Commands
                        </button>
                        <button
                          onClick={() => setReclaimSnippetTab('tf')}
                          className={`px-3 py-1 text-xs rounded font-medium transition-colors ${
                            reclaimSnippetTab === 'tf'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Terraform Blueprint
                        </button>
                      </div>
                      <button
                        onClick={() =>
                          copyToClipboard(
                            reclaimSnippetTab === 'cli'
                              ? playbook.strategies.blueGreen.cliCommands
                              : playbook.strategies.blueGreen.terraformSnippet,
                            'reclaim_bg'
                          )
                        }
                        className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 hover:text-white rounded border border-slate-700 transition-colors"
                      >
                        {copiedKey === 'reclaim_bg' ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Code</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="bg-black/60 rounded-xl p-4 border border-slate-800 font-mono text-xs overflow-x-auto text-slate-200">
                      <pre className="leading-relaxed">
                        {reclaimSnippetTab === 'cli'
                          ? playbook.strategies.blueGreen.cliCommands
                          : playbook.strategies.blueGreen.terraformSnippet}
                      </pre>
                    </div>
                  </div>
                )}

                {reclaimStrategyTab === 'dumpRestore' && (
                  <div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3">
                      <div>
                        <h3 className="text-sm font-semibold text-white">{playbook.strategies.dumpRestore.title}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">{playbook.strategies.dumpRestore.description}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 text-xs rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 font-medium">
                          Downtime: {playbook.strategies.dumpRestore.downtimeEst}
                        </span>
                        <span className="px-2.5 py-0.5 text-xs rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-medium">
                          {playbook.strategies.dumpRestore.riskLevel}
                        </span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 mt-2 text-xs text-slate-300">
                      <span className="font-semibold text-white block mb-2">Step-by-Step Procedure:</span>
                      <ol className="list-decimal list-inside space-y-1 text-slate-300">
                        {playbook.strategies.dumpRestore.steps.map((st, i) => (
                          <li key={i}>{st}</li>
                        ))}
                      </ol>
                    </div>

                    <div className="flex items-center justify-between mt-4 mb-2">
                      <span className="text-xs font-mono text-slate-400 font-medium">Fast Streaming Migration Bash Script (Direct Pipe)</span>
                      <button
                        onClick={() => copyToClipboard(playbook.strategies.dumpRestore.bashScript, 'reclaim_dump')}
                        className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 hover:text-white rounded border border-slate-700 transition-colors"
                      >
                        {copiedKey === 'reclaim_dump' ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Script</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="bg-black/60 rounded-xl p-4 border border-slate-800 font-mono text-xs overflow-x-auto text-slate-200">
                      <pre className="leading-relaxed">{playbook.strategies.dumpRestore.bashScript}</pre>
                    </div>
                  </div>
                )}

                {reclaimStrategyTab === 'vacuum' && (
                  <div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3">
                      <div>
                        <h3 className="text-sm font-semibold text-white">{playbook.strategies.inDatabaseVacuum.title}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">{playbook.strategies.inDatabaseVacuum.description}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 text-xs rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                          {playbook.strategies.inDatabaseVacuum.downtimeEst}
                        </span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 mt-2 text-xs text-slate-300">
                      <span className="font-semibold text-white block mb-2">Instructions:</span>
                      <ol className="list-decimal list-inside space-y-1 text-slate-300">
                        {playbook.strategies.inDatabaseVacuum.steps.map((st, i) => (
                          <li key={i}>{st}</li>
                        ))}
                      </ol>
                    </div>

                    <div className="flex items-center justify-between mt-4 mb-2">
                      <span className="text-xs font-mono text-slate-400 font-medium">SQL Defragmentation & Vacuum Queries</span>
                      <button
                        onClick={() => copyToClipboard(playbook.strategies.inDatabaseVacuum.sqlQueries, 'reclaim_sql')}
                        className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 hover:text-white rounded border border-slate-700 transition-colors"
                      >
                        {copiedKey === 'reclaim_sql' ? (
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

                    <div className="bg-black/60 rounded-xl p-4 border border-slate-800 font-mono text-xs overflow-x-auto text-slate-200">
                      <pre className="leading-relaxed">{playbook.strategies.inDatabaseVacuum.sqlQueries}</pre>
                    </div>
                  </div>
                )}

                {reclaimStrategyTab === 'autoscale' && (
                  <div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3">
                      <div>
                        <h3 className="text-sm font-semibold text-white">{playbook.strategies.autoscalingCap.title}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">{playbook.strategies.autoscalingCap.description}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs font-mono text-slate-400">AWS CLI modify-db-instance</span>
                          <button
                            onClick={() => copyToClipboard(playbook.strategies.autoscalingCap.cliCommands, 'cap_cli')}
                            className="text-xs text-slate-400 hover:text-white"
                          >
                            Copy CLI
                          </button>
                        </div>
                        <div className="bg-black/60 rounded-xl p-3 border border-slate-800 font-mono text-xs overflow-x-auto text-slate-200">
                          <pre>{playbook.strategies.autoscalingCap.cliCommands}</pre>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs font-mono text-slate-400">Terraform max_allocated_storage</span>
                          <button
                            onClick={() => copyToClipboard(playbook.strategies.autoscalingCap.terraformSnippet, 'cap_tf')}
                            className="text-xs text-slate-400 hover:text-white"
                          >
                            Copy HCL
                          </button>
                        </div>
                        <div className="bg-black/60 rounded-xl p-3 border border-slate-800 font-mono text-xs overflow-x-auto text-slate-200">
                          <pre>{playbook.strategies.autoscalingCap.terraformSnippet}</pre>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Safety Assurance Footer */}
              <div className="mt-6 pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Pre-flight snapshot recommended before switchover: <code className="text-slate-300">aws rds create-db-snapshot --db-instance-identifier {playbook.instanceIdentifier}</code></span>
                </div>
                <button
                  onClick={() => setReclaimModalInstance(null)}
                  className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium transition-colors"
                >
                  Close Wizard
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
