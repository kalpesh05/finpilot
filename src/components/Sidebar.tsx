'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Cloud,
  Globe,
  Database,
  TrendingUp,
  TrendingDown,
  Bot,
  Layers,
  Tags,
  AlertTriangle,
  Coins,
  Network,
  Boxes,
  Zap,
  Cpu,
  Server,
  FileText,
  KeyRound,
  Settings,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  LayoutDashboard,
  ShieldCheck,
  PlaneTakeoff,
  Tag,
  Trash2,
  ShieldAlert,
  LineChart,
  Activity,
  Bell,
  Mail,
  CreditCard,
  Sliders,
  FileCode,
  ArrowLeftRight,
  FolderTree,
  Award,
} from 'lucide-react';
import { usePersona, PERSONA_METADATA } from '@/lib/persona-context';

// ─── Persona Route Definitions ───────────────────────────────────────────────
const EXECUTIVE_ROUTES = new Set([
  '/',
  '/services',
  '/savings-plans',
  '/forecast',
  '/quotas',
  '/reports',
  '/billing',
]);

const DEVELOPER_ROUTES = new Set([
  '/',
  '/anomalies',
  '/cleanup',
  '/database-tuner',
  '/storage-lens',
  '/services',
  '/cicd',
  '/devops',
  '/copilot',
]);

// ─── Types ────────────────────────────────────────────────────────────────────
interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  badge?: string;
  badgeColor?: 'blue' | 'amber' | 'emerald' | 'rose' | 'indigo';
}

interface NavSection {
  title: string;
  items: NavItem[];
}

interface SidebarProps {
  connectionStatus?: string;
  isDemoMode?: boolean;
  onToggleDemo?: () => void;
  isSyncing?: boolean;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

// ─── Navigation Structure ─────────────────────────────────────────────────────
const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Core Platform',
    items: [
      { href: '/', label: 'Overview', icon: LayoutDashboard },
      { href: '/copilot', label: 'AI Copilot', icon: Bot, badge: 'AI', badgeColor: 'indigo' },
      { href: '/multicloud', label: 'Multi-Cloud Hub', icon: Cloud },
      { href: '/migration', label: 'Migration & TCO', icon: ArrowLeftRight },
    ],
  },
  {
    title: 'Cost Intelligence',
    items: [
      { href: '/services', label: 'Services Spend', icon: Layers },
      { href: '/tags', label: 'Tags & Allocation', icon: Tags },
      { href: '/tag-enforcer', label: 'Tag Enforcer', icon: Tag, badge: 'PR Bot', badgeColor: 'indigo' },
      { href: '/anomalies', label: 'Cost Anomalies', icon: AlertTriangle },
      { href: '/savings-plans', label: 'Savings Plans & RIs', icon: Coins },
      { href: '/sp-autopilot', label: 'SP Autopilot', icon: Coins, badge: 'Auto', badgeColor: 'amber' },
      { href: '/unit-economics', label: 'Unit Economics & COGS', icon: LineChart, badge: 'SaaS', badgeColor: 'emerald' },
      { href: '/data-transfer', label: 'Data Transfer Radar', icon: ArrowLeftRight, badge: 'Egress', badgeColor: 'blue' },
      { href: '/forecast', label: 'Budget Forecast', icon: TrendingUp, badge: 'Monte Carlo', badgeColor: 'blue' },
      { href: '/edge-optimizer', label: 'Edge & Latency Optimizer', icon: Globe, badge: 'Anycast', badgeColor: 'blue' },
      { href: '/storage-lens', label: 'S3 Storage Lens', icon: Database, badge: 'Lifecycle', badgeColor: 'amber' },
      { href: '/database-tuner', label: 'RDS & Dynamo Tuner', icon: Server, badge: 'Tuner', badgeColor: 'emerald' },
    ],
  },
  {
    title: 'Infrastructure & K8s',
    items: [
      { href: '/architecture', label: 'Architecture Topology', icon: Network },
      { href: '/kubernetes', label: 'Kubernetes (EKS)', icon: Boxes },
      { href: '/k8s-autoscale', label: 'K8s Autoscale', icon: Sliders },
      { href: '/k8s-headroom', label: 'K8s Fleet Headroom', icon: Boxes, badge: 'Karpenter', badgeColor: 'blue' },
      { href: '/devops', label: 'DevOps Playbooks', icon: Zap },
      { href: '/cicd', label: 'CI/CD Cost Guard', icon: Cpu },
      { href: '/iac', label: 'IaC Guard & Drift', icon: FileCode },
    ],
  },
  {
    title: 'Operations & Reliability',
    items: [
      { href: '/health-events', label: 'AWS Health & Deprecation', icon: Activity, badge: 'Health', badgeColor: 'rose' },
      { href: '/cloudwatch', label: 'CloudWatch Sentinel', icon: LineChart },
      { href: '/cleanup', label: 'Cloud Waste Cleaner', icon: Trash2 },
      { href: '/cloudtrail', label: 'CloudTrail Audit', icon: ShieldAlert, badge: 'Audit', badgeColor: 'rose' },
      { href: '/resilience', label: 'Resilience & DR', icon: Activity },
      { href: '/alerts', label: 'Incident Alerts', icon: Bell },
    ],
  },
  {
    title: 'Governance & Billing',
    items: [
      { href: '/trusted-advisor', label: 'AWS Trusted Advisor', icon: Award, badge: '5-Pillar', badgeColor: 'emerald' },
      { href: '/organizations', label: 'AWS Organizations Tree', icon: FolderTree, badge: 'Multi-Acc', badgeColor: 'indigo' },
      { href: '/cost-categories', label: 'Cost Categories & Splits', icon: Layers, badge: 'Split', badgeColor: 'blue' },
      { href: '/quotas', label: 'Team Quotas & Showback', icon: Sliders, badge: 'Showback', badgeColor: 'indigo' },
      { href: '/governance', label: 'Guardrails & Policies', icon: ShieldCheck },
      { href: '/reports', label: 'Executive Reports', icon: FileText },
      { href: '/digest', label: 'Scheduled Digest', icon: Mail },
      { href: '/billing', label: 'Customer Billing', icon: CreditCard },
      { href: '/connect', label: 'Cloud Connections', icon: KeyRound },
      { href: '/settings', label: 'Platform Settings', icon: Settings },
      { href: '/admin', label: 'Platform Operations', icon: ShieldAlert, badge: 'Admin', badgeColor: 'rose' },
    ],
  },
];

