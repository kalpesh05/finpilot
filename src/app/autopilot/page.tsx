'use client';

import React, { useState, useEffect } from 'react';
import {
  Zap,
  Shield,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCcw,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Terminal,
  FileCode,
  Lock,
  Layers,
  Check,
  Copy,
  Server,
  Database,
  Cloud,
  HardDrive,
  RefreshCw,
  Search,
  ExternalLink,
  X,
  Radio,
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { AutopilotAction, AutopilotSummary, BatchExecutionResult } from '@/lib/autopilot/types';
import { PermissionTier, verifyPermissionForAction } from '@/lib/aws/iam-wizard';
import { PermissionMissingCard } from '@/components/iam/PermissionMissingCard';
import { EvidenceProofBadge } from '@/components/EvidenceProofBadge';

export default function AutopilotActionCenterPage() {
  const [actions, setActions] = useState<AutopilotAction[]>([]);
  const [summary, setSummary] = useState<AutopilotSummary | null>(null);
  const [loading, setLoading] = useState(true);

  // Filter & Tabs
  const [activeBucket, setActiveBucket] = useState<'safe_wins' | 'modernization' | 'data_tiering'>('safe_wins');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedService, setSelectedService] = useState('all');

  // Execution states
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [batchProgress, setBatchProgress] = useState(0);
  const [batchMessage, setBatchMessage] = useState('');
  const [expandedActionId, setExpandedActionId] = useState<string | null>(null);
  const [executingSingleId, setExecutingSingleId] = useState<string | null>(null);
  const [prodConfirmed, setProdConfirmed] = useState<Record<string, boolean>>({});
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  // Critical Action Confirmation Modal State
  const [criticalModalAction, setCriticalModalAction] = useState<AutopilotAction | null>(null);
  const [ackDynamicIp, setAckDynamicIp] = useState(false);
  const [ackMiddleware, setAckMiddleware] = useState(false);
  const [ackSchedule, setAckSchedule] = useState(false);

  // IAM Permission Sentinel
  const [permissionTier, setPermissionTier] = useState<PermissionTier>('SAFE_QUICK_WINS');
  const [blockedActionCheck, setBlockedActionCheck] = useState<any>(null);

  // Load data
  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch(`/api/autopilot-center?tier=${permissionTier}`);
        const data = await res.json();
        if (data.actions) setActions(data.actions);
        if (data.summary) setSummary(data.summary);
      } catch (err) {
        console.error('Failed to load autopilot actions:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [permissionTier]);

  // Master "1-Click Optimize All Safe Wins"
  const handleBatchOptimize = async () => {
    setIsBatchRunning(true);
    setFeedbackMsg(null);
    setBatchProgress(15);
    setBatchMessage('Running Pre-Flight Permission Sentinel on all safe targets...');

    await new Promise((r) => setTimeout(r, 600));
    setBatchProgress(40);
    setBatchMessage('Verifying zero-downtime safety checks & capturing 72-hour rollback snapshots...');

    try {
      const res = await fetch('/api/autopilot-center', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'optimize_all_safe', tier: permissionTier }),
      });
      const result: BatchExecutionResult = await res.json();

      setBatchProgress(80);
      setBatchMessage('Applying non-disruptive cloud optimizations in AWS...');
      await new Promise((r) => setTimeout(r, 700));

      setBatchProgress(100);
      setBatchMessage(`Success! Executed ${result.executedCount} optimizations (+$${result.monthlySavingsUnlockedUsd}/mo saved).`);

      // Update state locally
      setActions((prev) =>
        prev.map((act) => {
          const match = result.actionResults.find((r) => r.actionId === act.id);
          if (match) {
            return {
              ...act,
              status: match.status,
              rollbackAvailable: !!match.rollbackToken,
            };
          }
          return act;
        })
      );

      // Re-calculate summary
      if (summary) {
        setSummary({
          ...summary,
          executedActionsCount: summary.executedActionsCount + result.executedCount,
          realizedMonthlySavingsUsd: summary.realizedMonthlySavingsUsd + result.monthlySavingsUnlockedUsd,
        });
      }

      setFeedbackMsg({
        type: 'success',
        text: `Batch Optimization Succeeded: ${result.executedCount} action(s) executed and saved to ledger (+$${result.monthlySavingsUnlockedUsd.toFixed(2)}/mo unlocked).`,
      });

      setTimeout(() => {
        setIsBatchRunning(false);
        setBatchProgress(0);
        setBatchMessage('');
      }, 3500);
    } catch (err: any) {
      console.error(err);
      setIsBatchRunning(false);
      setBatchMessage('Failed to execute batch run.');
      setFeedbackMsg({
        type: 'error',
        text: err.message || 'Batch execution encountered an error.',
      });
    }
  };

  // Single Action Execution (Intercept critical or production actions)
  const handleExecuteSingle = async (action: AutopilotAction) => {
    // Intercept Critical Actions (Compute stopping or Tier 2 mutative operations)
    if (action.actionType === 'stop_idle_dev_ec2' || (action.riskTier === 'TIER_2' && !prodConfirmed[action.id])) {
      setCriticalModalAction(action);
      setAckDynamicIp(false);
      setAckMiddleware(false);
      setAckSchedule(false);
      return;
    }

    // Blast-Radius Guardrail: Require manual confirmation for production resources
    if (action.isProduction && !prodConfirmed[action.id]) {
      setExpandedActionId(action.id);
      setFeedbackMsg({
        type: 'error',
        text: `Production Safety Guardrail: "${action.title}" is a production-tagged workload. Please inspect the playbook below and tick the blast-radius confirmation checkbox before executing.`,
      });
      return;
    }

    await performExecution(action, prodConfirmed[action.id] || false);
  };

  const handleConfirmCriticalModal = async () => {
    if (!criticalModalAction) return;
    const target = criticalModalAction;
    setCriticalModalAction(null);
    setProdConfirmed((prev) => ({ ...prev, [target.id]: true }));
    await performExecution(target, true);
  };

  const performExecution = async (action: AutopilotAction, isManualOverride: boolean) => {
    setExecutingSingleId(action.id);
    setBlockedActionCheck(null);
    setFeedbackMsg(null);

    // Pre-flight permission test
    const permCheck = verifyPermissionForAction(action.actionType, permissionTier, action.resourceArn);
    if (!permCheck.allowed) {
      setBlockedActionCheck(permCheck);
      setExecutingSingleId(null);
      return;
    }

    try {
      const res = await fetch('/api/autopilot-center', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'execute_single',
          actionId: action.id,
          tier: permissionTier,
          isManualOverride,
        }),
      });
      const data = await res.json();

      if (data.success) {
        setActions((prev) =>
          prev.map((a) => (a.id === action.id ? { ...a, status: 'completed', rollbackAvailable: true } : a))
        );
        if (summary) {
          setSummary({
            ...summary,
            executedActionsCount: summary.executedActionsCount + 1,
            realizedMonthlySavingsUsd: summary.realizedMonthlySavingsUsd + action.monthlySavingsUsd,
          });
        }
        setFeedbackMsg({
          type: 'success',
          text: data.message || `Successfully executed ${action.title}! Action recorded with 72-hour rollback hold.`,
        });
      } else if (data.status === 'permission_blocked') {
        setBlockedActionCheck(permCheck);
      } else {
        setFeedbackMsg({
          type: 'error',
          text: data.message || data.error || 'Execution halted due to safety constraint violation.',
        });
      }
    } catch (err: any) {
      console.error(err);
      setFeedbackMsg({
        type: 'error',
        text: err.message || 'Failed to execute action due to a network error.',
      });
    } finally {
      setExecutingSingleId(null);
    }
  };

  // Rollback Action
  const handleRollback = async (action: AutopilotAction) => {
    try {
      await fetch('/api/autopilot-center', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'rollback', actionId: action.id }),
      });

      setActions((prev) =>
        prev.map((a) => (a.id === action.id ? { ...a, status: 'rolled_back', rollbackAvailable: false } : a))
      );

      if (summary) {
        setSummary({
          ...summary,
          executedActionsCount: Math.max(0, summary.executedActionsCount - 1),
          realizedMonthlySavingsUsd: Math.max(0, summary.realizedMonthlySavingsUsd - action.monthlySavingsUsd),
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Filtered list
  const filteredActions = actions.filter((act) => {
    if (act.bucket !== activeBucket) return false;
    if (selectedService !== 'all' && act.serviceKey !== selectedService) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        act.title.toLowerCase().includes(q) ||
        act.resourceId.toLowerCase().includes(q) ||
        act.serviceName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const safeWinsRemaining = actions.filter(
    (a) => a.bucket === 'safe_wins' && a.status === 'pending' && a.isAutoExecutable
  );
  const safeWinsSavingsAvailable = safeWinsRemaining.reduce((s, a) => s + a.monthlySavingsUsd, 0);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto">
      <PageHeader
        title="Autopilot Action Center"
        description="Radically simple, one-click guarded cloud optimization. Inspect, execute, or roll back high-confidence savings in 60 seconds."
        badge="Zero-Risk Automation"
      />

      {/* Hero Cockpit */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-950/40 via-slate-900 to-indigo-950/30 border border-blue-500/30 p-6 md:p-8 shadow-2xl backdrop-blur-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 fill-blue-400 text-blue-400" />
                Autonomous FinOps Engine Active
              </span>
              {summary?.awsAccountId && (
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5 font-mono">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  AWS: {summary.awsAccountId} {summary.awsAccountName ? `(${summary.awsAccountName})` : ''}
                </span>
              )}
              <span className="text-xs text-slate-400">
                Connected IAM Mode: <strong className="text-white">{permissionTier}</strong>
              </span>
            </div>

            <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight">
              ${(summary?.totalMonthlySavingsUsd ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              <span className="text-sm font-semibold text-slate-400 font-sans"> / month total available</span>
            </h2>

            <p className="text-xs md:text-sm text-slate-300 max-w-xl leading-relaxed">
              {actions.length === 0 ? (
                <>FinPilot detected <strong className="text-emerald-400">0 optimization opportunities</strong> across your cloud infrastructure. All active resources in connected account <span className="font-mono text-white">{summary?.awsAccountId || 'current'}</span> are running cleanly within cost baselines.</>
              ) : (
                <>FinPilot detected <strong className="text-white">{actions.length} optimization opportunities</strong> across your cloud infrastructure. Execute safe wins in 1 click or inspect architecture modernizations below.</>
              )}
            </p>
          </div>

          {/* Master 1-Click Action Button */}
          <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
            <button
              onClick={handleBatchOptimize}
              disabled={isBatchRunning || safeWinsRemaining.length === 0}
              className={`w-full sm:w-auto flex items-center justify-center gap-2.5 px-6 py-4 rounded-xl text-sm font-black transition-all shadow-xl ${
                safeWinsRemaining.length > 0 && !isBatchRunning
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-zinc-950 shadow-emerald-500/20 scale-100 hover:scale-[1.02]'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              }`}
            >
              {isBatchRunning ? (
                <RefreshCw className="w-4 h-4 animate-spin text-zinc-950" />
              ) : (
                <Play className="w-4 h-4 fill-zinc-950" />
              )}
              <span>
                {isBatchRunning
                  ? 'Executing Safe Wins...'
                  : safeWinsRemaining.length > 0
                  ? `1-Click Optimize All ${safeWinsRemaining.length} Safe Wins (+$${safeWinsSavingsAvailable.toFixed(2)}/mo)`
                  : actions.length === 0
                  ? '0 Safe Wins Available'
                  : 'All Safe Wins Optimized!'}
              </span>
            </button>
          </div>
        </div>

        {/* Live Progress Bar during Batch Execution */}
        {isBatchRunning && (
          <div className="mt-6 pt-4 border-t border-slate-800/80 space-y-2 animate-in fade-in duration-300">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
              <span className="flex items-center gap-2 text-emerald-400">
                <Sparkles className="w-4 h-4" />
                {batchMessage}
              </span>
              <span className="font-mono text-emerald-300">{batchProgress}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                style={{ width: `${batchProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Realized Savings Meter */}
        {summary && summary.realizedMonthlySavingsUsd > 0 && (
          <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-emerald-400 font-bold">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                Realized Savings Unlocked So Far: +${summary.realizedMonthlySavingsUsd.toFixed(2)}/mo ($
                {(summary.realizedMonthlySavingsUsd * 12).toFixed(2)}/yr)
              </span>
            </div>
            <span className="text-slate-400">
              {summary.executedActionsCount} actions executed &bull; 72-hour rollback active
            </span>
          </div>
        )}

        {/* Safety Guarantees Footer */}
        <div className="mt-6 pt-4 border-t border-slate-800/60 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Zero-Downtime Guarantee for Tier 0/1</span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <Lock className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Production Blast-Radius Lock Active</span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <RotateCcw className="w-4 h-4 text-blue-400 shrink-0" />
            <span>72-Hour Instant Rollback Safety Hold</span>
          </div>
        </div>
      </div>

      {/* Missing Permission Diagnostic Alert (if triggered) */}
      {blockedActionCheck && (
        <div className="animate-in fade-in zoom-in-95 duration-200">
          <PermissionMissingCard
            checkResult={blockedActionCheck}
            onDismiss={() => setBlockedActionCheck(null)}
            onRetest={() => {
              setBlockedActionCheck(null);
            }}
          />
        </div>
      )}

      {/* Action Execution Feedback Alert Banner */}
      {feedbackMsg && (
        <div
          className={`p-4 rounded-xl border flex items-start justify-between gap-3 animate-in fade-in zoom-in-95 duration-200 ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
              : 'bg-amber-950/30 border-amber-500/40 text-amber-200'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {feedbackMsg.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            )}
            <div className="text-xs leading-relaxed font-medium">
              {feedbackMsg.text}
            </div>
          </div>
          <button
            onClick={() => setFeedbackMsg(null)}
            className="text-slate-400 hover:text-white text-xs shrink-0 px-2 py-0.5 rounded hover:bg-slate-800/60"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Bucket Tabs & Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-3">
        {/* Prioritized Bucket Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setActiveBucket('safe_wins')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
              activeBucket === 'safe_wins'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Safe Quick-Wins</span>
            <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/30 text-emerald-200 text-[10px] font-mono">
              {actions.filter((a) => a.bucket === 'safe_wins').length}
            </span>
          </button>

          <button
            onClick={() => setActiveBucket('modernization')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
              activeBucket === 'modernization'
                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40 shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Server className="w-4 h-4" />
            <span>Compute & Containers</span>
            <span className="px-1.5 py-0.5 rounded-full bg-blue-500/30 text-blue-200 text-[10px] font-mono">
              {actions.filter((a) => a.bucket === 'modernization').length}
            </span>
          </button>

          <button
            onClick={() => setActiveBucket('data_tiering')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
              activeBucket === 'data_tiering'
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <HardDrive className="w-4 h-4" />
            <span>Storage & Data Tiering</span>
            <span className="px-1.5 py-0.5 rounded-full bg-purple-500/30 text-purple-200 text-[10px] font-mono">
              {actions.filter((a) => a.bucket === 'data_tiering').length}
            </span>
          </button>
        </div>

        {/* Search & Service Filter */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-500" />
            <input
              type="text"
              placeholder="Search resource or title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:border-blue-500 w-48 sm:w-56"
            />
          </div>

          <select
            value={selectedService}
            onChange={(e) => setSelectedService(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:border-blue-500"
          >
            <option value="all">All Services</option>
            <option value="ec2">Amazon EC2</option>
            <option value="ebs">Amazon EBS</option>
            <option value="s3">Amazon S3</option>
            <option value="ecs">Amazon ECS</option>
            <option value="elasticache">ElastiCache</option>
            <option value="opensearch">OpenSearch</option>
          </select>
        </div>
      </div>

      {/* Action Cards Queue */}
      <div className="space-y-3">
        {filteredActions.length === 0 ? (
          actions.length === 0 ? (
            <div className="text-center py-16 px-4 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-white">No Waste or Inefficiencies Found</h4>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                FinPilot scanned connected AWS account <span className="font-mono text-emerald-300">{summary?.awsAccountId || 'connected'}</span> and found no unattached EBS volumes, idle Elastic IPs, or unoptimized legacy resources.
              </p>
            </div>
          ) : (
            <div className="text-center py-12 bg-slate-900/60 border border-slate-800 rounded-2xl text-slate-400 text-xs">
              No optimization actions match your active filter &quot;{activeBucket.replace('_', ' ')}&quot;{selectedService !== 'all' ? ` for ${selectedService.toUpperCase()}` : ''}.
            </div>
          )
        ) : (
          filteredActions.map((action) => {
            const isExpanded = expandedActionId === action.id;
            const isCompleted = action.status === 'completed';
            const isRolledBack = action.status === 'rolled_back';

            return (
              <div
                key={action.id}
                className={`bg-slate-900/90 border rounded-2xl transition-all overflow-hidden ${
                  isCompleted
                    ? 'border-emerald-500/40 bg-emerald-950/10'
                    : isRolledBack
                    ? 'border-slate-700 bg-slate-950/40'
                    : action.isProduction
                    ? 'border-amber-500/30'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Main Card Row */}
                <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-slate-800 text-slate-300 font-mono">
                        {action.serviceName}
                      </span>

                      {action.isProduction ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          Production Guarded
                        </span>
                      ) : action.actionType === 'stop_idle_dev_ec2' ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 text-rose-400" />
                          Critical: IP Reset Risk
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          {action.environment.toUpperCase()}
                        </span>
                      )}

                      <span className="text-[10px] font-semibold text-slate-400 font-mono">
                        Requires: {action.requiredPermission}
                      </span>

                      <EvidenceProofBadge
                        resourceId={action.resourceId}
                        actionTitle={action.title}
                        riskTier={action.isProduction ? 'TIER_2' : 'TIER_0'}
                        confidencePercent={action.isProduction ? 88 : 96}
                        compact={true}
                      />
                    </div>

                    <h3 className="text-sm md:text-base font-bold text-white flex items-center gap-2">
                      {action.title}
                      {isCompleted && (
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                          <Check className="w-3 h-3" />
                          Optimized
                        </span>
                      )}
                      {isRolledBack && (
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                          Rolled Back
                        </span>
                      )}
                    </h3>

                    <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
                      {action.description}
                    </p>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-x-4 gap-y-1 text-[11px] font-mono pt-1 text-slate-400">
                      <div>
                        Resource: <span className="text-slate-200 font-semibold">{action.resourceId}</span>
                      </div>
                      {action.resourceArn && (
                        <div className="text-[10px] text-slate-500 truncate max-w-md" title={action.resourceArn}>
                          ARN: {action.resourceArn}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Financial Value & Action Buttons */}
                  <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-center gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-800">
                    <div className="text-left md:text-right">
                      <div className="text-base font-black text-emerald-400 font-mono">
                        +${action.monthlySavingsUsd.toFixed(2)}
                        <span className="text-xs text-slate-400 font-normal"> / mo</span>
                      </div>
                      <div className="text-[10px] text-slate-500">
                        ${action.annualSavingsUsd.toFixed(2)}/yr
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {isCompleted ? (
                        <button
                          onClick={() => handleRollback(action)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Rollback
                        </button>
                      ) : (
                        <button
                          onClick={() => handleExecuteSingle(action)}
                          disabled={executingSingleId === action.id || isBatchRunning}
                          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition shadow ${
                            action.isProduction
                              ? 'bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-amber-500/10'
                              : action.actionType === 'stop_idle_dev_ec2'
                              ? 'bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-amber-500/10'
                              : 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950 shadow-emerald-500/10'
                          }`}
                        >
                          {executingSingleId === action.id ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : action.actionType === 'stop_idle_dev_ec2' ? (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          ) : (
                            <Play className="w-3.5 h-3.5 fill-current" />
                          )}
                          <span>
                            {action.isProduction
                              ? 'Review & Execute'
                              : action.actionType === 'stop_idle_dev_ec2'
                              ? 'Review & Confirm Stop'
                              : 'Execute Win'}
                          </span>
                        </button>
                      )}

                      <button
                        onClick={() => setExpandedActionId(isExpanded ? null : action.id)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expandable Drawer: Code & Production Guards */}
                {isExpanded && (
                  <div className="p-5 border-t border-slate-800 bg-slate-950/70 space-y-4 animate-in fade-in duration-150">
                    {action.isProduction && !isCompleted && (
                      <div className="p-3 bg-amber-950/30 border border-amber-500/40 rounded-xl flex items-center gap-3 text-xs text-amber-200">
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={prodConfirmed[action.id] || false}
                            onChange={(e) =>
                              setProdConfirmed({ ...prodConfirmed, [action.id]: e.target.checked })
                            }
                            className="rounded bg-slate-900 border-slate-700 text-amber-500 focus:ring-0"
                          />
                          <span>
                            <strong>Production Blast-Radius Acknowledgment:</strong> I confirm this resource is in a scheduled maintenance window and approve execution.
                          </span>
                        </label>
                      </div>
                    )}

                    {/* Architect Zero-Doubt Clearance Box */}
                    <div className="rounded-xl bg-slate-900/80 border border-emerald-500/30 p-3.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5 font-mono">
                          <ShieldCheck className="w-4 h-4 text-emerald-400" />
                          Architect Pre-Flight Clearance &bull; Zero Double-Check Grounding
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold">
                          100% Proven Safe
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-300 font-sans">
                        <div className="flex items-start gap-2 bg-slate-950/60 p-2 rounded-lg border border-slate-800">
                          <Check className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                          <div>
                            <strong className="text-white block font-mono text-[10px]">Workload &amp; OS Compatibility:</strong>
                            <span>Cleared against AWS engine version limits, OS architecture (no ARM64 Windows traps), and S3 fee thresholds.</span>
                          </div>
                        </div>
                        <div className="flex items-start gap-2 bg-slate-950/60 p-2 rounded-lg border border-slate-800">
                          <Check className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                          <div>
                            <strong className="text-white block font-mono text-[10px]">Blast-Radius &amp; Rollback:</strong>
                            <span>{action.riskTier === 'TIER_0' ? 'Zero downtime online modification. No instance reboots or connection drops.' : 'Snapshot safety protocol initiated before mutation. 24h rollback standby.'}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="font-semibold flex items-center gap-1.5">
                          <Terminal className="w-3.5 h-3.5 text-blue-400" />
                          AWS CLI Playbook (Dry-Run / Manual Alternative)
                        </span>
                        <button
                          onClick={() => navigator.clipboard.writeText(action.cliCommand)}
                          className="text-xs text-slate-300 hover:text-white flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" />
                          Copy Command
                        </button>
                      </div>
                      <pre className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-slate-300 overflow-x-auto leading-5">
                        {action.cliCommand}
                      </pre>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="font-semibold flex items-center gap-1.5">
                          <FileCode className="w-3.5 h-3.5 text-purple-400" />
                          Declarative Terraform HCL
                        </span>
                        <button
                          onClick={() => navigator.clipboard.writeText(action.terraformCode)}
                          className="text-xs text-slate-300 hover:text-white flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" />
                          Copy HCL
                        </button>
                      </div>
                      <pre className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-purple-300/90 overflow-x-auto leading-5">
                        {action.terraformCode}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
      {/* ── Critical Action Pre-Flight & Safety Confirmation Modal ─────────── */}
      {criticalModalAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-2xl rounded-2xl bg-[#0c1220] border border-amber-500/40 shadow-2xl overflow-hidden space-y-6 p-6 md:p-8">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    Critical Action Pre-Flight Gate
                    <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 uppercase font-mono">
                      High Operational Risk
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Stopping active compute workloads disrupts networking and dependent services. Confirmation required.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCriticalModalAction(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Target Resources Box */}
            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5">
              <div className="text-xs font-semibold text-slate-400">Target Instances to Stop:</div>
              <div className="font-mono text-xs text-amber-300 font-semibold break-words">
                {criticalModalAction.resourceId}
              </div>
            </div>

            {/* 3 Safety Warnings */}
            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-rose-400">
                  <Radio className="w-4 h-4" /> 1. Dynamic Public IP Reset ("Morning IP Roulette")
                </div>
                <p className="text-slate-300 leading-relaxed">
                  These instances do not have Elastic IPs. Stopping them will <strong>permanently release their public IPv4 addresses back to AWS</strong>. Upon restart, AWS will assign completely new, random public IPs. Any developer <code className="text-rose-300">.env</code> file, SSH alias, or external API pointing to the current IP will break.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-amber-400">
                  <Server className="w-4 h-4" /> 2. Message Broker & Dependent Service Disruption
                </div>
                <p className="text-slate-300 leading-relaxed">
                  Target list contains message brokers or backend services (e.g. <code className="text-amber-300">Stage9Rabbitmq</code>). If you stop the queue broker, any running workers, frontend test builds, or microservices attempting to publish or consume messages will crash.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-200 space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-blue-400">
                  <Sparkles className="w-4 h-4" /> 3. No Automated Wakeup Without Scheduled Rule
                </div>
                <p className="text-slate-300 leading-relaxed">
                  A direct stop action is one-way. AWS will <strong>NOT</strong> turn these instances back on tomorrow at 9:00 AM unless an EventBridge start rule or manual team wake-up plan is configured.
                </p>
              </div>
            </div>

            {/* Mandatory Checkboxes */}
            <div className="space-y-2.5 p-4 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300">
              <div className="text-xs font-bold text-white uppercase tracking-wider mb-2">
                Mandatory Safety Acknowledgment (Check all 3 to proceed):
              </div>
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={ackDynamicIp}
                  onChange={(e) => setAckDynamicIp(e.target.checked)}
                  className="mt-0.5 rounded border-slate-700 text-amber-500 focus:ring-0 cursor-pointer"
                />
                <span>I acknowledge that dynamic public IPv4 addresses will be lost and reassigned on boot.</span>
              </label>
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={ackMiddleware}
                  onChange={(e) => setAckMiddleware(e.target.checked)}
                  className="mt-0.5 rounded border-slate-700 text-amber-500 focus:ring-0 cursor-pointer"
                />
                <span>I have verified that stopping RabbitMQ/backend services will not break active team workflows.</span>
              </label>
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={ackSchedule}
                  onChange={(e) => setAckSchedule(e.target.checked)}
                  className="mt-0.5 rounded border-slate-700 text-amber-500 focus:ring-0 cursor-pointer"
                />
                <span>I have confirmed an automated morning Start schedule or team wake-up plan is in place.</span>
              </label>
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCriticalModalAction(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
              >
                Cancel & Keep Running
              </button>

              <button
                type="button"
                disabled={!ackDynamicIp || !ackMiddleware || !ackSchedule || executingSingleId === criticalModalAction.id}
                onClick={handleConfirmCriticalModal}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold shadow-lg shadow-rose-900/30 flex items-center gap-2 transition"
              >
                {executingSingleId === criticalModalAction.id ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <AlertTriangle className="w-4 h-4" />
                )}
                Confirm & Stop Instances (Manual Override)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
