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
  HardDrive,
  FileText,
  KeyRound,
  Settings,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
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
  Search,
  X,
  BookOpen,
  GitPullRequest,
  Radio,
  Moon,
} from 'lucide-react';
import { usePersona, PersonaLens, PERSONA_METADATA } from '@/lib/persona-context';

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

// ─── Primary Navigation (Default Focused View) ────────────────────────────────
const PRIMARY_NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/cost-explorer', label: 'Cost Explorer', icon: LineChart, badge: 'Timeline', badgeColor: 'blue' },
  { href: '/autopilot', label: 'Action Center', icon: Zap, badge: '1-Click', badgeColor: 'emerald' },
  { href: '/services', label: 'Spend & Services', icon: Layers },
  { href: '/copilot', label: 'AI Copilot', icon: Bot, badge: 'AI', badgeColor: 'indigo' },
  { href: '/connect', label: 'Cloud Connections', icon: KeyRound },
];

// ─── Advanced Cloud Modules (Collapsible) ─────────────────────────────────────
const ADVANCED_NAV_SECTIONS: NavSection[] = [
  {
    title: 'Core & Migration',
    items: [
      { href: '/docs', label: 'Documentation', icon: BookOpen, badge: 'Guide', badgeColor: 'blue' },
      { href: '/multicloud', label: 'Multi-Cloud Hub', icon: Cloud },
      { href: '/migration', label: 'Migration & TCO', icon: ArrowLeftRight },
    ],
  },
  {
    title: 'Cost Intelligence',
    items: [
      { href: '/cost-explorer', label: 'Cost Explorer Timeline', icon: LineChart, badge: '7D-90D', badgeColor: 'blue' },
      { href: '/tags', label: 'Tags & Allocation', icon: Tags },
      { href: '/tag-enforcer', label: 'Tag Enforcer', icon: Tag, badge: 'PR Bot', badgeColor: 'indigo' },
      { href: '/anomalies', label: 'Cost Anomalies', icon: AlertTriangle },
      { href: '/savings-plans', label: 'Savings Plans & RIs', icon: Coins },
      { href: '/sp-autopilot', label: 'SP Autopilot', icon: Coins, badge: 'Auto', badgeColor: 'amber' },
      { href: '/unit-economics', label: 'Unit Economics & COGS', icon: LineChart, badge: 'SaaS', badgeColor: 'emerald' },
      { href: '/data-transfer', label: 'Data Transfer Radar', icon: ArrowLeftRight, badge: 'Egress', badgeColor: 'blue' },
      { href: '/pricing-radar', label: 'Pricing Radar & Doc Traps', icon: BookOpen, badge: 'Fine-Print', badgeColor: 'amber' },
      { href: '/forecast', label: 'Budget Forecast', icon: TrendingUp, badge: 'Monte Carlo', badgeColor: 'blue' },
      { href: '/edge-optimizer', label: 'Edge & Latency Optimizer', icon: Globe, badge: 'Anycast', badgeColor: 'blue' },
      { href: '/storage-lens', label: 'S3 Storage Lens', icon: Database, badge: 'Lifecycle', badgeColor: 'amber' },
      { href: '/database-tuner', label: 'RDS & Dynamo Tuner', icon: Server, badge: 'Tuner', badgeColor: 'emerald' },
      { href: '/rds-mysql', label: 'Aurora & RDS MySQL', icon: Database, badge: 'DBA', badgeColor: 'indigo' },
      { href: '/elasticache-tuner', label: 'ElastiCache Tuner', icon: HardDrive, badge: 'Redis', badgeColor: 'emerald' },
      { href: '/opensearch-tuner', label: 'OpenSearch Tuner', icon: Search, badge: 'Warm', badgeColor: 'amber' },
      { href: '/serverless-tuner', label: 'Serverless Tuner', icon: Zap, badge: 'Lambda', badgeColor: 'indigo' },
      { href: '/ai-finops', label: 'AI Monitor & Eval', icon: Sparkles, badge: 'Bedrock', badgeColor: 'indigo' },
    ],
  },
  {
    title: 'Infrastructure & K8s',
    items: [
      { href: '/architecture', label: 'Architecture Topology', icon: Network },
      { href: '/ec2-autopilot', label: 'EC2 Modernizer', icon: Cpu, badge: 'Graviton', badgeColor: 'emerald' },
      { href: '/ecs-autopilot', label: 'ECS & Fargate', icon: Boxes, badge: 'Fargate', badgeColor: 'indigo' },
      { href: '/kubernetes', label: 'Kubernetes (EKS)', icon: Boxes },
      { href: '/k8s-autoscale', label: 'K8s Autoscale', icon: Sliders },
      { href: '/k8s-headroom', label: 'K8s Fleet Headroom', icon: Boxes, badge: 'Karpenter', badgeColor: 'blue' },
      { href: '/devops', label: 'DevOps Playbooks', icon: Zap },
      { href: '/gitops', label: 'GitOps PR Center', icon: GitPullRequest, badge: 'PR Bot', badgeColor: 'emerald' },
      { href: '/compatibility', label: 'Runtime Compatibility', icon: Cpu, badge: 'Graviton', badgeColor: 'emerald' },
      { href: '/cicd', label: 'CI/CD Cost Guard', icon: Cpu },
      { href: '/iac', label: 'IaC Guard & Drift', icon: FileCode },
    ],
  },
  {
    title: 'Operations & Reliability',
    items: [
      { href: '/canary', label: 'Canary Watcher', icon: Radio, badge: 'Self-Healing', badgeColor: 'indigo' },
      { href: '/sleep-wake', label: 'Sleep/Wake Scheduler', icon: Moon, badge: '64% Cut', badgeColor: 'emerald' },
      { href: '/health-events', label: 'AWS Health & Deprecation', icon: Activity, badge: 'Health', badgeColor: 'rose' },
      { href: '/cloudwatch', label: 'CloudWatch Sentinel', icon: LineChart },
      { href: '/cleanup', label: 'Cloud Waste Cleaner', icon: Trash2 },
      { href: '/cloudtrail', label: 'CloudTrail Audit', icon: ShieldAlert, badge: 'Audit', badgeColor: 'rose' },
      { href: '/resilience', label: 'Resilience & DR', icon: Activity },
      { href: '/alerts', label: 'Incident Alerts', icon: Bell },
      { href: '/circuit-breaker', label: 'Runaway Spend Guard', icon: ShieldAlert, badge: 'Circuit Breaker', badgeColor: 'rose' },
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
      { href: '/settings', label: 'Platform Settings', icon: Settings },
      { href: '/admin', label: 'Platform & Users Admin', icon: ShieldAlert, badge: 'Admin', badgeColor: 'rose' },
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

const LENSES: PersonaLens[] = ['my_footprint', 'finops', 'devops', 'executive', 'all'];

export default function Sidebar({
  connectionStatus = 'disconnected',
  isDemoMode = false,
  onToggleDemo,
  isSyncing = false,
  isCollapsed,
  onToggleCollapse,
}: SidebarProps) {
  const pathname = usePathname();
  const {
    activeLens,
    setActiveLens,
    showAllRoutes,
    toggleShowAllRoutes,
    isRouteVisible,
    searchTerm,
    setSearchTerm,
  } = usePersona();

  const [currentUserRole, setCurrentUserRole] = React.useState<string | null>(null);
  const [hoveredLens, setHoveredLens] = React.useState<PersonaLens | null>(null);

  React.useEffect(() => {
    fetch('/api/auth')
      .then((r) => r.json())
      .then((data) => {
        if (data.authenticated && data.user) {
          setCurrentUserRole(data.user.role);
        }
      })
      .catch(() => {});
  }, []);

  // Check if current route is an advanced module (outside primary items)
  const isCurrentRouteAdvanced = React.useMemo(() => {
    return !PRIMARY_NAV_ITEMS.some((p) => {
      if (p.href === '/') return pathname === '/';
      return pathname === p.href || pathname.startsWith(p.href + '/');
    });
  }, [pathname]);

  const [showAdvanced, setShowAdvanced] = React.useState<boolean>(isCurrentRouteAdvanced);

  React.useEffect(() => {
    if (isCurrentRouteAdvanced) {
      setShowAdvanced(true);
    }
  }, [isCurrentRouteAdvanced]);

  // Filter advanced sections dynamically based on active persona lens, active packs, and search term
  const visibleAdvancedSections = React.useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    return ADVANCED_NAV_SECTIONS.map((section) => {
      const filteredItems = section.items.filter((item) => {
        // 0. Hide Admin item for non-admin roles
        if (item.href === '/admin' && currentUserRole && currentUserRole !== 'admin') {
          return false;
        }
        // 1. Pack and Persona Lens filter
        if (!isRouteVisible(item.href)) {
          return false;
        }
        // 2. Search keyword filter
        if (term) {
          const matchesLabel = item.label.toLowerCase().includes(term);
          const matchesHref = item.href.toLowerCase().includes(term);
          const matchesBadge = item.badge?.toLowerCase().includes(term);
          return matchesLabel || matchesHref || matchesBadge;
        }
        return true;
      });

      return {
        ...section,
        items: filteredItems,
      };
    }).filter((section) => section.items.length > 0);
  }, [currentUserRole, isRouteVisible, searchTerm]);

  const totalVisibleAdvancedCount = React.useMemo(() => {
    return visibleAdvancedSections.reduce((acc, s) => acc + s.items.length, 0);
  }, [visibleAdvancedSections]);

  const totalVisibleCount = PRIMARY_NAV_ITEMS.length + totalVisibleAdvancedCount;

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(href + '/');
  };

  return (
    <aside
      className={`
        flex flex-col shrink-0 border-r border-slate-800/80
        bg-[#0c1220] transition-all duration-300 ease-in-out
        ${isCollapsed ? 'w-[68px]' : 'w-[260px]'}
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
                  Beta
                </span>
              </div>
              <span className="text-[10px] text-slate-500 mt-0.5 truncate">Don&apos;t just see costs. Fix them.</span>
            </div>
          )}
        </Link>
      </div>

      {/* ── Navigation List ────────────────────────────────────────────────── */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-2 space-y-4">
        {/* 1. Core Primary Navigation (Always Visible) */}
        <div className="space-y-0.5">
          {!isCollapsed && (
            <p className="px-2.5 pb-1 text-[10px] uppercase font-bold tracking-widest text-slate-500">
              Core Platform
            </p>
          )}
          {PRIMARY_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                title={isCollapsed ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
                className={`
                  group relative flex items-center rounded-lg text-xs font-medium transition-all duration-150
                  ${isCollapsed ? 'justify-center h-9 w-full' : 'space-x-2.5 px-2.5 py-2'}
                  ${active
                    ? 'bg-blue-600/15 text-blue-300 font-semibold shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  }
                `}
              >
                {active && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 bg-blue-400 rounded-r-full" />
                )}

                <Icon
                  className={`shrink-0 w-4 h-4 transition-colors ${
                    active ? 'text-blue-400' : 'text-slate-400 group-hover:text-slate-200'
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

        {/* 2. Advanced Cloud Modules Toggle Accordion */}
        <div className="pt-2 border-t border-slate-800/80 space-y-2">
          {!isCollapsed ? (
            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg bg-slate-900/70 hover:bg-slate-800/80 border border-slate-800 text-[11px] font-medium text-slate-300 transition-colors group"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <Sliders className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span className="truncate">Advanced Engines</span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-slate-400 shrink-0">
                <span className="px-1.5 py-0.2 rounded bg-slate-800 border border-slate-700 font-mono text-[9px]">
                  {totalVisibleAdvancedCount}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${showAdvanced ? 'rotate-180 text-blue-400' : ''}`} />
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              title={`Advanced Modules (${totalVisibleAdvancedCount})`}
              className={`w-full flex justify-center py-2 rounded-lg border text-xs transition-colors ${
                showAdvanced ? 'bg-blue-600/20 border-blue-500/50 text-blue-300' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <Sliders className="w-4 h-4" />
            </button>
          )}

          {/* Expanded Advanced Controls & Sections */}
          {showAdvanced && (
            <div className="space-y-4 pt-1 animate-in fade-in duration-150">
              {/* Persona Lens Switcher & Search (When not collapsed) */}
              {!isCollapsed && (
                <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800/80 space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                    <span>Role Lens</span>
                    <span className="text-slate-500 font-mono lowercase">{totalVisibleAdvancedCount} tools</span>
                  </div>

                  {/* 5 Segmented Buttons */}
                  <div className="grid grid-cols-5 gap-1 p-1 rounded-md bg-slate-900 border border-slate-800 shadow-inner">
                    {LENSES.map((lens) => {
                      const meta = PERSONA_METADATA[lens];
                      const isSelected = activeLens === lens;

                      return (
                        <button
                          key={lens}
                          type="button"
                          onClick={() => setActiveLens(lens)}
                          onMouseEnter={() => setHoveredLens(lens)}
                          onMouseLeave={() => setHoveredLens(null)}
                          title={`${meta.label}: ${meta.tagline}`}
                          aria-label={meta.label}
                          className={`
                            flex items-center justify-center h-7 rounded transition-all duration-150
                            ${isSelected
                              ? 'bg-blue-600/25 text-blue-300 border border-blue-500/50 shadow-sm shadow-blue-500/10'
                              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                            }
                          `}
                        >
                          <span className="text-xs leading-none select-none">{meta.icon}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Active / Preview Lens Pill */}
                  {(() => {
                    const currentMeta = PERSONA_METADATA[hoveredLens || activeLens];
                    return (
                      <div className="flex items-center justify-between px-2 py-1 rounded bg-slate-900/80 border border-slate-800/80 text-[10px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs leading-none shrink-0">{currentMeta.icon}</span>
                          <span className="text-slate-200 font-medium truncate">{currentMeta.shortLabel}</span>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Search Bar */}
                  <div className="relative">
                    <Search className="w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Filter tools..."
                      className="w-full bg-slate-900/90 border border-slate-800 rounded-md pl-6 pr-6 py-1 text-[10px] text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-colors"
                    />
                    {searchTerm && (
                      <button
                        onClick={() => setSearchTerm('')}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Categorized Advanced Sections */}
              {visibleAdvancedSections.length === 0 ? (
                <div className="py-4 px-2 text-center text-xs text-slate-500">
                  <p>No tools match &quot;{searchTerm}&quot;</p>
                  <button
                    onClick={() => setSearchTerm('')}
                    className="mt-1 text-[11px] text-blue-400 hover:underline"
                  >
                    Clear filter
                  </button>
                </div>
              ) : (
                visibleAdvancedSections.map((section) => (
                  <div key={section.title} className="space-y-0.5">
                    {!isCollapsed && (
                      <p className="px-2.5 pb-1 text-[9px] uppercase font-bold tracking-widest text-slate-500">
                        {section.title}
                      </p>
                    )}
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
                          prefetch={false}
                          title={isCollapsed ? item.label : undefined}
                          aria-current={active ? 'page' : undefined}
                          className={`
                            group relative flex items-center rounded-lg text-xs font-medium transition-all duration-150
                            ${isCollapsed ? 'justify-center h-8 w-full' : 'space-x-2.5 px-2.5 py-1.5'}
                            ${active
                              ? 'bg-blue-600/15 text-blue-400 font-semibold'
                              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                            }
                          `}
                        >
                          {active && (
                            <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-3.5 bg-blue-400 rounded-r-full" />
                          )}

                          <Icon
                            className={`shrink-0 w-3.5 h-3.5 transition-colors ${
                              active ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'
                            }`}
                          />

                          {!isCollapsed && (
                            <>
                              <span className="flex-1 truncate text-[11px]">{item.label}</span>
                              {item.badge && (
                                <span className={`text-[8px] font-bold px-1.5 py-0.2 rounded border leading-none ${BADGE_STYLES[item.badgeColor ?? 'blue']}`}>
                                  {item.badge}
                                </span>
                              )}
                            </>
                          )}

                          {isCollapsed && (
                            <span className="
                              absolute left-full ml-2.5 px-2.5 py-1.5 rounded-lg
                              bg-slate-900 border border-slate-700 text-slate-100
                              text-xs font-medium whitespace-nowrap
                              opacity-0 group-hover:opacity-100 pointer-events-none
                              transition-opacity duration-150 z-50 shadow-xl
                            ">
                              {item.label}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </nav>

      {/* ── Footer ────────────────────────────────────────────────────────── */}
      <div className="shrink-0 border-t border-slate-800/80 p-2 space-y-1.5">
        {/* Footprint Copilot Navigator Callout */}
        {activeLens === 'my_footprint' && !isCollapsed && (
          <div className="p-2.5 rounded-lg bg-gradient-to-r from-indigo-950/40 to-blue-950/40 border border-indigo-500/30 text-[11px] space-y-1.5 shadow-sm">
            <div className="flex items-center space-x-1.5 text-indigo-300 font-semibold text-[10px]">
              <Bot className="w-3.5 h-3.5 text-indigo-400" />
              <span>Explore Unlisted Services?</span>
            </div>
            <p className="text-[10px] text-slate-400 leading-tight">
              Only active services for your account are shown. Ask AI Copilot to size, architect, or navigate to new AWS services.
            </p>
            <Link
              href="/copilot"
              className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-400 hover:text-indigo-300 transition-colors"
            >
              <span>Ask Copilot Navigator</span>
              <span>&rarr;</span>
            </Link>
          </div>
        )}

        {/* Persona quick status */}
        {!isCollapsed && (
          <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-900/60 border border-slate-800 text-[10px] text-slate-400">
            <span>{PERSONA_METADATA[activeLens].label}</span>
            <Link
              href="/settings"
              className="text-blue-400 hover:text-blue-300 font-medium underline underline-offset-2"
            >
              Module Hub
            </Link>
          </div>
        )}

        {/* Demo Mode indicator */}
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