// ─── Badge colours ─────────────────────────────────────────────────────────────
const BADGE_STYLES: Record<string, string> = {
  blue: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  amber: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  emerald: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  rose: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
  indigo: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
};

// ─── Component ────────────────────────────────────────────────────────────────
export default function Sidebar({
  connectionStatus = 'disconnected',
  isDemoMode = false,
  onToggleDemo,
  isSyncing = false,
  isCollapsed,
  onToggleCollapse,
}: SidebarProps) {
  const pathname = usePathname();
  const { activeLens, showAllRoutes, toggleShowAllRoutes } = usePersona();

  // Filter sections dynamically based on active persona lens
  const visibleSections = React.useMemo(() => {
    if (showAllRoutes || activeLens === 'devops') {
      return NAV_SECTIONS;
    }

    const allowedRoutes = activeLens === 'executive' ? EXECUTIVE_ROUTES : DEVELOPER_ROUTES;

    return NAV_SECTIONS.map((section) => ({
      ...section,
      items: section.items.filter((item) => allowedRoutes.has(item.href)),
    })).filter((section) => section.items.length > 0);
  }, [activeLens, showAllRoutes]);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(href + '/');
  };

  return (
    <aside
      className={`
        flex flex-col shrink-0 border-r border-slate-800/80
        bg-[#0c1220] transition-all duration-300 ease-in-out
        ${isCollapsed ? 'w-[68px]' : 'w-[250px]'}
      `}
      aria-label="Main navigation"
    >
      {/* ── Logo ──────────────────────────────────────────────────────────── */}
      <div className={`flex items-center border-b border-slate-800/80 shrink-0 ${isCollapsed ? 'justify-center py-3.5' : 'px-4 py-3.5'}`}>
        <Link href="/" className="flex items-center space-x-2.5 group shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 flex items-center justify-center shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform shrink-0">
            <PlaneTakeoff className="w-4 h-4 text-white" />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col min-w-0">
              <div className="flex items-center space-x-1.5">
                <span className="font-bold text-sm text-white tracking-tight leading-none">FinPilot</span>
                <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-400 border border-blue-500/25 leading-none">
                  FinOps
                </span>
              </div>
              <span className="text-[10px] text-slate-500 mt-0.5 truncate">Don&apos;t just see costs. Fix them.</span>
            </div>
          )}
        </Link>
      </div>

      {/* ── Nav Sections ──────────────────────────────────────────────────── */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-2 space-y-5">
        {visibleSections.map((section) => (
          <div key={section.title} className="space-y-0.5">
            {/* Section header — hidden when collapsed */}
            {!isCollapsed && (
              <p className="px-2.5 pb-1 text-[10px] uppercase font-bold tracking-widest text-slate-500">
                {section.title}
              </p>
            )}
            {/* Section divider when collapsed */}
            {isCollapsed && (
              <div className="border-t border-slate-800/60 mx-1 mb-1.5" />
            )}

            {section.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={isCollapsed ? item.label : undefined}
                  aria-current={active ? 'page' : undefined}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                      e.preventDefault();
                      const links = Array.from(
                        document.querySelectorAll<HTMLAnchorElement>('aside nav a[href]')
                      );
                      const currentIndex = links.indexOf(e.currentTarget);
                      if (currentIndex !== -1) {
                        const nextIndex =
                          e.key === 'ArrowDown'
                            ? (currentIndex + 1) % links.length
                            : (currentIndex - 1 + links.length) % links.length;
                        links[nextIndex]?.focus();
                      }
                    }
                  }}
                  className={`
                    group relative flex items-center rounded-lg text-xs font-medium transition-all duration-150
                    ${isCollapsed ? 'justify-center h-9 w-full' : 'space-x-2.5 px-2.5 py-2'}
                    ${active
                      ? 'bg-blue-600/12 text-blue-400'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                    }
                  `}
                >
                  {/* Active indicator bar */}
                  {active && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 bg-blue-400 rounded-r-full" />
                  )}

                  <Icon
                    className={`shrink-0 w-4 h-4 transition-colors ${
                      active ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'
                    }`}
                  />

                  {!isCollapsed && (
                    <>
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.badge && (
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border leading-none ${BADGE_STYLES[item.badgeColor ?? 'blue']}`}>
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}

                  {/* Tooltip for collapsed mode */}
                  {isCollapsed && (
                    <span className="
                      absolute left-full ml-2.5 px-2.5 py-1.5 rounded-lg
                      bg-slate-900 border border-slate-700 text-slate-100
                      text-xs font-medium whitespace-nowrap
                      opacity-0 group-hover:opacity-100 pointer-events-none
                      transition-opacity duration-150 z-50 shadow-xl
                    ">
                      {item.label}
                      {item.badge && (
                        <span className={`ml-1.5 text-[9px] font-bold px-1 py-0.5 rounded border ${BADGE_STYLES[item.badgeColor ?? 'blue']}`}>
                          {item.badge}
                        </span>
                      )}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* ── Footer ────────────────────────────────────────────────────────── */}
      <div className="shrink-0 border-t border-slate-800/80 p-2 space-y-1.5">
        {/* Persona quick status / override toggle */}
        {!isCollapsed && activeLens !== 'devops' && (
          <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-900/60 border border-slate-800 text-[10px] text-slate-400">
            <span>
              {showAllRoutes
                ? 'All 40 tools unlocked'
                : `${activeLens === 'executive' ? '7' : '9'} of 40 tools shown`}
            </span>
            <button
              type="button"
              onClick={toggleShowAllRoutes}
              className="text-blue-400 hover:text-blue-300 font-medium underline underline-offset-2"
            >
              {showAllRoutes ? 'Filter' : 'Show all'}
            </button>
          </div>
        )}

        {/* Demo Mode indicator (compact, bottom of sidebar) */}
        {isDemoMode && !isCollapsed && (
          <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-amber-500/8 border border-amber-500/20 text-xs">
            <div className="flex items-center space-x-1.5">
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span className="text-amber-300 font-medium">Demo Mode</span>
            </div>
            {onToggleDemo && (
              <button
                onClick={onToggleDemo}
                disabled={isSyncing}
                className="text-[10px] text-amber-400 hover:text-amber-200 underline transition-colors"
              >
                Disable
              </button>
            )}
          </div>
        )}

        {/* Collapse / Expand toggle */}
        <button
          onClick={onToggleCollapse}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`
            w-full flex items-center rounded-lg py-1.5 text-xs text-slate-500 hover:text-slate-200 hover:bg-slate-800/50 transition-all
            ${isCollapsed ? 'justify-center' : 'px-2.5 space-x-2'}
          `}
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <>
              <ChevronLeft className="w-4 h-4" />
              <span>Collapse sidebar</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
