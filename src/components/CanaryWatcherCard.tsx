'use client';

import React, { useState } from 'react';
import { CanaryExecution, CanarySummary } from '@/lib/canary/types';
import { 
  ShieldCheck, 
  ShieldAlert, 
  Clock, 
  Activity, 
  Zap, 
  RotateCcw, 
  AlertTriangle, 
  CheckCircle2, 
  Server, 
  ChevronDown, 
  ChevronUp, 
  Radio, 
  Flame, 
  Check, 
  Sparkles,
  Lock,
  Loader2
} from 'lucide-react';

interface CanaryWatcherCardProps {
  initialSummary: CanarySummary;
}

export function CanaryWatcherCard({ initialSummary }: CanaryWatcherCardProps) {
  const [canaries, setCanaries] = useState<CanaryExecution[]>(initialSummary.canaries);
  const [selectedCanaryId, setSelectedCanaryId] = useState<string>(
    initialSummary.canaries.find((c) => c.status === 'active_monitoring')?.id || initialSummary.canaries[0]?.id || ''
  );
  const [isSimulating, setIsSimulating] = useState(false);
  const [expandedPostMortem, setExpandedPostMortem] = useState(true);

  const selectedCanary = canaries.find((c) => c.id === selectedCanaryId) || canaries[0];

  const [isPollingCw, setIsPollingCw] = useState(false);

  const handleSimulateAnomaly = async (canaryId: string, anomalyType: '5xx_spike' | 'latency_spike') => {
    setIsSimulating(true);
    try {
      const res = await fetch(`/api/canary/${canaryId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'simulate_anomaly', anomalyType }),
      });
      const data = await res.json();
      if (data.success && data.canary) {
        setCanaries((prev) =>
          prev.map((c) => (c.id === canaryId ? data.canary : c))
        );
      }
    } catch (e) {
      console.error('Failed to simulate canary anomaly:', e);
    } finally {
      setIsSimulating(false);
    }
  };

  const handlePollCloudWatch = async (canaryId: string) => {
    setIsPollingCw(true);
    try {
      const res = await fetch(`/api/canary/${canaryId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'poll_cloudwatch' }),
      });
      const data = await res.json();
      if (data.success && data.canary) {
        setCanaries((prev) =>
          prev.map((c) => (c.id === canaryId ? data.canary : c))
        );
      }
    } catch (e) {
      console.error('Failed to poll CloudWatch canary metrics:', e);
    } finally {
      setIsPollingCw(false);
    }
  };

  const handleManualRollback = async (canaryId: string) => {
    if (!window.confirm('Are you sure you want to trigger an immediate zero-downtime rollback for this canary? Traffic will be reverted to legacy configuration.')) {
      return;
    }
    setIsSimulating(true);
    try {
      const res = await fetch(`/api/canary/${canaryId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'manual_rollback', reason: 'Emergency rollback requested by Cloud Architect' }),
      });
      const data = await res.json();
      if (data.success && data.canary) {
        setCanaries((prev) =>
          prev.map((c) => (c.id === canaryId ? data.canary : c))
        );
      }
    } catch (e) {
      console.error('Failed to execute manual rollback:', e);
    } finally {
      setIsSimulating(false);
    }
  };

  const getStatusBadge = (status: CanaryExecution['status']) => {
    switch (status) {
      case 'active_monitoring':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 animate-pulse">
            <Radio className="w-3.5 h-3.5 text-cyan-400" />
            Active 60m Watcher
          </span>
        );
      case 'healthy_certified':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Certified Production-Stable
          </span>
        );
      case 'auto_rolled_back':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
            <RotateCcw className="w-3.5 h-3.5 text-rose-400" />
            Auto-Rolled Back (Self-Healed)
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner KPI Cards */}
      <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900/95 to-indigo-950/40 border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1 rounded bg-indigo-500/20 text-indigo-400">
                <Activity className="w-4 h-4" />
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                Level 5 No-Ops Guard
              </span>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              60-Minute Autonomous Canary Watcher &amp; Self-Healing Guard
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Continuously verifies p99 latency, 5xx error rates, and host health post-deployment. Reverts traffic automatically in &lt;45s if anomalies arise.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-4 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Active Watchers</span>
              <span className="text-xl font-bold text-cyan-400">
                {canaries.filter((c) => c.status === 'active_monitoring').length}
              </span>
            </div>
            <div className="px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center">
              <span className="text-[10px] uppercase font-bold text-emerald-400 block">Certified Stable</span>
              <span className="text-xl font-bold text-emerald-400">
                {canaries.filter((c) => c.status === 'healthy_certified').length}
              </span>
            </div>
            <div className="px-4 py-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-center">
              <span className="text-[10px] uppercase font-bold text-rose-400 block">Self-Healed</span>
              <span className="text-xl font-bold text-rose-400">
                {canaries.filter((c) => c.status === 'auto_rolled_back').length}
              </span>
            </div>
          </div>
        </div>

        {/* Canary Selector Tabs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-5">
          {canaries.map((c) => {
            const isSelected = c.id === selectedCanaryId;

            return (
              <button
                key={c.id}
                onClick={() => setSelectedCanaryId(c.id)}
                className={`p-4 rounded-xl text-left transition-all border flex flex-col justify-between ${
                  isSelected
                    ? 'bg-slate-800/90 border-indigo-500/60 shadow-lg shadow-indigo-950/40'
                    : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700/80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                      {c.resourceType.replace(/_/g, ' ')}
                    </span>
                    {getStatusBadge(c.status)}
                  </div>

                  <h4 className="text-sm font-semibold text-white truncate">
                    {c.resourceName}
                  </h4>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">
                    {c.targetSpec}
                  </p>
                </div>

                <div className="mt-4 pt-2 border-t border-slate-800/80">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-500">Canary Progress</span>
                    <span className="font-mono text-slate-300 font-semibold">{c.progressPercent}% (60m)</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        c.status === 'auto_rolled_back'
                          ? 'bg-rose-500'
                          : c.status === 'healthy_certified'
                          ? 'bg-emerald-500'
                          : 'bg-cyan-500'
                      }`}
                      style={{ width: `${c.progressPercent}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Canary Deep HUD */}
      {selectedCanary && (
        <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 shadow-xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-1">
                {getStatusBadge(selectedCanary.status)}
                {selectedCanary.isLiveAwsPolled && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                    Live CloudWatch Synced
                  </span>
                )}
                <span className="text-xs text-slate-400">&bull;</span>
                <span className="text-xs font-mono text-slate-300">ID: {selectedCanary.resourceId}</span>
                <span className="text-xs text-slate-400">&bull;</span>
                <span className="text-xs text-slate-400">Region: {selectedCanary.region}</span>
              </div>
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <span>{selectedCanary.resourceName}</span>
                <span className="text-xs font-normal text-slate-400">({selectedCanary.sourceSpec} &rarr; {selectedCanary.targetSpec})</span>
              </h3>
            </div>

            {/* Test Simulation Controls */}
            {selectedCanary.status === 'active_monitoring' && (
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => handlePollCloudWatch(selectedCanary.id)}
                  disabled={isPollingCw}
                  className="px-3.5 py-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-semibold transition-all inline-flex items-center gap-1.5 shadow-sm"
                  title="Query real AWS CloudWatch telemetry for this canary resource right now"
                >
                  {isPollingCw ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Activity className="w-3.5 h-3.5 text-cyan-400" />
                  )}
                  Poll CloudWatch
                </button>

                <button
                  onClick={() => handleSimulateAnomaly(selectedCanary.id, '5xx_spike')}
                  disabled={isSimulating}
                  className="px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold transition-all inline-flex items-center gap-1.5 shadow-sm"
                  title="Simulate a 5xx error surge to test automated self-healing rollback"
                >
                  {isSimulating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Flame className="w-3.5 h-3.5 text-rose-400" />
                  )}
                  Simulate 5xx Spike
                </button>

                <button
                  onClick={() => handleManualRollback(selectedCanary.id)}
                  disabled={isSimulating}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold transition-all inline-flex items-center gap-1.5 shadow-sm"
                  title="Emergency manual trigger: Immediately revert traffic to verified baseline"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                  Instant Rollback
                </button>
              </div>
            )}
          </div>

          {/* Telemetry Metric HUD Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Application 5xx Error Rate
              </span>
              <div className="text-xl font-extrabold text-white mt-1 flex items-baseline gap-1">
                <span className={selectedCanary.anomaly?.metric === '5xx_error_rate' ? 'text-rose-400' : 'text-emerald-400'}>
                  {selectedCanary.telemetrySamples.slice(-1)[0]?.errorRate5xxPct.toFixed(2)}%
                </span>
                <span className="text-[10px] text-slate-500 font-normal">
                  (Baseline: {selectedCanary.baselineMetrics.errorRate5xxPct}%)
                </span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-0.5">Threshold: &le; +0.20% delta</span>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                p99 Target Latency
              </span>
              <div className="text-xl font-extrabold text-white mt-1 flex items-baseline gap-1">
                <span className={selectedCanary.anomaly?.metric === 'p99_latency' ? 'text-rose-400' : 'text-cyan-400'}>
                  {selectedCanary.telemetrySamples.slice(-1)[0]?.p99LatencyMs.toFixed(1)}ms
                </span>
                <span className="text-[10px] text-slate-500 font-normal">
                  (Baseline: {selectedCanary.baselineMetrics.p99LatencyMs}ms)
                </span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-0.5">Threshold: &le; +25% degradation</span>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Target Group Health
              </span>
              <div className="text-xl font-extrabold text-emerald-400 mt-1">
                {selectedCanary.telemetrySamples.slice(-1)[0]?.healthyHostCount} Healthy Hosts
              </div>
              <span className="text-[10px] text-slate-500 block mt-0.5">0 unhealthy instances</span>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                72-Hour Safety Hold
              </span>
              <div className="text-base font-extrabold text-amber-400 mt-1 flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-amber-400" />
                <span>Original State Held</span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-0.5">Instant rollback guaranteed</span>
            </div>
          </div>

          {/* Rollback Alert / Incident Post-Mortem Box */}
          {selectedCanary.status === 'auto_rolled_back' && selectedCanary.rollback && (
            <div className="p-5 rounded-xl bg-rose-950/20 border border-rose-500/40 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400">
                    <ShieldAlert className="w-5 h-5" />
                  </span>
                  <div>
                    <h4 className="text-sm font-bold text-white">
                      Automated Self-Healing Circuit Breaker Activated
                    </h4>
                    <span className="text-xs text-rose-300">
                      Zero customer impact &bull; Traffic reverted in {selectedCanary.rollback.rollbackDurationSec} seconds
                    </span>
                  </div>
                </div>

                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  REVERTED_SUCCESSFULLY
                </span>
              </div>

              <div className="p-3 rounded-lg bg-slate-950/80 border border-rose-500/20 text-xs space-y-1.5">
                <div className="text-slate-300 font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  <span>Root Cause Anomaly:</span>
                  <span className="font-mono text-rose-400">{selectedCanary.anomaly?.thresholdExceeded}</span>
                </div>
                <p className="text-slate-400 leading-relaxed font-sans">
                  {selectedCanary.anomaly?.reason}
                </p>
              </div>

              <div className="text-xs text-slate-300 leading-relaxed bg-slate-950/50 p-3 rounded-lg border border-slate-800">
                <div className="font-semibold text-white mb-1 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Automated SRE Action Post-Mortem:</span>
                </div>
                {selectedCanary.rollback.postMortemSummary}
              </div>
            </div>
          )}

          {/* Certified Healthy Box */}
          {selectedCanary.status === 'healthy_certified' && (
            <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <div>
                  <h4 className="text-sm font-bold text-white">
                    60-Minute Canary Certified Production-Stable
                  </h4>
                  <p className="text-xs text-emerald-300/80">
                    Observed 60 consecutive minutes with zero 5xx error spikes or latency regressions. Legacy resource queued for 72h cleanup.
                  </p>
                </div>
              </div>

              <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                100% HEALTHY
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
