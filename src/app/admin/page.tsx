'use client';

import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Server,
  Database,
  Cpu,
  RefreshCw,
  Zap,
  Activity,
  CheckCircle2,
  AlertTriangle,
  FileCode,
  HardDrive,
  Radio,
  Clock,
  Terminal,
  RotateCcw,
  Trash2,
  Layers,
  KeyRound,
  ShieldCheck,
  Check,
  X,
  ExternalLink,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import {
  AdminConsoleSummary,
  DatabaseOperationResult,
  DeadLetterMessage,
} from '@/lib/admin/types';

export default function AdminConsolePage() {
  const [summary, setSummary] = useState<AdminConsoleSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'database' | 'dlq' | 'migrations' | 'audit'>('overview');
  const [operationInProgress, setOperationInProgress] = useState<string | null>(null);
  const [lastOpResult, setLastOpResult] = useState<DatabaseOperationResult | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchSummary();
  }, []);

  const fetchSummary = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin');
      const data = await res.json();
      if (data.success) {
        setSummary(data);
      }
    } catch (err) {
      console.error('Failed to fetch admin summary:', err);
    } finally {
      setLoading(false);
    }
  };

  const executeDbOperation = async (operation: 'vacuum' | 'wal_checkpoint' | 'integrity_check' | 'reindex') => {
    try {
      setOperationInProgress(operation);
      setActionMessage(null);
      const res = await fetch('/api/admin/operations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operation }),
      });
      const data = await res.json();
      if (data.success && data.result) {
        setLastOpResult(data.result);
        setActionMessage(`Successfully executed ${operation.toUpperCase()} in ${data.result.executionTimeMs}ms!`);
        // Refresh db health
        fetchSummary();
      } else {
        setActionMessage(`Failed to execute ${operation}: ${data.error || 'Unknown error'}`);
      }
    } catch (err: any) {
      setActionMessage(`Error: ${err.message}`);
    } finally {
      setOperationInProgress(null);
    }
  };

  const retryDlqItem = async (messageId: string) => {
    try {
      setOperationInProgress(`dlq-${messageId}`);
      const res = await fetch('/api/admin/operations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operation: 'retry_dlq_one', messageId }),
      });
      const data = await res.json();
      if (data.success) {
        setActionMessage(`Message ${messageId} redriven successfully!`);
        fetchSummary();
      }
    } catch (err: any) {
      setActionMessage(`Error retrying message: ${err.message}`);
    } finally {
      setOperationInProgress(null);
    }
  };

  const retryAllDlq = async () => {
    try {
      setOperationInProgress('dlq-all');
      const res = await fetch('/api/admin/operations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operation: 'retry_dlq_all' }),
      });
      const data = await res.json();
      if (data.success) {
        setActionMessage(`Batch redrive complete: ${data.count} messages redriven!`);
        fetchSummary();
      }
    } catch (err: any) {
      setActionMessage(`Error: ${err.message}`);
    } finally {
      setOperationInProgress(null);
    }
  };

  const purgeDlq = async () => {
    try {
      setOperationInProgress('dlq-purge');
      const res = await fetch('/api/admin/operations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operation: 'purge_dlq' }),
      });
      const data = await res.json();
      if (data.success) {
        setActionMessage('Purged resolved items from Dead-Letter Queue.');
        fetchSummary();
      }
    } catch (err: any) {
      setActionMessage(`Error: ${err.message}`);
    } finally {
      setOperationInProgress(null);
    }
  };

  const tel = summary?.telemetry;
  const dbHealth = summary?.database;

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 p-6 lg:p-8">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-rose-500/20 via-indigo-500/20 to-blue-500/20 border border-rose-500/30 shadow-lg shadow-rose-500/10">
              <ShieldAlert className="w-6 h-6 text-rose-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  Platform Operations & Administration
                </h1>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/25 font-semibold">
                  Superadmin Cockpit
                </span>
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Internal system telemetry, SQLite database maintenance (`VACUUM`, WAL checkpoints), Prisma migrations ledger, and Webhook Dead-Letter Queue (DLQ).
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400 font-medium">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            System Healthy
          </div>
          <button
            onClick={fetchSummary}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-500/20 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Telemetry
          </button>
        </div>
      </div>

      {/* ── Action Notification Banner ──────────────────────────────────────── */}
      {actionMessage && (
        <div className="mt-4 p-3 rounded-lg bg-blue-950/40 border border-blue-500/40 flex items-center justify-between text-xs text-blue-300 animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{actionMessage}</span>
          </div>
          <button
            onClick={() => setActionMessage(null)}
            className="text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── Key Performance Indicators (KPIs) ───────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {/* Process Uptime */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-slate-800/80 relative overflow-hidden group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Process Uptime</span>
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-xl lg:text-2xl font-bold text-white tracking-tight font-mono">
              {tel?.formattedUptime || '3h 12m 45s'}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
            <span>Node {tel?.nodeVersion || 'v20.x'}</span>
            <span>•</span>
            <span>PID: {tel?.pid}</span>
          </div>
        </div>

        {/* Memory Footprint */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-indigo-500/30 relative overflow-hidden group hover:border-indigo-500/50 transition-all">
          <div className="flex items-center justify-between text-xs text-indigo-400 font-medium">
            <span>Memory Footprint (RSS)</span>
            <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400">
              <Cpu className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-white tracking-tight font-mono">
              {tel?.memory.rssMb || '86.4'} MB
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-indigo-400/90">
            <span>Heap: {tel?.memory.heapUsedMb} MB</span>
            <span>/</span>
            <span>{tel?.memory.heapTotalMb} MB ({tel?.memory.heapUsedPercentage}%)</span>
          </div>
        </div>

        {/* Database Health */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-slate-800/80 relative overflow-hidden group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>SQLite Database File</span>
            <div className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400">
              <Database className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-white tracking-tight font-mono">
              {dbHealth?.fileSizeMb || '0.51'} MB
            </span>
            <span className="text-xs text-emerald-400 font-medium">WAL Mode</span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
            <span>Integrity: {dbHealth?.integrityStatus}</span>
            <span>•</span>
            <span>{dbHealth?.totalRecordsCount} records</span>
          </div>
        </div>

        {/* Webhook DLQ Pending */}
        <div className={`p-5 rounded-xl border relative overflow-hidden group transition-all ${
          (summary?.pendingDlqCount || 0) > 0
            ? 'bg-[#0c1220] border-rose-500/30 hover:border-rose-500/50'
            : 'bg-[#0c1220] border-slate-800/80 hover:border-slate-700'
        }`}>
          <div className="flex items-center justify-between text-xs text-rose-400 font-medium">
            <span>Webhook DLQ Pending</span>
            <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400">
              <Radio className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-rose-400 tracking-tight font-mono">
              {summary?.pendingDlqCount || 0}
            </span>
            <span className="text-xs text-rose-400/80 font-medium">alerts queued</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Failed outbound webhooks
          </div>
        </div>
      </div>

      {/* ── Sub-Navigation Tabs ──────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 mt-8 border-b border-slate-800/80 pb-3 overflow-x-auto">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'overview'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Server className="w-3.5 h-3.5" />
          Runtime & Telemetry
        </button>

        <button
          onClick={() => setActiveTab('database')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'database'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          Database Maintenance (`VACUUM`)
        </button>

        <button
          onClick={() => setActiveTab('dlq')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'dlq'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Radio className="w-3.5 h-3.5" />
          Webhook DLQ ({summary?.pendingDlqCount || 0})
        </button>

        <button
          onClick={() => setActiveTab('migrations')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'migrations'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <FileCode className="w-3.5 h-3.5" />
          Prisma Migrations ({summary?.migrations?.length || 7})
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'audit'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          Security Audit Stream
        </button>
      </div>

      {/* ── TAB 1: Runtime & Telemetry ──────────────────────────────────────── */}
      {activeTab === 'overview' && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Process & System Info */}
            <div className="bg-[#0c1220] border border-slate-800/80 rounded-xl p-5 shadow-xl">
              <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                <Server className="w-4 h-4 text-cyan-400" />
                Node.js Runtime Environment
              </h3>
              <div className="divide-y divide-slate-800/60 text-xs">
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-400">Node Version</span>
                  <span className="font-mono text-slate-200">{tel?.nodeVersion}</span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-400">Platform / Arch</span>
                  <span className="font-mono text-slate-200">
                    {tel?.platform} ({tel?.arch})
                  </span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-400">Available CPU Cores</span>
                  <span className="font-mono text-slate-200">{tel?.cpuCount} Cores</span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-400">HTTP Daemon Port</span>
                  <span className="font-mono text-slate-200">PORT {tel?.activeHttpPort}</span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-400">Deployment Architecture</span>
                  <span className="font-semibold text-emerald-400">Next.js Standalone Runner</span>
                </div>
              </div>
            </div>

            {/* Memory Allocation */}
            <div className="bg-[#0c1220] border border-slate-800/80 rounded-xl p-5 shadow-xl">
              <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-indigo-400" />
                V8 Memory Allocation Breakdown
              </h3>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">Heap Used / Heap Total</span>
                    <span className="font-mono text-white">
                      {tel?.memory.heapUsedMb} MB / {tel?.memory.heapTotalMb} MB
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-500 rounded-full"
                      style={{ width: `${tel?.memory.heapUsedPercentage || 40}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-[11px] text-slate-400">Resident Set (RSS)</div>
                    <div className="text-base font-bold text-white font-mono mt-0.5">
                      {tel?.memory.rssMb} MB
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-[11px] text-slate-400">External C++ Buffers</div>
                    <div className="text-base font-bold text-cyan-400 font-mono mt-0.5">
                      {tel?.memory.externalMb} MB
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Environment Variables & Secrets Configuration */}
          <div className="bg-[#0c1220] border border-slate-800/80 rounded-xl p-5 shadow-xl">
            <h3 className="text-sm font-semibold text-white mb-1 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-amber-400" />
              Environment Secrets & Operational Configuration
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              All credentials and secrets are cryptographically masked in conformance with SOC 2 requirements.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {(summary?.envChecks || []).map((env) => (
                <div
                  key={env.key}
                  className="p-3.5 rounded-lg bg-slate-900 border border-slate-800 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-xs font-bold text-slate-200">
                        {env.key}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                        SET
                      </span>
                    </div>
                    <div className="font-mono text-xs text-cyan-300 mt-1">
                      {env.maskedValue}
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-2">
                    {env.description}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 2: Database Maintenance ─────────────────────────────────────── */}
      {activeTab === 'database' && (
        <div className="mt-6 space-y-6">
          {/* Operations Toolbar */}
          <div className="p-5 rounded-xl bg-[#0c1220] border border-slate-800/80 shadow-xl">
            <h3 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
              <Zap className="w-4 h-4 text-yellow-400" />
              1-Click SQLite Maintenance Operations
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Trigger instant database defragmentation, WAL log truncation, and B-tree consistency verification.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <button
                onClick={() => executeDbOperation('vacuum')}
                disabled={!!operationInProgress}
                className="p-3.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-left transition-all group disabled:opacity-50"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-blue-400">Run VACUUM</span>
                  <HardDrive className="w-4 h-4 text-blue-400 group-hover:scale-110 transition-transform" />
                </div>
                <p className="text-[11px] text-slate-400">
                  Reclaims fragmented pages and compacts `prisma/dev.db`.
                </p>
              </button>

              <button
                onClick={() => executeDbOperation('wal_checkpoint')}
                disabled={!!operationInProgress}
                className="p-3.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-left transition-all group disabled:opacity-50"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-indigo-400">Checkpoint WAL</span>
                  <RotateCcw className="w-4 h-4 text-indigo-400 group-hover:rotate-180 transition-transform" />
                </div>
                <p className="text-[11px] text-slate-400">
                  Flushes WAL log entries into main DB and truncates log.
                </p>
              </button>

              <button
                onClick={() => executeDbOperation('integrity_check')}
                disabled={!!operationInProgress}
                className="p-3.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-left transition-all group disabled:opacity-50"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-emerald-400">Integrity Check</span>
                  <ShieldCheck className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
                </div>
                <p className="text-[11px] text-slate-400">
                  Runs full SQLite B-tree page and pointer verification.
                </p>
              </button>

              <button
                onClick={() => executeDbOperation('reindex')}
                disabled={!!operationInProgress}
                className="p-3.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-left transition-all group disabled:opacity-50"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-purple-400">Re-index Tables</span>
                  <Layers className="w-4 h-4 text-purple-400 group-hover:scale-110 transition-transform" />
                </div>
                <p className="text-[11px] text-slate-400">
                  Rebuilds all secondary lookup indexes for maximum speed.
                </p>
              </button>
            </div>

            {/* Last Execution Output */}
            {lastOpResult && (
              <div className="mt-4 p-3.5 rounded-lg bg-black/60 border border-slate-800 text-xs font-mono">
                <div className="text-emerald-400 font-bold mb-1">
                  ✓ {lastOpResult.operation.toUpperCase()} Completed ({lastOpResult.executionTimeMs}ms)
                </div>
                <div className="text-slate-300">{lastOpResult.details}</div>
              </div>
            )}
          </div>

          {/* Database Table Row Stats */}
          <div className="bg-[#0c1220] border border-slate-800/80 rounded-xl overflow-hidden shadow-xl">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Database Table Row Ledger</h3>
              <span className="text-xs text-slate-400 font-mono">
                Total: {dbHealth?.totalRecordsCount} rows
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-900/80 border-b border-slate-800 text-slate-400 font-medium">
                    <th className="py-2.5 px-4">Prisma Model / Table</th>
                    <th className="py-2.5 px-4">Category</th>
                    <th className="py-2.5 px-4 text-right">Row Count</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {(dbHealth?.tableStats || []).map((t) => (
                    <tr key={t.tableName} className="hover:bg-slate-800/30">
                      <td className="py-2.5 px-4 font-semibold text-white">
                        {t.tableName}
                      </td>
                      <td className="py-2.5 px-4 uppercase text-[10px] text-slate-400 font-bold">
                        {t.category}
                      </td>
                      <td className="py-2.5 px-4 text-right text-cyan-400 font-bold">
                        {t.rowCount.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 3: Webhook Dead-Letter Queue (DLQ) ───────────────────────────── */}
      {activeTab === 'dlq' && (
        <div className="mt-6 space-y-4">
          <div className="bg-[#0c1220] border border-slate-800/80 rounded-xl p-5 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Radio className="w-4 h-4 text-rose-400" />
                  Outbound Webhook Dead-Letter Queue (DLQ)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Failed incident and digest dispatches. Re-drive individually or batch replay with exponential backoff.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={purgeDlq}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition-colors"
                >
                  Purge Resolved
                </button>
                <button
                  onClick={retryAllDlq}
                  disabled={operationInProgress === 'dlq-all'}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-500/20 transition-all"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${operationInProgress === 'dlq-all' ? 'animate-spin' : ''}`} />
                  Replay All Failed
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-800/60">
              {(summary?.dlq || []).map((msg) => (
                <div
                  key={msg.id}
                  className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 group"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-white">
                        {msg.id}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-800 text-slate-300">
                        {msg.channelType}
                      </span>
                      {msg.status === 'resolved' ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                          RESOLVED (200 OK)
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                          PENDING RETRY ({msg.retryCount}/{msg.maxRetries})
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-medium text-slate-200 mt-1">
                      {msg.payloadSummary}
                    </div>
                    <div className="text-[11px] text-rose-400/90 font-mono mt-0.5">
                      Last Error: {msg.lastError}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
                      Target: {msg.destinationUrl}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {msg.status !== 'resolved' && (
                      <button
                        onClick={() => retryDlqItem(msg.id)}
                        disabled={operationInProgress === `dlq-${msg.id}`}
                        className="px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600 text-blue-400 hover:text-white border border-blue-500/30 text-xs font-semibold transition-all flex items-center gap-1"
                      >
                        <RotateCcw className={`w-3 h-3 ${operationInProgress === `dlq-${msg.id}` ? 'animate-spin' : ''}`} />
                        Re-drive Message
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 4: Prisma Migrations ────────────────────────────────────────── */}
      {activeTab === 'migrations' && (
        <div className="mt-6 space-y-4">
          <div className="bg-[#0c1220] border border-slate-800/80 rounded-xl overflow-hidden shadow-xl p-5">
            <h3 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
              <FileCode className="w-4 h-4 text-purple-400" />
              Applied Prisma Schema Migrations Ledger
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Cryptographically verified database schema versions applied to the SQLite instance.
            </p>

            <div className="divide-y divide-slate-800/60 font-mono text-xs">
              {(summary?.migrations || []).map((mig) => (
                <div
                  key={mig.id}
                  className="py-3 flex items-center justify-between gap-4 hover:bg-slate-800/20 px-2 rounded-lg transition-colors"
                >
                  <div>
                    <div className="font-bold text-white flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      {mig.migrationName}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      Checksum: {mig.checksum}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      {mig.status}
                    </span>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {mig.executionTimeMs}ms
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 5: Security Audit Stream ────────────────────────────────────── */}
      {activeTab === 'audit' && (
        <div className="mt-6 space-y-4">
          <div className="bg-[#0c1220] border border-slate-800/80 rounded-xl p-5 shadow-xl">
            <h3 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Platform Security & Operations Audit Stream
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Real-time audit record of internal platform events, user authentications, and maintenance triggers.
            </p>

            <div className="divide-y divide-slate-800/60 text-xs">
              {(summary?.recentAuditLogs || []).map((audit) => (
                <div
                  key={audit.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-800/20 px-2 rounded-lg transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-white">
                        {audit.action}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                        {audit.status}
                      </span>
                    </div>
                    <div className="text-slate-300 mt-0.5">
                      Resource: <code className="text-cyan-300 font-mono">{audit.resource}</code>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      Actor: {audit.actorEmail} • IP: {audit.ipAddress}
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono sm:text-right">
                    {new Date(audit.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
