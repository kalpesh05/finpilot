'use client';

import React, { useState, useEffect } from 'react';
import {
  Sliders,
  DollarSign,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  TrendingDown,
  RefreshCw,
  FileCode,
  Download,
  Copy,
  Check,
  X,
  Bell,
  Send,
  PieChart,
  Layers,
  ArrowRight,
  Sparkles,
  Users,
  ShieldAlert,
  HelpCircle,
} from 'lucide-react';
import {
  TeamQuota,
  DailyBurnDownPoint,
  QuotaSummary,
  QuotaStatus,
} from '@/lib/quotas/types';
import {
  exportShowbackToCsv,
  generateTerraformOrgBudgets,
  generateCliOrgBudgetCommand,
} from '@/lib/quotas/quota-engine';

export default function QuotasPage() {
  const [summary, setSummary] = useState<QuotaSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [editingTeam, setEditingTeam] = useState<TeamQuota | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [alertSuccessMsg, setAlertSuccessMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state for editing team quota
  const [editQuotaAmount, setEditQuotaAmount] = useState<number>(0);
  const [editSoftLimit, setEditSoftLimit] = useState<number>(80);
  const [editHardLimit, setEditHardLimit] = useState<number>(100);
  const [editDepartmentHead, setEditDepartmentHead] = useState<string>('');
  const [editSlackChannel, setEditSlackChannel] = useState<string>('');
  const [editEmail, setEditEmail] = useState<string>('');

  useEffect(() => {
    fetchQuotas();
  }, []);

  const fetchQuotas = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/quotas');
      const data = await res.json();
      if (data.success) {
        setSummary(data);
      }
    } catch (err) {
      console.error('Failed to fetch quotas:', err);
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = (team: TeamQuota) => {
    setEditingTeam(team);
    setEditQuotaAmount(team.allocatedMonthlyQuotaUsd);
    setEditSoftLimit(team.softLimitPercent);
    setEditHardLimit(team.hardLimitPercent);
    setEditDepartmentHead(team.departmentHead);
    setEditSlackChannel(team.slackChannel);
    setEditEmail(team.notificationEmail);
  };

  const handleSaveQuota = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeam) return;

    try {
      setIsSubmitting(true);
      const res = await fetch('/api/quotas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamId: editingTeam.id,
          allocatedMonthlyQuotaUsd: editQuotaAmount,
          softLimitPercent: editSoftLimit,
          hardLimitPercent: editHardLimit,
          departmentHead: editDepartmentHead,
          slackChannel: editSlackChannel,
          notificationEmail: editEmail,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSummary(data.summary);
        setEditingTeam(null);
        setAlertSuccessMsg(`Updated quota for ${data.updatedTeam.teamName} successfully!`);
        setTimeout(() => setAlertSuccessMsg(null), 3500);
      }
    } catch (err) {
      console.error('Failed to update quota:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTestAlert = async (team: TeamQuota) => {
    try {
      const res = await fetch('/api/quotas/test-alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamId: team.id,
          thresholdType: team.status === 'breached' ? 'hard_breach' : 'soft_warning',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setAlertSuccessMsg(`Simulated notification dispatched to ${team.slackChannel}`);
        setTimeout(() => setAlertSuccessMsg(null), 3500);
      }
    } catch (err) {
      console.error('Failed to send test alert:', err);
    }
  };

  const handleDownloadCsv = () => {
    if (!summary?.teams) return;
    const csvContent = exportShowbackToCsv(summary.teams);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `finpilot-team-quotas-showback-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  // Filtered teams list
  const filteredTeams = (summary?.teams || []).filter((team) => {
    if (selectedStatusFilter === 'all') return true;
    return team.status === selectedStatusFilter;
  });

  // SVG Burn-Down Chart Scaling
  const burnDownPoints = summary?.burnDownSeries || [];
  const maxSpendVal = Math.max(
    summary?.totalOrgQuotaUsd || 30000,
    ...burnDownPoints.map((p) => Math.max(p.actualBurnUsd, p.idealBurnUsd, p.projectedBurnUsd))
  ) * 1.15;

  const chartWidth = 760;
  const chartHeight = 240;
  const padX = 45;
  const padY = 25;

  const getX = (index: number) =>
    padX + (index / (burnDownPoints.length - 1 || 1)) * (chartWidth - padX * 2);

  const getY = (val: number) =>
    chartHeight - padY - (val / (maxSpendVal || 1)) * (chartHeight - padY * 2);

  const idealPath = burnDownPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(p.idealBurnUsd)}`)
    .join(' ');

  const actualPath = burnDownPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(p.actualBurnUsd)}`)
    .join(' ');

  const ceilingY = getY(summary?.totalOrgQuotaUsd || 30000);

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 p-6 lg:p-8">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-indigo-500/20 via-blue-500/20 to-purple-500/20 border border-indigo-500/30 shadow-lg shadow-indigo-500/10">
              <Sliders className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  FinOps Team Budget & Showback Quotas
                </h1>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/25 font-semibold">
                  Dual-Threshold Guard
                </span>
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Enforce departmental cloud spend quotas, 80% soft warning / 100% hard breach sirens, and 30-day burn-down trajectories.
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
            onClick={handleDownloadCsv}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-all"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            Export CSV Showback
          </button>
          <button
            onClick={() => setIsDrawerOpen(true)}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-all"
          >
            <FileCode className="w-3.5 h-3.5 text-purple-400" />
            Terraform Budgets
          </button>
          <button
            onClick={fetchQuotas}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-500/20 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* ── Toast Notification Banner ────────────────────────────────────────── */}
      {alertSuccessMsg && (
        <div className="mt-4 p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/40 shadow-lg flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2.5 text-xs text-emerald-300 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{alertSuccessMsg}</span>
          </div>
          <button
            onClick={() => setAlertSuccessMsg(null)}
            className="text-emerald-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── Top 4 KPI Metrics ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {/* Total Organization Quota */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-slate-800/80 relative overflow-hidden group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Total Org Monthly Quota</span>
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-white tracking-tight font-mono">
              ${summary?.totalOrgQuotaUsd?.toLocaleString() || '30,000.00'}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-400 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-slate-500" />
            <span>Allocated across {summary?.teams.length || 4} business units</span>
          </div>
        </div>

        {/* Current Month-to-Date Spend */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-cyan-500/30 relative overflow-hidden group hover:border-cyan-500/50 transition-all">
          <div className="flex items-center justify-between text-xs text-cyan-400 font-medium">
            <span>Total Consumed Spend (MTD)</span>
            <div className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400">
              <PieChart className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-cyan-400 tracking-tight font-mono">
              ${summary?.totalOrgSpendUsd?.toLocaleString() || '28,450.00'}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-1 text-xs text-cyan-400/80 font-medium">
            <span>Utilization:</span>
            <span className="font-semibold text-white">
              {summary?.totalOrgUtilizationPercent || 94.8}%
            </span>
            <span>of monthly quota</span>
          </div>
        </div>

        {/* Department Health Radar */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-amber-500/30 relative overflow-hidden group hover:border-amber-500/50 transition-all">
          <div className="flex items-center justify-between text-xs text-amber-400 font-medium">
            <span>Department Status Radar</span>
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-amber-400 tracking-tight font-mono">
              {summary?.breachedTeamsCount || 1} Breached
            </span>
            <span className="text-xs text-slate-400">/ {summary?.warningTeamsCount || 2} Warn</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            {summary?.healthyTeamsCount || 1} team within safe 80% boundary
          </div>
        </div>

        {/* Net Organization Buffer */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-emerald-500/30 relative overflow-hidden group hover:border-emerald-500/50 transition-all">
          <div className="flex items-center justify-between text-xs text-emerald-400 font-medium">
            <span>Net Quota Runway Buffer</span>
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-emerald-400 tracking-tight font-mono">
              +${summary?.netVarianceUsd?.toLocaleString() || '1,550.00'}
            </span>
          </div>
          <div className="mt-2 text-xs text-emerald-400/80">
            Unallocated organization safety headroom
          </div>
        </div>
      </div>

      {/* ── 30-Day Showback Burn-Down Chart ───────────────────────────────────── */}
      <div className="mt-8 bg-[#0c1220] border border-slate-800/80 rounded-xl p-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-indigo-400" />
              30-Day Organization Spend Burn-Down Trajectory
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Tracks actual cumulative cloud burn against linear planned quota consumption ($1,000/day pace).
            </p>
          </div>

          {/* Chart Legend */}
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-0.5 bg-cyan-400" />
              <span className="text-cyan-400">Actual Spend ($28,450 MTD)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-0.5 border-t border-dashed border-slate-400" />
              <span className="text-slate-300">Ideal Linear Pace</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-0.5 border-t-2 border-dashed border-red-500" />
              <span className="text-red-400">Quota Ceiling ($30,000)</span>
            </div>
          </div>
        </div>

        {/* Responsive SVG Chart */}
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="w-full h-60 text-slate-400"
          >
            {/* Grid lines */}
            <line
              x1={padX}
              y1={padY}
              x2={chartWidth - padX}
              y2={padY}
              stroke="#1e293b"
              strokeDasharray="4 4"
            />
            <line
              x1={padX}
              y1={chartHeight / 2}
              x2={chartWidth - padX}
              y2={chartHeight / 2}
              stroke="#1e293b"
              strokeDasharray="4 4"
            />
            <line
              x1={padX}
              y1={chartHeight - padY}
              x2={chartWidth - padX}
              y2={chartHeight - padY}
              stroke="#334155"
            />

            {/* Quota Ceiling Line */}
            <line
              x1={padX}
              y1={ceilingY}
              x2={chartWidth - padX}
              y2={ceilingY}
              stroke="#ef4444"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <text
              x={chartWidth - padX - 10}
              y={ceilingY - 6}
              fill="#ef4444"
              fontSize="10"
              textAnchor="end"
              fontWeight="bold"
            >
              $30,000 Quota Limit
            </text>

            {/* Ideal Pace Path (Dashed) */}
            <path
              d={idealPath}
              fill="none"
              stroke="#94a3b8"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />

            {/* Actual Cumulative Path (Cyan Solid) */}
            <path
              d={actualPath}
              fill="none"
              stroke="#22d3ee"
              strokeWidth="2.5"
            />

            {/* Axes Labels */}
            <text x={padX} y={chartHeight - 8} fill="#64748b" fontSize="10">
              Day 1
            </text>
            <text x={chartWidth / 2} y={chartHeight - 8} fill="#64748b" fontSize="10" textAnchor="middle">
              Day 15
            </text>
            <text x={chartWidth - padX} y={chartHeight - 8} fill="#64748b" fontSize="10" textAnchor="end">
              Day 30 (Month-End)
            </text>
          </svg>
        </div>
      </div>

      {/* ── Departmental Team Quotas & Showback ───────────────────────────────── */}
      <div className="mt-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-400" />
              Departmental Quota Allocation & Showback Ledger
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Dual-threshold status tracking per business unit with live cost-center tag enforcement.
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg p-1 text-xs">
            <button
              onClick={() => setSelectedStatusFilter('all')}
              className={`px-3 py-1 rounded font-semibold transition-all ${
                selectedStatusFilter === 'all'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              All Teams ({summary?.teams.length || 0})
            </button>
            <button
              onClick={() => setSelectedStatusFilter('breached')}
              className={`px-3 py-1 rounded font-semibold transition-all ${
                selectedStatusFilter === 'breached'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Breached ({summary?.breachedTeamsCount || 0})
            </button>
            <button
              onClick={() => setSelectedStatusFilter('warning')}
              className={`px-3 py-1 rounded font-semibold transition-all ${
                selectedStatusFilter === 'warning'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Warning ({summary?.warningTeamsCount || 0})
            </button>
            <button
              onClick={() => setSelectedStatusFilter('healthy')}
              className={`px-3 py-1 rounded font-semibold transition-all ${
                selectedStatusFilter === 'healthy'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Healthy ({summary?.healthyTeamsCount || 0})
            </button>
          </div>
        </div>

        {/* Teams Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTeams.length === 0 ? (
            <div className="col-span-full py-12 px-4 text-center rounded-xl bg-slate-900/30 border border-slate-800">
              <Users className="w-8 h-8 text-slate-600 mx-auto mb-3" />
              <div className="text-sm font-medium text-slate-300">No departmental team quotas configured</div>
              <div className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                No active quota showback allocations found. Configure your business units and budgets based on AWS Cost Allocation Tags.
              </div>
            </div>
          ) : (
            filteredTeams.map((team) => {
            const isBreached = team.status === 'breached';
            const isWarning = team.status === 'warning';

            return (
              <div
                key={team.id}
                className={`p-5 rounded-xl bg-[#0c1220] border transition-all ${
                  isBreached
                    ? 'border-rose-500/50 shadow-lg shadow-rose-950/20'
                    : isWarning
                    ? 'border-amber-500/40 shadow-lg shadow-amber-950/10'
                    : 'border-slate-800/80 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-white">{team.teamName}</h3>
                      <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-slate-800 text-slate-300 border border-slate-700">
                        {team.costCenter}
                      </span>
                    </div>
                    <div className="flex items-center flex-wrap gap-2 mt-1">
                      <p className="text-xs text-slate-400">
                        Lead: <span className="text-slate-300 font-medium">{team.departmentHead}</span>
                      </p>
                      {team.awsAccountIds && team.awsAccountIds.length > 0 && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                          Account: {team.awsAccountIds[0]}
                        </span>
                      )}
                    </div>
                  </div>

                  <span
                    className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider border ${
                      isBreached
                        ? 'bg-rose-500/20 text-rose-400 border-rose-500/40 animate-pulse'
                        : isWarning
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    }`}
                  >
                    {team.status}
                  </span>
                </div>

                {/* Quota vs Spend Numbers */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-3 border-t border-slate-800/60">
                  <div>
                    <div className="text-[11px] text-slate-500">Allocated Quota</div>
                    <div className="text-sm font-bold text-white font-mono mt-0.5">
                      ${team.allocatedMonthlyQuotaUsd.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Current Spend</div>
                    <div className="text-sm font-bold text-cyan-400 font-mono mt-0.5">
                      ${team.currentMonthSpendUsd.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Variance</div>
                    <div
                      className={`text-sm font-bold font-mono mt-0.5 ${
                        team.varianceUsd < 0 ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    >
                      {team.varianceUsd < 0
                        ? `-$${Math.abs(team.varianceUsd).toLocaleString()}`
                        : `+$${team.varianceUsd.toLocaleString()}`}
                    </div>
                  </div>
                </div>

                {/* Dual-Threshold Progress Bar */}
                <div className="mt-4">
                  <div className="flex justify-between text-[11px] text-slate-400 mb-1.5 font-medium">
                    <span>
                      Quota Consumed: <strong className="text-white">{team.utilizationPercent}%</strong>
                    </span>
                    <span>
                      Daily Burn: <strong className="text-slate-300">${team.burnRateDailyUsd}/day</strong>
                    </span>
                  </div>

                  <div className="relative w-full h-3 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                    {/* Progress Bar Fill */}
                    <div
                      className={`h-full transition-all duration-500 rounded-full ${
                        isBreached
                          ? 'bg-gradient-to-r from-rose-600 to-red-500'
                          : isWarning
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                          : 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                      }`}
                      style={{ width: `${Math.min(100, team.utilizationPercent)}%` }}
                    />
                  </div>

                  {/* Threshold Legend Markers */}
                  <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
                    <span>0%</span>
                    <span className="text-amber-400/80">Soft Limit: {team.softLimitPercent}%</span>
                    <span className="text-rose-400/80">Hard Cap: {team.hardLimitPercent}%</span>
                  </div>
                </div>

                {/* Recent Alert Snippet */}
                {team.recentAlertEvent && (
                  <div className="mt-3.5 p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 text-[11px] text-slate-300 flex items-center justify-between">
                    <div className="flex items-center gap-2 truncate">
                      <Bell className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="truncate">{team.recentAlertEvent.payloadSnippet}</span>
                    </div>
                    <span className="text-[10px] text-slate-500 shrink-0 ml-2">
                      {team.recentAlertEvent.channel}
                    </span>
                  </div>
                )}

                {/* Card Actions */}
                <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between">
                  <div className="text-[11px] text-slate-500">
                    Slack: <span className="text-slate-400">{team.slackChannel}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleTestAlert(team)}
                      className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold border border-slate-700 transition-colors flex items-center gap-1"
                      title="Dispatch simulated test notification"
                    >
                      <Send className="w-3 h-3 text-cyan-400" />
                      Test Alert
                    </button>
                    <button
                      onClick={() => openEditModal(team)}
                      className="px-2.5 py-1 rounded bg-indigo-600/80 hover:bg-indigo-600 text-white text-xs font-semibold transition-colors"
                    >
                      Edit Quota
                    </button>
                  </div>
                </div>
              </div>
            );
          }))}
        </div>
      </div>

      {/* ── Edit Quota Modal Dialog ───────────────────────────────────────────── */}
      {editingTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="w-full max-w-lg bg-[#0c1220] border border-slate-700 rounded-xl p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Sliders className="w-5 h-5 text-indigo-400" />
                <h3 className="text-lg font-bold text-white">
                  Adjust Quota: {editingTeam.teamName}
                </h3>
              </div>
              <button
                onClick={() => setEditingTeam(null)}
                className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveQuota} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Allocated Monthly Quota (USD)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs text-slate-400">$</span>
                  <input
                    type="number"
                    step="100"
                    min="500"
                    value={editQuotaAmount}
                    onChange={(e) => setEditQuotaAmount(parseFloat(e.target.value) || 0)}
                    className="w-full pl-7 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500 font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Soft Warning Threshold (%)
                  </label>
                  <input
                    type="number"
                    min="50"
                    max="95"
                    value={editSoftLimit}
                    onChange={(e) => setEditSoftLimit(parseInt(e.target.value) || 80)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Hard Breach Threshold (%)
                  </label>
                  <input
                    type="number"
                    min="95"
                    max="150"
                    value={editHardLimit}
                    onChange={(e) => setEditHardLimit(parseInt(e.target.value) || 100)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Department Head
                </label>
                <input
                  type="text"
                  value={editDepartmentHead}
                  onChange={(e) => setEditDepartmentHead(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Slack Notification Channel
                </label>
                <input
                  type="text"
                  value={editSlackChannel}
                  onChange={(e) => setEditSlackChannel(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Notification Email
                </label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingTeam(null)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 transition-all"
                >
                  {isSubmitting ? 'Saving...' : 'Save Quota Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Slide-Over Drawer for AWS Budgets Terraform & CLI ──────────────────── */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-2xl bg-[#0c1220] border-l border-slate-800 h-full overflow-y-auto p-6 flex flex-col justify-between shadow-2xl">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <FileCode className="w-5 h-5 text-purple-400" />
                  <h3 className="text-lg font-bold text-white">
                    Terraform Departmental Budgets
                  </h3>
                </div>
                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Terraform Blueprint */}
              <div className="mt-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                    <FileCode className="w-4 h-4 text-purple-400" />
                    <span>Terraform Tag-Filtered aws_budgets_budget</span>
                  </div>
                  <button
                    onClick={() =>
                      copyToClipboard(
                        generateTerraformOrgBudgets(summary?.teams || []),
                        'tf-quotas'
                      )
                    }
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                  >
                    {copiedKey === 'tf-quotas' ? (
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
                  {generateTerraformOrgBudgets(summary?.teams || [])}
                </pre>
              </div>

              {/* AWS CLI Command */}
              <div className="mt-5">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                    <Sliders className="w-4 h-4 text-cyan-400" />
                    <span>AWS CLI Command</span>
                  </div>
                  <button
                    onClick={() =>
                      copyToClipboard(generateCliOrgBudgetCommand(), 'cli-quotas')
                    }
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                  >
                    {copiedKey === 'cli-quotas' ? (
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
                  {generateCliOrgBudgetCommand()}
                </pre>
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
