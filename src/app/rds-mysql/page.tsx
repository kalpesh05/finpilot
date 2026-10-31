'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/PageHeader';
import {
  Database,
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
  Search,
  Sliders,
  FileCode,
  HardDrive,
  Activity,
  ArrowRight,
  HelpCircle,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Flame,
  CheckCheck,
  ChevronRight,
  Info,
  Terminal,
  ExternalLink,
  ShieldAlert,
  GitBranch,
  Skull,
  Split,
  FileText,
  LineChart,
  ArrowUpRight,
  Trash2,
} from 'lucide-react';
import {
  AuroraMysqlCluster,
  RdsMysqlFleetSummary,
  MysqlQueryAnalysis,
  MysqlParameterTuning,
  WaitEventDiagnostic,
  AuroraVsRdsComparison,
  DdlSafetyAssessment,
  DeadlockAnalysis,
  ProcesslistTriage,
  ProcesslistEntry,
  MetricTrendScenario,
  TableFragmentationInsight,
  RedundantIndexInsight,
  UndoLogHllInsight,
} from '@/lib/rds-mysql/types';
import { DbaRunbook } from '@/lib/rds-mysql/playbooks';
import {
  QUERY_PRESETS,
  QueryPreset,
  DDL_PRESETS,
  DdlPreset,
  DEADLOCK_PRESETS,
  DeadlockPreset,
  PROCESSLIST_PRESETS,
  ProcesslistPreset,
  METRIC_TREND_SCENARIOS,
  getSampleTableFragmentation,
  getSampleRedundantIndexes,
  getSampleUndoLogHll,
  analyzeDdlSafety,
  analyzeDeadlockLog,
  triageProcesslist,
} from '@/lib/rds-mysql/mysql-engine';

