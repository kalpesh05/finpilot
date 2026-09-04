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

export default function AnomaliesPage() {
  const [summary, setSummary] = useState<AnomalySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterSeverity, setFilterSeverity] = useState<'all' | 'critical' | 'high' | 'medium'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    loadAnomalies();
  }, []);

  async function loadAnomalies() {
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

  const handleUpdateStatus = async (incidentId: string, newStatus: string) => {
    setUpdatingId(incidentId);
    try {
      await fetch('/api/anomalies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ incidentId, status: newStatus }),
      });

      setSummary((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          incidents: prev.incidents.map((inc) =>
            inc.id === incidentId ? { ...inc, status: newStatus as any } : inc
          ),
        };
      });
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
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
      <div className="max-w-5xl mx-auto p-8 text-center text-slate-400 text-xs">
        Unable to load cost anomaly incidents.
      </div>
    );
  }

  const filteredIncidents = summary.incidents.filter((inc) => {
    if (filterSeverity === 'all') return true;
    return inc.severity === filterSeverity;
  });

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-32">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-rose-950/40 via-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Statistical Anomaly & Spend Spike Hunter</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Real-Time Cost Anomaly Detector
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-2xl">
              Monitors daily service spend deviations using moving standard deviation algorithms (Z-score &gt; 2.0&sigma;). 
              Detects runaway scripts, uncompressed data egress, and un-terminated GPU instances before month-end billing surprises.
            </p>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 text-right space-y-0.5 shrink-0">
            <span className="text-[11px] font-semibold text-slate-400">Projected Monthly Risk</span>
            <div className="text-2xl font-black text-rose-400 font-mono">
              +${summary.totalProjectedMonthlyRiskUsd.toLocaleString()}
            </div>
            <span className="text-[10px] text-slate-500">Based on active daily deviation rate</span>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-1">
          <span className="text-xs font-semibold text-slate-400">Active Cost Anomalies</span>
          <div className="text-2xl font-black text-white font-mono">
            {summary.activeIncidentsCount}
          </div>
          <span className="text-[11px] text-slate-500">Unresolved spend surges</span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-1">
          <span className="text-xs font-semibold text-slate-400">Daily Financial Exposure</span>
          <div className="text-2xl font-black text-rose-400 font-mono">
            +${summary.totalDailyRiskUsd.toFixed(2)}/day
          </div>
          <span className="text-[11px] text-slate-500">Extra daily spend over baseline</span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-1">
          <span className="text-xs font-semibold text-slate-400">Critical Outliers</span>
          <div className="text-2xl font-black text-rose-500 font-mono">
            {summary.criticalCount}
          </div>
          <span className="text-[11px] text-rose-400/80">&gt; 3.0&sigma; statistical deviation</span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-1">
          <span className="text-xs font-semibold text-slate-400">Statistical Baseline</span>
          <div className="text-2xl font-black text-emerald-400 font-mono">
            7-Day
          </div>
          <span className="text-[11px] text-slate-500">Moving average (&mu;) window</span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div className="flex items-center space-x-2 text-xs font-semibold">
          <button
            onClick={() => setFilterSeverity('all')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              filterSeverity === 'all'
                ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            All Anomalies ({summary.incidents.length})
          </button>
          <button
            onClick={() => setFilterSeverity('critical')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              filterSeverity === 'critical'
                ? 'bg-rose-600/15 text-rose-400 border border-rose-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Critical Only ({summary.criticalCount})
          </button>
          <button
            onClick={() => setFilterSeverity('high')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              filterSeverity === 'high'
                ? 'bg-amber-600/15 text-amber-400 border border-amber-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            High ({summary.highCount})
          </button>
        </div>

        <button
          onClick={() => {
            setLoading(true);
            loadAnomalies();
          }}
          className="text-xs text-slate-400 hover:text-white flex items-center space-x-1"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Detection</span>
        </button>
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
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      incident.severity === 'critical'
                        ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                        : incident.severity === 'high'
                        ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                        : 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                    }`}
                  >
                    {incident.severity} Anomaly
                  </span>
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
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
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

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 space-y-0.5">
                <span className="text-[10px] text-purple-400 uppercase font-sans font-semibold">Statistical Z-Score</span>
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
              <div className="space-y-1 pt-1">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-semibold flex items-center space-x-1">
                    <Terminal className="w-3.5 h-3.5 text-blue-400" />
                    <span>Immediate AWS CLI Remediation Command</span>
                  </span>
                  <button
                    onClick={() => handleCopy(incident.id, incident.actionableCli!)}
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors flex items-center space-x-1 text-[11px]"
                  >
                    {copiedId === incident.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedId === incident.id ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-mono text-cyan-300 overflow-x-auto">
                  <code>{incident.actionableCli}</code>
                </pre>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
