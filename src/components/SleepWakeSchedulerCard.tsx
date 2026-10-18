'use client';

import React, { useState } from 'react';
import { 
  SleepWakeSummary, 
  SchedulableResource, 
  EventBridgeTerraformConfig 
} from '@/lib/sleep-wake/types';
import { 
  Clock, 
  Moon, 
  Sun, 
  Power, 
  Server, 
  Database, 
  Boxes, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  Copy, 
  Check, 
  FileCode, 
  Calendar, 
  Sliders, 
  ArrowRight,
  Loader2
} from 'lucide-react';
import Link from 'next/link';

interface SleepWakeSchedulerCardProps {
  initialSummary: SleepWakeSummary;
  initialTerraformConfig: EventBridgeTerraformConfig;
}

export function SleepWakeSchedulerCard({ 
  initialSummary, 
  initialTerraformConfig 
}: SleepWakeSchedulerCardProps) {
  const [resources, setResources] = useState<SchedulableResource[]>(initialSummary.resources);
  const [copiedHcl, setCopiedHcl] = useState(false);
  const [showTerraform, setShowTerraform] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const activeScheduledCount = resources.filter((r) => r.scheduleEnabled).length;
  const totalSavings = resources
    .filter((r) => r.scheduleEnabled)
    .reduce((sum, r) => sum + r.projectedMonthlySavingsUsd, 0);

  const handleToggleSingle = async (resourceId: string, currentEnabled: boolean) => {
    setActionLoadingId(resourceId);
    try {
      const res = await fetch(`/api/sleep-wake/${resourceId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle', enabled: !currentEnabled }),
      });
      const data = await res.json();
      if (data.success && data.resource) {
        setResources((prev) =>
          prev.map((r) => (r.id === resourceId ? data.resource : r))
        );
      }
    } catch (e) {
      console.error('Failed to toggle resource schedule:', e);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleToggleAll = async (enabled: boolean) => {
    setActionLoadingId('batch-toggle');
    try {
      const res = await fetch('/api/sleep-wake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle_all', enabled }),
      });
      const data = await res.json();
      if (data.success && data.updated) {
        setResources(data.updated);
      }
    } catch (e) {
      console.error('Failed to toggle all schedules:', e);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleSimulateAction = async (resourceId: string, sleepWakeAction: 'stop' | 'start') => {
    setActionLoadingId(`sim-${resourceId}`);
    try {
      const res = await fetch(`/api/sleep-wake/${resourceId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'simulate', sleepWakeAction }),
      });
      const data = await res.json();
      if (data.success && data.resource) {
        setResources((prev) =>
          prev.map((r) => (r.id === resourceId ? data.resource : r))
        );
      }
    } catch (e) {
      console.error('Failed to simulate sleep-wake cycle:', e);
    } finally {
      setActionLoadingId(null);
    }
  };

  const copyTerraform = () => {
    navigator.clipboard.writeText(initialTerraformConfig.hclSnippet);
    setCopiedHcl(true);
    setTimeout(() => setCopiedHcl(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner KPI Cards */}
      <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900/95 to-indigo-950/40 border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1 rounded bg-indigo-500/20 text-indigo-400">
                <Moon className="w-4 h-4" />
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                Level 5 Autonomous Schedule Engine
              </span>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              Dev/Staging Off-Hours Sleep/Wake Scheduler
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Automatically pauses non-production instances outside business hours. Recovers 108 idle hours per week to slash non-prod compute spend by ~64.3%.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-4 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Weekly Off-Hours</span>
              <span className="text-2xl font-black text-cyan-400">
                108h <span className="text-xs font-normal text-slate-400">/ 168h</span>
              </span>
            </div>
            <div className="px-4 py-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-center">
              <span className="text-[10px] uppercase font-bold text-indigo-400 block">Scheduled Fleet</span>
              <span className="text-2xl font-black text-indigo-400">
                {activeScheduledCount} <span className="text-xs font-normal text-slate-400">/ {resources.length}</span>
              </span>
            </div>
            <div className="px-4 py-2 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Monthly Savings</span>
              <span className="text-2xl font-black text-emerald-400">
                ${totalSavings.toFixed(0)} <span className="text-xs font-normal text-emerald-400/80">(-64.3%)</span>
              </span>
            </div>
          </div>
        </div>

        {/* Schedule Timetable Visualization Bar */}
        <div className="mt-5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1.5 font-medium">
              <Calendar className="w-3.5 h-3.5 text-indigo-400" />
              <span>Weekly Schedule Profile (America/New_York)</span>
            </span>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="flex items-center gap-1 text-emerald-400">
                <Sun className="w-3 h-3 text-emerald-400" />
                Active: Mon-Fri 7:30 AM - 8:00 PM (60 hrs)
              </span>
              <span className="flex items-center gap-1 text-indigo-400">
                <Moon className="w-3 h-3 text-indigo-400" />
                Sleeping: Nights &amp; Weekends (108 hrs)
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => {
              const isWeekend = idx >= 5;
              return (
                <div key={day} className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-center">
                  <span className="text-xs font-bold text-slate-300 block">{day}</span>
                  <div className="mt-1 flex flex-col gap-1 text-[10px]">
                    {!isWeekend ? (
                      <>
                        <span className="px-1 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 font-medium">
                          7:30A - 8:00P
                        </span>
                        <span className="px-1 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 font-medium">
                          Sleep Night
                        </span>
                      </>
                    ) : (
                      <span className="py-2.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-bold">
                        Full Sleep (48h)
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Batch Action Bar */}
        <div className="mt-5 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleToggleAll(true)}
              disabled={actionLoadingId === 'batch-toggle'}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5"
            >
              <Power className="w-3.5 h-3.5" />
              <span>Enable All Non-Prod Schedules</span>
            </button>
            <button
              onClick={() => handleToggleAll(false)}
              disabled={actionLoadingId === 'batch-toggle'}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-all"
            >
              Disable All
            </button>
          </div>

          <button
            onClick={() => setShowTerraform(!showTerraform)}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-xs font-semibold transition-all flex items-center gap-1.5"
          >
            <FileCode className="w-3.5 h-3.5 text-cyan-400" />
            <span>{showTerraform ? 'Hide EventBridge Terraform' : 'View EventBridge Terraform'}</span>
          </button>
        </div>
      </div>

      {/* Expandable Terraform HCL Drawer */}
      {showTerraform && (
        <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <FileCode className="w-4 h-4 text-cyan-400" />
                <span>AWS EventBridge Scheduler Blueprint (`main.tf`)</span>
              </h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Deploys native AWS EventBridge schedule rules targeting `ec2:stopInstances` and `ec2:startInstances`.
              </p>
            </div>

            <button
              onClick={copyTerraform}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-all flex items-center gap-1.5 border border-slate-700"
            >
              {copiedHcl ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy HCL</span>
                </>
              )}
            </button>
          </div>

          <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-slate-300 overflow-x-auto leading-relaxed max-h-[380px]">
            {initialTerraformConfig.hclSnippet}
          </pre>
        </div>
      )}

      {/* Schedulable Resources Table */}
      <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white">Discovered Non-Production Workloads</h3>
            <p className="text-xs text-slate-400">
              Filtered by tags: `Environment: dev | staging | qa | test`. Production resources are strictly quarantined and never touched.
            </p>
          </div>

          <span className="text-xs font-mono text-slate-400 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
            {resources.length} Workloads Tracked
          </span>
        </div>

        <div className="divide-y divide-slate-800/80">
          {resources.map((item) => {
            const isBusy = actionLoadingId === item.id || actionLoadingId === `sim-${item.id}`;

            return (
              <div
                key={item.id}
                className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-2.5 rounded-xl bg-slate-800 text-slate-300 mt-0.5">
                    {item.resourceType === 'ec2_instance' ? (
                      <Server className="w-4 h-4 text-cyan-400" />
                    ) : item.resourceType === 'aurora_cluster' ? (
                      <Database className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Boxes className="w-4 h-4 text-purple-400" />
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-bold text-white truncate">{item.name}</h4>
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                        {item.environment}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">{item.id}</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          item.currentStatus === 'running'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            : 'bg-slate-700/50 text-slate-300 border border-slate-600'
                        }`}
                      >
                        {item.currentStatus === 'running' ? 'Active / Running' : 'Sleeping / Stopped'}
                      </span>
                    </div>

                    <div className="text-xs text-slate-400 mt-1 flex items-center gap-3 flex-wrap">
                      <span>{item.instanceOrClusterSpec}</span>
                      <span>&bull;</span>
                      <span>Spend: <strong className="text-slate-300 font-mono">${item.monthlySpendUsd.toFixed(2)}/mo</strong></span>
                      <span>&bull;</span>
                      <span className="text-emerald-400 font-semibold font-mono">
                        Savings: +${item.projectedMonthlySavingsUsd.toFixed(2)}/mo (-64.3%)
                      </span>
                    </div>

                    {item.nextScheduledEvent && item.scheduleEnabled && (
                      <div className="text-[11px] text-indigo-300 mt-1 flex items-center gap-1.5">
                        <Clock className="w-3 h-3 text-indigo-400" />
                        <span>Next SRE Event: {item.nextScheduledEvent.action === 'stop' ? 'Auto-Sleep' : 'Auto-Wake'} &bull; {item.nextScheduledEvent.scheduledTime}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Controls & Quick Actions */}
                <div className="flex items-center gap-3 flex-shrink-0 self-end lg:self-center">
                  {/* Simulation Button */}
                  <button
                    onClick={() =>
                      handleSimulateAction(
                        item.id,
                        item.currentStatus === 'running' ? 'stop' : 'start'
                      )
                    }
                    disabled={isBusy}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 border ${
                      item.currentStatus === 'running'
                        ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border-rose-500/30'
                        : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                    }`}
                    title="Simulate immediate stop/wake cycle"
                  >
                    {isBusy ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : item.currentStatus === 'running' ? (
                      <Moon className="w-3 h-3 text-rose-400" />
                    ) : (
                      <Sun className="w-3 h-3 text-emerald-400" />
                    )}
                    <span>{item.currentStatus === 'running' ? 'Simulate Sleep' : 'Simulate Wake'}</span>
                  </button>

                  {/* Schedule Toggle */}
                  <button
                    onClick={() => handleToggleSingle(item.id, item.scheduleEnabled)}
                    disabled={isBusy}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                      item.scheduleEnabled
                        ? 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-500 shadow-sm'
                        : 'bg-slate-950 hover:bg-slate-800 text-slate-400 border-slate-800'
                    }`}
                  >
                    {item.scheduleEnabled ? 'Scheduled (Active)' : 'Paused'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
