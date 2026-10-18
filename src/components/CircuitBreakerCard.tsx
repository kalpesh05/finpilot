'use client';

import React, { useState } from 'react';
import { 
  CircuitBreakerSummary, 
  RunawayIncident, 
  RunawayAnomalyType 
} from '@/lib/circuit-breaker/types';
import { 
  ShieldAlert, 
  ShieldCheck, 
  Zap, 
  Flame, 
  Server, 
  RotateCcw, 
  AlertTriangle, 
  CheckCircle2, 
  Terminal, 
  Lock, 
  Unlock, 
  Sparkles, 
  Clock, 
  Loader2,
  DollarSign
} from 'lucide-react';

interface CircuitBreakerCardProps {
  initialSummary: CircuitBreakerSummary;
}

export function CircuitBreakerCard({ initialSummary }: CircuitBreakerCardProps) {
  const [incidents, setIncidents] = useState<RunawayIncident[]>(initialSummary.incidents);
  const [isSimulating, setIsSimulating] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const quarantinedCount = incidents.filter((i) => i.status === 'quarantined').length;
  const totalContained = incidents.reduce((sum, i) => sum + i.blastRadiusContainedDollars, 0);

  const handleSimulate = async (anomalyType: RunawayAnomalyType) => {
    setIsSimulating(anomalyType);
    try {
      const res = await fetch('/api/circuit-breaker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'simulate_spike', anomalyType }),
      });
      const data = await res.json();
      if (data.success && data.incident) {
        setIncidents((prev) => [data.incident, ...prev]);
      }
    } catch (e) {
      console.error('Failed to simulate runaway spend spike:', e);
    } finally {
      setIsSimulating(null);
    }
  };

  const handleToggleQuarantine = async (incidentId: string, currentStatus: string) => {
    setActionLoadingId(incidentId);
    const action = currentStatus === 'quarantined' ? 'release' : 'quarantine';
    try {
      const res = await fetch(`/api/circuit-breaker/${incidentId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (data.success && data.incident) {
        setIncidents((prev) =>
          prev.map((i) => (i.id === incidentId ? data.incident : i))
        );
      }
    } catch (e) {
      console.error('Failed to update incident quarantine:', e);
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner KPI Cards */}
      <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900/95 to-rose-950/40 border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1 rounded bg-rose-500/20 text-rose-400">
                <ShieldAlert className="w-4 h-4" />
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-rose-400">
                Level 5 Autonomous Emergency Sentinel
              </span>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              Real-Time Runaway Spend Circuit Breaker
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Continuous 5-minute telemetry watchdog. Automatically quarantines infinite Lambda loops, rogue GPU cryptominers, and leaked credentials in &lt;30s.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-4 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Guard Status</span>
              <span className="text-sm font-bold text-emerald-400 flex items-center gap-1 justify-center mt-1">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>ARMED</span>
              </span>
            </div>
            <div className="px-4 py-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-center">
              <span className="text-[10px] uppercase font-bold text-rose-400 block">Quarantined</span>
              <span className="text-2xl font-black text-rose-400">
                {quarantinedCount}
              </span>
            </div>
            <div className="px-4 py-2 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Contained Loss</span>
              <span className="text-2xl font-black text-emerald-400">
                ${totalContained.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Real-Time Live Test Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-5">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Test Emergency Circuit Breaker:</span>
            <button
              onClick={() => handleSimulate('lambda_infinite_recursion')}
              disabled={Boolean(isSimulating)}
              className="px-3.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold transition-all flex items-center gap-1.5"
            >
              {isSimulating === 'lambda_infinite_recursion' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Flame className="w-3.5 h-3.5 text-rose-400" />
              )}
              <span>Simulate Lambda Loop Spike</span>
            </button>
            <button
              onClick={() => handleSimulate('rogue_gpu_crypto_spike')}
              disabled={Boolean(isSimulating)}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold transition-all flex items-center gap-1.5"
            >
              {isSimulating === 'rogue_gpu_crypto_spike' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Server className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span>Simulate Rogue GPU Launch</span>
            </button>
          </div>

          <div className="text-[11px] text-slate-400 flex items-center gap-2 font-mono">
            <span>MTTC: <strong>24s</strong></span>
            <span>&bull;</span>
            <span>Surge Threshold: <strong>&ge; 300%</strong></span>
          </div>
        </div>
      </div>

      {/* Incident Stream List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <span>Quarantine &amp; Incident Action Stream</span>
          </h3>
          <span className="text-xs text-slate-400">
            {incidents.length} Incident(s) Logged
          </span>
        </div>

        <div className="space-y-4">
          {incidents.map((incident) => {
            const isBusy = actionLoadingId === incident.id;
            const isQuarantined = incident.status === 'quarantined';

            return (
              <div
                key={incident.id}
                className={`p-6 rounded-2xl border shadow-xl transition-all space-y-4 ${
                  isQuarantined
                    ? 'bg-rose-950/20 border-rose-500/40'
                    : 'bg-slate-900/80 border-slate-800'
                }`}
              >
                {/* Header Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                          isQuarantined
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse'
                            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        }`}
                      >
                        {isQuarantined ? 'EMERGENCY QUARANTINED' : 'QUARANTINE RELEASED'}
                      </span>
                      <span className="text-xs text-slate-400">&bull;</span>
                      <span className="text-xs font-mono text-slate-400">{incident.region}</span>
                      <span className="text-xs text-slate-400">&bull;</span>
                      <span className="text-xs text-slate-400">Detected: {new Date(incident.detectedAt).toLocaleTimeString()}</span>
                    </div>

                    <h4 className="text-base font-bold text-white flex items-center gap-2">
                      <span>{incident.title}</span>
                    </h4>
                    <span className="text-xs font-mono text-slate-400 mt-0.5 block truncate max-w-xl">
                      {incident.resourceId}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Surge Rate</span>
                      <span className="text-lg font-black text-rose-400 font-mono">
                        +{incident.surgeFactor}x (${incident.spendRatePerHourUsd.toFixed(2)}/hr)
                      </span>
                    </div>

                    <button
                      onClick={() => handleToggleQuarantine(incident.id, incident.status)}
                      disabled={isBusy}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border shadow-sm ${
                        isQuarantined
                          ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                          : 'bg-rose-600 hover:bg-rose-500 text-white border-rose-500'
                      }`}
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : isQuarantined ? (
                        <Unlock className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Lock className="w-3.5 h-3.5" />
                      )}
                      <span>{isQuarantined ? 'Release Quarantine' : 'Re-Quarantine'}</span>
                    </button>
                  </div>
                </div>

                {/* Metrics Breakdown Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                      Time to Containment
                    </span>
                    <span className="text-lg font-black text-cyan-400 mt-0.5 block">
                      {incident.containmentTimeSec} seconds
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                      Financial Blast Radius Contained
                    </span>
                    <span className="text-lg font-black text-emerald-400 mt-0.5 block">
                      +${incident.blastRadiusContainedDollars.toFixed(0)} saved
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                      Pre-Spike Baseline
                    </span>
                    <span className="text-sm font-bold text-slate-300 mt-1 block">
                      ${incident.baselineSpendPerHourUsd.toFixed(2)}/hr
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                      Enforced AWS Spec
                    </span>
                    <span className="text-xs font-semibold text-rose-300 mt-1 block truncate" title={incident.remediationPayload.targetSpec}>
                      {incident.remediationPayload.targetSpec}
                    </span>
                  </div>
                </div>

                {/* Root Cause & Quarantine Execution Details */}
                <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 text-xs space-y-2">
                  <div className="font-semibold text-slate-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    <span>Root Cause Analysis (RCA):</span>
                  </div>
                  <p className="text-slate-400 leading-relaxed font-sans">
                    {incident.rcaSummary}
                  </p>

                  <div className="pt-2 border-t border-slate-900">
                    <span className="text-slate-500 block mb-1 font-mono text-[11px]">
                      Automated SRE Command Executed in {incident.containmentTimeSec}s:
                    </span>
                    <pre className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 font-mono text-[11px] text-cyan-300 overflow-x-auto">
                      {incident.remediationPayload.commandUsed}
                    </pre>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
