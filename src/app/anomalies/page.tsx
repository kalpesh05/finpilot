'use client';

import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  TrendingUp,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Copy,
  Check,
  Terminal,
  Zap,
  RefreshCw,
  Search,
  Filter,
  DollarSign,
  Loader2,
  ArrowRight
} from 'lucide-react';
import { AnomalySummary, CostAnomalyIncident } from '@/lib/aws/anomaly-hunter';
import EmptyState from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { MetricCard } from '@/components/MetricCard';
import { StatusBadge } from '@/components/StatusBadge';
import { CodeBlock } from '@/components/CodeBlock';
import { useToast } from '@/lib/toast-context';

export default function AnomaliesPage() {
  const [summary, setSummary] = useState<AnomalySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterSeverity, setFilterSeverity] = useState<'all' | 'critical' | 'high' | 'medium'>('all');
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch('/api/anomalies');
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

  const { toast } = useToast();

  const handleUpdateStatus = async (incidentId: string, status: string) => {
    setUpdatingId(incidentId);
    try {
      const res = await fetch('/api/anomalies', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ incidentId, status }),
      });

      if (res.ok) {
        // Optimistically update local state
        setSummary((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            incidents: prev.incidents.map((inc) =>
              inc.id === incidentId ? { ...inc, status: status as any } : inc
            ),
          };
        });
        toast.success(`Incident status updated to "${status}".`, 'Status Updated');
      } else {
        toast.error('Failed to update incident status.', 'Update Error');
      }
    } catch (err) {
      console.error(err);
      toast.error('Network error while updating incident status.', 'Update Failed');
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center text-slate-500 space-x-2 text-xs">
        <Loader2 className="w-5 h-5 animate-spin text-rose-500" />
        <span>Running statistical Z-score cost anomaly detection...</span>
      </div>
    );
  }

  if (!summary) {
    return (
      <EmptyState
        icon={AlertTriangle}
        iconColor="text-rose-400"
        iconBg="bg-rose-500/10 border-rose-500/20"
        title="No Cost Anomalies Detected"
        description="Unable to load anomaly incidents or no active statistical spend spikes have been recorded in the past 30 days."
        primaryAction={{
          label: 'Run Detection Now',
          onClick: () => window.location.reload(),
        }}
      />
    );
  }

  const filteredIncidents = summary.incidents.filter((inc) => {
    if (filterSeverity === 'all') return true;
    return inc.severity === filterSeverity;
  });

  return (
    <div className="space-y-8 tabular-nums">
      {/* Header Banner */}
      <PageHeader
        badge="Statistical Anomaly & Spend Spike Hunter"
        badgeIcon={<AlertTriangle className="w-3.5 h-3.5" />}
        badgeVariant="rose"
        title="Real-Time Cost Anomaly Detector"
        description="Monitors daily service spend deviations using moving standard deviation algorithms (Z-score > 2.0σ). Detects runaway scripts, uncompressed data egress, and un-terminated GPU instances before month-end billing surprises."
        rightWidget={
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 text-right space-y-0.5 shrink-0">
            <span className="text-[11px] font-semibold text-slate-400">Projected Monthly Risk</span>
            <div className="text-2xl font-black text-rose-400 font-mono">
              +${summary.totalProjectedMonthlyRiskUsd.toLocaleString()}
            </div>
            <span className="text-[10px] text-slate-500">Based on active daily deviation rate</span>
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Active Cost Anomalies"
          value={summary.activeIncidentsCount}
          icon={<AlertTriangle className="w-4 h-4" />}
          colorVariant="rose"
          subtext="Unresolved spend surges"
        />

        <MetricCard
          label="Daily Financial Exposure"
          value={`+$${summary.totalDailyRiskUsd.toFixed(2)}/day`}
          icon={<TrendingUp className="w-4 h-4" />}
          colorVariant="rose"
          subtext="Extra daily spend over baseline"
        />

        <MetricCard
          label="Critical Outliers"
          value={summary.criticalCount}
          icon={<ShieldAlert className="w-4 h-4" />}
          colorVariant="rose"
          subtext="Z-score > 3.0σ severe spikes"
        />

        <MetricCard
          label="Analysis Window"
          value={dateRange === '7d' ? '7-Day' : dateRange === '30d' ? '30-Day' : '90-Day'}
          icon={<Clock className="w-4 h-4" />}
          colorVariant="indigo"
          subtext="Moving average (μ) window"
        />
      </div>

      {/* Filter Tabs (Severity + Date Range) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-3 gap-3">
        <div className="flex items-center space-x-2 text-xs font-semibold overflow-x-auto">
          <button
            onClick={() => setFilterSeverity('all')}
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
              filterSeverity === 'all'
                ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            All Anomalies ({summary.incidents.length})
          </button>
          <button
            onClick={() => setFilterSeverity('critical')}
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
              filterSeverity === 'critical'
                ? 'bg-rose-600/15 text-rose-400 border border-rose-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Critical Only ({summary.criticalCount})
          </button>
          <button
            onClick={() => setFilterSeverity('high')}
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
              filterSeverity === 'high'
                ? 'bg-amber-600/15 text-amber-400 border border-amber-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            High ({summary.highCount})
          </button>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <div className="flex items-center space-x-1 p-1 bg-slate-900 border border-slate-800 rounded-xl text-xs">
            {(['7d', '30d', '90d'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setDateRange(r)}
                className={`px-2.5 py-1 rounded-lg font-medium text-[11px] transition-all ${
                  dateRange === r
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {r.toUpperCase()}
              </button>
            ))}
          </div>

          <button
            onClick={() => window.location.reload()}
            className="text-xs text-slate-400 hover:text-white flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Incidents List */}
      <div className="space-y-4">
        {filteredIncidents.map((incident) => (
          <div
            key={incident.id}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm"
          >
            {/* Top Row: Service, Severity, Status */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <StatusBadge
                    status={incident.severity}
                    label={`${incident.severity} Anomaly`}
                  />
                  <span className="text-xs text-slate-400 font-mono">
                    Detected: {incident.detectedDate} &bull; {incident.region}
                  </span>
                </div>
                <h3 className="text-base font-bold text-white">{incident.serviceName}</h3>
                <span className="text-xs text-slate-400 font-mono block">
                  Usage Type: <span className="text-slate-200">{incident.usageType}</span>
                </span>
              </div>

              {/* Status Action Buttons */}
              <div className="flex items-center space-x-2 shrink-0">
                <select
                  value={incident.status}
                  disabled={updatingId === incident.id}
                  onChange={(e) => handleUpdateStatus(incident.id, e.target.value)}
                  className="bg-slate-950 border border-slate-800 text-xs rounded-lg px-2.5 py-1.5 text-slate-200 font-semibold focus:border-blue-500"
                >
                  <option value="active">Active Anomaly</option>
                  <option value="investigating">Investigating</option>
                  <option value="mitigated">Mitigated</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
            </div>

            {/* Metrics Comparison Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 space-y-0.5">
                <span className="text-[10px] text-slate-500 uppercase font-sans font-semibold">Baseline Daily</span>
                <div className="text-sm font-bold text-slate-300">${incident.baselineDailyCostUsd.toFixed(2)}/day</div>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 space-y-0.5">
                <span className="text-[10px] text-rose-400 uppercase font-sans font-semibold">Anomalous Daily</span>
                <div className="text-sm font-bold text-rose-400">${incident.anomalousDailyCostUsd.toFixed(2)}/day</div>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 space-y-0.5">
                <span className="text-[10px] text-amber-400 uppercase font-sans font-semibold">Spike Percentage</span>
                <div className="text-sm font-bold text-amber-400">+{incident.percentageSpike}%</div>
              </div>

              <div
                className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 space-y-0.5 cursor-help"
                title={`Z-score of ${incident.zScore}σ means spend surged ${incident.zScore >= 3.0 ? 'massively (>99.9% statistical anomaly)' : 'significantly (>97.5% statistical outlier)'} compared to the 30-day moving average.`}
              >
                <div className="flex items-center justify-between text-[10px] text-purple-400 uppercase font-sans font-semibold">
                  <span>Z-Score</span>
                  <span className="text-[9px] text-slate-400 font-normal lowercase">
                    {incident.zScore >= 3.0 ? 'extreme' : 'unusual'}
                  </span>
                </div>
                <div className="text-sm font-bold text-purple-400">{incident.zScore}&sigma; deviation</div>
              </div>
            </div>

            {/* Root Cause & Remediation */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80 space-y-1">
                <span className="text-[11px] font-semibold text-rose-400 block">Root-Cause Diagnosis</span>
                <p className="text-slate-300 leading-relaxed">{incident.rootCauseAnalysis}</p>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80 space-y-1">
                <span className="text-[11px] font-semibold text-emerald-400 block">Remediation Playbook</span>
                <p className="text-slate-300 leading-relaxed">{incident.remediationStep}</p>
              </div>
            </div>

            {/* Actionable CLI command if available */}
            {incident.actionableCli && (
              <CodeBlock
                code={incident.actionableCli}
                language="bash"
                title="Immediate AWS CLI Remediation Command"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
