'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type PersonaLens = 'executive' | 'developer' | 'devops';

export interface PersonaMetadata {
  id: PersonaLens;
  label: string;
  shortLabel: string;
  tagline: string;
  targetRole: string;
  icon: string;
  badgeColor: string;
}

export const PERSONA_METADATA: Record<PersonaLens, PersonaMetadata> = {
  executive: {
    id: 'executive',
    label: 'Executive & Finance',
    shortLabel: 'Executive',
    tagline: 'High-level business spend, budget forecasts, and audit reports',
    targetRole: 'Founders, CFOs, Finance Leads',
    icon: '👔',
    badgeColor: 'emerald',
  },
  developer: {
    id: 'developer',
    label: 'Software Developer',
    shortLabel: 'Developer',
    tagline: 'Actionable 1-click fixes, DB/storage tuning, and PR cost checks',
    targetRole: 'Fullstack, Backend & App Developers',
    icon: '💻',
    badgeColor: 'blue',
  },
  devops: {
    id: 'devops',
    label: 'Senior DevOps & SRE',
    shortLabel: 'DevOps / SRE',
    tagline: 'Full 40-route command center with deep telemetry & IaC automation',
    targetRole: 'DevOps, SREs, Cloud Architects',
    icon: '⚡',
    badgeColor: 'indigo',
  },
};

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
}

const PersonaContext = createContext<PersonaContextType | undefined>(undefined);

const LOCAL_STORAGE_LENS_KEY = 'finpilot_user_lens';
const LOCAL_STORAGE_HAS_CHOSEN_KEY = 'finpilot_has_selected_lens';
const LOCAL_STORAGE_DATA_TAGS_KEY = 'finpilot_show_data_tags';

export function PersonaProvider({ children }: { children: React.ReactNode }) {
  const [activeLens, setActiveLensState] = useState<PersonaLens>('developer');
  const [showAllRoutes, setShowAllRoutes] = useState<boolean>(false);
  const [hasSelectedPersona, setHasSelectedPersona] = useState<boolean>(true); // Default true to prevent SSR flashing
  const [showDataProvenance, setShowDataProvenance] = useState<boolean>(false);
  const [isHydrated, setIsHydrated] = useState<boolean>(false);

  // Rehydrate on client
  useEffect(() => {
    try {
      const storedLens = localStorage.getItem(LOCAL_STORAGE_LENS_KEY) as PersonaLens | null;
      const storedHasChosen = localStorage.getItem(LOCAL_STORAGE_HAS_CHOSEN_KEY);
      const storedDataTags = localStorage.getItem(LOCAL_STORAGE_DATA_TAGS_KEY);

      if (storedLens && ['executive', 'developer', 'devops'].includes(storedLens)) {
        setActiveLensState(storedLens);
      }
      setHasSelectedPersona(storedHasChosen === 'true');
      if (storedDataTags !== null) {
        setShowDataProvenance(storedDataTags === 'true');
      }
    } catch {
      // localStorage unavailable (SSR/private mode)
    } finally {
      setIsHydrated(true);
    }
  }, []);

  const setActiveLens = useCallback((lens: PersonaLens) => {
    setActiveLensState(lens);
    try {
      localStorage.setItem(LOCAL_STORAGE_LENS_KEY, lens);
      localStorage.setItem(LOCAL_STORAGE_HAS_CHOSEN_KEY, 'true');
      setHasSelectedPersona(true);
    } catch {}
  }, []);

  const toggleShowAllRoutes = useCallback(() => {
    setShowAllRoutes((prev) => !prev);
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
