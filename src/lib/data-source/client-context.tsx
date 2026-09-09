'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from 'react';
import { usePathname } from 'next/navigation';
import {
  DataSourceMetadata,
  DataSourceType,
  EnvironmentType,
  PageDataSourceSummary,
} from './types';
import { lookupRouteDataSource, computeOverallStatus } from './registry';

interface DataSourceContextValue {
  sources: DataSourceMetadata[];
  summary: PageDataSourceSummary;
  registerSource: (meta: DataSourceMetadata) => void;
  clearSources: () => void;
  highlightActive: boolean;
  setHighlightActive: (active: boolean | ((prev: boolean) => boolean)) => void;
  isDev: boolean;
}

const DataSourceContext = createContext<DataSourceContextValue | null>(null);

const IS_DEV = process.env.NODE_ENV !== 'production';

export function DataSourceProvider({ children }: { children: React.ReactNode }) {
  const [sources, setSources] = useState<DataSourceMetadata[]>([]);
  const [highlightActive, setHighlightActive] = useState<boolean>(false);
  const pathname = usePathname();
  const currentPathRef = useRef(pathname);

  // Clear sources when navigating to a new route
  useEffect(() => {
    if (currentPathRef.current !== pathname) {
      currentPathRef.current = pathname;
      setSources([]);
    }
  }, [pathname]);

  const registerSource = useCallback((meta: DataSourceMetadata) => {
    setSources((prev) => {
      // Deduplicate by endpoint or id
      const existingIndex = prev.findIndex(
        (s) => (meta.endpoint && s.endpoint === meta.endpoint) || s.id === meta.id
      );
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = { ...updated[existingIndex], ...meta };
        return updated;
      }
      return [...prev, meta];
    });
  }, []);

  const clearSources = useCallback(() => {
    setSources([]);
  }, []);

  // Global fetch interception in dev mode
  useEffect(() => {
    if (!IS_DEV || typeof window === 'undefined') return;

    const originalFetch = window.fetch;

    window.fetch = async function (...args) {
      const startTime = performance.now();
      let inputUrl = '';
      if (typeof args[0] === 'string') {
        inputUrl = args[0];
      } else if (args[0] instanceof Request) {
        inputUrl = args[0].url;
      } else if (args[0] instanceof URL) {
        inputUrl = args[0].href;
      }

      try {
        const response = await originalFetch.apply(this, args);
        const durationMs = Math.round(performance.now() - startTime);

        // Check for FinPilot data source headers
        const metaHeader = response.headers.get('x-finpilot-meta');
        const dataTypeHeader = response.headers.get('x-finpilot-data-type') as DataSourceType | null;

        if (metaHeader) {
          try {
            const decoded = atob(metaHeader);
            const parsed = JSON.parse(decoded);
            registerSource({
              ...parsed,
              statusCode: response.status,
              latencyMs: durationMs,
            });
          } catch {
            // fallback if base64 parse fails
            if (dataTypeHeader) {
              const envHeader = (response.headers.get('x-finpilot-env') || 'UNKNOWN') as EnvironmentType;
              const sourceHeader = decodeURIComponent(response.headers.get('x-finpilot-source') || '');
              registerSource({
                id: `fetch-${Date.now()}-${Math.random()}`,
                name: inputUrl,
                dataType: dataTypeHeader,
                environment: envHeader,
                source: sourceHeader || inputUrl,
                delivery: (response.headers.get('x-finpilot-delivery') as any) || 'LIVE',
                endpoint: inputUrl,
                statusCode: response.status,
                latencyMs: durationMs,
                timestamp: new Date().toISOString(),
              });
            }
          }
        } else if (inputUrl.startsWith('/api/') || inputUrl.includes('/api/')) {
          // Fallback to central route registry heuristics
          const inferred = lookupRouteDataSource(inputUrl);
          registerSource({
            ...inferred,
            statusCode: response.status,
            latencyMs: durationMs,
          });
        }

        return response;
      } catch (err) {
        throw err;
      }
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, [registerSource]);

  // Compute Page Summary
  const summary: PageDataSourceSummary = useMemo(() => {
    const { overallStatus, primaryEnvironment } = computeOverallStatus(sources);

    const sourcesByType: Record<DataSourceType, number> = {
      REAL: 0,
      DEVELOPMENT: 0,
      STAGING: 0,
      MOCK: 0,
      DUMMY: 0,
      HARDCODED: 0,
      FIXTURE: 0,
      GENERATED: 0,
      CACHE: 0,
      FALLBACK: 0,
      MIXED: 0,
      UNKNOWN: 0,
    };

    sources.forEach((s) => {
      if (sourcesByType[s.dataType] !== undefined) {
        sourcesByType[s.dataType]++;
      } else {
        sourcesByType.UNKNOWN++;
      }
    });

    return {
      route: pathname,
      overallStatus,
      primaryEnvironment,
      totalSources: sources.length,
      sourcesByType,
      sources,
    };
  }, [sources, pathname]);

  return (
    <DataSourceContext.Provider
      value={{
        sources,
        summary,
        registerSource,
        clearSources,
        highlightActive,
        setHighlightActive,
        isDev: IS_DEV,
      }}
    >
      {children}
    </DataSourceContext.Provider>
  );
}

export function useDataSourceRegistry() {
  const ctx = useContext(DataSourceContext);
  if (!ctx) {
    throw new Error('useDataSourceRegistry must be used within a DataSourceProvider');
  }
  return ctx;
}

/**
 * Hook for manually registering data sources from client components or static imports.
 */
export function useRegisterDataSource(metadata: DataSourceMetadata) {
  const { registerSource } = useDataSourceRegistry();
  useEffect(() => {
    registerSource(metadata);
  }, [registerSource, metadata]);
}

/**
 * Bridge component for React Server Components to hydrate initial data sources
 * (e.g. SQLite database queries, server-rendered snapshots).
 */
export function ServerDataBridge({ sources }: { sources: DataSourceMetadata[] }) {
  const { registerSource } = useDataSourceRegistry();
  const mounted = useRef(false);

  useEffect(() => {
    if (mounted.current) return;
    mounted.current = true;
    sources.forEach((s) => registerSource(s));
  }, [registerSource, sources]);

  return null;
}

/**
 * Component wrapper that demarcates a UI section with specific data source metadata
 * and renders on-screen glowing outlines when visual inspection is enabled.
 */
export function DataBoundary({
  name,
  dataType,
  environment = 'LOCAL',
  source,
  children,
  className = '',
}: {
  name: string;
  dataType: DataSourceType;
  environment?: EnvironmentType;
  source: string;
  children: React.ReactNode;
  className?: string;
}) {
  const { registerSource, highlightActive } = useDataSourceRegistry();

  useEffect(() => {
    registerSource({
      id: `boundary-${name.toLowerCase().replace(/\s+/g, '-')}`,
      name,
      component: name,
      dataType,
      environment,
      source,
      delivery: 'IN_MEMORY',
      timestamp: new Date().toISOString(),
    });
  }, [registerSource, name, dataType, environment, source]);

  const borderStyles: Record<DataSourceType, string> = {
    REAL: 'outline-2 outline-emerald-500 outline-dashed relative',
    DEVELOPMENT: 'outline-2 outline-emerald-500 outline-dashed relative',
    STAGING: 'outline-2 outline-blue-500 outline-dashed relative',
    MOCK: 'outline-2 outline-amber-500 outline-dashed relative',
    DUMMY: 'outline-2 outline-rose-500 outline-dashed relative',
    HARDCODED: 'outline-2 outline-rose-500 outline-dashed relative',
    FIXTURE: 'outline-2 outline-indigo-500 outline-dashed relative',
    GENERATED: 'outline-2 outline-purple-500 outline-dashed relative',
    CACHE: 'outline-2 outline-cyan-500 outline-dashed relative',
    FALLBACK: 'outline-2 outline-orange-500 outline-dashed relative',
    MIXED: 'outline-2 outline-fuchsia-500 outline-dashed relative',
    UNKNOWN: 'outline-2 outline-slate-500 outline-dashed relative',
  };

  const badgeColors: Record<DataSourceType, string> = {
    REAL: 'bg-emerald-600 text-white',
    DEVELOPMENT: 'bg-emerald-600 text-white',
    STAGING: 'bg-blue-600 text-white',
    MOCK: 'bg-amber-600 text-white',
    DUMMY: 'bg-rose-600 text-white',
    HARDCODED: 'bg-rose-600 text-white',
    FIXTURE: 'bg-indigo-600 text-white',
    GENERATED: 'bg-purple-600 text-white',
    CACHE: 'bg-cyan-600 text-white',
    FALLBACK: 'bg-orange-600 text-white',
    MIXED: 'bg-fuchsia-600 text-white',
    UNKNOWN: 'bg-slate-600 text-white',
  };

  return (
    <div
      data-source-type={dataType}
      data-source-name={name}
      className={`${className} ${highlightActive ? borderStyles[dataType] : ''}`}
    >
      {highlightActive && (
        <div
          className={`absolute -top-3 left-3 z-50 px-2 py-0.5 rounded text-[10px] font-mono font-bold tracking-wider uppercase shadow-md flex items-center gap-1.5 ${badgeColors[dataType]}`}
        >
          <span>{dataType}</span>
          <span className="opacity-75">|</span>
          <span className="font-normal normal-case">{name}</span>
        </div>
      )}
      {children}
    </div>
  );
}
