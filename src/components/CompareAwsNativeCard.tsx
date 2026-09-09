'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  Check,
  X,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Scale
} from 'lucide-react';

export default function CompareAwsNativeCard() {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="rounded-xl border border-slate-800 bg-[#090e1a]/80 p-4 transition-all">
      <div
        onClick={() => setIsExpanded((prev) => !prev)}
        className="flex items-center justify-between cursor-pointer select-none"
      >
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <Scale className="w-4 h-4" />
          </div>
          <div>
            <span className="text-xs font-bold text-white block">
              Why use FinPilot instead of native AWS Compute Optimizer?
            </span>
            <span className="text-[11px] text-slate-400">
              Side-by-side comparison of capabilities and safety guarantees
            </span>
          </div>
        </div>

        <button
          type="button"
          className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 font-semibold"
        >
          <span>{isExpanded ? 'Hide' : 'Compare'}</span>
          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {isExpanded && (
        <div className="mt-4 pt-3 border-t border-slate-800/80 animate-in fade-in duration-150">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {/* Native AWS Column */}
            <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-slate-400 font-bold border-b border-slate-800 pb-2">
                <span className="w-2 h-2 rounded-full bg-slate-600" />
                <span>AWS Compute Optimizer (Native)</span>
              </div>
              <ul className="space-y-2 text-[11px] text-slate-400">
                <li className="flex items-start gap-2">
                  <X className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                  <span>Static raw recommendation without interactive why or follow-up questions.</span>
                </li>
                <li className="flex items-start gap-2">
                  <X className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                  <span>No automated execution, no dry-run simulation, and no rollback plan.</span>
                </li>
                <li className="flex items-start gap-2">
                  <X className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                  <span>No git commit or deploy timestamp correlation.</span>
                </li>
                <li className="flex items-start gap-2">
                  <X className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                  <span>Siloed: Cannot connect findings to Savings Plans or Kubernetes clusters.</span>
                </li>
              </ul>
            </div>

            {/* FinPilot Column */}
            <div className="rounded-lg bg-blue-950/20 border border-blue-500/30 p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-cyan-300 font-bold border-b border-blue-500/20 pb-2">
                <span className="w-2 h-2 rounded-full bg-cyan-400" />
                <span>FinPilot FinOps & DevOps Platform</span>
              </div>
              <ul className="space-y-2 text-[11px] text-slate-200">
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Conversational Copilot: Ask &quot;why not go smaller&quot; or &quot;what if traffic surges&quot;.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Risk-Tiered Safe Automation: Mandatory dry-run diff and 24h rollback plan.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Cost-to-Deploy: Traces anomalies directly back to GitHub Actions PRs.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Cross-Module Handoffs: 1-click export to Terraform, K8s, and executive PDF.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
