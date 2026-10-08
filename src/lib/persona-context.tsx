'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  FeaturePackId,
  CommercialTier,
  PACK_DEFINITIONS,
  isRouteInLens,
  isRouteInActivePacks,
  LENS_DEFINITIONS,
} from '@/lib/packaging/types';

export type PersonaLens = 'my_footprint' | 'executive' | 'devops' | 'finops' | 'all' | 'developer';

export interface PersonaMetadata {
  id: PersonaLens;
  label: string;
  shortLabel: string;
  tagline: string;
  targetRole: string;
  icon: string;
  badgeColor: 'blue' | 'amber' | 'emerald' | 'indigo' | 'rose';
  defaultToolCount: number;
}

export const PERSONA_METADATA: Record<PersonaLens, PersonaMetadata> = {
  my_footprint: {
    id: 'my_footprint',
    label: 'My Footprint (Discovered Stack)',
    shortLabel: 'My Footprint',
    tagline: 'Only services actively running or incurring spend in your connected AWS account',
    targetRole: 'Engineers & Architects',
    icon: '⚡',
    badgeColor: 'emerald',
    defaultToolCount: 8,
  },
  executive: {
    id: 'executive',
    label: 'Executive & Finance',
    shortLabel: 'Executive',
    tagline: 'High-level business spend, budget forecasts, SaaS margins, and audit reports',
    targetRole: 'Founders, CFOs, VP Engineering',
    icon: '👔',
    badgeColor: 'blue',
    defaultToolCount: 7,
  },
  devops: {
    id: 'devops',
    label: 'DevOps & SRE Engineering',
    shortLabel: 'DevOps',
    tagline: 'Architecture topology, K8s pod economics, RDS/Dynamo tuner, S3 lens, and IaC drift',
    targetRole: 'DevOps, SREs, Platform Engineers',
    icon: '🛠️',
    badgeColor: 'indigo',
    defaultToolCount: 13,
  },
  finops: {
    id: 'finops',
    label: 'FinOps Specialist & Governance',
    shortLabel: 'FinOps',
    tagline: 'Commitments autopilot, tag hygiene, multi-account tree, and split chargebacks',
    targetRole: 'FinOps Practitioners, Cloud Economists',
    icon: '💰',
    badgeColor: 'emerald',
    defaultToolCount: 14,
  },
  all: {
    id: 'all',
    label: 'All Features (Power User)',
    shortLabel: 'All Access',
    tagline: 'Complete 34-tool platform catalog with live keyword search and filtering',
    targetRole: 'Cloud Architects, Administrators',
    icon: '🌐',
    badgeColor: 'amber',
    defaultToolCount: 34,
  },
  developer: {
    // Backwards compatibility alias to devops
    id: 'developer',
    label: 'DevOps & SRE Engineering',
    shortLabel: 'DevOps',
    tagline: 'Architecture topology, K8s pod economics, RDS/Dynamo tuner, S3 lens, and IaC drift',
    targetRole: 'DevOps, SREs, Platform Engineers',
    icon: '🛠️',
    badgeColor: 'indigo',
    defaultToolCount: 13,
  },
};

export const DEFAULT_ACTIVE_PACKS: FeaturePackId[] = [
  'core',
  'devops_k8s',
  'database_storage',
  'governance_enterprise',
  'multicloud',
];

export type ViewMode = 'simple' | 'expert';
export type ExecutionMode = 'auditor' | 'autopilot';

interface PersonaContextType {
  activeLens: PersonaLens;
  setActiveLens: (lens: PersonaLens) => void;
  showAllRoutes: boolean;
  setShowAllRoutes: (show: boolean) => void;
  toggleShowAllRoutes: () => void;
  hasSelectedPersona: boolean;
  dismissFirstRunModal: () => void;
  showDataProvenance: boolean;
  toggleShowDataProvenance: () => void;

  // Active AWS Footprint (Discovered Services)
  footprintRoutes: string[] | null;
  detectedServicesCount: number;
  isFootprintLoading: boolean;

  // Progressive Disclosure: Simple vs Expert Mode
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  toggleViewMode: () => void;

  // Operational Safety: Auditor (100% Read-Only) vs Autopilot (Active Guided)
  executionMode: ExecutionMode;
  setExecutionMode: (mode: ExecutionMode) => void;
  toggleExecutionMode: () => void;

  // Commercial Packaging & Module Hub extensions
  activePacks: FeaturePackId[];
  togglePack: (packId: FeaturePackId) => void;
  commercialTier: CommercialTier;
  setCommercialTier: (tier: CommercialTier) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  isRouteVisible: (route: string) => boolean;
}

