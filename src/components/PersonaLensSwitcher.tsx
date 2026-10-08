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

  const lenses: PersonaLens[] = ['my_footprint', 'finops', 'devops', 'executive', 'all'];

  return (
    <div className="flex items-center gap-1.5" aria-label="Perspective view switcher">
      <div className="flex items-center bg-slate-900/90 p-0.5 rounded-lg border border-slate-800 shadow-inner">
        {lenses.map((lens) => {
          const meta = PERSONA_METADATA[lens];
          const isActive = activeLens === lens;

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
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                }
              `}
            >
              <span className="text-xs shrink-0 leading-none">{meta.icon}</span>
              <span className="hidden 2xl:inline">{meta.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Real vs Mock Data Provenance Toggle */}
      <button
        type="button"
        onClick={toggleShowDataProvenance}
        title={showDataProvenance ? 'Data Origin Badges are ON (Showing Live AWS vs Calculated vs Demo)' : 'Turn ON Data Origin Badges'}
        aria-pressed={showDataProvenance}
        className={`
          flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium transition-all shrink-0
          ${showDataProvenance
            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold shadow-sm'
            : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/60 border border-transparent'
          }
        `}
      >
        <span className="text-[11px]">🏷️</span>
        <span className="hidden 2xl:inline">{showDataProvenance ? 'Data Origins: ON' : 'Data Origins'}</span>
      </button>
    </div>
  );
}
