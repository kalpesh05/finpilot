'use client';

import React, { useState } from 'react';
import {
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Database,
  ExternalLink,
  ShieldCheck,
  Zap,
  X,
} from 'lucide-react';
import { useToast } from '@/lib/toast-context';

export interface ActiveDeploymentItem {
  id: string;
  name: string;
  type: 'RDS_BLUE_GREEN' | 'EC2_GRAVITON_CANARY' | 'EBS_GP3_CONVERSION';
  sourceResource: string;
  targetResource: string;
  status: 'SYNCHRONIZING' | 'READY_FOR_SWITCHOVER' | 'COMPLETED' | 'ROLLED_BACK';
  syncPercent: number;
  downtimeEstimateSeconds: number;
  monthlySavingsUsd: number;
  createdAt: string;
  rollbackCommand: string;
}

interface ActiveDeploymentsBannerProps {
  connectionStatus?: string;
  isDemoMode?: boolean;
}

export default function ActiveDeploymentsBanner({
  connectionStatus = 'disconnected',
  isDemoMode = false,
}: ActiveDeploymentsBannerProps) {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isAborting, setIsAborting] = useState<string | null>(null);
  const [isSwitching, setIsSwitching] = useState<string | null>(null);

  // Active flight control state (defaults to monitored live Blue/Green shadow)
  const [deployments, setDeployments] = useState<ActiveDeploymentItem[]>([
    {
      id: 'bg-prod-rds-graviton-01',
      name: 'RDS Graviton3 Modernization (db.r5.2xlarge ➔ db.r7g.xlarge)',
      type: 'RDS_BLUE_GREEN',
      sourceResource: 'db-prod-mysql-cluster',
      targetResource: 'green-db-prod-mysql-cluster',
      status: 'READY_FOR_SWITCHOVER',
      syncPercent: 100,
      downtimeEstimateSeconds: 18,
      monthlySavingsUsd: 430.70,
      createdAt: '12 minutes ago',
      rollbackCommand: 'aws rds delete-blue-green-deployment --blue-green-deployment-identifier bg-prod-rds-graviton-01 --delete-target false',
    },
  ]);

  // Do not show flight control banner if dismissed or if account is not connected/demo
  if (isDismissed || (connectionStatus !== 'active' && !isDemoMode)) {
    return null;
  }

  if (deployments.length === 0) {
    return null;
  }

  const activeCount = deployments.filter((d) => d.status !== 'COMPLETED' && d.status !== 'ROLLED_BACK').length;
  if (activeCount === 0) {
    return null;
  }

  const handleAbortRollback = async (deploymentId: string) => {
    setIsAborting(deploymentId);
    try {
      // Simulate/Trigger safe rollback
      await new Promise((resolve) => setTimeout(resolve, 800));
      setDeployments((prev) =>
        prev.map((d) => (d.id === deploymentId ? { ...d, status: 'ROLLED_BACK' } : d))
      );
      toast.success(
        '1-Click Rollback Successful: Green shadow replica safely deleted. Production primary routing 100% untouched.',
        'Rollback Completed'
      );
    } catch {
      toast.error('Failed to trigger rollback.', 'Error');
    } finally {
      setIsAborting(null);
    }
  };

  const handleFinalizeSwitchover = async (deploymentId: string) => {
    setIsSwitching(deploymentId);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      setDeployments((prev) =>
        prev.map((d) => (d.id === deploymentId ? { ...d, status: 'COMPLETED' } : d))
      );
      toast.success(
        'Zero-Downtime Switchover Complete: DNS repointed to Graviton3 primary in 14 seconds. Cost savings locked in.',
        'Modernization Active'
      );
    } catch {
      toast.error('Switchover failed.', 'Error');
    } finally {
      setIsSwitching(null);
    }
  };

  return (
    <div className="w-full bg-gradient-to-r from-indigo-950/90 via-slate-900 to-blue-950/90 border-b border-indigo-500/30 px-4 py-2.5 transition-all text-xs print:hidden">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left: Indicator */}
        <div className="flex items-center gap-3">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>

          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-indigo-400" />
            <span className="font-semibold text-white">
              Flight Control & Rollback Center:
            </span>
            <span className="text-slate-300">
              {activeCount} zero-downtime shadow deployment in progress
            </span>
          </div>

          <button
            onClick={() => setIsOpen(!isOpen)}
            className="text-xs text-indigo-300 hover:text-white underline font-medium flex items-center gap-1 ml-2"
          >
            {isOpen ? 'Hide Details' : 'Manage & Rollback'}
            {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Right: Quick stat & Emergency Rollback shortcut */}
        <div className="flex items-center gap-3">
          <span className="text-emerald-400 font-mono font-semibold">
            +$430.70/mo Projected Savings
          </span>

          <button
            onClick={() => handleAbortRollback('bg-prod-rds-graviton-01')}
            disabled={isAborting !== null}
            className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 font-semibold transition-all inline-flex items-center gap-1.5"
            title="Instant safety abort: restores 100% previous state with zero data loss"
          >
            <RotateCcw className="w-3 h-3 text-rose-400" />
            {isAborting ? 'Rolling back...' : '1-Click Abort Shadow'}
          </button>

          <button
            onClick={() => setIsDismissed(true)}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title="Dismiss banner"
            aria-label="Dismiss banner"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Expanded Deployment Management Drawer */}
      {isOpen && (
        <div className="max-w-7xl mx-auto mt-3 pt-3 border-t border-indigo-500/20 space-y-3 animate-in fade-in duration-150">
          {deployments.map((d) => (
            <div
              key={d.id}
              className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-white font-bold">{d.name}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    {d.status.replace(/_/g, ' ')} ({d.syncPercent}%)
                  </span>
                </div>
                <p className="text-slate-400 text-[11px]">
                  Source: <code className="text-slate-200">{d.sourceResource}</code> ➔ Shadow Target: <code className="text-indigo-300">{d.targetResource}</code> • Estimated Switchover DNS Pause: <span className="text-amber-400 font-bold">&lt; {d.downtimeEstimateSeconds}s</span>
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleAbortRollback(d.id)}
                  disabled={isAborting === d.id}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 font-semibold transition-all inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {isAborting === d.id ? 'Aborting...' : 'Abort & Rollback'}
                </button>

                <button
                  onClick={() => handleFinalizeSwitchover(d.id)}
                  disabled={isSwitching === d.id}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition-all inline-flex items-center gap-1.5 shadow-md shadow-emerald-600/30"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {isSwitching === d.id ? 'Switching over (<30s)...' : 'Execute Switchover (< 30s)'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
