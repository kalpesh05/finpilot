'use client';

import React from 'react';
import { usePersona } from '@/lib/persona-context';
import { Sparkles, SlidersHorizontal } from 'lucide-react';
import FinOpsTooltip from './FinOpsTooltip';

export default function ViewModeSwitcher() {
  const { viewMode, setViewMode } = usePersona();

  return (
    <div className="flex items-center gap-1.5 bg-slate-950/80 border border-slate-800 rounded-xl p-1 shadow-inner">
      <button
        type="button"
        onClick={() => setViewMode('simple')}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
          viewMode === 'simple'
            ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
            : 'text-slate-400 hover:text-slate-200'
        }`}
      >
        <Sparkles className="w-3.5 h-3.5" />
        <span>Simple</span>
      </button>

      <button
        type="button"
        onClick={() => setViewMode('expert')}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
          viewMode === 'expert'
            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
            : 'text-slate-400 hover:text-slate-200'
        }`}
      >
        <SlidersHorizontal className="w-3.5 h-3.5" />
        <span>Expert</span>
      </button>

      <FinOpsTooltip
        customTitle="Progressive Disclosure Toggle"
        customText="Simple Mode presents a clean 'What should I do today?' action list and plain-English summaries. Expert Mode unlocks full multi-series charts, raw telemetry tables, and CLI/HCL scripts."
      />
    </div>
  );
}
