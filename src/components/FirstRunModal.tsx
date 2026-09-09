'use client';

import React from 'react';
import { usePersona, PersonaLens, PERSONA_METADATA } from '@/lib/persona-context';
import { Sparkles, X, ArrowRight } from 'lucide-react';

export default function FirstRunModal() {
  const { hasSelectedPersona, setActiveLens, dismissFirstRunModal } = usePersona();

  if (hasSelectedPersona) {
    return null;
  }

  const handleSelect = (lens: PersonaLens) => {
    setActiveLens(lens);
  };

  const options: PersonaLens[] = ['executive', 'devops', 'finops'];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-2xl bg-[#0c1220] border border-slate-700/80 rounded-2xl shadow-2xl p-6 sm:p-8 text-left max-h-[90vh] overflow-y-auto">
        {/* Glow effect */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-24 bg-blue-500/10 blur-3xl pointer-events-none" />

        {/* Close / Skip button */}
        <button
          onClick={dismissFirstRunModal}
          aria-label="Skip onboarding"
          className="absolute top-5 right-5 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-7 h-7 rounded-lg bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center text-sm">
            <Sparkles className="w-4 h-4" />
          </div>
          <span className="text-xs uppercase font-bold tracking-widest text-blue-400">
            Personalize Your Workspace
          </span>
        </div>

        <h2 id="welcome-title" className="text-xl sm:text-2xl font-bold text-white tracking-tight">
          How will you be using FinPilot?
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 mt-1.5 mb-6">
          We tailor your navigation and dashboard so you only see what matters to you. You can change this anytime from the top header or sidebar.
        </p>

        {/* 3 Persona Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-6">
          {options.map((lens) => {
            const meta = PERSONA_METADATA[lens];
            const isPopular = lens === 'devops';

            return (
              <button
                key={lens}
                type="button"
                onClick={() => handleSelect(lens)}
                className={`
                  group relative flex flex-col p-4 rounded-xl border text-left transition-all duration-200
                  hover:scale-[1.02] hover:shadow-lg
                  ${isPopular
                    ? 'border-blue-500/60 bg-blue-950/20 hover:border-blue-400 hover:bg-blue-900/30'
                    : 'border-slate-800 bg-slate-900/50 hover:border-slate-700 hover:bg-slate-850'
                  }
                `}
              >
                {isPopular && (
                  <span className="absolute -top-2.5 right-3 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-blue-500 text-white shadow-sm">
                    Popular
                  </span>
                )}

                <div className="text-2xl mb-2.5">{meta.icon}</div>
                <h3 className="font-semibold text-sm text-slate-100 group-hover:text-white mb-1">
                  {meta.shortLabel}
                </h3>
                <span className="text-[11px] font-medium text-slate-400 mb-2 leading-tight">
                  {meta.targetRole}
                </span>
                <p className="text-[11px] text-slate-500 leading-relaxed mt-auto">
                  {meta.tagline}
                </p>

                <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs text-blue-400 group-hover:text-blue-300 font-medium">
                  <span>Select view</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-800/80 text-xs text-slate-500">
          <span>All 34 tools remain fully accessible anytime under &quot;All Access&quot;.</span>
          <button
            type="button"
            onClick={dismissFirstRunModal}
            className="text-slate-400 hover:text-slate-200 hover:underline transition-colors"
          >
            Skip for now &rarr;
          </button>
        </div>
      </div>
    </div>
  );
}
