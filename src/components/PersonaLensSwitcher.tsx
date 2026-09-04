'use client';

import React from 'react';
import { usePersona, PersonaLens, PERSONA_METADATA } from '@/lib/persona-context';

export default function PersonaLensSwitcher() {
  const {
    activeLens,
    setActiveLens,
    showAllRoutes,
    toggleShowAllRoutes,
    showDataProvenance,
    toggleShowDataProvenance,
  } = usePersona();

  const lenses: PersonaLens[] = ['executive', 'developer', 'devops'];

  return (
    <div className="flex items-center gap-1.5" aria-label="Perspective view switcher">
      <div className="flex items-center bg-slate-900/90 p-0.5 rounded-lg border border-slate-800 shadow-inner">
        {lenses.map((lens) => {
          const meta = PERSONA_METADATA[lens];
          const isActive = activeLens === lens && !showAllRoutes;

          return (
            <button
              key={lens}
              type="button"
              onClick={() => setActiveLens(lens)}
              title={`${meta.label}: ${meta.tagline}`}
              aria-pressed={isActive}
              className={`
                relative flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all duration-150
                ${isActive
                  ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }
              `}
            >
              <span className="text-xs shrink-0 leading-none">{meta.icon}</span>
              <span className="hidden lg:inline">{meta.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {showAllRoutes && (
        <button
          type="button"
          onClick={toggleShowAllRoutes}
          title="Return to persona filtered view"
          className="px-2 py-1 rounded-md text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition-all"
        >
          All 40 Tools Active ✕
        </button>
      )}

      {/* Real vs Mock Data Provenance Toggle */}
      <button
        type="button"
        onClick={toggleShowDataProvenance}
        title={showDataProvenance ? "Hide Real vs Mock Data Tags" : "Show Real vs Mock Data Tags (Dev Testing)"}
        aria-pressed={showDataProvenance}
        className={`
          flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium transition-all
          ${showDataProvenance
            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold'
            : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/60 border border-transparent'
          }
        `}
      >
        <span className="text-[11px]">🏷️</span>
        <span className="hidden xl:inline">{showDataProvenance ? 'Data: Tagged' : 'Dev Tags'}</span>
      </button>
    </div>
  );
}
