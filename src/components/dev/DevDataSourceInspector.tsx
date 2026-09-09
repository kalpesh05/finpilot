'use client';

import React, { useState } from 'react';
import { useDataSourceRegistry } from '@/lib/data-source/client-context';
import { DataSourceType } from '@/lib/data-source/types';
import {
  ShieldAlert,
  Database,
  Eye,
  EyeOff,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  X,
  Layers,
  Sparkles,
  Server,
  Activity,
  Code,
  Info,
} from 'lucide-react';

export default function DevDataSourceInspector() {
  const { summary, sources, highlightActive, setHighlightActive, isDev } =
    useDataSourceRegistry();
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Strictly disabled in production
  if (!isDev) return null;

  const getStatusBadge = (status: DataSourceType) => {
    switch (status) {
      case 'REAL':
      case 'DEVELOPMENT':
        return {
          label: 'REAL DATA',
          bg: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
          dot: 'bg-emerald-500',
        };
      case 'MOCK':
        return {
          label: 'MOCK DATA',
          bg: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
          dot: 'bg-amber-500',
        };
      case 'HARDCODED':
      case 'DUMMY':
        return {
          label: 'HARDCODED / DUMMY',
          bg: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
          dot: 'bg-rose-500',
        };
      case 'GENERATED':
        return {
          label: 'GENERATED / SIMULATION',
          bg: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
          dot: 'bg-purple-500',
        };
      case 'CACHE':
        return {
          label: 'CACHED DATA',
          bg: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
          dot: 'bg-cyan-500',
        };
      case 'MIXED':
        return {
          label: 'MIXED DATA',
          bg: 'bg-fuchsia-500/15 text-fuchsia-400 border-fuchsia-500/30',
          dot: 'bg-fuchsia-500 animate-pulse',
        };
      case 'FIXTURE':
        return {
          label: 'FIXTURE / TEMPLATE',
          bg: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
          dot: 'bg-indigo-500',
        };
      default:
        return {
          label: 'UNKNOWN SOURCE',
          bg: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
          dot: 'bg-slate-500',
        };
    }
  };

  const statusStyle = getStatusBadge(summary.overallStatus);

  const copyDiagnostic = () => {
    const report = {
      route: summary.route,
      overallStatus: summary.overallStatus,
      primaryEnvironment: summary.primaryEnvironment,
      totalSources: summary.totalSources,
      sourcesByType: summary.sourcesByType,
      sources: summary.sources,
      generatedAt: new Date().toISOString(),
    };
    navigator.clipboard.writeText(JSON.stringify(report, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <aside
      aria-label="FinPilot Data Observability Inspector"
      className="fixed bottom-4 left-4 sm:bottom-5 sm:left-5 z-50 font-sans"
    >
      {/* ── Collapsed Floating Badge ────────────────────────────────────────── */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className={`flex items-center gap-2.5 px-3.5 py-2 rounded-full border shadow-2xl backdrop-blur-md transition-all hover:scale-105 ${statusStyle.bg}`}
          title="Click to inspect page data sources"
        >
          <span className={`w-2.5 h-2.5 rounded-full ${statusStyle.dot}`} />
          <span className="text-xs font-semibold tracking-wide">
            {statusStyle.label}
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/40 text-slate-300 font-mono">
            {summary.totalSources} {summary.totalSources === 1 ? 'source' : 'sources'}
          </span>
          <span className="text-[10px] text-slate-400 uppercase font-mono">
            {summary.primaryEnvironment}
          </span>
        </button>
      )}

      {/* ── Expanded Inspector Drawer ───────────────────────────────────────── */}
      {isOpen && (
        <div className="w-[420px] max-w-[calc(100vw-32px)] max-h-[85vh] bg-slate-950/95 border border-slate-800 rounded-2xl shadow-2xl backdrop-blur-xl flex flex-col overflow-hidden text-slate-200 animate-in fade-in slide-in-from-bottom-4 duration-200">
          {/* Header */}
          <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400">
                <Database className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-white tracking-tight">
                    Data Observability
                  </h3>
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
                    DEV ONLY
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-mono truncate max-w-[200px]">
                  {summary.route || '/'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={copyDiagnostic}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
                title="Copy diagnostic report JSON"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
                title="Close inspector"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Overview Banner */}
          <div className="p-4 border-b border-slate-800/80 bg-slate-900/20 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${statusStyle.dot}`} />
                <span className="text-xs font-bold tracking-wide">
                  {statusStyle.label}
                </span>
              </div>
              <div className="text-xs text-slate-400 font-mono">
                Env: <strong className="text-slate-200">{summary.primaryEnvironment}</strong>
              </div>
            </div>

            {/* Counts breakdown */}
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800">
                <div className="text-[10px] text-slate-400">Real</div>
                <div className="text-sm font-bold text-emerald-400">
                  {summary.sourcesByType.REAL + summary.sourcesByType.DEVELOPMENT}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800">
                <div className="text-[10px] text-slate-400">Mock/Dummy</div>
                <div className="text-sm font-bold text-amber-400">
                  {summary.sourcesByType.MOCK + summary.sourcesByType.HARDCODED}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800">
                <div className="text-[10px] text-slate-400">Generated</div>
                <div className="text-sm font-bold text-purple-400">
                  {summary.sourcesByType.GENERATED}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800">
                <div className="text-[10px] text-slate-400">Total</div>
                <div className="text-sm font-bold text-white">
                  {summary.totalSources}
                </div>
              </div>
            </div>

            {/* Highlight Toggle Switch */}
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <Eye className="w-3.5 h-3.5 text-blue-400" />
                <span>Highlight Sources on Screen</span>
              </div>
              <button
                type="button"
                onClick={() => setHighlightActive((prev) => !prev)}
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                  highlightActive ? 'bg-blue-600' : 'bg-slate-800'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                    highlightActive ? 'translate-x-4' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Sources List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {sources.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-xs">
                No active data sources captured for this route yet.
              </div>
            ) : (
              sources.map((src) => {
                const badge = getStatusBadge(src.dataType);
                const isExpanded = expandedId === src.id;

                return (
                  <div
                    key={src.id}
                    className="p-3 rounded-xl bg-slate-900/50 border border-slate-800 hover:border-slate-700 transition"
                  >
                    <div
                      className="flex items-start justify-between cursor-pointer"
                      onClick={() => setExpandedId(isExpanded ? null : src.id)}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.bg}`}
                          >
                            {src.dataType}
                          </span>
                          <span className="text-xs font-semibold text-white">
                            {src.name}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                          <Server className="w-3 h-3 text-slate-500" />
                          <span className="font-mono text-[10px] truncate max-w-[240px]">
                            {src.source}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-500 font-mono uppercase">
                          {src.delivery}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </div>
                    </div>

                    {/* Expandable Details */}
                    {isExpanded && (
                      <div className="mt-3 pt-2.5 border-t border-slate-800/80 space-y-1.5 text-[11px] text-slate-300 font-mono">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Environment:</span>
                          <span className="text-slate-200">{src.environment}</span>
                        </div>
                        {src.endpoint && (
                          <div className="flex justify-between">
                            <span className="text-slate-500">Endpoint:</span>
                            <span className="text-slate-200">{src.endpoint}</span>
                          </div>
                        )}
                        {src.latencyMs !== undefined && (
                          <div className="flex justify-between">
                            <span className="text-slate-500">Latency:</span>
                            <span className="text-slate-200">{src.latencyMs}ms</span>
                          </div>
                        )}
                        {src.statusCode !== undefined && (
                          <div className="flex justify-between">
                            <span className="text-slate-500">HTTP Status:</span>
                            <span className="text-slate-200">{src.statusCode}</span>
                          </div>
                        )}
                        {src.details && (
                          <div className="mt-2 p-2 rounded bg-slate-950 border border-slate-800/60 space-y-1">
                            <div className="text-[10px] text-slate-400 uppercase font-semibold">
                              Details:
                            </div>
                            {Object.entries(src.details).map(([k, v]) => (
                              <div key={k} className="flex justify-between text-[10px]">
                                <span className="text-slate-500">{k}:</span>
                                <span className="text-slate-300">
                                  {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="p-3 border-t border-slate-800 bg-slate-900/40 text-[11px] text-slate-500 flex items-center justify-between">
            <span>FinPilot Data Provenance Layer</span>
            <span className="font-mono text-[10px]">v1.0.0-dev</span>
          </div>
        </div>
      )}
    </aside>
  );
}
