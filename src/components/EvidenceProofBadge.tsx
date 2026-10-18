'use client';

import React, { useState } from 'react';
import { EvidenceProof } from '@/lib/cleanup/types';
import { 
  ShieldCheck, 
  ShieldAlert, 
  ChevronDown, 
  ChevronUp, 
  CheckCircle2, 
  AlertTriangle,
  Clock,
  Sparkles,
  Lock
} from 'lucide-react';

interface EvidenceProofBadgeProps {
  evidenceProof?: EvidenceProof;
  resourceId?: string;
  resourceType?: string;
}

export function EvidenceProofBadge({ evidenceProof, resourceId, resourceType }: EvidenceProofBadgeProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (!evidenceProof) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono bg-slate-800 text-slate-400 border border-slate-700">
        <Clock className="w-3 h-3" /> Telemetry Pending
      </span>
    );
  }

  const isProven = evidenceProof.confidencePercent >= 90;

  return (
    <div className="relative inline-block text-left">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all shadow-sm ${
          isProven
            ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20'
            : 'bg-amber-500/10 text-amber-300 border border-amber-500/30 hover:bg-amber-500/20'
        }`}
        title="Click to view senior DevOps multi-telemetry evidence proof"
      >
        {isProven ? (
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        ) : (
          <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        )}
        <span>{evidenceProof.daysInactive}d Multi-Signal Verified</span>
        <span className="font-mono text-[10px] px-1 py-0.2 bg-black/40 rounded border border-white/10">
          {evidenceProof.confidencePercent}%
        </span>
        {isOpen ? (
          <ChevronUp className="w-3 h-3 opacity-70" />
        ) : (
          <ChevronDown className="w-3 h-3 opacity-70" />
        )}
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-2 w-80 md:w-96 rounded-xl bg-slate-900/95 backdrop-blur-md p-4 text-xs shadow-2xl border border-slate-700/80 right-0 sm:left-0 sm:right-auto text-slate-200">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span className="font-semibold text-white">Multi-Signal Evidence Audit</span>
            </div>
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-semibold ${
              isProven ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
            }`}>
              {isProven ? 'SAFE TO REMOVE' : 'INVESTIGATION ADVISED'}
            </span>
          </div>

          <div className="space-y-2 mb-3">
            <div className="text-[11px] text-slate-400">
              Verified across independent AWS telemetry streams for <span className="font-mono text-cyan-300">{resourceId || 'resource'}</span>:
            </div>
            <div className="space-y-1.5 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80">
              {evidenceProof.signalsVerified.map((sig, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                  <span className="text-[11px] text-slate-300 leading-tight font-mono">{sig}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-800/60 rounded-lg p-2.5 border border-slate-700/50">
            <div className="flex items-center gap-1.5 text-slate-300 font-medium mb-1">
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>Pre-Deletion Safety Protocol:</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
              {evidenceProof.preDeletionSafetyHold}
            </p>
          </div>

          <div className="mt-3 flex justify-between items-center text-[10px] text-slate-500">
            <span>FinPilot Cloud Sentinel Engine</span>
            <button
              onClick={() => setIsOpen(false)}
              className="text-cyan-400 hover:text-cyan-300 underline font-medium"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
