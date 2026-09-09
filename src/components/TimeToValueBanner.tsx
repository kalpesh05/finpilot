'use client';

import React from 'react';
import {
  Clock,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  Users,
  Sparkles,
  DollarSign
} from 'lucide-react';
import FinOpsTooltip from './FinOpsTooltip';

interface TimeToValueBannerProps {
  realizedSavingsMonthly: number;
  sustainedActionsCount: number;
  accuracyPercent?: number;
}

export default function TimeToValueBanner({
  realizedSavingsMonthly = 380.00,
  sustainedActionsCount = 4,
  accuracyPercent = 96,
}: TimeToValueBannerProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      {/* 1. Dollars Saved Since Connecting */}
      <div className="rounded-xl bg-slate-900/60 border border-slate-800/90 p-4 flex items-center justify-between gap-3 shadow-sm">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1 text-[11px] text-slate-400 font-medium">
            <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
            <span>Sustained Savings Realized</span>
            <FinOpsTooltip
              customTitle="Sustained Savings Metric"
              customText="Tracks actual realized savings verified by daily automated guardrail checks, confirming fixes remained in place without reverting."
            />
          </div>
          <div className="text-xl font-black text-emerald-400 font-mono">
            +${realizedSavingsMonthly.toLocaleString()}/mo
          </div>
          <span className="text-[10px] text-slate-500">
            Across {sustainedActionsCount} verified remediations
          </span>
        </div>
        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
          <CheckCircle2 className="w-5 h-5" />
        </div>
      </div>

      {/* 2. Confidence Calibration Score */}
      <div className="rounded-xl bg-slate-900/60 border border-slate-800/90 p-4 flex items-center justify-between gap-3 shadow-sm">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1 text-[11px] text-slate-400 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
            <span>Prediction Calibration</span>
            <FinOpsTooltip
              customTitle="Confidence Calibration Score"
              customText="Compares pre-action predicted dollar savings against verified AWS Cost Explorer invoices 30 days post-execution."
            />
          </div>
          <div className="text-xl font-black text-blue-400 font-mono">
            {accuracyPercent}% Accuracy
          </div>
          <span className="text-[10px] text-slate-500">
            0 false positives or bill spikes recorded
          </span>
        </div>
        <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
          <TrendingUp className="w-5 h-5" />
        </div>
      </div>

      {/* 3. Community Autopilot Live Pulse */}
      <div className="rounded-xl bg-slate-900/60 border border-slate-800/90 p-4 flex items-center justify-between gap-3 shadow-sm">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1 text-[11px] text-slate-400 font-medium">
            <Users className="w-3.5 h-3.5 text-cyan-400" />
            <span>Community Autopilot Pulse</span>
          </div>
          <div className="text-sm font-bold text-white leading-tight">
            840+ Actions Safely Executed
          </div>
          <span className="text-[10px] text-slate-500 block">
            $14,280/mo saved platform-wide &bull; 0 rollbacks needed
          </span>
        </div>
        <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">
          <Sparkles className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}
