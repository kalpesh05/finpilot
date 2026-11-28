'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Coins, Zap, Tags, Tag, Boxes, Layers, Maximize2 } from 'lucide-react';

const ICON_MAP: Record<string, React.ElementType> = {
  Coins,
  Zap,
  Tags,
  Tag,
  Boxes,
  Layers,
  Maximize2,
};

export interface SubNavTabItem {
  label: string;
  href: string;
  icon?: React.ElementType;
  iconName?: string;
  badge?: string;
  badgeColor?: 'blue' | 'amber' | 'emerald' | 'rose' | 'indigo';
}

interface SubNavTabsProps {
  tabs: SubNavTabItem[];
  className?: string;
}

const BADGE_STYLES = {
  blue: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  amber: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  rose: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  indigo: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
};

export default function SubNavTabs({ tabs, className = '' }: SubNavTabsProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href;
  };

  return (
    <nav
      aria-label="Sub-module navigation"
      className={`flex items-center gap-1.5 p-1 rounded-xl bg-slate-900/70 border border-slate-800/80 mb-6 overflow-x-auto ${className}`}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon || (tab.iconName ? ICON_MAP[tab.iconName] : undefined);
        const active = isActive(tab.href);

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className={`
              relative flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 whitespace-nowrap
              ${active
                ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850'
              }
            `}
          >
            {Icon && (
              <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-blue-400' : 'text-slate-500'}`} />
            )}
            <span>{tab.label}</span>
            {tab.badge && (
              <span
                className={`ml-1 text-[9px] font-semibold px-1.5 py-0.2 rounded-full border leading-tight ${
                  BADGE_STYLES[tab.badgeColor || 'blue']
                }`}
              >
                {tab.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
