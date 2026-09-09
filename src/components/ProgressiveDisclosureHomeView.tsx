'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePersona } from '@/lib/persona-context';
import {
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Sparkles,
  BarChart3,
  Layers,
  ArrowRight
} from 'lucide-react';

interface ProgressiveDisclosureHomeViewProps {
  children: React.ReactNode;
}

export default function ProgressiveDisclosureHomeView({
  children,
}: ProgressiveDisclosureHomeViewProps) {
  const { viewMode, setViewMode } = usePersona();
  const [manualExpand, setManualExpand] = useState(false);

  const isExpert = viewMode === 'expert';
  const showDeepContent = isExpert || manualExpand;

  return (
    <div className="space-y-6">
      {/* Simple / Expert Context Banner if in Simple mode */}
      {!isExpert && (
        <div className="flex items-center justify-between bg-slate-900/40 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-400 shrink-0" />
            <span>
              <strong className="text-white">Simple View Active:</strong> Showing priority actions & executive summaries.
            </span>
          </div>

          <button
            type="button"
            onClick={() => setManualExpand((prev) => !prev)}
            className="flex items-center gap-1.5 text-blue-400 hover:text-blue-300 font-semibold transition-colors shrink-0"
          >
            <span>{showDeepContent ? 'Hide Deep Charts' : 'Show Deep Charts & Tables'}</span>
            {showDeepContent ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      )}

      {/* Deep Content (Conditionally disclosed) */}
      {showDeepContent && (
        <div className="space-y-8 animate-in fade-in duration-200">
          {children}
        </div>
      )}
    </div>
  );
}
