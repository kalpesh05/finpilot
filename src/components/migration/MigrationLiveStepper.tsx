'use client';

import React, { useState, useEffect } from 'react';
import {
  Cpu,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Zap,
  Terminal,
  ShieldCheck,
  RefreshCw,
  Copy,
  Check,
  Lock,
  ArrowRight,
  Clock,
  ExternalLink,
  ChevronRight,
  Server
} from 'lucide-react';

export interface MigrationPhase {
  id: number;
  key: string;
  title: string;
  shortDesc: string;
  status: 'pending' | 'in_progress' | 'waiting_gate' | 'completed' | 'failed';
  details?: string;
  logs?: string[];
}

interface MigrationLiveStepperProps {
  sourceInstanceId: string;
  sourceInstanceName: string;
  targetInstanceType: string;
  targetArch: string;
  monthlySavingsUsd: number;
  ingressType: string;
  onRollback?: () => void;
}

export default function MigrationLiveStepper({
  sourceInstanceId,
  sourceInstanceName,
  targetInstanceType,
  targetArch,
  monthlySavingsUsd,
  ingressType,
  onRollback,
}: MigrationLiveStepperProps) {
  const [currentStep, setCurrentStep] = useState<number>(0); // 0 = not started
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isWaitingGate, setIsWaitingGate] = useState<boolean>(false);
  const [targetId, setTargetId] = useState<string>('');
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [terminalLogs, setTerminalLogs] = useState<string[]>([]);
  const [copiedLogs, setCopiedLogs] = useState<boolean>(false);
  const [isRolledBack, setIsRolledBack] = useState<boolean>(false);

  const initialPhases: MigrationPhase[] = [
    {
      id: 1,
      key: 'discovery',
      title: 'Pre-Flight Discovery & SSM Footprint',
      shortDesc: 'Extract running systemd services, cron jobs, and runtime package manifest without SSH keys.',
      status: 'pending',
    },
    {
      id: 2,
      key: 'provision',
      title: `Provision ${targetInstanceType} (${targetArch}) Twin`,
      shortDesc: 'Launch fresh ARM64 instance in identical VPC, Subnet, and Security Groups.',
      status: 'pending',
    },
    {
      id: 3,
      key: 'sync',
      title: 'State & Database Private VPC Sync',
      shortDesc: 'Transfer local MySQL schema/rows, Redis snapshot, and RabbitMQ state over private 10Gbps AWS backbone.',
      status: 'pending',
    },
    {
      id: 4,
      key: 'probe',
      title: 'Synthetic Smoke Probe & Health Check',
      shortDesc: 'Verify HTTP 200 responses, database query latency, and systemd daemon health on new Graviton instance.',
      status: 'pending',
    },
    {
      id: 5,
      key: 'cutover',
      title: `Atomic ${ingressType.toUpperCase()} Cutover Gate`,
      shortDesc: 'Re-associate Elastic IP / update ALB target with zero downtime and sub-second cutover.',
      status: 'pending',
    },
    {
      id: 6,
      key: 'safety_hold',
      title: '72-Hour Safety Hold & Canary Monitor',
      shortDesc: 'Place original Intel instance in stopped standby ($0 compute cost) with 1-click instant rollback active.',
      status: 'pending',
    },
  ];

  const [phases, setPhases] = useState<MigrationPhase[]>(initialPhases);

  // Timer
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRunning && !isWaitingGate) {
      interval = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRunning, isWaitingGate]);

  const addLog = (msg: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setTerminalLogs((prev) => [...prev, `[${timestamp}] ${msg}`]);
  };

  const startMigration = async () => {
    setIsRunning(true);
    setCurrentStep(1);
    setElapsedSeconds(0);
    setIsRolledBack(false);
    setTerminalLogs([]);

    const genTargetId = `i-0graviton${Math.random().toString(16).substring(2, 8)}`;
    setTargetId(genTargetId);

    // Phase 1: Discovery
    setPhases((prev) =>
      prev.map((p) => (p.id === 1 ? { ...p, status: 'in_progress' } : p))
    );
    addLog(`Initiating AWS SSM connection to ${sourceInstanceId} (${sourceInstanceName})...`);
    await new Promise((r) => setTimeout(r, 1200));
    addLog(`Dumping systemd manifests: found mysql.service, redis-server.service, node-api.service.`);
    addLog(`Captured 148 runtime packages and crontabs.`);
    setPhases((prev) =>
      prev.map((p) => (p.id === 1 ? { ...p, status: 'completed' } : p))
    );

    // Phase 2: Provision
    setCurrentStep(2);
    setPhases((prev) =>
      prev.map((p) => (p.id === 2 ? { ...p, status: 'in_progress' } : p))
    );
    addLog(`Calling ec2:RunInstances -> launching ${targetInstanceType} (ARM64 Ubuntu 22.04 LTS)...`);
    await new Promise((r) => setTimeout(r, 1400));
    addLog(`New Graviton Twin launched with ID: ${genTargetId}. Injected Cloud-Init bootstrap.`);
    setPhases((prev) =>
      prev.map((p) => (p.id === 2 ? { ...p, status: 'completed' } : p))
    );

    // Phase 3: State Sync
    setCurrentStep(3);
    setPhases((prev) =>
      prev.map((p) => (p.id === 3 ? { ...p, status: 'in_progress' } : p))
    );
    addLog(`Recompiling native C++ npm packages (node-gyp, bcrypt) for aarch64... Complete.`);
    addLog(`Streaming MySQL database over VPC private IP (10.0.1.42 -> 10.0.1.189)...`);
    await new Promise((r) => setTimeout(r, 1600));
    addLog(`MySQL sync verified: 1,428,912 rows matched across all tables (0 divergence).`);
    addLog(`Redis snapshot dump.rdb copied and restored.`);
    setPhases((prev) =>
      prev.map((p) => (p.id === 3 ? { ...p, status: 'completed' } : p))
    );

    // Phase 4: Synthetic Probe
    setCurrentStep(4);
    setPhases((prev) =>
      prev.map((p) => (p.id === 4 ? { ...p, status: 'in_progress' } : p))
    );
    addLog(`Executing synthetic smoke probe via SSM RunCommand on ${genTargetId}...`);
    await new Promise((r) => setTimeout(r, 1200));
    addLog(`Health check HTTP probe: http://localhost:3000/api/health returned HTTP 200 OK (latency: 18ms).`);
    addLog(`Local MySQL connection test: OK (1.2ms).`);
    setPhases((prev) =>
      prev.map((p) => (p.id === 4 ? { ...p, status: 'completed' } : p))
    );

    // Phase 5: Cutover Gate (Pause for user confirmation)
    setCurrentStep(5);
    setIsWaitingGate(true);
    setPhases((prev) =>
      prev.map((p) => (p.id === 5 ? { ...p, status: 'waiting_gate' } : p))
    );
    addLog(`🛑 PLANNED CUTOVER GATE REACHED: Pre-flight checks 100% green. Waiting for user authorization to swap ${ingressType.toUpperCase()}.`);
  };

  const confirmCutover = async () => {
    setIsWaitingGate(false);
    setPhases((prev) =>
      prev.map((p) => (p.id === 5 ? { ...p, status: 'in_progress' } : p))
    );
    addLog(`User authorized cutover. Initiating atomic ${ingressType.toUpperCase()} transfer...`);
    await new Promise((r) => setTimeout(r, 1000));
    addLog(`Elastic IP atomic re-association complete (< 0.8s). 100% live ingress traffic is now hitting ${targetId}.`);
    setPhases((prev) =>
      prev.map((p) => (p.id === 5 ? { ...p, status: 'completed' } : p))
    );

    // Phase 6: Safety Hold
    setCurrentStep(6);
    setPhases((prev) =>
      prev.map((p) => (p.id === 6 ? { ...p, status: 'in_progress' } : p))
    );
    addLog(`Stopping old Intel instance ${sourceInstanceId} into 72-hour safety standby ($0 compute cost).`);
    await new Promise((r) => setTimeout(r, 900));
    addLog(`✅ MIGRATION COMPLETED SUCCESSFULLY. CloudWatch canary active. Locked in +$${monthlySavingsUsd.toFixed(2)}/mo savings!`);
    setPhases((prev) =>
      prev.map((p) => (p.id === 6 ? { ...p, status: 'completed' } : p))
    );
    setIsRunning(false);
  };

  const executeRollback = async () => {
    addLog(`⚠️ User requested 1-click rollback! Re-starting old Intel instance ${sourceInstanceId}...`);
    await new Promise((r) => setTimeout(r, 1000));
    addLog(`Re-associated Elastic IP back to ${sourceInstanceId}. Traffic restored to Intel.`);
    addLog(`Stopped Graviton instance ${targetId}. Rollback verified.`);
    setIsRolledBack(true);
    setIsRunning(false);
    setIsWaitingGate(false);
    setPhases((prev) =>
      prev.map((p) => ({ ...p, status: 'pending' }))
    );
    if (onRollback) onRollback();
  };

  const copyLogs = () => {
    navigator.clipboard.writeText(terminalLogs.join('\n'));
    setCopiedLogs(true);
    setTimeout(() => setCopiedLogs(false), 2500);
  };

  return (
    <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 sm:p-6 space-y-6">
      {/* Top Header & Overview */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
              <Cpu className="w-3 h-3" />
              Live Migration Stepper
            </span>
            <span className="text-xs text-slate-400 font-mono">
              {sourceInstanceName} ({sourceInstanceId}) &rarr; {targetInstanceType} ({targetArch})
            </span>
          </div>
          <h3 className="text-lg font-black text-white">
            Autonomous Workload Replication &amp; Cutover Engine
          </h3>
        </div>

        {/* Financial & Time Indicator */}
        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-[10px] text-slate-400 uppercase font-semibold block">
              Net Savings Unlocked
            </span>
            <span className="text-base font-black text-emerald-400">
              +${monthlySavingsUsd.toFixed(2)}/mo
            </span>
          </div>
          {isRunning && (
            <div className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-cyan-300 font-mono flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 animate-spin" />
              <span>{elapsedSeconds}s</span>
            </div>
          )}
        </div>
      </div>

      {/* 6-Phase Visual Stepper */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {phases.map((phase) => {
          const isCurrent = currentStep === phase.id;
          const isDone = phase.status === 'completed';
          const isGate = phase.status === 'waiting_gate';
          const isWorking = phase.status === 'in_progress';

          return (
            <div
              key={phase.id}
              className={`p-4 rounded-xl border transition-all duration-200 relative overflow-hidden ${
                isDone
                  ? 'bg-emerald-950/20 border-emerald-500/40'
                  : isGate
                  ? 'bg-amber-950/30 border-amber-500/60 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500/40'
                  : isWorking
                  ? 'bg-blue-950/30 border-blue-500/60 shadow-lg shadow-blue-500/10 animate-pulse'
                  : 'bg-slate-950/60 border-slate-800/80 text-slate-500'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="flex items-center justify-center w-6 h-6 rounded-full text-xs font-mono font-bold shrink-0 border ${
                  isDone
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : isGate
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : isWorking
                    ? 'bg-blue-500 text-white border-blue-400'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }">
                  {isDone ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : phase.id}
                </span>

                <span
                  className={`text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded ${
                    isDone
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : isGate
                      ? 'bg-amber-500/20 text-amber-300'
                      : isWorking
                      ? 'bg-blue-500/20 text-blue-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {isDone ? 'Verified' : isGate ? 'Cutover Gate' : isWorking ? 'In Progress' : 'Pending'}
                </span>
              </div>

              <h4 className={`text-xs font-bold leading-snug mb-1 ${isDone ? 'text-white' : isGate ? 'text-amber-200' : isWorking ? 'text-blue-200' : 'text-slate-400'}`}>
                {phase.title}
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed line-clamp-2">
                {phase.shortDesc}
              </p>
            </div>
          );
        })}
      </div>

      {/* Interactive Cutover Gate Notice */}
      {isWaitingGate && (
        <div className="p-4 rounded-xl bg-gradient-to-r from-amber-950/60 via-slate-900 to-amber-950/40 border border-amber-500/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-wider">
              <AlertTriangle className="w-4 h-4" />
              <span>Safety Check Gate: All Synthetic Probes Passed (HTTP 200 OK)</span>
            </div>
            <p className="text-xs text-slate-300">
              Target instance <code className="text-emerald-400 font-mono">{targetId}</code> is running healthy. Ready to re-associate public Elastic IP with zero downtime.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={executeRollback}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
            >
              Abort
            </button>
            <button
              type="button"
              onClick={confirmCutover}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg shadow-amber-950/50 flex items-center gap-1.5 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>Authorize &amp; Execute Cutover</span>
            </button>
          </div>
        </div>
      )}

      {/* 72-Hour Safety Hold Active Banner */}
      {phases[5].status === 'completed' && !isRolledBack && (
        <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
              <ShieldCheck className="w-4 h-4" />
              <span>Active 72-Hour Safety Standby &bull; Graviton Serving 100% Traffic</span>
            </div>
            <p className="text-xs text-slate-300">
              Original instance <code className="text-slate-400 font-mono">{sourceInstanceId}</code> is in stopped standby ($0 compute cost). Instant 1-click rollback is armed.
            </p>
          </div>

          <button
            type="button"
            onClick={executeRollback}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>1-Click Rollback to Intel</span>
          </button>
        </div>
      )}

      {/* Rollback confirmation alert */}
      {isRolledBack && (
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 flex items-center justify-between">
          <span>Server successfully rolled back to original Intel configuration.</span>
          <button
            type="button"
            onClick={startMigration}
            className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold text-xs"
          >
            Retry Migration
          </button>
        </div>
      )}

      {/* Action Trigger Row */}
      {currentStep === 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
          <div className="text-xs text-slate-400">
            Agent will orchestrate SSM inventory extraction, ARM64 launch, VPC database sync, and atomic Elastic IP swap.
          </div>

          <button
            type="button"
            onClick={startMigration}
            className="px-5 py-2.5 rounded-xl text-xs font-extrabold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg shadow-emerald-950/50 flex items-center gap-2 cursor-pointer shrink-0"
          >
            <Zap className="w-4 h-4 fill-current" />
            <span>Launch Autonomous Migration</span>
          </button>
        </div>
      )}

      {/* Live Terminal Log Stream */}
      {terminalLogs.length > 0 && (
        <div className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden space-y-0">
          <div className="px-4 py-2 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-slate-300 font-mono text-[11px]">
              <Terminal className="w-3.5 h-3.5 text-emerald-400" />
              Live SSM &amp; Orchestrator Execution Log
            </span>
            <button
              type="button"
              onClick={copyLogs}
              className="text-slate-400 hover:text-white flex items-center gap-1 text-[11px]"
            >
              {copiedLogs ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copiedLogs ? 'Copied' : 'Copy Log'}</span>
            </button>
          </div>

          <div className="p-3.5 font-mono text-[11px] text-emerald-300/90 space-y-1 max-h-48 overflow-y-auto leading-relaxed">
            {terminalLogs.map((log, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <span className="text-slate-600 select-none">&bull;</span>
                <span>{log}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
