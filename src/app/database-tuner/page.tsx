'use client';

import React, { useState, useEffect } from 'react';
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
} from '@/lib/database-tuner/types';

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
  const [activeTab, setActiveTab] = useState<'rds' | 'dynamo'>('rds');
  const [rdsFilter, setRdsFilter] = useState<'all' | 'high_savings' | 'iops_waste' | 'dev_multiaz'>('all');
  const [dynamoFilter, setDynamoFilter] = useState<'all' | 'high_savings' | 'idle_provisioned' | 'dead_gsi'>('all');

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
  }, [convertIoToGp3, disableDevMultiAz, gravitonPct, optimizeDynamoMode, pruneUnusedGsi]);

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
              ${summary?.currentMonthlySpendUsd.toLocaleString('en-US', { minimumFractionDigits: 2 }) || '7,420.00'}
              <span className="text-xs text-slate-400 font-sans font-normal ml-1">/ mo</span>
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
              <span>{summary?.rdsInstancesCount || 6} RDS instances</span>
              <span>•</span>
              <span>{summary?.dynamoTablesCount || 5} DynamoDB tables</span>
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
              ${summary?.optimizedMonthlySpendUsd.toLocaleString('en-US', { minimumFractionDigits: 2 }) || '4,779.80'}
              <span className="text-xs text-slate-400 font-sans font-normal ml-1">/ mo</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-xs text-cyan-400 font-medium">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>{summary?.savingsPercentage || 35.6}% total cost reduction</span>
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
              +${summary?.netMonthlySavingsUsd.toLocaleString('en-US', { minimumFractionDigits: 2 }) || '2,640.20'}
              <span className="text-xs text-emerald-400/80 font-sans font-normal ml-1">/ mo</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-xs text-emerald-400 font-mono">
              <span>${summary?.annualizedSavingsUsd.toLocaleString('en-US', { minimumFractionDigits: 2 }) || '31,682.40'}</span>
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
              ${((summary?.iopsWasteSavingsUsd || 490) + (summary?.devMultiAzWasteSavingsUsd || 204)).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              <span className="text-xs text-slate-400 font-sans font-normal ml-1">/ mo</span>
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
              <span>io1 IOPS ($490)</span>
              <span>•</span>
              <span>Dev Multi-AZ ($204)</span>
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
              <span className="text-slate-300">RDS & Aurora: ${summary?.rdsMonthlySpendUsd || '4,850.00'}</span>
              <span className="text-emerald-400 font-mono">(-${summary?.rdsSavingsUsd || '1,446.20'})</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
              <span className="text-slate-300">DynamoDB: ${summary?.dynamoMonthlySpendUsd || '2,570.00'}</span>
              <span className="text-emerald-400 font-mono">(-${summary?.dynamoSavingsUsd || '1,194.00'})</span>
            </div>
          </div>
        </div>

        {/* Stacked Bar */}
        <div className="h-4 rounded-full overflow-hidden flex bg-slate-800/80 p-0.5 border border-slate-700/50">
          <div
            style={{ width: `${((summary?.rdsMonthlySpendUsd || 4850) / (summary?.currentMonthlySpendUsd || 7420)) * 100}%` }}
            className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-l-full transition-all duration-500"
            title="RDS & Aurora Spend"
          />
          <div
            style={{ width: `${((summary?.dynamoMonthlySpendUsd || 2570) / (summary?.currentMonthlySpendUsd || 7420)) * 100}%` }}
            className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-r-full transition-all duration-500"
            title="DynamoDB Spend"
          />
        </div>

        {/* Category Savings Tags */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mt-4 text-xs">
          <div className="p-2.5 rounded-xl bg-slate-800/40 border border-slate-800 text-slate-300">
            <span className="text-slate-400 block text-[11px]">io1 / io2 IOPS Waste</span>
            <span className="font-semibold text-white font-mono mt-0.5 block">${summary?.iopsWasteSavingsUsd || 490}/mo</span>
            <span className="text-[10px] text-emerald-400">Migrate to gp3</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/40 border border-slate-800 text-slate-300">
            <span className="text-slate-400 block text-[11px]">Dev / Staging Multi-AZ</span>
            <span className="font-semibold text-white font-mono mt-0.5 block">${summary?.devMultiAzWasteSavingsUsd || 204}/mo</span>
            <span className="text-[10px] text-emerald-400">Single-AZ + Snapshots</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/40 border border-slate-800 text-slate-300">
            <span className="text-slate-400 block text-[11px]">Graviton3 Modernization</span>
            <span className="font-semibold text-white font-mono mt-0.5 block">${summary?.gravitonUpgradeSavingsUsd || 721.20}/mo</span>
            <span className="text-[10px] text-emerald-400">db.r7g / db.m7g</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/40 border border-slate-800 text-slate-300">
            <span className="text-slate-400 block text-[11px]">DynamoDB On-Demand</span>
            <span className="font-semibold text-white font-mono mt-0.5 block">${summary?.dynamoOnDemandSavingsUsd || 664}/mo</span>
            <span className="text-[10px] text-emerald-400">Cut idle provisioned units</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/40 border border-slate-800 text-slate-300">
            <span className="text-slate-400 block text-[11px]">Dead GSI Pruning</span>
            <span className="font-semibold text-white font-mono mt-0.5 block">${summary?.dynamoGsiWasteSavingsUsd || 98}/mo</span>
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
              +${summary?.netMonthlySavingsUsd.toFixed(2)}/mo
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
                +$490.00 / month savings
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
                +$204.00 / month savings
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
              <span>100% (+$721.20/mo)</span>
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
                +$664.00 / month savings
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
                +$98.00 / month savings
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
              Amazon RDS & Aurora Fleet ({summary?.rdsInstancesCount || 6})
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
              Amazon DynamoDB Tables & GSIs ({summary?.dynamoTablesCount || 5})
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
                  All (6)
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
                  All (5)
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
                    <th className="py-3 px-4">Storage & IOPS</th>
                    <th className="py-3 px-4">Multi-AZ</th>
                    <th className="py-3 px-4">Current Spend</th>
                    <th className="py-3 px-4">Net Savings</th>
                    <th className="py-3 px-4 text-right">Action & IaC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredRds.map((r) => (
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
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-slate-300">
                          {r.allocatedStorageGb} GB ({r.storageType})
                        </div>
                        {r.storageType === 'io1' && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 mt-0.5 inline-block">
                            6,000 Provisioned IOPS ($390/mo)
                          </span>
                        )}
                        {r.storageType === 'gp2' && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 mt-0.5 inline-block">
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
                      </td>
                    </tr>
                  ))}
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
                  {filteredDynamo.map((d) => (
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
                  ))}
                </tbody>
              </table>
            </div>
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
    </div>
  );
}
