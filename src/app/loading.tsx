import React from 'react';

export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Loading page content...">
      {/* Top fast pulse line */}
      <div className="h-0.5 w-full bg-gradient-to-r from-blue-500 via-indigo-500 to-cyan-400 rounded-full opacity-80" />

      {/* Page Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div className="space-y-2">
          <div className="h-5 w-36 bg-slate-800/80 rounded-full" />
          <div className="h-8 w-64 sm:w-80 bg-slate-800 rounded-lg" />
          <div className="h-4 w-96 max-w-full bg-slate-800/60 rounded" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-9 w-24 bg-slate-800/80 rounded-lg" />
          <div className="h-9 w-28 bg-slate-800/80 rounded-lg" />
        </div>
      </div>

      {/* 4 Metric Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 w-24 bg-slate-800 rounded" />
              <div className="h-7 w-7 rounded-lg bg-slate-800" />
            </div>
            <div className="h-7 w-32 bg-slate-800 rounded-md" />
            <div className="h-3 w-40 bg-slate-800/60 rounded" />
          </div>
        ))}
      </div>

      {/* Main Content Skeleton (Two side-by-side or stacked panels) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-slate-800/80 bg-slate-900/40 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="h-5 w-48 bg-slate-800 rounded" />
            <div className="h-4 w-20 bg-slate-800/60 rounded" />
          </div>
          <div className="h-64 w-full bg-slate-800/40 rounded-lg" />
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-6 space-y-4">
          <div className="h-5 w-36 bg-slate-800 rounded" />
          <div className="space-y-3">
            {[1, 2, 3, 4].map((j) => (
              <div key={j} className="h-12 w-full bg-slate-800/40 rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
