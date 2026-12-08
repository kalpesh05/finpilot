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
  Users,
  UserCheck,
  UserX,
  Search,
  Download,
  Filter,
  Eye,
  Building2,
  Globe,
  Laptop,
  ArrowUpRight,
  History,
  Shield,
  Lock,
} from 'lucide-react';
import {
  AdminConsoleSummary,
  DatabaseOperationResult,
  DeadLetterMessage,
  UserDirectoryItem,
  UserActivityItem,
  UserDirectoryMetrics,
} from '@/lib/admin/types';

export default function AdminConsolePage() {
  const [summary, setSummary] = useState<AdminConsoleSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'users' | 'user_activity' | 'overview' | 'database' | 'dlq' | 'migrations' | 'audit'>('users');
  const [operationInProgress, setOperationInProgress] = useState<string | null>(null);
  const [lastOpResult, setLastOpResult] = useState<DatabaseOperationResult | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // User management state
  const [selectedUser, setSelectedUser] = useState<UserDirectoryItem | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userStatusFilter, setUserStatusFilter] = useState('all');

  // User activity state
  const [activityCategory, setActivityCategory] = useState('all');
  const [activityUserFilter, setActivityUserFilter] = useState('all');
  const [activitySearch, setActivitySearch] = useState('');

  // Platform feature flags
  const [pricingEnabled, setPricingEnabled] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  const toggleUserStatus = async (userId: string, currentStatus: boolean) => {
    try {
      setOperationInProgress(`user-status-${userId}`);
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle_status', userId, isActive: !currentStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setActionMessage(`User status changed to ${!currentStatus ? 'Active' : 'Suspended'}`);
        fetchSummary();
        if (selectedUser?.id === userId) {
          setSelectedUser((prev) => (prev ? { ...prev, isActive: !currentStatus } : null));
        }
      } else {
        setActionMessage(`Failed to update status: ${data.error}`);
      }
    } catch (err: any) {
      setActionMessage(`Error: ${err.message}`);
    } finally {
      setOperationInProgress(null);
    }
  };

  const updateUserRole = async (userId: string, newRole: 'admin' | 'finops_lead' | 'viewer') => {
    try {
      setOperationInProgress(`user-role-${userId}`);
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update_role', userId, role: newRole }),
      });
      const data = await res.json();
      if (data.success) {
        setActionMessage(`Role updated to ${newRole}`);
        fetchSummary();
        if (selectedUser?.id === userId) {
          setSelectedUser((prev) => (prev ? { ...prev, role: newRole } : null));
        }
      } else {
        setActionMessage(`Failed to update role: ${data.error}`);
      }
    } catch (err: any) {
      setActionMessage(`Error: ${err.message}`);
    } finally {
      setOperationInProgress(null);
    }
  };

  const exportAuditCsv = () => {
    window.open('/api/admin/activity?format=csv', '_blank');
  };

  useEffect(() => {
    fetchSummary();
    fetch('/api/admin/settings')
      .then((res) => res.json())
      .then((cfg) => {
        if (typeof cfg?.pricingEnabled === 'boolean') {
          setPricingEnabled(cfg.pricingEnabled);
        }
      })
      .catch(() => {});
  }, []);

  const togglePricingMode = async () => {
    try {
      setSavingSettings(true);
      const next = !pricingEnabled;
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pricingEnabled: next }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPricingEnabled(Boolean(data.pricingEnabled));
        setActionMessage(
          `Pricing mode switched to ${data.pricingEnabled ? 'PAID TIERS ENABLED' : 'FREE OPEN BETA ($0/mo)'}`
        );
      } else {
        setActionMessage(`Failed to update pricing setting: ${data.error || 'Unknown error'}`);
      }
    } catch (err: any) {
      setActionMessage(`Error updating pricing setting: ${err.message}`);
    } finally {
      setSavingSettings(false);
    }
  };

  const fetchSummary = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin');
      const data = await res.json();
      if (res.status === 403 || res.status === 401 || !data.success) {
        if (data.error && (data.error.includes('Forbidden') || data.error.includes('Unauthorized') || data.error.includes('privileges'))) {
          setAccessDenied(data.error);
          return;
        }
      }
      if (data.success) {
        setSummary(data);
        setAccessDenied(null);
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

  const usersList = summary?.users || [];
  const filteredUsers = usersList.filter((u) => {
    const matchesSearch =
      !userSearch.trim() ||
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.tenantName.toLowerCase().includes(userSearch.toLowerCase());
    const matchesRole = userRoleFilter === 'all' || u.role === userRoleFilter;
    const matchesStatus =
      userStatusFilter === 'all' ||
      (userStatusFilter === 'active' && u.isActive) ||
      (userStatusFilter === 'suspended' && !u.isActive);
    return matchesSearch && matchesRole && matchesStatus;
  });

  const rawActivities = summary?.userActivities || [];
  const filteredActivities = rawActivities.filter((a) => {
    const matchesUser =
      activityUserFilter === 'all' ||
      a.actorEmail.toLowerCase() === activityUserFilter.toLowerCase();
    const matchesCategory =
      activityCategory === 'all' || a.actionCategory === activityCategory;
    const matchesSearch =
      !activitySearch.trim() ||
      a.action.toLowerCase().includes(activitySearch.toLowerCase()) ||
      a.actorEmail.toLowerCase().includes(activitySearch.toLowerCase()) ||
      a.actorName.toLowerCase().includes(activitySearch.toLowerCase()) ||
      a.resource.toLowerCase().includes(activitySearch.toLowerCase()) ||
      (a.details && a.details.toLowerCase().includes(activitySearch.toLowerCase()));
    return matchesUser && matchesCategory && matchesSearch;
  });

  if (accessDenied) {
    return (
      <div className="min-h-screen bg-[#080c14] text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full p-8 rounded-2xl bg-[#0c1220] border border-rose-500/30 text-center shadow-2xl space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto shadow-lg shadow-rose-500/10">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-white">Access Denied (403 Forbidden)</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            {accessDenied}
          </p>
          <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-400 font-mono text-left">
            <span>Security Policy: RBAC Admin Gate</span>
            <div className="text-rose-400 mt-0.5">Blast Radius: User Management, DB VACUUM & Audits</div>
          </div>
          <div className="pt-2">
            <a
              href="/"
              className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-lg shadow-blue-500/20 transition-all"
            >
              Return to FinOps Dashboard
            </a>
          </div>
        </div>
      </div>
    );
  }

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
      {activeTab === 'users' || activeTab === 'user_activity' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          {/* Total Registered Users */}
          <div className="p-5 rounded-xl bg-[#0c1220] border border-blue-500/30 relative overflow-hidden group hover:border-blue-500/50 transition-all">
            <div className="flex items-center justify-between text-xs text-blue-400 font-medium">
              <span>Total Platform Users</span>
              <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl lg:text-3xl font-bold text-white tracking-tight font-mono">
                {summary?.userMetrics?.totalUsers || summary?.users?.length || 6}
              </span>
              <span className="text-xs text-emerald-400 font-medium">
                {summary?.userMetrics?.activeUsers || 5} Active
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-400 flex items-center gap-1.5">
              <span>{summary?.userMetrics?.adminCount || 2} Admins</span>
              <span>•</span>
              <span>{summary?.userMetrics?.finopsLeadCount || 2} Leads</span>
              <span>•</span>
              <span>{summary?.userMetrics?.viewerCount || 2} Viewers</span>
            </div>
          </div>

          {/* Active Today / DAU */}
          <div className="p-5 rounded-xl bg-[#0c1220] border border-emerald-500/30 relative overflow-hidden group hover:border-emerald-500/50 transition-all">
            <div className="flex items-center justify-between text-xs text-emerald-400 font-medium">
              <span>Active Today (DAU)</span>
              <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
                <UserCheck className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl lg:text-3xl font-bold text-white tracking-tight font-mono">
                {summary?.userMetrics?.activeTodayCount || 4}
              </span>
              <span className="text-xs text-emerald-400 font-medium flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live Now
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-400">
              Users with activity within last 24 hours
            </div>
          </div>

          {/* Multi-Tenants Monitored */}
          <div className="p-5 rounded-xl bg-[#0c1220] border border-indigo-500/30 relative overflow-hidden group hover:border-indigo-500/50 transition-all">
            <div className="flex items-center justify-between text-xs text-indigo-400 font-medium">
              <span>Organizations & Tenants</span>
              <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400">
                <Building2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl lg:text-3xl font-bold text-white tracking-tight font-mono">
                {summary?.userMetrics?.totalTenants || 2}
              </span>
              <span className="text-xs text-indigo-400 font-medium">Isolated Orgs</span>
            </div>
            <div className="mt-2 text-xs text-slate-400">
              Production HQ + Staging & R&D Cluster
            </div>
          </div>

          {/* User Audit Events (24h) */}
          <div className="p-5 rounded-xl bg-[#0c1220] border border-purple-500/30 relative overflow-hidden group hover:border-purple-500/50 transition-all">
            <div className="flex items-center justify-between text-xs text-purple-400 font-medium">
              <span>Logged Audit Events</span>
              <button
                onClick={exportAuditCsv}
                title="Download CSV Audit"
                className="p-1.5 rounded-lg bg-purple-500/10 hover:bg-purple-500/30 text-purple-400 transition-colors"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl lg:text-3xl font-bold text-purple-400 tracking-tight font-mono">
                {summary?.userActivities?.length || 10}
              </span>
              <span className="text-xs text-slate-400 font-medium">events recorded</span>
            </div>
            <div className="mt-2 text-xs text-purple-300/80 flex items-center justify-between">
              <span>Remediations, Logins, Scans</span>
              <span className="underline cursor-pointer hover:text-white" onClick={exportAuditCsv}>CSV export</span>
            </div>
          </div>
        </div>
      ) : (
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
      )}

      {/* ── Sub-Navigation Tabs ──────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 mt-8 border-b border-slate-800/80 pb-3 overflow-x-auto">
        <button
          onClick={() => setActiveTab('users')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'users'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          User Directory & Details ({summary?.userMetrics?.totalUsers || summary?.users?.length || 6})
        </button>

        <button
          onClick={() => setActiveTab('user_activity')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'user_activity'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          User Activity Audit Trail ({summary?.userActivities?.length || 10})
        </button>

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

      {/* ── TAB: User Directory & Details ────────────────────────────────────── */}
      {activeTab === 'users' && (
        <div className="mt-6 space-y-6">
          {/* Search & Filter Header */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-[#0c1220] p-4 rounded-xl border border-slate-800/80">
            <div className="flex flex-1 flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by name, email, or tenant..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-700/80 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Role Filter */}
              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-xs text-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
              >
                <option value="all">All Roles</option>
                <option value="admin">Admin</option>
                <option value="finops_lead">FinOps Lead</option>
                <option value="viewer">Viewer</option>
              </select>

              {/* Status Filter */}
              <select
                value={userStatusFilter}
                onChange={(e) => setUserStatusFilter(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-xs text-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="suspended">Suspended Only</option>
              </select>
            </div>

            <div className="text-xs text-slate-400 font-mono shrink-0">
              Showing <strong className="text-white">{filteredUsers.length}</strong> of {usersList.length} users
            </div>
          </div>

          {/* Users Table */}
          <div className="bg-[#0c1220] border border-slate-800/80 rounded-xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/60 border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px] font-semibold">
                  <tr>
                    <th className="py-3.5 px-4">User & Identity</th>
                    <th className="py-3.5 px-4">Organization / Tenant</th>
                    <th className="py-3.5 px-4">Role Tier</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Last Active</th>
                    <th className="py-3.5 px-4">Lifetime Actions</th>
                    <th className="py-3.5 px-4 text-right">Inspection</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">
                        No team members matching your search filters.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((user) => (
                      <tr key={user.id} className="hover:bg-slate-800/30 transition-colors">
                        {/* User & Identity */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="relative">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 flex items-center justify-center font-bold text-white text-xs">
                                {user.name ? user.name.slice(0, 2).toUpperCase() : user.email.slice(0, 2).toUpperCase()}
                              </div>
                              <span
                                className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-[#0c1220] ${
                                  user.isActive ? 'bg-emerald-400' : 'bg-slate-500'
                                }`}
                              />
                            </div>
                            <div>
                              <div className="font-semibold text-white flex items-center gap-1.5">
                                {user.name}
                                {user.role === 'admin' && (
                                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-400 font-mono border border-rose-500/30">
                                    Super
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 font-mono">
                                {user.email}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Organization */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 text-slate-300">
                            <Building2 className="w-3.5 h-3.5 text-slate-500" />
                            <span className="font-medium">{user.tenantName}</span>
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                            {user.connectedAccountsCount} AWS Accounts Attached
                          </div>
                        </td>

                        {/* Role Tier */}
                        <td className="py-3.5 px-4">
                          <select
                            value={user.role}
                            onChange={(e) => updateUserRole(user.id, e.target.value as any)}
                            disabled={operationInProgress === `user-role-${user.id}`}
                            className={`text-[11px] font-semibold px-2 py-1 rounded-lg border focus:outline-none transition-colors ${
                              user.role === 'admin'
                                ? 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                                : user.role === 'finops_lead'
                                ? 'bg-blue-500/10 text-blue-300 border-blue-500/30'
                                : 'bg-slate-800 text-slate-300 border-slate-700'
                            }`}
                          >
                            <option value="admin">Admin</option>
                            <option value="finops_lead">FinOps Lead</option>
                            <option value="viewer">Viewer</option>
                          </select>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4">
                          <button
                            onClick={() => toggleUserStatus(user.id, user.isActive)}
                            disabled={operationInProgress === `user-status-${user.id}`}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all ${
                              user.isActive
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                                : 'bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                user.isActive ? 'bg-emerald-400' : 'bg-amber-400'
                              }`}
                            />
                            {user.isActive ? 'Active' : 'Suspended'}
                          </button>
                        </td>

                        {/* Last Active */}
                        <td className="py-3.5 px-4">
                          <div className="text-slate-200 font-medium">
                            {new Date(user.lastActiveAt).toLocaleDateString()}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                            {user.lastIpAddress}
                          </div>
                        </td>

                        {/* Lifetime Actions */}
                        <td className="py-3.5 px-4">
                          <div className="font-mono font-bold text-white text-xs">
                            {user.actionsCount}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            audited actions
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => setSelectedUser(user)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-300 border border-slate-700/80 transition-all font-semibold"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB: User Activity Audit Trail ──────────────────────────────────── */}
      {activeTab === 'user_activity' && (
        <div className="mt-6 space-y-4">
          {/* Filter Header with Export */}
          <div className="bg-[#0c1220] border border-slate-800/80 rounded-xl p-5 shadow-xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
              <div>
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <History className="w-4 h-4 text-blue-400" />
                  Audit-Grade User Activity Stream
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Complete non-repudiable log of who executed remediations, altered governance policies, or queried Copilot.
                </p>
              </div>

              <button
                onClick={exportAuditCsv}
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md shadow-emerald-500/20 transition-all self-start md:self-auto"
              >
                <Download className="w-3.5 h-3.5" />
                Export Audit (CSV)
              </button>
            </div>

            {/* Filter Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4">
              {/* Search */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search action, resource, details, IP..."
                  value={activitySearch}
                  onChange={(e) => setActivitySearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* User filter */}
              <select
                value={activityUserFilter}
                onChange={(e) => setActivityUserFilter(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-xs text-slate-300 rounded-lg px-3 py-1.5 focus:outline-none focus:border-blue-500"
              >
                <option value="all">All Actors / Users</option>
                {usersList.map((u) => (
                  <option key={u.id} value={u.email}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>

              {/* Category filter */}
              <select
                value={activityCategory}
                onChange={(e) => setActivityCategory(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-xs text-slate-300 rounded-lg px-3 py-1.5 focus:outline-none focus:border-blue-500"
              >
                <option value="all">All Categories</option>
                <option value="auth">Auth & Access</option>
                <option value="remediation">Cloud Remediation</option>
                <option value="governance">FinOps Policies & IaC</option>
                <option value="ai">AI Copilot</option>
                <option value="account">Cloud Connections</option>
                <option value="settings">Admin & Team Settings</option>
              </select>
            </div>
          </div>

          {/* Activity Cards List */}
          <div className="space-y-3">
            {filteredActivities.length === 0 ? (
              <div className="bg-[#0c1220] border border-slate-800/80 rounded-xl p-8 text-center text-slate-400 text-xs">
                No user activities found matching the selected filters.
              </div>
            ) : (
              filteredActivities.map((act) => (
                <div
                  key={act.id}
                  className="p-4 rounded-xl bg-[#0c1220] border border-slate-800/80 hover:border-slate-700 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`p-2 rounded-lg shrink-0 ${
                        act.actionCategory === 'remediation'
                          ? 'bg-emerald-500/10 text-emerald-400'
                          : act.actionCategory === 'auth'
                          ? 'bg-blue-500/10 text-blue-400'
                          : act.actionCategory === 'ai'
                          ? 'bg-indigo-500/10 text-indigo-400'
                          : act.actionCategory === 'governance'
                          ? 'bg-purple-500/10 text-purple-400'
                          : 'bg-amber-500/10 text-amber-400'
                      }`}
                    >
                      {act.actionCategory === 'remediation' ? (
                        <Zap className="w-4 h-4" />
                      ) : act.actionCategory === 'auth' ? (
                        <KeyRound className="w-4 h-4" />
                      ) : act.actionCategory === 'ai' ? (
                        <Sparkles className="w-4 h-4" />
                      ) : act.actionCategory === 'governance' ? (
                        <ShieldCheck className="w-4 h-4" />
                      ) : (
                        <Activity className="w-4 h-4" />
                      )}
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-white">
                          {act.action}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                            act.status === 'SUCCESS'
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : act.status === 'FAILED'
                              ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                              : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                          }`}
                        >
                          {act.status}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono">
                          {act.actionCategory}
                        </span>
                      </div>

                      {act.details && (
                        <div className="text-xs text-slate-200 mt-1 font-medium">
                          {act.details}
                        </div>
                      )}

                      <div className="text-[11px] text-slate-400 mt-1 flex flex-wrap items-center gap-3">
                        <span>
                          Resource:{' '}
                          <code className="text-cyan-300 font-mono">{act.resource}</code>
                        </span>
                        <span>•</span>
                        <span>
                          Actor: <strong className="text-slate-200">{act.actorName}</strong> ({act.actorEmail})
                        </span>
                        <span>•</span>
                        <span>
                          IP: <code className="text-slate-400 font-mono">{act.ipAddress}</code>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 font-mono text-[11px] text-slate-400">
                    {new Date(act.timestamp).toLocaleString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ── TAB 1: Runtime & Telemetry ──────────────────────────────────────── */}
      {activeTab === 'overview' && (
        <div className="mt-6 space-y-6">
          {/* Monetization & Feature Flag Control */}
          <div className="bg-[#0c1220] border border-slate-800/80 rounded-xl p-5 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <span>Monetization &amp; Pricing Gate</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    pricingEnabled
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  }`}
                >
                  {pricingEnabled ? 'Paid Tiers Active' : 'Free Open Beta ($0)'}
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Stored in <code className="text-cyan-300">PlatformSetting</code> (<code className="text-cyan-300">pricing_enabled</code>) so both this app and your external Admin Panel share the exact same toggle.
              </p>
            </div>
            <button
              type="button"
              disabled={savingSettings}
              onClick={togglePricingMode}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all shrink-0 cursor-pointer disabled:opacity-50 ${
                pricingEnabled
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  : 'bg-amber-600 hover:bg-amber-500 text-white'
              }`}
            >
              {savingSettings
                ? 'Saving...'
                : pricingEnabled
                ? 'Switch Back to Free Beta ($0)'
                : 'Enable Paid Pricing Tiers'}
            </button>
          </div>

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

      {/* ── User Detail Drawer ──────────────────────────────────────────────── */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
          {/* Backdrop */}
          <div
            onClick={() => setSelectedUser(null)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
          />

          {/* Drawer Container */}
          <div className="relative w-full max-w-xl bg-[#090d16] border-l border-slate-800 shadow-2xl h-full flex flex-col z-10 animate-slideInRight overflow-y-auto">
            {/* Drawer Header */}
            <div className="p-6 border-b border-slate-800/80 bg-slate-900/40 sticky top-0 backdrop-blur-md z-10 flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 flex items-center justify-center font-bold text-white text-lg shadow-lg shadow-blue-500/20">
                  {selectedUser.name ? selectedUser.name.slice(0, 2).toUpperCase() : selectedUser.email.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-white">{selectedUser.name}</h2>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                        selectedUser.isActive
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      }`}
                    >
                      {selectedUser.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 font-mono mt-0.5">
                    {selectedUser.email}
                  </div>
                </div>
              </div>

              <button
                onClick={() => setSelectedUser(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="p-6 space-y-6">
              {/* Identity & Account Specs */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-blue-400" />
                  Identity & Session Profile
                </h3>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-500 block text-[10px] uppercase font-mono">User ID</span>
                    <span className="font-mono text-white font-medium break-all">{selectedUser.id}</span>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-500 block text-[10px] uppercase font-mono">Tenant / Org</span>
                    <span className="text-white font-medium">{selectedUser.tenantName}</span>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-500 block text-[10px] uppercase font-mono">Last Known IP</span>
                    <span className="font-mono text-slate-200">{selectedUser.lastIpAddress}</span>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-500 block text-[10px] uppercase font-mono">Member Since</span>
                    <span className="text-slate-200">{new Date(selectedUser.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              {/* Administrative Controls */}
              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
                <h4 className="text-xs font-semibold text-white">Administrative Actions</h4>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">Assigned Role:</span>
                    <select
                      value={selectedUser.role}
                      onChange={(e) => updateUserRole(selectedUser.id, e.target.value as any)}
                      disabled={operationInProgress === `user-role-${selectedUser.id}`}
                      className="bg-slate-800 border border-slate-700 text-xs font-semibold text-white rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
                    >
                      <option value="admin">Superadmin</option>
                      <option value="finops_lead">FinOps Lead</option>
                      <option value="viewer">Viewer</option>
                    </select>
                  </div>

                  <button
                    onClick={() => toggleUserStatus(selectedUser.id, selectedUser.isActive)}
                    disabled={operationInProgress === `user-status-${selectedUser.id}`}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      selectedUser.isActive
                        ? 'bg-amber-600/20 text-amber-300 hover:bg-amber-600 hover:text-white border border-amber-500/30'
                        : 'bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600 hover:text-white border border-emerald-500/30'
                    }`}
                  >
                    {selectedUser.isActive ? 'Suspend User Access' : 'Reactivate User'}
                  </button>
                </div>
              </div>

              {/* RBAC Effective Permissions Matrix */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-indigo-400" />
                  Effective Role Permissions
                </h3>
                <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-slate-900/40 text-xs">
                  {[
                    { label: 'One-Click Cloud Remediation (EBS, EC2, NAT)', allowed: selectedUser.role === 'admin' },
                    { label: 'Connect & Disconnect AWS Accounts', allowed: selectedUser.role === 'admin' },
                    { label: 'Manage Platform Users & Team Roles', allowed: selectedUser.role === 'admin' },
                    { label: 'Create & Enforce FinOps Rego Policies', allowed: selectedUser.role === 'admin' || selectedUser.role === 'finops_lead' },
                    { label: 'Run IaC Terraform & Drift Cost Scans', allowed: selectedUser.role === 'admin' || selectedUser.role === 'finops_lead' },
                    { label: 'Query Deterministic Copilot & Anomaly Hunter', allowed: true },
                    { label: 'Export Executive Audit Reports (PDF/CSV)', allowed: true },
                    { label: 'View Cost & Resource Dashboards', allowed: true },
                  ].map((perm, idx) => (
                    <div key={idx} className="p-3 flex items-center justify-between">
                      <span className="text-slate-300">{perm.label}</span>
                      {perm.allowed ? (
                        <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-semibold">
                          <Check className="w-3.5 h-3.5" /> Allowed
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[11px] text-slate-500">
                          <X className="w-3.5 h-3.5" /> Restricted
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* This User's Specific Activity Stream */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-blue-400" />
                  Recent Actions by {selectedUser.name}
                </h3>
                <div className="space-y-2">
                  {rawActivities.filter((a) => a.actorEmail.toLowerCase() === selectedUser.email.toLowerCase()).length === 0 ? (
                    <div className="p-4 rounded-lg bg-slate-900/40 border border-slate-800 text-xs text-slate-400 text-center">
                      No recorded audit events for this specific user yet.
                    </div>
                  ) : (
                    rawActivities
                      .filter((a) => a.actorEmail.toLowerCase() === selectedUser.email.toLowerCase())
                      .map((act) => (
                        <div
                          key={act.id}
                          className="p-3 rounded-lg bg-slate-900/60 border border-slate-800/80 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold text-white">{act.action}</span>
                            <span className="text-[10px] text-slate-500 font-mono">
                              {new Date(act.timestamp).toLocaleTimeString()}
                            </span>
                          </div>
                          {act.details && <div className="text-slate-300 text-[11px]">{act.details}</div>}
                          <div className="text-[10px] text-slate-500 font-mono">
                            Resource: {act.resource} • IP: {act.ipAddress}
                          </div>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

