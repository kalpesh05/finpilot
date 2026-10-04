'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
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
  Cpu,
  RefreshCw,
  Terminal,
  RotateCcw,
} from 'lucide-react';
import {
  InstanceMapping,
  MigrationEconomics,
  MySQLMigrationBlueprint,
  MySQLSourceType,
  MySQLTargetType,
  MySQLVersion,
  ProviderTcoBreakdown,
  TcoComparisonSummary,
  WorkloadCommitment,
  WorkloadProfile,
} from '@/lib/migration/types';
import { ArbitrageScanSummary, ProviderArbitrageOption } from '@/lib/arbitrage/types';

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
  const [activeTab, setActiveTab] = useState<'comparison' | 'instances' | 'storage' | 'economics' | 'terraform' | 'ec2_to_ec2' | 'mysql_zero_loss' | 'provider_arbitrage'>('comparison');
  const [selectedTerraformCloud, setSelectedTerraformCloud] = useState<'gcp' | 'azure'>('gcp');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Provider Arbitrage State
  const [arbitrageData, setArbitrageData] = useState<ArbitrageScanSummary | null>(null);
  const [loadingArbitrage, setLoadingArbitrage] = useState<boolean>(false);
  const [selectedArbitrage, setSelectedArbitrage] = useState<ProviderArbitrageOption | null>(null);

  // MySQL Zero-Loss Migration state
  const [mysqlSourceType, setMysqlSourceType] = useState<MySQLSourceType>('rds_mysql');
  const [mysqlTargetType, setMysqlTargetType] = useState<MySQLTargetType>('gcp_cloud_sql');
  const [mysqlVersion, setMysqlVersion] = useState<MySQLVersion>('8.0');
  const [mysqlDbSizeGb, setMysqlDbSizeGb] = useState<number>(120);
  const [mysqlDbName, setMysqlDbName] = useState<string>('production_main');
  const [mysqlSourceHost, setMysqlSourceHost] = useState<string>('rds-prod-master.c7abcdef.us-east-1.rds.amazonaws.com');
  const [mysqlTargetHost, setMysqlTargetHost] = useState<string>('cloudsql-replica.internal.gcp.net');
  const [mysqlBlueprint, setMysqlBlueprint] = useState<MySQLMigrationBlueprint | null>(null);
  const [loadingMysql, setLoadingMysql] = useState<boolean>(false);
  const [mysqlActivePhase, setMysqlActivePhase] = useState<string>('all');

  // EC2-to-EC2 live migration state
  const [ec2Fleet, setEc2Fleet] = useState<any[]>([]);
  const [selectedSourceEc2Id, setSelectedSourceEc2Id] = useState<string>('');
  const [selectedEc2Strategy, setSelectedEc2Strategy] = useState<'cross_arch_graviton' | 'in_place_amd'>('cross_arch_graviton');
  const [ec2Blueprint, setEc2Blueprint] = useState<any | null>(null);
  const [isMigratingEc2, setIsMigratingEc2] = useState<boolean>(false);
  const [ec2MigrationResult, setEc2MigrationResult] = useState<any | null>(null);
  const [loadingEc2Fleet, setLoadingEc2Fleet] = useState<boolean>(false);

  async function loadEc2Fleet() {
    setLoadingEc2Fleet(true);
    try {
      const res = await fetch('/api/ec2-modernizer');
      const json = await res.json();
      if (json.success && json.fleet) {
        setEc2Fleet(json.fleet);
        if (json.fleet.length > 0) {
          const first = json.fleet[0];
          setSelectedSourceEc2Id(first.instanceId);
          loadEc2Blueprint(first.instanceId, first.modernization.recommended);
        }
      }
    } catch (err) {
      console.error('Failed to load EC2 fleet:', err);
    } finally {
      setLoadingEc2Fleet(false);
    }
  }

  async function loadArbitrageData() {
    setLoadingArbitrage(true);
    try {
      const res = await fetch('/api/arbitrage');
      const json = await res.json();
      if (json.success) {
        setArbitrageData(json);
        if (json.opportunities && json.opportunities.length > 0) {
          setSelectedArbitrage(json.opportunities[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load arbitrage data:', err);
    } finally {
      setLoadingArbitrage(false);
    }
  }

  async function loadEc2Blueprint(instanceId: string, strategy: 'cross_arch_graviton' | 'in_place_amd') {
    try {
      const res = await fetch('/api/ec2-modernizer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instanceId, strategy }),
      });
      const json = await res.json();
      if (json.success) {
        setEc2Blueprint(json.blueprint);
        setSelectedEc2Strategy(strategy);
      }
    } catch (err) {
      console.error('Failed to generate blueprint:', err);
    }
  }

  async function executeLiveEc2Migration() {
    if (!selectedSourceEc2Id) return;
    setIsMigratingEc2(true);
    setEc2MigrationResult(null);
    try {
      const res = await fetch('/api/ec2-modernizer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instanceId: selectedSourceEc2Id,
          strategy: selectedEc2Strategy,
          action: 'execute_migration',
        }),
      });
      const json = await res.json();
      if (json.success) {
        setEc2MigrationResult(json.execution);
      }
    } catch (err) {
      console.error('Failed to execute migration:', err);
    } finally {
      setIsMigratingEc2(false);
    }
  }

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

  async function loadMySQLBlueprint() {
    setLoadingMysql(true);
    try {
      const res = await fetch('/api/migration/mysql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceType: mysqlSourceType,
          targetType: mysqlTargetType,
          mysqlVersion: mysqlVersion,
          databaseSizeGb: mysqlDbSizeGb,
          databaseName: mysqlDbName,
          sourceHost: mysqlSourceHost,
          targetHost: mysqlTargetHost,
        }),
      });
      const json = await res.json();
      if (json.success && json.blueprint) {
        setMysqlBlueprint(json.blueprint);
      }
    } catch (err) {
      console.error('Failed to load MySQL blueprint:', err);
    } finally {
      setLoadingMysql(false);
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

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setActiveTab('ec2_to_ec2');
              if (!ec2Fleet.length) loadEc2Fleet();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 text-white text-xs font-semibold shadow-lg shadow-blue-950/40 transition-all cursor-pointer"
          >
            <Cpu className="w-4 h-4" />
            <span>Move EC2 &rarr; Graviton Autopilot</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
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

        <button
          onClick={() => {
            setActiveTab('ec2_to_ec2');
            if (!ec2Fleet.length) loadEc2Fleet();
          }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'ec2_to_ec2'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Cpu className="w-4 h-4 text-emerald-400" />
          Move EC2 to EC2 (Graviton/AMD)
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-300 font-mono">
            Autopilot
          </span>
        </button>

        <button
          onClick={() => {
            setActiveTab('mysql_zero_loss');
            if (!mysqlBlueprint) loadMySQLBlueprint();
          }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'mysql_zero_loss'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Database className="w-4 h-4 text-amber-400" />
          MySQL Zero-Loss Migration
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-500/20 text-amber-300 font-mono">
            Zero-Downtime
          </span>
        </button>

        <button
          onClick={() => {
            setActiveTab('provider_arbitrage');
            if (!arbitrageData) loadArbitrageData();
          }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'provider_arbitrage'
              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Sparkles className="w-4 h-4 text-purple-400" />
          Smart Provider Arbitrage
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-purple-500/20 text-purple-300 font-mono">
            Save 70%+
          </span>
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

      {/* TAB 6: EC2 TO EC2 MIGRATION AUTOPILOT */}
      {activeTab === 'ec2_to_ec2' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-blue-950/40 border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold mb-2">
                  <Cpu className="w-3.5 h-3.5" />
                  <span>Autonomous Workload Replication</span>
                </div>
                <h3 className="text-lg font-bold text-white">
                  Move Workloads Between EC2 Instances (In-Place AMD or Graviton ARM64)
                </h3>
                <p className="text-xs text-slate-400 max-w-2xl mt-1 leading-relaxed">
                  Automatically extract installed packages, active systemd services, and configurations from any running EC2 host via AWS Systems Manager (SSM). Replicate the workload to an AMD or Graviton target with automated zero-downtime Route 53 or ALB traffic cutover.
                </p>
              </div>

              <Link
                href="/ec2-autopilot"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold border border-slate-700 transition-all flex-shrink-0"
              >
                <span>Full EC2 Modernizer Studio</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {loadingEc2Fleet ? (
              <div className="py-12 flex flex-col items-center justify-center space-y-3 text-slate-400 text-xs">
                <RefreshCw className="w-6 h-6 text-blue-400 animate-spin" />
                <span>Scanning running EC2 instances & ingress bindings...</span>
              </div>
            ) : ec2Fleet.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                <button
                  onClick={loadEc2Fleet}
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-500"
                >
                  Load EC2 Fleet Inventory
                </button>
              </div>
            ) : (
              <div className="space-y-6 pt-2">
                {/* Selector Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Source Instance */}
                  <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                      1. Select Source Running EC2 Instance
                    </span>
                    <select
                      value={selectedSourceEc2Id}
                      onChange={(e) => {
                        setSelectedSourceEc2Id(e.target.value);
                        const inst = ec2Fleet.find((i) => i.instanceId === e.target.value);
                        if (inst) loadEc2Blueprint(inst.instanceId, selectedEc2Strategy);
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-white font-mono focus:border-blue-500 outline-none"
                    >
                      {ec2Fleet.map((inst) => (
                        <option key={inst.instanceId} value={inst.instanceId}>
                          {inst.name} ({inst.instanceId}) &bull; {inst.instanceType} &bull; ${inst.monthlyCostUsd}/mo
                        </option>
                      ))}
                    </select>

                    {(() => {
                      const current = ec2Fleet.find((i) => i.instanceId === selectedSourceEc2Id);
                      if (!current) return null;
                      return (
                        <div className="pt-2 text-[11px] text-slate-400 space-y-1">
                          <div>
                            <span className="text-slate-500">Ingress:</span>{' '}
                            <span className="text-cyan-300 font-medium">{current.ingress.summary}</span>
                          </div>
                          <div>
                            <span className="text-slate-500">Workload:</span>{' '}
                            <span className="text-slate-300">
                              {current.workload.osFamily} {current.workload.osVersion} &bull; {current.workload.primaryRuntime} runtime &bull; {current.workload.packagesCount} packages
                            </span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Target Strategy */}
                  <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                      2. Select Target Architecture & Destination
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => {
                          setSelectedEc2Strategy('cross_arch_graviton');
                          if (selectedSourceEc2Id) loadEc2Blueprint(selectedSourceEc2Id, 'cross_arch_graviton');
                        }}
                        className={`p-3 rounded-lg border text-left transition-all ${
                          selectedEc2Strategy === 'cross_arch_graviton'
                            ? 'bg-emerald-950/40 border-emerald-500 text-white shadow-sm'
                            : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <span className="font-bold text-xs text-emerald-400 block">Graviton ARM64</span>
                        <span className="text-[11px] text-slate-300 mt-1 block">20% cheaper + 40% perf</span>
                        <span className="text-[10px] text-slate-500">Zero-downtime cutover</span>
                      </button>

                      <button
                        onClick={() => {
                          setSelectedEc2Strategy('in_place_amd');
                          if (selectedSourceEc2Id) loadEc2Blueprint(selectedSourceEc2Id, 'in_place_amd');
                        }}
                        className={`p-3 rounded-lg border text-left transition-all ${
                          selectedEc2Strategy === 'in_place_amd'
                            ? 'bg-blue-950/40 border-blue-500 text-white shadow-sm'
                            : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <span className="font-bold text-xs text-blue-400 block">In-Place AMD (t3a)</span>
                        <span className="text-[11px] text-slate-300 mt-1 block">10% cheaper, x86_64</span>
                        <span className="text-[10px] text-slate-500">2 min in-place resize</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Execution CTA & Status Box */}
                <div className="p-5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-bold text-white flex items-center gap-2">
                        <Zap className="w-4 h-4 text-emerald-400" />
                        <span>Ready to Replicate & Cutover Workload</span>
                      </h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Will extract runtime state from source host, provision target server, replicate services, and re-bind {ec2Blueprint?.ingressType?.toUpperCase() || 'ingress'}.
                      </p>
                    </div>

                    <button
                      onClick={executeLiveEc2Migration}
                      disabled={isMigratingEc2 || !selectedSourceEc2Id}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white text-xs font-bold shadow-lg shadow-emerald-950/40 transition-all cursor-pointer flex-shrink-0"
                    >
                      {isMigratingEc2 ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Replicating Workload...</span>
                        </>
                      ) : (
                        <>
                          <Cpu className="w-4 h-4" />
                          <span>Launch 1-Click EC2 Migration</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Migration Results Terminal Display */}
                  {ec2MigrationResult && (
                    <div className="p-4 rounded-lg bg-slate-900 border border-emerald-500/40 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Migration Complete: Target ID {ec2MigrationResult.targetInstanceId}</span>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[11px]">
                          72h Rollback Active
                        </span>
                      </div>

                      <div className="space-y-1.5 font-mono text-xs text-slate-300 bg-slate-950 p-3 rounded border border-slate-800">
                        {ec2MigrationResult.logs?.map((log: string, idx: number) => (
                          <div key={idx} className="flex items-start gap-2">
                            <span className="text-emerald-400">&bull;</span>
                            <span>{log}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Preview Execution Steps */}
                  {ec2Blueprint && !ec2MigrationResult && (
                    <div className="space-y-2 pt-2">
                      <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                        Planned Execution Timeline ({ec2Blueprint.steps.length} Phases)
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {ec2Blueprint.steps.map((s: any, idx: number) => (
                          <div key={idx} className="p-2.5 rounded bg-slate-900/50 border border-slate-800/80 text-xs">
                            <span className="text-emerald-400 font-mono text-[10px] block">
                              Phase {idx + 1}
                            </span>
                            <span className="font-semibold text-slate-200 block truncate">{s.title}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 7: MYSQL ZERO-LOSS MIGRATION */}
      {activeTab === 'mysql_zero_loss' && (
        <div className="space-y-6">
          {/* Header & Guarantees Banner */}
          <div className="p-6 rounded-2xl bg-gradient-to-br from-amber-950/30 via-slate-900 to-slate-900 border border-amber-500/30 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    Zero-Loss Guarantee
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    Sub-Second CDC Lag
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                    72h Reversible Rollback
                  </span>
                </div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <Database className="w-5 h-5 text-amber-400" />
                  MySQL Zero-Loss Migration & Verification Runbook
                </h3>
                <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
                  Deterministic database migration pipeline supporting <strong>Amazon RDS MySQL</strong>, <strong>Aurora MySQL</strong>, and <strong>EC2 MySQL</strong>. Eliminates data loss using consistent ACID snapshots, continuous GTID replication, automated SHA-256 integrity audits, and bidirectional failback safety nets.
                </p>
              </div>

              <button
                onClick={loadMySQLBlueprint}
                disabled={loadingMysql}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-bold shadow-lg shadow-amber-950/40 transition-all cursor-pointer flex-shrink-0"
              >
                {loadingMysql ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                ) : (
                  <Sparkles className="w-4 h-4 text-slate-950" />
                )}
                <span>Generate Runbook</span>
              </button>
            </div>
          </div>

          {/* Sizing & Target Configurator */}
          <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4">
            <h4 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-amber-400" />
              Source & Target Topology Configuration
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="space-y-1.5">
                <label className="text-slate-400 font-semibold block">AWS MySQL Flavor (Source)</label>
                <select
                  value={mysqlSourceType}
                  onChange={(e) => setMysqlSourceType(e.target.value as MySQLSourceType)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-amber-500/50"
                >
                  <option value="rds_mysql">Amazon RDS for MySQL</option>
                  <option value="aurora_mysql">Amazon Aurora MySQL (v2/v3)</option>
                  <option value="ec2_mysql">Self-Hosted MySQL on EC2</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-400 font-semibold block">Destination Provider (Target)</label>
                <select
                  value={mysqlTargetType}
                  onChange={(e) => setMysqlTargetType(e.target.value as MySQLTargetType)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-amber-500/50"
                >
                  <option value="gcp_cloud_sql">Google Cloud SQL (GCP)</option>
                  <option value="azure_flexible">Azure Database for MySQL (Flexible)</option>
                  <option value="bare_metal_vps">Bare-Metal / Hetzner / OVH VPS</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-400 font-semibold block">MySQL Engine Version</label>
                <select
                  value={mysqlVersion}
                  onChange={(e) => setMysqlVersion(e.target.value as MySQLVersion)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-amber-500/50"
                >
                  <option value="8.0">MySQL 8.0 (Recommended)</option>
                  <option value="8.4">MySQL 8.4 LTS</option>
                  <option value="5.7">MySQL 5.7 (Legacy)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-400 font-semibold block">Database Storage Volume (GB)</label>
                <input
                  type="number"
                  min="1"
                  max="10000"
                  value={mysqlDbSizeGb}
                  onChange={(e) => setMysqlDbSizeGb(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-amber-500/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-400 font-semibold block">Database Schema Name</label>
                <input
                  type="text"
                  value={mysqlDbName}
                  onChange={(e) => setMysqlDbName(e.target.value)}
                  placeholder="production_main"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-amber-500/50"
                />
              </div>

              <div className="space-y-1.5 lg:col-span-2">
                <label className="text-slate-400 font-semibold block">AWS RDS / Source Host Endpoint</label>
                <input
                  type="text"
                  value={mysqlSourceHost}
                  onChange={(e) => setMysqlSourceHost(e.target.value)}
                  placeholder="rds-prod.c7xyz.us-east-1.rds.amazonaws.com"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 font-mono focus:outline-none focus:border-amber-500/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-400 font-semibold block">Target Host Endpoint</label>
                <input
                  type="text"
                  value={mysqlTargetHost}
                  onChange={(e) => setMysqlTargetHost(e.target.value)}
                  placeholder="cloudsql-replica.internal.gcp.net"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 font-mono focus:outline-none focus:border-amber-500/50"
                />
              </div>
            </div>
          </div>

          {/* Operational Metrics Cards */}
          {mysqlBlueprint && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Est. Initial Dump Duration
                </span>
                <span className="text-2xl font-bold text-amber-400 font-mono">
                  ~{mysqlBlueprint.estimatedTransferHours} hrs
                </span>
                <span className="text-[11px] text-slate-500 block">
                  At 35 GB/hr cross-cloud throughput
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  AWS Internet Egress Fee
                </span>
                <span className="text-2xl font-bold text-emerald-400 font-mono">
                  ${mysqlBlueprint.estimatedEgressCostUsd.toFixed(2)}
                </span>
                <span className="text-[11px] text-slate-500 block">
                  Standard $0.09/GB outbound rate
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Binlog Retention Locked
                </span>
                <span className="text-2xl font-bold text-cyan-400 font-mono">
                  {mysqlBlueprint.recommendedBinlogRetentionHours} hrs
                </span>
                <span className="text-[11px] text-slate-500 block">
                  Prevents AWS RDS binlog purging
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Reversible Rollback
                </span>
                <span className="text-2xl font-bold text-purple-400 font-mono">
                  72 Hours
                </span>
                <span className="text-[11px] text-slate-500 block">
                  Reverse CDC replication to AWS
                </span>
              </div>
            </div>
          )}

          {/* Interactive Runbook Steps */}
          {mysqlBlueprint && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-amber-400" />
                  Deterministic Execution Runbook ({mysqlBlueprint.steps.length} Steps)
                </h4>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-400">Total Runbook Steps:</span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-mono font-bold">
                    {mysqlBlueprint.steps.length}
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                {mysqlBlueprint.steps.map((step, idx) => (
                  <div
                    key={step.id}
                    className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex items-center justify-center w-6 h-6 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold font-mono">
                          {idx + 1}
                        </span>
                        <div>
                          <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider block">
                            {step.phaseDisplayName}
                          </span>
                          <h5 className="text-sm font-bold text-slate-100">{step.title}</h5>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {step.riskLevel === 'safe' && (
                          <span className="px-2 py-0.5 rounded text-[11px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            Safe Action
                          </span>
                        )}
                        {step.riskLevel === 'critical_gate' && (
                          <span className="px-2 py-0.5 rounded text-[11px] bg-rose-500/20 text-rose-300 border border-rose-500/30 font-semibold flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            Planned Cutover Gate
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded text-[11px] bg-slate-800 text-slate-300 font-mono">
                          ~{step.estimatedMinutes} min
                        </span>
                        <button
                          onClick={() => copyToClipboard(step.codeSnippet, step.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-all cursor-pointer"
                        >
                          {copiedId === step.id ? (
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
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{step.description}</p>

                    <div className="relative group">
                      <pre className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/80 font-mono text-xs text-amber-200/90 overflow-x-auto leading-relaxed">
                        {step.codeSnippet}
                      </pre>
                    </div>

                    <div className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/60 text-[11px] text-slate-400">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                      <span>
                        <strong className="text-slate-300">Validation Gate:</strong>{' '}
                        {step.validationCheck}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Standalone Python Verification Script */}
          {mysqlBlueprint && (
            <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <FileCode className="w-4 h-4 text-cyan-400" />
                    Automated Data Integrity & Divergence Auditor (Python)
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Connects directly to AWS MySQL and Target MySQL, validates table existence, and verifies zero row count divergence before cutover.
                  </p>
                </div>
                <button
                  onClick={() =>
                    copyToClipboard(
                      mysqlBlueprint.verificationScriptPython,
                      'verify-script'
                    )
                  }
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-all cursor-pointer"
                >
                  {copiedId === 'verify-script' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy verify_mysql_divergence.py</span>
                    </>
                  )}
                </button>
              </div>

              <div className="relative">
                <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-cyan-200/90 overflow-x-auto max-h-96 leading-relaxed">
                  {mysqlBlueprint.verificationScriptPython}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 8: SMART PROVIDER ARBITRAGE & SURGICAL OFFLOADING */}
      {activeTab === 'provider_arbitrage' && (
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="p-6 rounded-2xl bg-gradient-to-r from-purple-950/40 via-slate-900 to-indigo-950/30 border border-purple-500/30 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-mono uppercase text-purple-400 font-semibold tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  Independent FinOps Intelligence: Multi-Provider Arbitrage
                </span>
                <h2 className="text-xl font-bold text-white mt-1">
                  Surgical Offloading: 50%–90% Savings With Zero Re-Architecture
                </h2>
                <p className="text-xs text-slate-300 max-w-2xl mt-1 leading-relaxed">
                  Avoid the high-risk trap of full-cloud migrations. FinPilot identifies isolated, overpriced AWS components (S3 data egress, idle staging clusters, log ingestion, AI inference) and models drop-in replacements on specialized cloud providers.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={loadArbitrageData}
                  disabled={loadingArbitrage}
                  className="px-3.5 py-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-300 text-xs font-semibold transition-all inline-flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingArbitrage ? 'animate-spin' : ''}`} />
                  Refresh Telemetry Arbitrage
                </button>
              </div>
            </div>

            {/* Financial Rollup Corridor */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-purple-500/20">
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                <div className="text-[11px] text-slate-400">Current AWS Spend Analyzed</div>
                <div className="text-base font-bold text-slate-200 mt-0.5">
                  ${arbitrageData?.totalAwsSpendAnalyzedUsd.toFixed(2) ?? '2,784.00'}
                  <span className="text-xs text-slate-400 font-normal"> /mo</span>
                </div>
                <div className="text-[10px] text-slate-400">Across 4 service vectors</div>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                <div className="text-[11px] text-slate-400">Projected Provider Cost</div>
                <div className="text-base font-bold text-purple-300 mt-0.5">
                  ${arbitrageData?.totalProjectedProviderSpendUsd.toFixed(2) ?? '543.00'}
                  <span className="text-xs text-slate-400 font-normal"> /mo</span>
                </div>
                <div className="text-[10px] text-purple-400/80">Specialized cloud rates</div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/30">
                <div className="text-[11px] text-emerald-300 font-medium">Total Monthly Savings</div>
                <div className="text-base font-bold text-emerald-400 mt-0.5">
                  +${arbitrageData?.totalMonthlySavingsUsd.toFixed(2) ?? '2,241.00'}
                  <span className="text-xs text-emerald-300/70 font-normal"> /mo</span>
                </div>
                <div className="text-[10px] text-emerald-300/70">
                  {arbitrageData?.averageSavingsPercent ?? 80.5}% net cost reduction
                </div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/30">
                <div className="text-[11px] text-emerald-300 font-medium">Easy Drop-In Savings</div>
                <div className="text-base font-bold text-emerald-400 mt-0.5">
                  +${arbitrageData?.easyDropInSavingsUsd.toFixed(2) ?? '1,956.00'}
                  <span className="text-xs text-emerald-300/70 font-normal"> /mo</span>
                </div>
                <div className="text-[10px] text-emerald-300/70">Zero code re-architecture</div>
              </div>
            </div>
          </div>

          {/* Arbitrage Opportunities Cards */}
          <div className="grid grid-cols-1 gap-5">
            {(arbitrageData?.opportunities ?? []).map((opp) => {
              const isSelected = selectedArbitrage?.id === opp.id;

              return (
                <div
                  key={opp.id}
                  className={`p-6 rounded-2xl bg-slate-900/70 border transition-all space-y-5 ${
                    isSelected ? 'border-purple-500/50 shadow-lg shadow-purple-500/10' : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                            opp.complexity === 'EASY_DROP_IN'
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                          }`}
                        >
                          {opp.complexity.replace(/_/g, ' ')}
                        </span>
                        <h3 className="text-base font-bold text-white">{opp.title}</h3>
                      </div>
                      <p className="text-xs text-slate-400">
                        Source: <span className="text-slate-200 font-medium">{opp.sourceAwsService}</span> ➔ Target Alternative: <span className="text-purple-300 font-semibold">{opp.recommendedProvider}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-xs text-slate-400 line-through">${opp.currentAwsMonthlyUsd.toFixed(2)}/mo</div>
                        <div className="text-lg font-bold text-emerald-400">
                          ${opp.projectedProviderMonthlyUsd.toFixed(2)}/mo
                        </div>
                      </div>
                      <div className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold">
                        Save ${opp.monthlySavingsUsd.toFixed(2)}/mo (-{opp.savingsPercent.toFixed(1)}%)
                      </div>
                    </div>
                  </div>

                  {/* Why This Wins vs Key Trade-Off */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="p-3.5 rounded-xl bg-slate-950/60 border border-emerald-500/20 space-y-1">
                      <div className="text-emerald-400 font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Why This Wins (Arbitrage Economics):
                      </div>
                      <p className="text-slate-300 leading-relaxed">{opp.whyThisWins}</p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-950/60 border border-amber-500/20 space-y-1">
                      <div className="text-amber-400 font-semibold flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Operational Trade-Off & Verification:
                      </div>
                      <p className="text-slate-300 leading-relaxed">{opp.keyTradeoff}</p>
                    </div>
                  </div>

                  {/* API Compatibility Note */}
                  <div className="p-3 rounded-xl bg-purple-950/20 border border-purple-500/20 text-xs text-purple-300 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-purple-400 flex-shrink-0" />
                    <span>
                      <strong>API & Framework Compatibility:</strong> {opp.apiCompatibilityNote}
                    </span>
                  </div>

                  {/* Runbook & IaC Action Toggle */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-200">
                        Implementation Runbook & Infrastructure as Code:
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => copyToClipboard(opp.cliMigrationSnippet, `cli-${opp.id}`)}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-all inline-flex items-center gap-1.5"
                        >
                          {copiedId === `cli-${opp.id}` ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              Copied CLI!
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-slate-400" />
                              Copy CLI Command
                            </>
                          )}
                        </button>

                        <button
                          onClick={() => copyToClipboard(opp.terraformSnippet, `tf-${opp.id}`)}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-all inline-flex items-center gap-1.5"
                        >
                          {copiedId === `tf-${opp.id}` ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              Copied Terraform!
                            </>
                          ) : (
                            <>
                              <Code className="w-3.5 h-3.5 text-slate-400" />
                              Copy Terraform HCL
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Step-by-Step Runbook */}
                    <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                      <div className="text-[11px] font-mono uppercase text-slate-400 tracking-wider">
                        Surgical Migration Steps:
                      </div>
                      <div className="space-y-1.5 text-xs text-slate-300 font-mono">
                        {opp.runbookSteps.map((step, idx) => (
                          <div key={idx} className="flex items-start gap-2">
                            <span className="text-purple-400 font-bold">{idx + 1}.</span>
                            <span>{step}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Code Snippet Box */}
                    <div className="relative">
                      <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-purple-200/90 overflow-x-auto max-h-60 leading-relaxed">
                        {opp.terraformSnippet || opp.cliMigrationSnippet}
                      </pre>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
