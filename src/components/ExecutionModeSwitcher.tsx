'use client';

import React from 'react';
import { usePersona } from '@/lib/persona-context';
import { ShieldCheck, Zap } from 'lucide-react';
import FinOpsTooltip from './FinOpsTooltip';

export default function ExecutionModeSwitcher() {
  const { executionMode, setExecutionMode } = usePersona();

  return (
    <div className="flex items-center gap-1.5 bg-slate-950/80 border border-slate-800 rounded-xl p-1 shadow-inner">
      <button
        type="button"
        onClick={() => setExecutionMode('auditor')}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
          executionMode === 'auditor'
            ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
            : 'text-slate-400 hover:text-slate-200'
        }`}
        title="100% Read-Only Auditor Mode"
      >
        <ShieldCheck className="w-3.5 h-3.5" />
        <span>Auditor</span>
      </button>

      <button
        type="button"
        onClick={() => setExecutionMode('autopilot')}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
          executionMode === 'autopilot'
            ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30'
            : 'text-slate-400 hover:text-slate-200'
        }`}
        title="Active 1-Click Autopilot Mode"
      >
        <Zap className="w-3.5 h-3.5" />
        <span>Autopilot</span>
      </button>

      <FinOpsTooltip
        customTitle="Operating Safety Mode"
        customText="Auditor Mode: 100% Read-Only Guarantee. FinPilot generates copy-paste AWS CLI, Terraform HCL, and dry-runs without modifying your cloud. Autopilot Mode: Enables 1-click automated modernizations and Blue/Green shadow deployments with instant rollback."
      />
    </div>
  );
}
