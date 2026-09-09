'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  WorkspaceLens,
  FeaturePackId,
  CommercialTier,
  PACK_DEFINITIONS,
  isRouteInLens,
  isRouteInActivePacks,
} from './types';

interface WorkspaceContextValue {
  currentLens: WorkspaceLens;
  setLens: (lens: WorkspaceLens) => void;
  activePacks: FeaturePackId[];
  togglePack: (packId: FeaturePackId) => void;
  commercialTier: CommercialTier;
  setCommercialTier: (tier: CommercialTier) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  isRouteVisible: (route: string) => boolean;
  activeToolCount: number;
}

const DEFAULT_ACTIVE_PACKS: FeaturePackId[] = [
  'core',
  'devops_k8s',
  'database_storage',
  'governance_enterprise',
  'multicloud',
];

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

const STORAGE_KEY_LENS = 'finpilot_workspace_lens';
const STORAGE_KEY_PACKS = 'finpilot_active_packs';
const STORAGE_KEY_TIER = 'finpilot_commercial_tier';

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [currentLens, setCurrentLensState] = useState<WorkspaceLens>('all');
  const [activePacks, setActivePacksState] = useState<FeaturePackId[]>(DEFAULT_ACTIVE_PACKS);
  const [commercialTier, setCommercialTierState] = useState<CommercialTier>('growth');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isHydrated, setIsHydrated] = useState<boolean>(false);

  // Hydrate from localStorage on mount
  useEffect(() => {
    try {
      const savedLens = localStorage.getItem(STORAGE_KEY_LENS) as WorkspaceLens | null;
      if (savedLens && ['executive', 'devops', 'finops', 'all'].includes(savedLens)) {
        setCurrentLensState(savedLens);
      }

      const savedPacks = localStorage.getItem(STORAGE_KEY_PACKS);
      if (savedPacks) {
        const parsed = JSON.parse(savedPacks);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setActivePacksState(parsed);
        }
      }

      const savedTier = localStorage.getItem(STORAGE_KEY_TIER) as CommercialTier | null;
      if (savedTier && ['starter', 'growth', 'enterprise'].includes(savedTier)) {
        setCommercialTierState(savedTier);
      }
    } catch (e) {
      console.warn('Could not read workspace settings from localStorage:', e);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  const setLens = (lens: WorkspaceLens) => {
    setCurrentLensState(lens);
    try {
      localStorage.setItem(STORAGE_KEY_LENS, lens);
    } catch (e) {
      console.warn('Could not save workspace lens to localStorage:', e);
    }
  };

  const togglePack = (packId: FeaturePackId) => {
    if (packId === 'core') return; // Core cannot be disabled
    setActivePacksState((prev) => {
      const exists = prev.includes(packId);
      const updated = exists ? prev.filter((id) => id !== packId) : [...prev, packId];
      try {
        localStorage.setItem(STORAGE_KEY_PACKS, JSON.stringify(updated));
      } catch (e) {
        console.warn('Could not save active packs to localStorage:', e);
      }
      return updated;
    });
  };

  const setCommercialTier = (tier: CommercialTier) => {
    setCommercialTierState(tier);
    try {
      localStorage.setItem(STORAGE_KEY_TIER, tier);
    } catch (e) {
      console.warn('Could not save commercial tier to localStorage:', e);
    }
  };

  const isRouteVisible = (route: string): boolean => {
    // 1. Must match active persona lens
    if (!isRouteInLens(route, currentLens)) {
      return false;
    }
    // 2. Must be in an active feature pack
    if (!isRouteInActivePacks(route, activePacks)) {
      return false;
    }
    return true;
  };

  return (
    <WorkspaceContext.Provider
      value={{
        currentLens,
        setLens,
        activePacks,
        togglePack,
        commercialTier,
        setCommercialTier,
        searchTerm,
        setSearchTerm,
        isRouteVisible,
        activeToolCount: 34,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) {
    // Fallback safe values if used outside provider
    return {
      currentLens: 'all' as WorkspaceLens,
      setLens: () => {},
      activePacks: DEFAULT_ACTIVE_PACKS,
      togglePack: () => {},
      commercialTier: 'growth' as CommercialTier,
      setCommercialTier: () => {},
      searchTerm: '',
      setSearchTerm: () => {},
      isRouteVisible: () => true,
      activeToolCount: 34,
    };
  }
  return context;
}