const PersonaContext = createContext<PersonaContextType | undefined>(undefined);

const LOCAL_STORAGE_LENS_KEY = 'finpilot_user_lens';
const LOCAL_STORAGE_HAS_CHOSEN_KEY = 'finpilot_has_selected_lens';
const LOCAL_STORAGE_DATA_TAGS_KEY = 'finpilot_show_data_tags';
const LOCAL_STORAGE_PACKS_KEY = 'finpilot_active_packs';
const LOCAL_STORAGE_TIER_KEY = 'finpilot_commercial_tier';
const LOCAL_STORAGE_VIEW_MODE_KEY = 'finpilot_view_mode';
const LOCAL_STORAGE_EXECUTION_MODE_KEY = 'finpilot_execution_mode';

export function PersonaProvider({ children }: { children: React.ReactNode }) {
  const [activeLens, setActiveLensState] = useState<PersonaLens>('my_footprint');
  const [footprintRoutes, setFootprintRoutes] = useState<string[] | null>(null);
  const [detectedServicesCount, setDetectedServicesCount] = useState<number>(0);
  const [isFootprintLoading, setIsFootprintLoading] = useState<boolean>(true);
  const [showAllRoutes, setShowAllRoutes] = useState<boolean>(false);
  const [hasSelectedPersona, setHasSelectedPersona] = useState<boolean>(true);
  const [showDataProvenance, setShowDataProvenance] = useState<boolean>(true);
  const [activePacks, setActivePacks] = useState<FeaturePackId[]>(DEFAULT_ACTIVE_PACKS);
  const [commercialTier, setCommercialTierState] = useState<CommercialTier>('growth');
  const [viewMode, setViewModeState] = useState<ViewMode>('simple');
  const [executionMode, setExecutionModeState] = useState<ExecutionMode>('auditor');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isHydrated, setIsHydrated] = useState<boolean>(false);

  // Fetch live footprint from backend
  useEffect(() => {
    let isMounted = true;
    async function loadFootprint() {
      try {
        const res = await fetch('/api/services/footprint');
        const data = await res.json();
        if (isMounted && data.activeRoutes) {
          setFootprintRoutes(data.activeRoutes);
          setDetectedServicesCount(data.detectedServices?.length || 0);
        }
      } catch (err) {
        console.error('Failed to load active footprint:', err);
      } finally {
        if (isMounted) setIsFootprintLoading(false);
      }
    }
    loadFootprint();
    return () => {
      isMounted = false;
    };
  }, []);

  // Rehydrate on client
  useEffect(() => {
    try {
      const storedLens = localStorage.getItem(LOCAL_STORAGE_LENS_KEY) as PersonaLens | null;
      const storedHasChosen = localStorage.getItem(LOCAL_STORAGE_HAS_CHOSEN_KEY);
      const storedDataTags = localStorage.getItem(LOCAL_STORAGE_DATA_TAGS_KEY);
      const storedPacks = localStorage.getItem(LOCAL_STORAGE_PACKS_KEY);
      const storedTier = localStorage.getItem(LOCAL_STORAGE_TIER_KEY) as CommercialTier | null;
      const storedViewMode = localStorage.getItem(LOCAL_STORAGE_VIEW_MODE_KEY) as ViewMode | null;
      const storedExecutionMode = localStorage.getItem(LOCAL_STORAGE_EXECUTION_MODE_KEY) as ExecutionMode | null;

      if (storedLens && ['my_footprint', 'executive', 'devops', 'finops', 'all', 'developer'].includes(storedLens)) {
        setActiveLensState(storedLens === 'developer' ? 'devops' : storedLens);
      } else {
        setActiveLensState('my_footprint');
      }
      setHasSelectedPersona(storedHasChosen === 'true');
      if (storedDataTags !== null) {
        setShowDataProvenance(storedDataTags === 'true');
      } else {
        setShowDataProvenance(true);
      }
      if (storedPacks) {
        const parsed = JSON.parse(storedPacks);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setActivePacks(parsed);
        }
      }
      if (storedTier && ['starter', 'growth', 'enterprise'].includes(storedTier)) {
        setCommercialTierState(storedTier);
      }
      if (storedViewMode === 'expert' || storedViewMode === 'simple') {
        setViewModeState(storedViewMode);
      }
      if (storedExecutionMode === 'auditor' || storedExecutionMode === 'autopilot') {
        setExecutionModeState(storedExecutionMode);
      }
    } catch {
      // localStorage unavailable
    } finally {
      setIsHydrated(true);
    }
  }, []);

  const setActiveLens = useCallback((lens: PersonaLens) => {
    const normalized = lens === 'developer' ? 'devops' : lens;
    setActiveLensState(normalized);
    if (normalized === 'all') {
      setShowAllRoutes(true);
    } else {
      setShowAllRoutes(false);
    }
    try {
      localStorage.setItem(LOCAL_STORAGE_LENS_KEY, normalized);
      localStorage.setItem(LOCAL_STORAGE_HAS_CHOSEN_KEY, 'true');
      setHasSelectedPersona(true);
    } catch {}
  }, []);

  const toggleShowAllRoutes = useCallback(() => {
    setShowAllRoutes((prev) => {
      const next = !prev;
      if (next) {
        setActiveLensState('all');
      } else {
        setActiveLensState('devops');
      }
      return next;
    });
  }, []);

  const toggleShowDataProvenance = useCallback(() => {
    setShowDataProvenance((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(LOCAL_STORAGE_DATA_TAGS_KEY, String(next));
      } catch {}
      return next;
    });
  }, []);

  const dismissFirstRunModal = useCallback(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_HAS_CHOSEN_KEY, 'true');
      setHasSelectedPersona(true);
    } catch {}
  }, []);

  const togglePack = useCallback((packId: FeaturePackId) => {
    if (packId === 'core') return;
    setActivePacks((prev) => {
      const exists = prev.includes(packId);
      const updated = exists ? prev.filter((id) => id !== packId) : [...prev, packId];
      try {
        localStorage.setItem(LOCAL_STORAGE_PACKS_KEY, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, []);

  const setCommercialTier = useCallback((tier: CommercialTier) => {
    setCommercialTierState(tier);
    try {
      localStorage.setItem(LOCAL_STORAGE_TIER_KEY, tier);
    } catch {}
  }, []);

  const setViewMode = useCallback((mode: ViewMode) => {
    setViewModeState(mode);
    try {
      localStorage.setItem(LOCAL_STORAGE_VIEW_MODE_KEY, mode);
    } catch {}
  }, []);

  const toggleViewMode = useCallback(() => {
    setViewModeState((prev) => {
      const next = prev === 'simple' ? 'expert' : 'simple';
      try {
        localStorage.setItem(LOCAL_STORAGE_VIEW_MODE_KEY, next);
      } catch {}
      return next;
    });
  }, []);

  const setExecutionMode = useCallback((mode: ExecutionMode) => {
    setExecutionModeState(mode);
    try {
      localStorage.setItem(LOCAL_STORAGE_EXECUTION_MODE_KEY, mode);
    } catch {}
  }, []);

  const toggleExecutionMode = useCallback(() => {
    setExecutionModeState((prev) => {
      const next = prev === 'auditor' ? 'autopilot' : 'auditor';
      try {
        localStorage.setItem(LOCAL_STORAGE_EXECUTION_MODE_KEY, next);
      } catch {}
      return next;
    });
  }, []);

  const isRouteVisible = useCallback(
    (route: string): boolean => {
      const targetLens = showAllRoutes ? 'all' : (activeLens === 'developer' ? 'devops' : activeLens);
      if (!isRouteInLens(route, targetLens as any, footprintRoutes || undefined)) {
        return false;
      }
      if (!isRouteInActivePacks(route, activePacks)) {
        return false;
      }
      return true;
    },
    [activeLens, showAllRoutes, activePacks, footprintRoutes]
  );

  return (
    <PersonaContext.Provider
      value={{
        activeLens,
        setActiveLens,
        showAllRoutes,
        setShowAllRoutes,
        toggleShowAllRoutes,
        hasSelectedPersona: isHydrated ? hasSelectedPersona : true,
        dismissFirstRunModal,
        showDataProvenance,
        toggleShowDataProvenance,
        footprintRoutes,
        detectedServicesCount,
        isFootprintLoading,
        viewMode,
        setViewMode,
        toggleViewMode,
        executionMode,
        setExecutionMode,
        toggleExecutionMode,
        activePacks,
        togglePack,
        commercialTier,
        setCommercialTier,
        searchTerm,
        setSearchTerm,
        isRouteVisible,
      }}
    >
      {children}
    </PersonaContext.Provider>
  );
}

export function usePersona() {
  const context = useContext(PersonaContext);
  if (!context) {
    throw new Error('usePersona must be used within a PersonaProvider');
  }
  return context;
}

// Convenient alias for code that references useWorkspace
export const useWorkspace = usePersona;
