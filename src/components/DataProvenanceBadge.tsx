'use client';

import React from 'react';
import { usePersona } from '@/lib/persona-context';
import { Cloud, Cpu, FlaskConical, Database } from 'lucide-react';

export type DataSourceOrigin = 'real_aws' | 'algorithmic' | 'simulated_mock';

export interface DataProvenanceBadgeProps {
  origin: DataSourceOrigin;
  sourceLabel?: string;
  endpoint?: string;
  tooltip?: string;
  size?: 'sm' | 'md';
  alwaysVisible?: boolean;
}

const ORIGIN_CONFIG: Record<DataSourceOrigin, {
  label: string;
  shortLabel: string;
  badgeClass: string;
  dotClass: string;
  icon: React.ElementType;
  defaultDescription: string;
}> = {
  real_aws: {
    label: 'AWS Live API',
    shortLabel: 'Live AWS',
    badgeClass: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    dotClass: 'bg-emerald-400 ring-2 ring-emerald-500/25 animate-pulse',
    icon: Cloud,
    defaultDescription: 'Direct AWS SDK v3 query via temporary STS role session.',
  },
  algorithmic: {
    label: 'Algorithmic Engine',
    shortLabel: 'Calculated',
    badgeClass: 'bg-blue-500/10 text-blue-300 border-blue-500/30',
    dotClass: 'bg-blue-400',
    icon: Cpu,
    defaultDescription: 'Statistical calculation derived from historical snapshots.',
  },
  simulated_mock: {
    label: 'Simulated / Mock',
    shortLabel: 'Demo Data',
    badgeClass: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
    dotClass: 'bg-amber-400',
    icon: FlaskConical,
    defaultDescription: 'Generated synthetic simulation or seeded demo data.',
  },
};

export default function DataProvenanceBadge({
  origin,
  sourceLabel,
  endpoint,
  tooltip,
  size = 'sm',
  alwaysVisible = false,
}: DataProvenanceBadgeProps) {
  const { showDataProvenance } = usePersona();

  if (!showDataProvenance && !alwaysVisible) {
    return null;
  }

  const config = ORIGIN_CONFIG[origin] || ORIGIN_CONFIG.simulated_mock;
  const Icon = config.icon;
  const description = tooltip || config.defaultDescription;
  const displayLabel = sourceLabel || config.label;

  return (
    <span
      title={`${config.label}: ${description}${endpoint ? ` (${endpoint})` : ''}`}
      className={`
        inline-flex items-center gap-1.5 font-mono font-medium rounded-full border tracking-wide select-none
        ${size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'}
        ${config.badgeClass}
      `}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${config.dotClass}`} />
      <Icon className="w-3 h-3 shrink-0" />
      <span>{displayLabel}</span>
    </span>
  );
}