export default function AuroraMysqlStudioPage() {
  const [activeTab, setActiveTab] = useState<
    'fleet' | 'query-tuner' | 'trends' | 'storage-bloat' | 'emergency-triage' | 'ddl-safety' | 'deadlocks' | 'architecture' | 'parameters' | 'wait-events' | 'runbooks'
  >('fleet');

  const [clusters, setClusters] = useState<AuroraMysqlCluster[]>([]);
  const [summary, setSummary] = useState<RdsMysqlFleetSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [engineFilter, setEngineFilter] = useState<'all' | 'aurora' | 'mysql'>('all');

  // Trend Scenarios State
  const [trendScenarios, setTrendScenarios] = useState<MetricTrendScenario[]>(METRIC_TREND_SCENARIOS);
  const [selectedTrendId, setSelectedTrendId] = useState<string>(METRIC_TREND_SCENARIOS[0].id);

  // Storage Bloat & Redundant Indexes & Undo HLL State
  const [bloatSubTab, setBloatSubTab] = useState<'fragmentation' | 'redundant-indexes' | 'undo-hll'>('fragmentation');
  const [fragmentationList, setFragmentationList] = useState<TableFragmentationInsight[]>(getSampleTableFragmentation());
  const [redundantIndexList, setRedundantIndexList] = useState<RedundantIndexInsight[]>(getSampleRedundantIndexes());
  const [undoHllList, setUndoHllList] = useState<UndoLogHllInsight[]>(getSampleUndoLogHll());

  // Query Tuner State
  const [selectedPresetId, setSelectedPresetId] = useState<string>(QUERY_PRESETS[0].id);
  const [sqlQuery, setSqlQuery] = useState<string>(QUERY_PRESETS[0].sql);
  const [queryAnalysis, setQueryAnalysis] = useState<MysqlQueryAnalysis | null>(null);
  const [analyzingQuery, setAnalyzingQuery] = useState(false);

  // DDL Safety Inspector State
  const [selectedDdlPresetId, setSelectedDdlPresetId] = useState<string>(DDL_PRESETS[0].id);
  const [ddlSql, setDdlSql] = useState<string>(DDL_PRESETS[0].sql);
  const [ddlSizeGb, setDdlSizeGb] = useState<number>(DDL_PRESETS[0].tableSizeGb);
  const [ddlAssessment, setDdlAssessment] = useState<DdlSafetyAssessment | null>(null);

  // Deadlock Analyzer State
  const [selectedDeadlockPresetId, setSelectedDeadlockPresetId] = useState<string>(DEADLOCK_PRESETS[0].id);
  const [deadlockText, setDeadlockText] = useState<string>(DEADLOCK_PRESETS[0].logText);
  const [deadlockAnalysis, setDeadlockAnalysis] = useState<DeadlockAnalysis | null>(null);

  // Emergency Processlist Triage State
  const [selectedProcesslistPresetId, setSelectedProcesslistPresetId] = useState<string>(PROCESSLIST_PRESETS[0].id);
  const [processlistTriage, setProcesslistTriage] = useState<ProcesslistTriage | null>(null);
  const [processlistEntries, setProcesslistEntries] = useState<ProcesslistEntry[]>(PROCESSLIST_PRESETS[0].entries);

  // Parameter Group Calculator State
  const [calcRamGb, setCalcRamGb] = useState<number>(32);
  const [calcIsAurora, setCalcIsAurora] = useState<boolean>(true);
  const [parameterList, setParameterList] = useState<MysqlParameterTuning[]>([]);

  // Architecture & Wait Events & Runbooks
  const [architectureTopics, setArchitectureTopics] = useState<AuroraVsRdsComparison[]>([]);
  const [waitEvents, setWaitEvents] = useState<WaitEventDiagnostic[]>([]);
  const [runbooks, setRunbooks] = useState<DbaRunbook[]>([]);
  const [activeRunbookId, setActiveRunbookId] = useState<string>('zero-downtime-ddl');

  // Clipboard copy state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    fetchInitialData();
  }, []);

  async function fetchInitialData() {
    setLoading(true);
    try {
      const res = await fetch('/api/rds-mysql');
      const data = await res.json();
      if (data.success) {
        setClusters(data.clusters);
        setSummary(data.summary);
        setParameterList(data.parameters);
        setArchitectureTopics(data.architectureComparison);
        setWaitEvents(data.waitEvents);
        setRunbooks(data.runbooks);
        if (data.tableFragmentation) setFragmentationList(data.tableFragmentation);
        if (data.redundantIndexes) setRedundantIndexList(data.redundantIndexes);
        if (data.undoLogHll) setUndoHllList(data.undoLogHll);
      }
    } catch (err) {
      console.error('Failed to load Aurora & RDS MySQL data:', err);
    } finally {
      setLoading(false);
    }
  }

  // Run initial analyses on mount
  useEffect(() => {
    handleAnalyzeQuery(sqlQuery);
    setDdlAssessment(analyzeDdlSafety(ddlSql, ddlSizeGb));
    setDeadlockAnalysis(analyzeDeadlockLog(deadlockText));
    setProcesslistTriage(triageProcesslist(processlistEntries));
  }, []);

  async function handleAnalyzeQuery(customQuery?: string) {
    const q = customQuery !== undefined ? customQuery : sqlQuery;
    if (!q.trim()) return;
    setAnalyzingQuery(true);
    try {
      const res = await fetch('/api/rds-mysql/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });
      const data = await res.json();
      if (data.success) {
        setQueryAnalysis(data.analysis);
      }
    } catch (err) {
      console.error('Error analyzing query:', err);
    } finally {
      setAnalyzingQuery(false);
    }
  }

  function handleSelectPreset(preset: QueryPreset) {
    setSelectedPresetId(preset.id);
    setSqlQuery(preset.sql);
    handleAnalyzeQuery(preset.sql);
  }

  function handleSelectDdlPreset(preset: DdlPreset) {
    setSelectedDdlPresetId(preset.id);
    setDdlSql(preset.sql);
    setDdlSizeGb(preset.tableSizeGb);
    setDdlAssessment(analyzeDdlSafety(preset.sql, preset.tableSizeGb));
  }

  function handleEvaluateDdl() {
    setDdlAssessment(analyzeDdlSafety(ddlSql, ddlSizeGb));
  }

  function handleSelectDeadlockPreset(preset: DeadlockPreset) {
    setSelectedDeadlockPresetId(preset.id);
    setDeadlockText(preset.logText);
    setDeadlockAnalysis(analyzeDeadlockLog(preset.logText));
  }

  function handleEvaluateDeadlock() {
    setDeadlockAnalysis(analyzeDeadlockLog(deadlockText));
  }

  function handleSelectProcesslistPreset(preset: ProcesslistPreset) {
    setSelectedProcesslistPresetId(preset.id);
    setProcesslistEntries(preset.entries);
    setProcesslistTriage(triageProcesslist(preset.entries));
  }

  async function handleRamChange(newRam: number, isAurora: boolean) {
    setCalcRamGb(newRam);
    setCalcIsAurora(isAurora);
    try {
      const res = await fetch(`/api/rds-mysql/explain?ramGb=${newRam}&isAurora=${isAurora}`);
      const data = await res.json();
      if (data.success) {
        setParameterList(data.parameters);
      }
    } catch (err) {
      console.error('Failed to fetch parameter recommendations:', err);
    }
  }

  function copyToClipboard(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  }

  const filteredClusters = clusters.filter((c) => {
    if (engineFilter === 'aurora') return c.isAurora;
    if (engineFilter === 'mysql') return !c.isAurora;
    return true;
  });

  const activeRunbook = runbooks.find((r) => r.id === activeRunbookId) || runbooks[0];

  if (loading || !summary) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
        <p className="text-slate-400 text-sm">Loading MySQL & Aurora DBA Studio...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-24">
      {/* Page Header */}
      <PageHeader
        badge="Amazon Aurora & RDS MySQL DBA Studio"
        badgeIcon={<Database className="w-3.5 h-3.5 text-cyan-400" />}
        badgeVariant="blue"
        title="Aurora & RDS MySQL Performance Studio"
        description="Comprehensive DBA engineering cockpit for Amazon Aurora MySQL & Amazon RDS MySQL. Inspect distributed storage quorums, optimize slow queries with real-time EXPLAIN plan diagnostics, verify DDL schema safety (INSTANT vs COPY), resolve deadlocks, triage runaway processlists, and execute zero-downtime runbooks."
      />

      {/* Hero Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
            <span>MySQL Fleet</span>
            <Server className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">{summary.totalClusters}</span>
            <span className="text-xs text-slate-400">Clusters ({summary.totalInstances} Nodes)</span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
            <span className="text-cyan-400 font-medium">{summary.auroraClustersCount} Aurora</span>
            <span>&bull;</span>
            <span className="text-blue-400 font-medium">{summary.rdsMysqlInstancesCount} RDS MySQL</span>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
            <span>Monthly Fleet Cost</span>
            <Database className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">${summary.totalMonthlyCostUsd.toLocaleString()}</span>
            <span className="text-xs text-slate-400">/mo</span>
          </div>
          <div className="mt-2 text-xs text-emerald-400 font-medium flex items-center gap-1">
            <TrendingDown className="w-3.5 h-3.5" />
            <span>${summary.totalPotentialSavingsUsd.toLocaleString()}/mo recoverable</span>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
            <span>Aurora Replica Lag</span>
            <Activity className="w-4 h-4 text-purple-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">&lt; 10 ms</span>
            <span className="text-xs text-emerald-400 font-medium">Near Zero</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Shared distributed storage replication
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
            <span>Buffer Pool Hit Ratio</span>
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">{summary.fleetBufferPoolHitRatio}%</span>
            <span className="text-xs text-emerald-400 font-medium">Optimal</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Target: &gt; 99.5% in-memory page hit
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center space-x-1 border-b border-slate-800 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('fleet')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all shrink-0 ${
            activeTab === 'fleet'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Server className="w-4 h-4" />
          <span>Fleet & Clusters</span>
        </button>

        <button
          onClick={() => setActiveTab('query-tuner')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all shrink-0 ${
            activeTab === 'query-tuner'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>SQL Query Tuner</span>
        </button>

        <button
          onClick={() => setActiveTab('trends')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all shrink-0 ${
            activeTab === 'trends'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <LineChart className="w-4 h-4 text-emerald-400" />
          <span>Trends & Incident Detective</span>
          <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px]">
            Past vs Present
          </span>
        </button>

        <button
          onClick={() => setActiveTab('storage-bloat')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all shrink-0 ${
            activeTab === 'storage-bloat'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Trash2 className="w-4 h-4 text-amber-400" />
          <span>Bloat & Redundant Indexes</span>
          <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px]">
            Reclaim GB
          </span>
        </button>

        <button
          onClick={() => setActiveTab('ddl-safety')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all shrink-0 ${
            activeTab === 'ddl-safety'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Split className="w-4 h-4 text-blue-400" />
          <span>Schema & DDL Safety</span>
          <span className="px-1.5 py-0.2 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px]">
            INSTANT vs COPY
          </span>
        </button>

        <button
          onClick={() => setActiveTab('deadlocks')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all shrink-0 ${
            activeTab === 'deadlocks'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Skull className="w-4 h-4 text-rose-400" />
          <span>Deadlock Resolver</span>
        </button>

        <button
          onClick={() => setActiveTab('emergency-triage')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all shrink-0 ${
            activeTab === 'emergency-triage'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <ShieldAlert className="w-4 h-4 text-amber-400" />
          <span>Lock Blocker Triage</span>
        </button>

        <button
          onClick={() => setActiveTab('architecture')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all shrink-0 ${
            activeTab === 'architecture'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Aurora Architecture</span>
        </button>

        <button
          onClick={() => setActiveTab('parameters')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all shrink-0 ${
            activeTab === 'parameters'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Parameters Calculator</span>
        </button>

        <button
          onClick={() => setActiveTab('wait-events')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all shrink-0 ${
            activeTab === 'wait-events'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Wait Events</span>
        </button>

        <button
          onClick={() => setActiveTab('runbooks')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all shrink-0 ${
            activeTab === 'runbooks'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Terminal className="w-4 h-4" />
          <span>DBA Runbooks</span>
        </button>
      </div>

      {/* ─── TAB 1: FLEET & CLUSTERS ────────────────────────────────────────── */}
      {activeTab === 'fleet' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/60 border border-slate-800 p-4 rounded-xl">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-medium">Filter Engine:</span>
              <div className="flex bg-slate-800/80 p-0.5 rounded-lg border border-slate-700/60 text-xs">
                <button
                  onClick={() => setEngineFilter('all')}
                  className={`px-3 py-1 rounded-md transition-colors ${
                    engineFilter === 'all' ? 'bg-cyan-600 text-white font-medium' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  All Engines ({clusters.length})
                </button>
                <button
                  onClick={() => setEngineFilter('aurora')}
                  className={`px-3 py-1 rounded-md transition-colors ${
                    engineFilter === 'aurora' ? 'bg-cyan-600 text-white font-medium' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Aurora MySQL ({summary.auroraClustersCount})
                </button>
                <button
                  onClick={() => setEngineFilter('mysql')}
                  className={`px-3 py-1 rounded-md transition-colors ${
                    engineFilter === 'mysql' ? 'bg-cyan-600 text-white font-medium' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  RDS MySQL Standalone ({clusters.filter((c) => !c.isAurora).length})
                </button>
              </div>
            </div>

            <div className="text-xs text-slate-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse"></span>
              <span>All 3 AZ Storage Quorums Healthy</span>
            </div>
          </div>

          <div className="space-y-4">
            {filteredClusters.map((cluster) => (
              <div
                key={cluster.clusterIdentifier}
                className="bg-slate-900/70 border border-slate-800 rounded-xl overflow-hidden shadow-lg transition-all hover:border-slate-700"
              >
                <div className="p-5 border-b border-slate-800/80 bg-slate-850/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-base font-bold text-white flex items-center gap-2">
                        {cluster.isAurora ? (
                          <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-semibold">
                            Aurora MySQL
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 text-xs font-semibold">
                            RDS MySQL
                          </span>
                        )}
                        {cluster.clusterIdentifier}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-mono">
                        v{cluster.engineVersion}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 capitalize">
                        {cluster.environment}
                      </span>
                      {cluster.clusterMode === 'serverless_v2' && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1 font-semibold">
                          <Zap className="w-3 h-3" /> Serverless v2
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span>Region: <strong className="text-slate-300">{cluster.region}</strong></span>
                      <span>Storage Tier: <strong className="text-slate-300 uppercase">{cluster.storageType}</strong></span>
                      <span>Allocated / Used: <strong className="text-slate-300">{cluster.storageUsedGb} GB / {cluster.allocatedStorageGb} GB</strong></span>
                      <span>Parameter Group: <code className="text-cyan-300">{cluster.parameterGroupName}</code></span>
                      {cluster.hasProxy ? (
                        <span className="text-emerald-400 font-medium flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> RDS Proxy Connected
                        </span>
                      ) : (
                        <span className="text-amber-400 font-medium flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" /> Direct Connection (No Proxy)
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 lg:self-center">
                    <div className="text-right">
                      <div className="text-xs text-slate-400 font-medium">Monthly Cost</div>
                      <div className="text-xl font-bold text-white">${cluster.totalMonthlyCostUsd}/mo</div>
                    </div>
                    {cluster.potentialSavingsUsd > 0 && (
                      <div className="text-right px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                        <div className="text-[10px] text-emerald-400 font-semibold uppercase">Savings Opportunity</div>
                        <div className="text-sm font-bold text-emerald-300">-${cluster.potentialSavingsUsd}/mo</div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                          <th className="py-2.5 px-3">Instance ID</th>
                          <th className="py-2.5 px-3">Role</th>
                          <th className="py-2.5 px-3">Class</th>
                          <th className="py-2.5 px-3">AZ</th>
                          <th className="py-2.5 px-3">Failover Tier</th>
                          <th className="py-2.5 px-3">CPU %</th>
                          <th className="py-2.5 px-3">Replica Lag</th>
                          <th className="py-2.5 px-3">Buffer Pool Hit</th>
                          <th className="py-2.5 px-3">Threads</th>
                          <th className="py-2.5 px-3 text-right">Cost</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {cluster.instances.map((inst) => (
                          <tr key={inst.instanceIdentifier} className="hover:bg-slate-800/30 transition-colors">
                            <td className="py-2.5 px-3 font-mono text-white font-medium">
                              {inst.instanceIdentifier}
                            </td>
                            <td className="py-2.5 px-3">
                              {inst.role === 'writer' ? (
                                <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 font-semibold">
                                  WRITER
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 font-semibold">
                                  READER
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 font-mono">
                              <span className="flex items-center gap-1.5">
                                {inst.isGraviton && (
                                  <span className="text-[10px] px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                    ARM
                                  </span>
                                )}
                                {inst.instanceClass}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-slate-400 font-mono">{inst.az}</td>
                            <td className="py-2.5 px-3">
                              <span className="font-mono text-slate-300">
                                Tier-{inst.promotionTier}
                              </span>
                            </td>
                            <td className="py-2.5 px-3">
                              <span className={inst.cpuUtilizationPct > 80 ? 'text-rose-400 font-bold' : 'text-slate-300'}>
                                {inst.cpuUtilizationPct}%
                              </span>
                            </td>
                            <td className="py-2.5 px-3">
                              {inst.role === 'writer' ? (
                                <span className="text-slate-500">-</span>
                              ) : inst.replicaLagMs < 50 ? (
                                <span className="text-emerald-400 font-medium">{inst.replicaLagMs} ms</span>
                              ) : (
                                <span className="text-rose-400 font-bold">{inst.replicaLagMs} ms (High)</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-cyan-300 font-medium">
                              {inst.bufferPoolHitRatio}%
                            </td>
                            <td className="py-2.5 px-3 text-slate-400">
                              {inst.threadsConnected} conn / {inst.threadsRunning} run
                            </td>
                            <td className="py-2.5 px-3 text-right font-medium text-white">
                              ${inst.currentMonthlyCostUsd}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {cluster.recommendations.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-800 space-y-2">
                      <div className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>DBA Optimization Recommendations for this cluster:</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {cluster.recommendations.map((rec, i) => (
                          <div
                            key={i}
                            className="bg-slate-950/60 border border-slate-800 rounded-lg p-3 text-xs space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-slate-200">{rec.title}</span>
                              {rec.savingsUsd ? (
                                <span className="text-emerald-400 font-medium">-${rec.savingsUsd}/mo</span>
                              ) : null}
                            </div>
                            <p className="text-slate-400 leading-relaxed">{rec.description}</p>
                            <div className="text-cyan-400 text-[11px] font-medium flex items-center gap-1">
                              <span>Impact:</span> {rec.impact}
                            </div>
                            {rec.cliCommand && (
                              <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between bg-black/40 px-2.5 py-1.5 rounded font-mono text-[11px] text-slate-300">
                                <span className="truncate mr-2">{rec.cliCommand}</span>
                                <button
                                  onClick={() => copyToClipboard(rec.cliCommand!, `rec-${cluster.clusterIdentifier}-${i}`)}
                                  className="text-slate-400 hover:text-white transition-colors"
                                >
                                  {copiedKey === `rec-${cluster.clusterIdentifier}-${i}` ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── TAB 2: SQL QUERY TUNER & EXPLAIN ANALYZER ───────────────────────── */}
      {activeTab === 'query-tuner' && (
        <div className="space-y-6">
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>DBA Slow Query Presets (1-Click Optimization)</span>
              </span>
              <span className="text-xs text-slate-400">
                Click any anti-pattern to inspect EXPLAIN plan and generated index/rewrite
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
              {QUERY_PRESETS.map((preset) => {
                const isSelected = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => handleSelectPreset(preset)}
                    className={`text-left p-3 rounded-lg border text-xs transition-all ${
                      isSelected
                        ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-200 shadow-sm'
                        : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold mb-1">
                      <span className="text-white truncate">{preset.name}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                        {preset.category}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCode className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                  Target MySQL / Aurora SQL Query
                </span>
              </div>
              <button
                onClick={() => handleAnalyzeQuery()}
                disabled={analyzingQuery}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs transition-colors shadow-sm disabled:opacity-50"
              >
                {analyzingQuery ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Analyzing Query...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Analyze & Optimize Query</span>
                  </>
                )}
              </button>
            </div>

            <div className="relative">
              <textarea
                value={sqlQuery}
                onChange={(e) => setSqlQuery(e.target.value)}
                rows={6}
                className="w-full bg-slate-950/90 border border-slate-800 rounded-lg p-3 font-mono text-xs text-cyan-300 focus:outline-none focus:border-cyan-500 transition-colors leading-relaxed selection:bg-cyan-900 selection:text-white"
                placeholder="Paste any MySQL SELECT, UPDATE, DELETE query here..."
              />
            </div>
          </div>

          {queryAnalysis && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Estimated Latency
                  </div>
                  <div className="mt-2 flex items-baseline gap-3">
                    <span className="text-2xl font-bold text-rose-400 line-through">
                      {queryAnalysis.estimatedExecutionTimeBeforeMs} ms
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-500" />
                    <span className="text-2xl font-bold text-emerald-400">
                      {queryAnalysis.estimatedExecutionTimeAfterMs} ms
                    </span>
                  </div>
                  <div className="mt-2 text-xs text-emerald-400 font-semibold flex items-center gap-1">
                    <TrendingDown className="w-3.5 h-3.5" />
                    <span>
                      {(
                        ((queryAnalysis.estimatedExecutionTimeBeforeMs - queryAnalysis.estimatedExecutionTimeAfterMs) /
                          queryAnalysis.estimatedExecutionTimeBeforeMs) *
                        100
                      ).toFixed(1)}
                      % Latency Drop
                    </span>
                  </div>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Rows Examined on Disk / Buffer
                  </div>
                  <div className="mt-2 flex items-baseline gap-3">
                    <span className="text-xl font-bold text-rose-400">
                      {queryAnalysis.estimatedRowsScannedBefore.toLocaleString()} rows
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-500" />
                    <span className="text-xl font-bold text-emerald-400">
                      {queryAnalysis.estimatedRowsScannedAfter.toLocaleString()} rows
                    </span>
                  </div>
                  <div className="mt-2 text-xs text-slate-400">
                    Eliminates full table & disk scans
                  </div>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    DBA Anti-Patterns Found
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-amber-400">
                      {queryAnalysis.dbaFindings.filter((f) => f.severity === 'critical' || f.severity === 'warning').length}
                    </span>
                    <span className="text-xs text-slate-400">Bottlenecks Identified</span>
                  </div>
                  <div className="mt-2 text-xs text-cyan-400">
                    {queryAnalysis.recommendedIndexes.length} Composite Index recommended
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                    <Activity className="w-4 h-4 text-cyan-400" />
                    <span>Simulated MySQL 8.0 & Aurora 3 EXPLAIN Plan</span>
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">EXPLAIN FORMAT=TRADITIONAL</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-300 font-mono">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                        <th className="py-2.5 px-3">id</th>
                        <th className="py-2.5 px-3">select_type</th>
                        <th className="py-2.5 px-3">table</th>
                        <th className="py-2.5 px-3">type</th>
                        <th className="py-2.5 px-3">possible_keys</th>
                        <th className="py-2.5 px-3">key</th>
                        <th className="py-2.5 px-3">key_len</th>
                        <th className="py-2.5 px-3">rows</th>
                        <th className="py-2.5 px-3">filtered</th>
                        <th className="py-2.5 px-3">Extra</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {queryAnalysis.explainPlan.map((step, idx) => (
                        <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                          <td className="py-2.5 px-3 text-slate-400">{step.id}</td>
                          <td className="py-2.5 px-3 text-purple-300">{step.selectType}</td>
                          <td className="py-2.5 px-3 text-white font-bold">{step.table}</td>
                          <td className="py-2.5 px-3">
                            {step.type === 'ALL' ? (
                              <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold border border-rose-500/30">
                                ALL (Table Scan)
                              </span>
                            ) : step.type === 'index' ? (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
                                index (Full Index Scan)
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
                                {step.type}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-slate-400">
                            {step.possibleKeys.length > 0 ? step.possibleKeys.join(', ') : 'NULL'}
                          </td>
                          <td className="py-2.5 px-3 text-cyan-300">
                            {step.key || <span className="text-rose-400">NULL</span>}
                          </td>
                          <td className="py-2.5 px-3 text-slate-400">{step.keyLen || 'NULL'}</td>
                          <td className="py-2.5 px-3 text-slate-300 font-bold">{step.rows.toLocaleString()}</td>
                          <td className="py-2.5 px-3 text-slate-300">{step.filtered}%</td>
                          <td className="py-2.5 px-3">
                            <div className="flex flex-wrap gap-1">
                              {step.extra.map((ex, eIdx) => (
                                <span
                                  key={eIdx}
                                  className={`px-1.5 py-0.5 rounded text-[10px] ${
                                    ex.includes('filesort') || ex.includes('temporary')
                                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold'
                                      : 'bg-slate-800 text-slate-300'
                                  }`}
                                >
                                  {ex}
                                </span>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
                <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <Flame className="w-4 h-4 text-rose-400" />
                  <span>DBA Bottleneck & Anti-Pattern Diagnostics ({queryAnalysis.dbaFindings.length})</span>
                </span>

                <div className="space-y-3 pt-1">
                  {queryAnalysis.dbaFindings.map((finding, idx) => (
                    <div
                      key={idx}
                      className={`p-4 rounded-xl border text-xs space-y-1.5 ${
                        finding.severity === 'critical'
                          ? 'bg-rose-500/10 border-rose-500/30'
                          : finding.severity === 'warning'
                          ? 'bg-amber-500/10 border-amber-500/30'
                          : finding.severity === 'good'
                          ? 'bg-emerald-500/10 border-emerald-500/30'
                          : 'bg-cyan-500/10 border-cyan-500/30'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-semibold">
                        {finding.severity === 'critical' ? (
                          <AlertTriangle className="w-4 h-4 text-rose-400" />
                        ) : finding.severity === 'warning' ? (
                          <AlertTriangle className="w-4 h-4 text-amber-400" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        )}
                        <span className="text-white text-sm">{finding.title}</span>
                      </div>
                      <p className="text-slate-300 leading-relaxed"><strong className="text-slate-200">Issue:</strong> {finding.issue}</p>
                      <p className="text-slate-400 leading-relaxed"><strong className="text-slate-300">Engine Impact:</strong> {finding.impact}</p>
                      <p className="text-cyan-300 leading-relaxed"><strong className="text-cyan-200">DBA Recommendation:</strong> {finding.recommendation}</p>
                    </div>
                  ))}
                </div>
              </div>

              {queryAnalysis.recommendedIndexes.length > 0 && (
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-cyan-400" />
                      <span>Recommended MySQL Online Index DDL (Zero Table Lock)</span>
                    </span>
                    <span className="text-[11px] text-emerald-400 font-semibold">
                      {queryAnalysis.recommendedIndexes[0].estimatedSpeedup}
                    </span>
                  </div>

                  {queryAnalysis.recommendedIndexes.map((idxRec, i) => (
                    <div key={i} className="space-y-2">
                      <div className="text-xs text-slate-300">{idxRec.rationale}</div>
                      <div className="relative group bg-slate-950 border border-slate-800 rounded-lg p-3 font-mono text-xs text-emerald-300">
                        <button
                          onClick={() => copyToClipboard(idxRec.ddl, `ddl-${i}`)}
                          className="absolute top-2.5 right-2.5 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] flex items-center gap-1 transition-colors"
                        >
                          {copiedKey === `ddl-${i}` ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" /> Copy SQL
                            </>
                          )}
                        </button>
                        <pre className="overflow-x-auto whitespace-pre-wrap">{idxRec.ddl}</pre>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {queryAnalysis.rewrittenQuery && (
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                      <FileCode className="w-4 h-4 text-purple-400" />
                      <span>Rewritten Optimized SQL Query</span>
                    </span>
                    <span className="text-xs text-purple-300 font-medium">
                      High-Performance Rewrite
                    </span>
                  </div>

                  <p className="text-xs text-slate-400">{queryAnalysis.rewriteRationale}</p>

                  <div className="relative bg-slate-950 border border-slate-800 rounded-lg p-3 font-mono text-xs text-purple-300">
                    <button
                      onClick={() => copyToClipboard(queryAnalysis.rewrittenQuery!, 'rewritten-sql')}
                      className="absolute top-2.5 right-2.5 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] flex items-center gap-1 transition-colors"
                    >
                      {copiedKey === 'rewritten-sql' ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copy Rewritten SQL
                        </>
                      )}
                    </button>
                    <pre className="overflow-x-auto whitespace-pre-wrap">{queryAnalysis.rewrittenQuery}</pre>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ─── TAB: METRIC TRENDS, PAST VS PRESENT & INCIDENT DETECTIVE ─────────── */}
      {activeTab === 'trends' && (() => {
        const activeTrend = trendScenarios.find((s) => s.id === selectedTrendId) || trendScenarios[0];
        return (
          <div className="space-y-6">
            {/* Scenario Selector */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <LineChart className="w-4 h-4 text-emerald-400" />
                  <span>Production Incident Scenarios (Past vs Present Timeline)</span>
                </span>
                <span className="text-xs text-slate-400">
                  Select an incident to correlate metrics over time and trace root-cause
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                {trendScenarios.map((scen) => {
                  const isSelected = selectedTrendId === scen.id;
                  return (
                    <button
                      key={scen.id}
                      onClick={() => setSelectedTrendId(scen.id)}
                      className={`text-left p-3 rounded-lg border text-xs transition-all ${
                        isSelected
                          ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200 shadow-sm'
                          : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                      }`}
                    >
                      <div className="font-semibold text-white mb-1">{scen.title}</div>
                      <div className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700 font-mono inline-block mb-1.5">
                        {scen.signatureBadge}
                      </div>
                      <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                        {scen.symptomSummary}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Incident Summary Banner */}
            <div className="p-5 rounded-xl bg-gradient-to-r from-emerald-950/40 via-slate-900 to-slate-900 border border-emerald-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-white text-base">
                  <Flame className="w-5 h-5 text-amber-400" />
                  <span>{activeTrend.title}</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {activeTrend.category}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-1">
                <div className="space-y-1">
                  <span className="text-slate-400 font-semibold uppercase text-[10px] tracking-wider">Symptoms:</span>
                  <p className="text-slate-200 leading-relaxed">{activeTrend.symptomSummary}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-cyan-400 font-semibold uppercase text-[10px] tracking-wider">Identified Root Cause:</span>
                  <p className="text-cyan-200 leading-relaxed">{activeTrend.rootCause}</p>
                </div>
              </div>
            </div>

            {/* Metric Correlation Time-Series Grid */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden shadow-lg space-y-3 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <Clock className="w-4 h-4 text-cyan-400" />
                  <span>Metric Timeline: Past vs Present (1-Minute Granularity)</span>
                </span>
                <div className="flex items-center gap-4 text-[11px] text-slate-400">
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-cyan-400" /> CPU %</span>
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-400" /> Connections</span>
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-purple-400" /> Threads Running</span>
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400" /> Free Memory</span>
                </div>
              </div>

              <div className="overflow-x-auto pt-2">
                <table className="w-full text-left text-xs text-slate-300 font-mono">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                      <th className="py-2.5 px-3">Time</th>
                      <th className="py-2.5 px-3">CPU %</th>
                      <th className="py-2.5 px-3">Connections</th>
                      <th className="py-2.5 px-3">Threads Running</th>
                      <th className="py-2.5 px-3">Freeable RAM</th>
                      <th className="py-2.5 px-3">Hit Ratio</th>
                      <th className="py-2.5 px-3">Read IOPS</th>
                      <th className="py-2.5 px-3">AAS Load</th>
                      <th className="py-2.5 px-3">Event / Annotation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {activeTrend.metrics.map((m, idx) => (
                      <tr
                        key={idx}
                        className={`hover:bg-slate-800/30 transition-colors ${
                          m.isAnomaly ? 'bg-rose-950/20' : m.annotation ? 'bg-cyan-950/20' : ''
                        }`}
                      >
                        <td className="py-2.5 px-3 font-bold text-white flex items-center gap-1.5">
                          {m.isAnomaly && <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />}
                          {m.timestamp}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={m.cpuPct > 80 ? 'text-rose-400 font-bold' : m.cpuPct > 40 ? 'text-amber-400 font-semibold' : 'text-slate-300'}>
                            {m.cpuPct}%
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={m.connections > 1000 ? 'text-rose-400 font-bold' : m.connections > 500 ? 'text-amber-400 font-semibold' : 'text-slate-300'}>
                            {m.connections}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={m.threadsRunning > 20 ? 'text-rose-400 font-bold' : m.threadsRunning > 8 ? 'text-amber-400 font-semibold' : 'text-slate-400'}>
                            {m.threadsRunning}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={m.freeableMemoryGb < 2 ? 'text-rose-400 font-bold' : 'text-emerald-400'}>
                            {m.freeableMemoryGb} GB
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-cyan-300">
                          {m.bufferPoolHitRatio}%
                        </td>
                        <td className="py-2.5 px-3 text-slate-300">
                          {m.readIops.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={m.activeSessionsAas > 8 ? 'text-rose-400 font-bold' : 'text-slate-300'}>
                            {m.activeSessionsAas} AAS
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          {m.annotation ? (
                            <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 border border-cyan-500/30 text-[10px] font-semibold">
                              {m.annotation}
                            </span>
                          ) : m.isAnomaly ? (
                            <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-bold">
                              ANOMALY
                            </span>
                          ) : (
                            <span className="text-slate-600">-</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 4-Step Incident Triage Workflow */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Platform Incident Resolution Workflow (60-Second Fix)</span>
                </span>
                <span className="text-xs text-slate-400">
                  Follow these 4 steps in our platform to diagnose and eliminate the incident
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeTrend.triageWorkflow.map((step) => (
                  <div
                    key={step.step}
                    className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 flex items-center justify-center text-[10px]">
                          {step.step}
                        </span>
                        {step.title}
                      </span>
                      <button
                        onClick={() => setActiveTab(step.tabTarget as any)}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-cyan-600 text-[10px] text-cyan-300 hover:text-white font-medium flex items-center gap-1 transition-colors"
                      >
                        <span>Open {step.platformTool}</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>

                    <p className="text-slate-300 leading-relaxed">
                      {step.finding}
                    </p>

                    <div className="text-[11px] text-slate-500 flex items-center gap-1">
                      <span className="text-slate-400 font-semibold">Tool used:</span> {step.platformTool}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Emergency Remediation Scripts */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-4">
              <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                <Terminal className="w-4 h-4 text-cyan-400" />
                <span>Ready-To-Run Remediation Commands</span>
              </span>

              <div className="space-y-4">
                {activeTrend.resolutionCommands.map((cmd, cIdx) => (
                  <div key={cIdx} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-200">{cmd.title}</span>
                      <span className="text-[11px] text-emerald-400">{cmd.impact}</span>
                    </div>

                    <div className="relative bg-slate-950 border border-slate-800 rounded-lg p-3 font-mono text-xs text-cyan-300">
                      <button
                        onClick={() => copyToClipboard(cmd.code, `trend-cmd-${cIdx}`)}
                        className="absolute top-2.5 right-2.5 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] flex items-center gap-1 transition-colors"
                      >
                        {copiedKey === `trend-cmd-${cIdx}` ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> Copy
                          </>
                        )}
                      </button>
                      <pre className="overflow-x-auto whitespace-pre-wrap">{cmd.code}</pre>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ─── TAB: STORAGE BLOAT & REDUNDANT INDEXES ─────────────────────────── */}
      {activeTab === 'storage-bloat' && (
        <div className="space-y-6">
          {/* Subtab Selector */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/60 border border-slate-800 p-4 rounded-xl">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-medium">DBA Storage Sentinel:</span>
              <div className="flex bg-slate-800/80 p-0.5 rounded-lg border border-slate-700/60 text-xs">
                <button
                  onClick={() => setBloatSubTab('fragmentation')}
                  className={`px-3 py-1.5 rounded-md transition-colors ${
                    bloatSubTab === 'fragmentation' ? 'bg-amber-600 text-white font-medium shadow-sm' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Table Fragmentation ({fragmentationList.length})
                </button>
                <button
                  onClick={() => setBloatSubTab('redundant-indexes')}
                  className={`px-3 py-1.5 rounded-md transition-colors ${
                    bloatSubTab === 'redundant-indexes' ? 'bg-amber-600 text-white font-medium shadow-sm' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Redundant Indexes ({redundantIndexList.length})
                </button>
                <button
                  onClick={() => setBloatSubTab('undo-hll')}
                  className={`px-3 py-1.5 rounded-md transition-colors ${
                    bloatSubTab === 'undo-hll' ? 'bg-amber-600 text-white font-medium shadow-sm' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Undo Log & HLL Sentinel ({undoHllList.length})
                </button>
              </div>
            </div>

            <div className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5">
              <TrendingDown className="w-4 h-4" />
              <span>
                {fragmentationList.reduce((acc, t) => acc + t.reclaimableGb, 0)} GB Storage Reclaimable Across Fleet
              </span>
            </div>
          </div>

          {/* SUBTAB 1: TABLE FRAGMENTATION */}
          {bloatSubTab === 'fragmentation' && (
            <div className="space-y-6">
              {/* Hero KPI Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Total Tables Examined
                  </div>
                  <div className="mt-2 text-2xl font-bold text-white">
                    {fragmentationList.length} Tables
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    {fragmentationList.reduce((acc, t) => acc + t.totalSizeGb, 0)} GB Total Volume
                  </div>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Empty Hole Space (`DATA_FREE`)
                  </div>
                  <div className="mt-2 text-2xl font-bold text-amber-400">
                    {fragmentationList.reduce((acc, t) => acc + t.dataFreeGb, 0)} GB
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    Unallocated space inside `.ibd` files
                  </div>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Reclaimable Disk Space
                  </div>
                  <div className="mt-2 text-2xl font-bold text-emerald-400">
                    {fragmentationList.reduce((acc, t) => acc + t.reclaimableGb, 0)} GB
                  </div>
                  <div className="mt-1 text-xs text-emerald-400">
                    Via Online `ALGORITHM=INPLACE` defrag
                  </div>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Monthly Storage Cost Waste
                  </div>
                  <div className="mt-2 text-2xl font-bold text-white">
                    ${fragmentationList.reduce((acc, t) => acc + t.monthlyCostWastedUsd, 0).toFixed(2)}/mo
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    Direct EBS & Aurora storage savings
                  </div>
                </div>
              </div>

              {/* Fragmentation Table */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden shadow-lg space-y-3">
                <div className="p-4 border-b border-slate-800 text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                  <span>InnoDB Tablespace Fragmentation Audit</span>
                  <span className="text-[11px] text-cyan-400 lowercase">
                    data_free / total_size &gt; 30% indicates severe bloat
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 font-semibold font-mono">
                        <th className="py-2.5 px-3">Table Name</th>
                        <th className="py-2.5 px-3">Total Size</th>
                        <th className="py-2.5 px-3">Real Data</th>
                        <th className="py-2.5 px-3">Index Size</th>
                        <th className="py-2.5 px-3">Empty Holes (Data Free)</th>
                        <th className="py-2.5 px-3">Fragmentation</th>
                        <th className="py-2.5 px-3">Reclaimable</th>
                        <th className="py-2.5 px-3 text-right">Online Defrag SQL</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-mono">
                      {fragmentationList.map((t, idx) => (
                        <tr
                          key={t.tableName}
                          className={`hover:bg-slate-800/30 transition-colors ${
                            t.fragmentationPct > 50 ? 'bg-amber-950/15' : ''
                          }`}
                        >
                          <td className="py-3 px-3 font-bold text-white">
                            <span className="flex items-center gap-1.5">
                              {t.fragmentationPct > 50 && (
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              )}
                              {t.tableName}
                            </span>
                          </td>
                          <td className="py-3 px-3">{t.totalSizeGb} GB</td>
                          <td className="py-3 px-3 text-slate-400">{t.dataLengthGb} GB</td>
                          <td className="py-3 px-3 text-slate-400">{t.indexLengthGb} GB</td>
                          <td className="py-3 px-3 text-amber-400 font-bold">{t.dataFreeGb} GB</td>
                          <td className="py-3 px-3">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                t.fragmentationPct > 50
                                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                  : t.fragmentationPct > 20
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              }`}
                            >
                              {t.fragmentationPct}%
                            </span>
                          </td>
                          <td className="py-3 px-3 text-emerald-400 font-bold">
                            {t.reclaimableGb > 0 ? `~${t.reclaimableGb} GB` : '-'}
                          </td>
                          <td className="py-3 px-3 text-right">
                            {t.reclaimableGb > 0 ? (
                              <button
                                onClick={() => copyToClipboard(t.defragCommand, `defrag-${idx}`)}
                                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-cyan-600 text-[10px] text-cyan-300 hover:text-white font-medium transition-colors"
                              >
                                {copiedKey === `defrag-${idx}` ? 'Copied SQL' : 'Copy Online Defrag'}
                              </button>
                            ) : (
                              <span className="text-slate-500 text-[11px]">Optimal</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SUBTAB 2: REDUNDANT & DUPLICATE INDEXES */}
          {bloatSubTab === 'redundant-indexes' && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-300 leading-relaxed">
                <strong className="text-amber-400">Why Redundant Indexes Hurt Production:</strong> MySQL B-Trees use leftmost-prefix matching. If an index on <code>(customer_id, status, created_at)</code> exists, a separate single-column index on <code>(customer_id)</code> is 100% redundant. Dropping redundant indexes speeds up <code>INSERT</code> and <code>UPDATE</code> throughput by 10-18% and reclaims Buffer Pool memory.
              </div>

              <div className="space-y-4">
                {redundantIndexList.map((idx, i) => (
                  <div
                    key={i}
                    className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-4 hover:border-slate-700 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-base font-bold text-white">
                          Table: <span className="text-cyan-300">{idx.tableName}</span>
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold">
                          +{idx.writePenaltyPct}% Write Penalty
                        </span>
                        <span className="text-xs text-slate-400 font-mono">
                          Index Size: <strong className="text-slate-200">{idx.redundantIndexSizeMb} MB</strong>
                        </span>
                      </div>
                      <span className="text-xs text-emerald-400 font-semibold">
                        Reclaims {idx.redundantIndexSizeMb} MB from Buffer Pool
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                      <div className="p-3 rounded-lg bg-rose-950/20 border border-rose-500/30 space-y-1">
                        <span className="text-rose-400 font-semibold block text-[10px] uppercase">
                          Redundant Index to Drop:
                        </span>
                        <div className="text-white font-bold">{idx.redundantIndexName}</div>
                        <div className="text-slate-400 text-[11px]">
                          Columns: ({idx.redundantColumns.join(', ')})
                        </div>
                      </div>

                      <div className="p-3 rounded-lg bg-emerald-950/20 border border-emerald-500/30 space-y-1">
                        <span className="text-emerald-400 font-semibold block text-[10px] uppercase">
                          Dominant Covering Index (Kept):
                        </span>
                        <div className="text-white font-bold">{idx.dominantIndexName}</div>
                        <div className="text-slate-400 text-[11px]">
                          Columns: ({idx.dominantColumns.join(', ')})
                        </div>
                      </div>
                    </div>

                    <div className="text-xs text-slate-300">
                      <strong className="text-white">DBA Diagnosis:</strong> {idx.reason}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                      <div className="space-y-1.5">
                        <span className="text-[11px] font-semibold text-slate-400">
                          Step 1: Test by marking INVISIBLE (MySQL 8.0 Safety Step):
                        </span>
                        <div className="relative bg-slate-950 border border-slate-800 rounded-lg p-2.5 font-mono text-xs text-cyan-300">
                          <button
                            onClick={() => copyToClipboard(idx.testInvisibleCommand, `inv-${i}`)}
                            className="absolute top-2 right-2 text-slate-400 hover:text-white"
                          >
                            {copiedKey === `inv-${i}` ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                          <span className="truncate block mr-6">{idx.testInvisibleCommand}</span>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-[11px] font-semibold text-slate-400">
                          Step 2: Safe Online Drop (ALGORITHM=INPLACE):
                        </span>
                        <div className="relative bg-slate-950 border border-slate-800 rounded-lg p-2.5 font-mono text-xs text-emerald-300">
                          <button
                            onClick={() => copyToClipboard(idx.dropCommand, `drop-${i}`)}
                            className="absolute top-2 right-2 text-slate-400 hover:text-white"
                          >
                            {copiedKey === `drop-${i}` ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                          <span className="truncate block mr-6">{idx.dropCommand}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SUBTAB 3: UNDO LOG & HLL SENTINEL */}
          {bloatSubTab === 'undo-hll' && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-300 leading-relaxed space-y-2">
                <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  <span>The MySQL Silent Killer: History List Length (HLL) & Long Open Transactions</span>
                </div>
                <p>
                  When a transaction is left open without <code>COMMIT</code> or <code>ROLLBACK</code>, MySQL InnoDB cannot purge older MVCC row versions. <strong>History List Length (HLL)</strong> grows indefinitely, undo tablespaces expand, and all active queries across the database slow down significantly having to scan long undo version chains.
                </p>
              </div>

              <div className="space-y-4">
                {undoHllList.map((clusterHll) => (
                  <div
                    key={clusterHll.clusterIdentifier}
                    className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                      <div>
                        <div className="font-mono text-base font-bold text-white flex items-center gap-2">
                          <span>{clusterHll.clusterIdentifier}</span>
                          {clusterHll.hllStatus === 'CRITICAL' ? (
                            <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold animate-pulse">
                              CRITICAL HLL PURGE STALL
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold">
                              HEALTHY PURGE
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 mt-1">
                          Undo Tablespace Size: <strong className="text-slate-200">{clusterHll.undoTablespaceSizeGb} GB</strong> &bull; Truncate Enabled: <code className="text-cyan-300">{clusterHll.isTruncateEnabled ? 'ON' : 'OFF'}</code>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-xs text-slate-400 font-semibold uppercase">History List Length</div>
                        <div className={`text-2xl font-bold font-mono ${clusterHll.hllStatus === 'CRITICAL' ? 'text-rose-400' : 'text-emerald-400'}`}>
                          {clusterHll.currentHll.toLocaleString()}
                        </div>
                      </div>
                    </div>

                    <div className="text-xs text-slate-300 leading-relaxed">
                      <strong className="text-white">Impact Analysis:</strong> {clusterHll.impactDescription}
                    </div>

                    {clusterHll.hllStatus === 'CRITICAL' && (
                      <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-500/30 space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-rose-300 flex items-center gap-1.5">
                            <Skull className="w-4 h-4 text-rose-400" />
                            <span>Oldest Blocking Active Transaction (Open for {clusterHll.oldestActiveTransactionSeconds}s)</span>
                          </span>
                          <span className="font-mono text-slate-400">Thread ID: #{clusterHll.oldestTrxThreadId}</span>
                        </div>

                        <div className="font-mono text-xs text-slate-300 bg-black/50 p-2.5 rounded border border-slate-800">
                          {clusterHll.oldestTrxQuery}
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-xs text-slate-400">Emergency Relief Action:</span>
                          <button
                            onClick={() => copyToClipboard(clusterHll.remediationQuery, 'kill-hll')}
                            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-mono text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
                          >
                            {copiedKey === 'kill-hll' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>Copy `{clusterHll.remediationQuery}`</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── TAB 3: SCHEMA & DDL SAFETY INSPECTOR ────────────────────────────── */}
      {activeTab === 'ddl-safety' && (
        <div className="space-y-6">
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <Split className="w-4 h-4 text-blue-400" />
                <span>Common Schema Change Scenarios (1-Click Test)</span>
              </span>
              <span className="text-xs text-slate-400">
                Evaluate ALGORITHM=INSTANT, INPLACE vs dangerous ALGORITHM=COPY
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
              {DDL_PRESETS.map((preset) => {
                const isSelected = selectedDdlPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => handleSelectDdlPreset(preset)}
                    className={`text-left p-3 rounded-lg border text-xs transition-all ${
                      isSelected
                        ? 'bg-blue-500/10 border-blue-500/40 text-blue-200 shadow-sm'
                        : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-semibold text-white mb-1 truncate">{preset.name}</div>
                    <div className="text-[11px] text-slate-400 line-clamp-2">{preset.description}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                  Proposed ALTER TABLE Statement
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs text-slate-300">
                  <span>Table Data Size:</span>
                  <input
                    type="number"
                    value={ddlSizeGb}
                    onChange={(e) => setDdlSizeGb(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-16 px-2 py-1 rounded bg-slate-950 border border-slate-800 font-mono text-cyan-300 text-center"
                  />
                  <span>GB</span>
                </div>

                <button
                  onClick={handleEvaluateDdl}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition-colors shadow-sm"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Inspect DDL Safety</span>
                </button>
              </div>
            </div>

            <textarea
              value={ddlSql}
              onChange={(e) => setDdlSql(e.target.value)}
              rows={3}
              className="w-full bg-slate-950/90 border border-slate-800 rounded-lg p-3 font-mono text-xs text-blue-300 focus:outline-none focus:border-blue-500 transition-colors leading-relaxed"
              placeholder="ALTER TABLE orders ADD COLUMN ...;"
            />
          </div>

          {ddlAssessment && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    MySQL Algorithm
                  </div>
                  <div className="mt-2 text-xl font-bold">
                    {ddlAssessment.algorithm === 'INSTANT' ? (
                      <span className="text-emerald-400 font-mono">ALGORITHM=INSTANT</span>
                    ) : ddlAssessment.algorithm === 'INPLACE' ? (
                      <span className="text-cyan-400 font-mono">ALGORITHM=INPLACE</span>
                    ) : (
                      <span className="text-rose-400 font-mono">ALGORITHM=COPY (Dangerous)</span>
                    )}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    Lock Level: <strong className="text-slate-200">LOCK={ddlAssessment.lock}</strong>
                  </div>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Temp Disk Space Required
                  </div>
                  <div className="mt-2 text-xl font-bold text-white">
                    {ddlAssessment.tempDiskSpaceNeededGb > 0 ? (
                      <span className={ddlAssessment.tempDiskSpaceNeededGb > 80 ? 'text-amber-400' : 'text-slate-200'}>
                        ~{ddlAssessment.tempDiskSpaceNeededGb} GB
                      </span>
                    ) : (
                      <span className="text-emerald-400">0 GB (Metadata Only)</span>
                    )}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    Based on {ddlSizeGb} GB table size
                  </div>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Estimated Run Duration
                  </div>
                  <div className="mt-2 text-xl font-bold text-white">
                    {ddlAssessment.estimatedDuration}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    Replica Lag: <span className="text-cyan-400">{ddlAssessment.replicaLagRisk}</span>
                  </div>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Production Safety Grade
                  </div>
                  <div className="mt-2 text-xl font-bold">
                    {ddlAssessment.isSafeForProduction ? (
                      <span className="text-emerald-400 flex items-center gap-1.5">
                        <CheckCircle2 className="w-5 h-5" /> Online Safe
                      </span>
                    ) : (
                      <span className="text-rose-400 flex items-center gap-1.5">
                        <AlertTriangle className="w-5 h-5" /> High Risk (Locks)
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    {ddlAssessment.recommendedApproach === 'ONLINE_TOOL_GHOST'
                      ? 'Requires gh-ost or pt-osc'
                      : 'Native execution approved'}
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-emerald-400" />
                    <span>Recommended Safe Execution Command</span>
                  </span>
                  <span className="text-xs text-cyan-400 font-medium">
                    {ddlAssessment.recommendedApproach}
                  </span>
                </div>

                <div className="relative bg-slate-950 border border-slate-800 rounded-lg p-3 font-mono text-xs text-emerald-300">
                  <button
                    onClick={() => copyToClipboard(ddlAssessment.generatedCommand, 'safe-ddl-cmd')}
                    className="absolute top-2.5 right-2.5 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] flex items-center gap-1 transition-colors"
                  >
                    {copiedKey === 'safe-ddl-cmd' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> Copy Command
                      </>
                    )}
                  </button>
                  <pre className="overflow-x-auto whitespace-pre-wrap">{ddlAssessment.generatedCommand}</pre>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="text-xs text-slate-300">
                    <strong className="text-white">DBA Rationale:</strong> {ddlAssessment.rationale}
                  </div>
                  <ul className="text-xs text-amber-300 space-y-1">
                    {ddlAssessment.warnings.map((w, wIdx) => (
                      <li key={wIdx} className="flex items-start gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── TAB 4: INNODB DEADLOCK ANALYZER ─────────────────────────────────── */}
      {activeTab === 'deadlocks' && (
        <div className="space-y-6">
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <Skull className="w-4 h-4 text-rose-400" />
                <span>Classic MySQL Deadlock Scenarios (1-Click Diagnostics)</span>
              </span>
              <span className="text-xs text-slate-400">
                Paste SHOW ENGINE INNODB STATUS output or choose a preloaded case
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {DEADLOCK_PRESETS.map((preset) => {
                const isSelected = selectedDeadlockPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => handleSelectDeadlockPreset(preset)}
                    className={`text-left p-3 rounded-lg border text-xs transition-all ${
                      isSelected
                        ? 'bg-rose-500/10 border-rose-500/40 text-rose-200 shadow-sm'
                        : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-semibold text-white mb-1">{preset.name}</div>
                    <div className="text-[11px] text-slate-400 line-clamp-2">{preset.description}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                Raw `LATEST DETECTED DEADLOCK` Section Text
              </span>
              <button
                onClick={handleEvaluateDeadlock}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition-colors shadow-sm"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Analyze Deadlock Cycle</span>
              </button>
            </div>

            <textarea
              value={deadlockText}
              onChange={(e) => setDeadlockText(e.target.value)}
              rows={8}
              className="w-full bg-slate-950/90 border border-slate-800 rounded-lg p-3 font-mono text-[11px] text-rose-300 focus:outline-none focus:border-rose-500 transition-colors leading-relaxed"
              placeholder="Paste LATEST DETECTED DEADLOCK text here..."
            />
          </div>

          {deadlockAnalysis && (
            <div className="space-y-6">
              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-4">
                <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <Split className="w-4 h-4 text-purple-400" />
                  <span>Deadlock Cycle Breakdown (Transaction 1 vs Transaction 2)</span>
                </span>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white text-sm">Transaction 1</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                        Thread ID: {deadlockAnalysis.tx1.threadId}
                      </span>
                    </div>

                    <div className="font-mono text-xs text-rose-300 bg-black/40 p-2.5 rounded border border-slate-800">
                      {deadlockAnalysis.tx1.sqlQuery}
                    </div>

                    <div className="text-xs space-y-1.5">
                      <div className="text-emerald-400">
                        <strong>Holds Lock:</strong> {deadlockAnalysis.tx1.locksHeldSummary}
                      </div>
                      <div className="text-rose-400">
                        <strong>Waiting For Lock:</strong> {deadlockAnalysis.tx1.waitingLockSummary}
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white text-sm">Transaction 2</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                        Thread ID: {deadlockAnalysis.tx2.threadId}
                      </span>
                    </div>

                    <div className="font-mono text-xs text-purple-300 bg-black/40 p-2.5 rounded border border-slate-800">
                      {deadlockAnalysis.tx2.sqlQuery}
                    </div>

                    <div className="text-xs space-y-1.5">
                      <div className="text-emerald-400">
                        <strong>Holds Lock:</strong> {deadlockAnalysis.tx2.locksHeldSummary}
                      </div>
                      <div className="text-rose-400">
                        <strong>Waiting For Lock:</strong> {deadlockAnalysis.tx2.waitingLockSummary}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                  <div className="text-cyan-300 font-medium">
                    <strong className="text-white">Deadlock Cycle:</strong> {deadlockAnalysis.deadlockCycleDescription}
                  </div>
                  <div className="text-slate-300">
                    <strong className="text-white">Root Cause:</strong> {deadlockAnalysis.rootCause}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-2 text-xs">
                  <div className="font-semibold text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Application Code Fix</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">{deadlockAnalysis.applicationRemediation}</p>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-2 text-xs">
                  <div className="font-semibold text-cyan-400 flex items-center gap-1.5">
                    <Database className="w-4 h-4" />
                    <span>Schema & Index Fix</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">{deadlockAnalysis.databaseSchemaRemediation}</p>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-2 text-xs">
                  <div className="font-semibold text-purple-400 flex items-center gap-1.5">
                    <Sliders className="w-4 h-4" />
                    <span>Isolation Level / Parameter Fix</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">{deadlockAnalysis.isolationLevelAdvice}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── TAB 5: EMERGENCY PROCESSLIST & BLOCKER TRIAGE ──────────────────── */}
      {activeTab === 'emergency-triage' && (
        <div className="space-y-6">
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <span>Emergency Connection Storm & Blocker Presets</span>
              </span>
              <span className="text-xs text-slate-400">
                Pinpoint the single query holding metadata or row locks
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {PROCESSLIST_PRESETS.map((preset) => {
                const isSelected = selectedProcesslistPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => handleSelectProcesslistPreset(preset)}
                    className={`text-left p-3 rounded-lg border text-xs transition-all ${
                      isSelected
                        ? 'bg-amber-500/10 border-amber-500/40 text-amber-200 shadow-sm'
                        : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-semibold text-white mb-1">{preset.name}</div>
                    <div className="text-[11px] text-slate-400 line-clamp-2">{preset.description}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {processlistTriage && (
            <div className="space-y-6">
              <div className="p-5 rounded-xl bg-gradient-to-r from-rose-950/50 via-slate-900 to-slate-900 border border-rose-500/40 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
                    <Skull className="w-5 h-5 text-rose-400" />
                    <span>Root Blocker Detected & Triage Summary</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    Emergency Action Required
                  </span>
                </div>

                <p className="text-xs text-slate-200 leading-relaxed font-medium">
                  {processlistTriage.triageSummary}
                </p>

                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-cyan-300">
                    {processlistTriage.recommendedAction}
                  </div>

                  <div className="flex items-center gap-2">
                    {processlistTriage.emergencyKillCommands.map((cmd, kIdx) => (
                      <button
                        key={kIdx}
                        onClick={() => copyToClipboard(cmd, `kill-${kIdx}`)}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-mono text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
                      >
                        {copiedKey === `kill-${kIdx}` ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> Copied Kill Stored Procedure
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> Copy `CALL mysql.rds_kill_query()`
                          </>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
                <div className="p-4 border-b border-slate-800 text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                  <span>Simulated `SHOW FULL PROCESSLIST` Threads ({processlistEntries.length})</span>
                  <span className="text-[11px] text-slate-400">
                    Red indicates Root Blocker holding metadata lock
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-300 font-mono">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                        <th className="py-2.5 px-3">Id</th>
                        <th className="py-2.5 px-3">User</th>
                        <th className="py-2.5 px-3">Host</th>
                        <th className="py-2.5 px-3">Db</th>
                        <th className="py-2.5 px-3">Command</th>
                        <th className="py-2.5 px-3">Time</th>
                        <th className="py-2.5 px-3">State</th>
                        <th className="py-2.5 px-3">Info (Query)</th>
                        <th className="py-2.5 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {processlistEntries.map((row) => (
                        <tr
                          key={row.id}
                          className={`hover:bg-slate-800/30 transition-colors ${
                            row.isRootBlocker ? 'bg-rose-950/20' : ''
                          }`}
                        >
                          <td className="py-2.5 px-3 font-bold text-white">
                            <span className="flex items-center gap-1.5">
                              {row.isRootBlocker && (
                                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                              )}
                              #{row.id}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-300">{row.user}</td>
                          <td className="py-2.5 px-3 text-slate-400 text-[11px]">{row.host}</td>
                          <td className="py-2.5 px-3 text-cyan-400">{row.db}</td>
                          <td className="py-2.5 px-3 text-slate-300">{row.command}</td>
                          <td className="py-2.5 px-3">
                            <span className={row.timeSec > 60 ? 'text-rose-400 font-bold' : 'text-slate-300'}>
                              {row.timeSec}s
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            {row.isBlockedByMetadataLock ? (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-semibold border border-amber-500/30">
                                {row.state}
                              </span>
                            ) : row.isRootBlocker ? (
                              <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold border border-rose-500/30">
                                ROOT BLOCKER
                              </span>
                            ) : (
                              <span className="text-slate-400">{row.state || '-'}</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 max-w-sm truncate text-slate-300" title={row.info}>
                            {row.info}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              onClick={() => copyToClipboard(`CALL mysql.rds_kill_query(${row.id});`, `kill-row-${row.id}`)}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-rose-600 text-[10px] text-slate-300 hover:text-white transition-colors"
                            >
                              {copiedKey === `kill-row-${row.id}` ? 'Copied' : `Kill #${row.id}`}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── TAB 6: AURORA VS RDS ARCHITECTURE DEEP DIVE ────────────────────── */}
      {activeTab === 'architecture' && (
        <div className="space-y-6">
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Layers className="w-5 h-5 text-cyan-400" />
                  <span>Aurora Distributed Storage vs RDS MySQL EBS Engine</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Why Amazon Aurora outperforms standard MySQL by up to 5x on the exact same AWS hardware.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                Log is the Database
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
              <div className="bg-slate-950/80 border border-cyan-500/30 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-cyan-300">Amazon Aurora MySQL</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 border border-cyan-500/30 font-mono">
                    Quorum: 4 of 6 Write / 3 of 6 Read
                  </span>
                </div>
                <ul className="text-xs text-slate-300 space-y-2.5">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <span><strong>Redo Log Offloading:</strong> Only redo log stream is sent over network. No dirty 16KB data pages are written across the network.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <span><strong>No Doublewrite Buffer:</strong> Eliminates InnoDB doublewrite buffer completely because storage volume is inherently crash-resilient across 3 AZs.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <span><strong>Shared Storage Replicas:</strong> Up to 15 read replicas mount the same storage volume. Replica lag is typically under 10ms with zero binlog replay CPU penalty.</span>
                  </li>
                </ul>
              </div>

              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-blue-300">Amazon RDS MySQL (Standard)</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700 font-mono">
                    EBS gp3 / io2 Block Storage
                  </span>
                </div>
                <ul className="text-xs text-slate-300 space-y-2.5">
                  <li className="flex items-start gap-2">
                    <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                    <span><strong>Dirty Page Checkpointing:</strong> Flushes 16KB dirty buffer pool pages to EBS, creating write spikes and I/O bottlenecks under heavy write concurrency.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                    <span><strong>Doublewrite Buffer Required:</strong> Prevents page tearing during OS crashes by writing pages twice.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span><strong>Binlog Replication Lag:</strong> Read replicas use single or multithreaded SQL applier reading binlogs, creating lag spikes.</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {architectureTopics.map((topic, i) => (
              <div key={i} className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-sm">{topic.topic}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 font-semibold">
                    {topic.badge}
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="bg-slate-950/60 p-2.5 rounded border border-slate-800">
                    <span className="text-cyan-400 font-semibold block mb-0.5">Aurora Architecture:</span>
                    <p className="text-slate-300 leading-relaxed">{topic.auroraBehavior}</p>
                  </div>

                  <div className="bg-slate-950/60 p-2.5 rounded border border-slate-800">
                    <span className="text-blue-400 font-semibold block mb-0.5">RDS MySQL Architecture:</span>
                    <p className="text-slate-400 leading-relaxed">{topic.rdsMysqlBehavior}</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800 text-xs text-emerald-400 font-medium">
                  <strong>DBA Recommendation:</strong> {topic.dbaRecommendation}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── TAB 7: PARAMETER GROUP & ENGINE TUNER ─────────────────────────── */}
      {activeTab === 'parameters' && (
        <div className="space-y-6">
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyan-400" />
                <span>Interactive DBA Parameter Calculator</span>
              </span>
              <span className="text-xs text-slate-400">
                Calculates production-grade parameter values for MySQL 8.0 & Aurora 3
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              <div className="space-y-1.5">
                <label className="text-xs text-slate-400 font-medium">Instance Memory (RAM):</label>
                <div className="flex items-center gap-2">
                  {[8, 16, 32, 64, 128].map((ram) => (
                    <button
                      key={ram}
                      onClick={() => handleRamChange(ram, calcIsAurora)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        calcRamGb === ram
                          ? 'bg-cyan-600 text-white shadow-sm'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {ram} GB
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-slate-400 font-medium">Target Engine:</label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleRamChange(calcRamGb, true)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      calcIsAurora
                        ? 'bg-cyan-600 text-white shadow-sm'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    Aurora MySQL 3
                  </button>
                  <button
                    onClick={() => handleRamChange(calcRamGb, false)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      !calcIsAurora
                        ? 'bg-cyan-600 text-white shadow-sm'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    RDS MySQL 8.0
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-slate-400 font-medium">Calculated Buffer Pool Size:</label>
                <div className="text-base font-bold text-emerald-400 pt-1">
                  ~{(calcRamGb * 0.72).toFixed(1)} GB (72% of {calcRamGb} GB RAM)
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
            <div className="p-4 border-b border-slate-800 text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center justify-between">
              <span>Engine Parameters Tuning Matrix</span>
              <span className="text-[11px] text-cyan-400 lowercase">
                dynamic = zero downtime modification
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                    <th className="py-3 px-4">Parameter Name</th>
                    <th className="py-3 px-4">AWS Default</th>
                    <th className="py-3 px-4">DBA Recommended</th>
                    <th className="py-3 px-4">Dynamic / Reboot</th>
                    <th className="py-3 px-4">Rationale & Impact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {parameterList.map((param) => (
                    <tr key={param.parameterName} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-white">
                        {param.parameterName}
                      </td>
                      <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                        {param.currentDefault}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                        {param.recommendedValue}
                      </td>
                      <td className="py-3 px-4">
                        {param.dynamic ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold border border-emerald-500/30">
                            Dynamic (Instant)
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-semibold border border-amber-500/30">
                            Static (Reboot Required)
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 max-w-md">
                        <p className="text-slate-300 leading-relaxed">{param.rationale}</p>
                        <p className="text-cyan-400 text-[11px] mt-0.5 font-medium">{param.impact}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 8: PERFORMANCE INSIGHTS & WAIT EVENTS ──────────────────────── */}
      {activeTab === 'wait-events' && (
        <div className="space-y-6">
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-cyan-400" />
                  <span>Performance Insights Average Active Sessions (AAS) Wait Events</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Breakdown of top bottlenecks when threads are waiting in MySQL / Aurora InnoDB engines.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-300 border border-purple-500/20">
                AAS Load Threshold: 8 vCPUs Max
              </span>
            </div>

            <div className="space-y-2 pt-2">
              <div className="text-xs text-slate-400 flex items-center justify-between">
                <span>Active Database Wait Load Distribution:</span>
                <span className="text-cyan-400 font-mono">100% Total Engine Wait Profile</span>
              </div>
              <div className="h-5 w-full bg-slate-950 rounded-lg overflow-hidden flex">
                <div style={{ width: '42%' }} className="bg-blue-500 hover:opacity-90 transition-opacity" title="wait/io/table/sql/handler (42%)" />
                <div style={{ width: '21%' }} className="bg-emerald-500 hover:opacity-90 transition-opacity" title="wait/synch/mutex/innodb/buf_pool_mutex (21%)" />
                <div style={{ width: '16%' }} className="bg-rose-500 hover:opacity-90 transition-opacity" title="wait/lock/table/sql/handler (16%)" />
                <div style={{ width: '14%' }} className="bg-amber-500 hover:opacity-90 transition-opacity" title="CPU (14%)" />
                <div style={{ width: '7%' }} className="bg-purple-500 hover:opacity-90 transition-opacity" title="wait/io/aurora_redo_log_flush (7%)" />
              </div>
              <div className="flex flex-wrap gap-4 text-[11px] text-slate-400 pt-1">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-blue-500 inline-block" /> Disk I/O (42%)</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-emerald-500 inline-block" /> Buffer Pool Mutex (21%)</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-rose-500 inline-block" /> Lock Contention (16%)</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-amber-500 inline-block" /> CPU Execution (14%)</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-purple-500 inline-block" /> Aurora Quorum Redo Flush (7%)</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {waitEvents.map((evt) => (
              <div key={evt.eventName} className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-mono text-sm font-bold text-cyan-300 truncate mr-2">
                    {evt.eventName}
                  </div>
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-cyan-500/20 text-cyan-200 border border-cyan-500/30 shrink-0">
                    {evt.activeSessionsPercentage}% Load
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {evt.description}
                </p>

                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Common Root Causes:</span>
                  <ul className="text-xs text-slate-400 space-y-1">
                    {evt.commonCauses.map((cause, cIdx) => (
                      <li key={cIdx} className="flex items-start gap-1.5">
                        <span className="text-slate-500">&bull;</span>
                        <span>{cause}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2 border-t border-slate-800 text-xs text-emerald-400 font-medium">
                  <strong>DBA Fix:</strong> {evt.dbaFixAction}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── TAB 9: DBA RUNBOOKS & PLAYBOOKS ─────────────────────────────────── */}
      {activeTab === 'runbooks' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <div className="lg:col-span-1 space-y-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block px-1">
                Standard DBA Procedures
              </span>
              <div className="space-y-1.5">
                {runbooks.map((rb) => {
                  const isSelected = activeRunbook.id === rb.id;
                  return (
                    <button
                      key={rb.id}
                      onClick={() => setActiveRunbookId(rb.id)}
                      className={`w-full text-left p-3 rounded-xl border text-xs transition-all ${
                        isSelected
                          ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-200 font-semibold shadow-sm'
                          : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="truncate">{rb.title}</span>
                      </div>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 border border-slate-700">
                        {rb.category}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-3 space-y-5 bg-slate-900/60 border border-slate-800 rounded-xl p-6">
              <div className="border-b border-slate-800 pb-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-white">{activeRunbook.title}</h3>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-semibold">
                    {activeRunbook.category} Runbook
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{activeRunbook.description}</p>
                <div className="text-[11px] text-slate-400 pt-1 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Prerequisites: {activeRunbook.prerequisites.join(' &bull; ')}</span>
                </div>
              </div>

              <div className="space-y-6">
                {activeRunbook.executionSteps.map((step, sIdx) => (
                  <div key={sIdx} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 flex items-center justify-center text-[10px]">
                          {sIdx + 1}
                        </span>
                        {step.title}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400">{step.description}</p>

                    <div className="relative bg-slate-950 border border-slate-800 rounded-lg p-3 font-mono text-xs text-cyan-300">
                      <button
                        onClick={() => copyToClipboard(step.code, `step-${activeRunbook.id}-${sIdx}`)}
                        className="absolute top-2.5 right-2.5 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] flex items-center gap-1 transition-colors"
                      >
                        {copiedKey === `step-${activeRunbook.id}-${sIdx}` ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> Copy
                          </>
                        )}
                      </button>
                      <pre className="overflow-x-auto whitespace-pre-wrap">{step.code}</pre>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
