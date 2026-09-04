'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { TAB_GUIDES, TabGuideInfo } from '@/lib/tab-guides';
import {
  Lightbulb,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  TrendingUp,
  Clock,
  Sparkles,
  ArrowRight,
  ExternalLink
} from 'lucide-react';

interface TabContextGuideProps {
  route?: string;
  guide?: TabGuideInfo;
  defaultCollapsed?: boolean;
}

export default function TabContextGuide({
  route,
  guide: customGuide,
  defaultCollapsed = false,
}: TabContextGuideProps) {
  const pathname = usePathname();
  const activeRoute = route || pathname;

  // Resolve guide info
  const guide = customGuide || TAB_GUIDES[activeRoute];

  // Collapsed state persisted in localStorage
  const [isCollapsed, setIsCollapsed] = useState<boolean>(defaultCollapsed);
  const [isMounted, setIsMounted] = useState<boolean>(false);

  useEffect(() => {
    setIsMounted(true);
    try {
      const stored = localStorage.getItem(`finpilot_guide_collapsed_${activeRoute}`);
      if (stored !== null) {
        setIsCollapsed(stored === 'true');
      }
    } catch {}
  }, [activeRoute]);

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(`finpilot_guide_collapsed_${activeRoute}`, String(next));
      } catch {}
      return next;
    });
  };

  // If no guide exists for this specific sub-route, return null
  if (!guide) {
    return null;
  }

  return (
    <aside
      aria-label={`Context guide for ${guide.title}`}
      className="mb-6 rounded-xl border border-blue-900/40 bg-gradient-to-r from-blue-950/25 via-[#0d1527]/60 to-slate-900/40 backdrop-blur-sm overflow-hidden transition-all duration-200 shadow-sm shadow-blue-950/20"
    >
      {/* ── Top Bar ────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-6 h-6 rounded-lg bg-blue-500/15 text-blue-400 border border-blue-500/25 flex items-center justify-center shrink-0">
            <Lightbulb className="w-3.5 h-3.5" />
          </div>
          <div className="flex items-center gap-2 truncate">
            <span className="text-xs font-semibold text-white tracking-tight">
              Quick Guide: <span className="text-blue-300 font-medium">{guide.title}</span>
            </span>
            <span className="hidden md:inline text-slate-500 text-xs">—</span>
            <span className="hidden md:inline text-xs text-slate-400 truncate">
              {guide.subtitle}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleCollapse}
          aria-expanded={!isCollapsed}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-colors shrink-0"
        >
          <span>{isCollapsed ? 'Explain this tab' : 'Collapse guide'}</span>
          {isCollapsed ? (
            <ChevronDown className="w-3.5 h-3.5" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* ── Expanded Content ───────────────────────────────────────────────── */}
      {!isCollapsed && (
        <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-1 border-t border-slate-800/60 animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-2">
            {/* 1. What is this */}
            <div className="flex flex-col p-3.5 rounded-lg bg-slate-900/50 border border-slate-800/60">
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-300 mb-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-blue-400" />
                <span>What is this?</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {guide.whatIsIt}
              </p>
            </div>

            {/* 2. What benefit do you get */}
            <div className="flex flex-col p-3.5 rounded-lg bg-slate-900/50 border border-slate-800/60">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300 mb-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                <span>What benefit do you get?</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {guide.benefit}
              </p>
            </div>

            {/* 3. When should you use it */}
            <div className="flex flex-col p-3.5 rounded-lg bg-slate-900/50 border border-slate-800/60">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300 mb-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span>When should you use it?</span>
              </div>
              <ul className="text-xs text-slate-300 space-y-1.5 list-disc list-inside">
                {guide.whenToUse.map((item, idx) => (
                  <li key={idx} className="leading-snug">
                    <span className="text-slate-300">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Optional bottom callout / tip */}
          {guide.tips && (
            <div className="mt-3 px-3 py-2 rounded-lg bg-blue-950/20 border border-blue-500/20 flex items-center justify-between text-xs text-blue-300">
              <div className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span><strong>Pro Tip:</strong> {guide.tips}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
