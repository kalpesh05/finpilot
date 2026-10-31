'use client';

import React, { useState, useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, Search, RefreshCw, CheckCircle2, AlertCircle, Bot, LogOut, User as UserIcon, Building2, ChevronDown, ChevronRight, Settings as SettingsIcon } from 'lucide-react';
import AccountSwitcher from './AccountSwitcher';
import OrgAccountSwitcher from './organizations/OrgAccountSwitcher';
import ViewModeSwitcher from './ViewModeSwitcher';
import ExecutionModeSwitcher from './ExecutionModeSwitcher';
import ActiveDeploymentsBanner from './ActiveDeploymentsBanner';
import { useToast } from '@/lib/toast-context';

// ─── Breadcrumb map ───────────────────────────────────────────────────────────
const ROUTE_LABELS: Record<string, string> = {
  '/': 'Overview',
  '/cost-explorer': 'Cost Explorer',
  '/autopilot': 'Action Center',
  '/copilot': 'AI Copilot',
  '/multicloud': 'Multi-Cloud Hub',
  '/migration': 'Migration & TCO',
  '/docs': 'Documentation',
  '/services': 'Services Spend',
  '/tags': 'Tags & Allocation',
  '/tag-enforcer': 'Tag Enforcer & PR Bot',
  '/anomalies': 'Cost Anomalies',
  '/savings-plans': 'Savings Plans & RIs',
  '/sp-autopilot': 'SP Autopilot',
  '/unit-economics': 'Unit Economics & COGS',
  '/pricing-radar': 'AWS Pricing Radar',
  '/data-transfer': 'Data Transfer Radar',
  '/forecast': 'Budget Forecast & Monte Carlo',
  '/edge-optimizer': 'Edge & Latency Optimizer',
  '/storage-lens': 'S3 Storage Lens & Lifecycle',
  '/database-tuner': 'RDS & DynamoDB Tuner',
  '/rds-mysql': 'Aurora & RDS MySQL Studio',
  '/elasticache-tuner': 'ElastiCache Tuner',
  '/opensearch-tuner': 'OpenSearch Tuner',
  '/serverless-tuner': 'Lambda Tuner',
  '/architecture': 'Architecture Topology',
  '/kubernetes': 'Kubernetes Costs',
  '/k8s-autoscale': 'K8s Autoscale',
  '/k8s-headroom': 'K8s Fleet Headroom',
  '/ec2-autopilot': 'EC2 Autopilot',
  '/ecs-autopilot': 'ECS Modernization',
  '/compatibility': 'ARM64 Graviton Radar',
  '/canary': 'Canary Watcher',
  '/gitops': 'GitOps PR Center',
  '/devops': 'DevOps Playbooks',
  '/cicd': 'CI/CD Cost Guard',
  '/iac': 'IaC Guard & Drift',
  '/circuit-breaker': 'Spend Circuit Breaker',
  '/sleep-wake': 'Sleep/Wake Scheduler',
  '/cloudwatch': 'CloudWatch Sentinel',
  '/cleanup': 'Cloud Waste Safe-Cleaner',
  '/cloudtrail': 'CloudTrail Audit',
  '/resilience': 'Resilience & DR',
  '/alerts': 'Incident Alerts',
  '/health-events': 'AWS Health & Deprecation',
  '/organizations': 'AWS Organizations Tree',
  '/trusted-advisor': 'AWS Trusted Advisor',
  '/cost-categories': 'Cost Categories & Chargeback',
  '/quotas': 'Team Quotas & Showback',
  '/governance': 'Guardrails & Policies',
  '/reports': 'Executive Reports',
  '/digest': 'Scheduled Digest',
  '/billing': 'Customer Billing',
  '/connect': 'Cloud Connections',
  '/settings': 'Platform Settings',
  '/admin': 'Platform Administration',
};

// ─── Types ────────────────────────────────────────────────────────────────────
interface HeaderProps {
  connectionStatus?: string;
  isDemoMode?: boolean;
  onMobileMenuOpen?: () => void;
  onMenuClick?: () => void;
  supportTier?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function Header({
  connectionStatus = 'disconnected',
  isDemoMode = false,
  onMobileMenuOpen,
  onMenuClick,
  supportTier,
}: HeaderProps) {
  const handleMenuClick = onMobileMenuOpen || onMenuClick || (() => {});
  const pathname = usePathname();
  const router = useRouter();
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncSuccess, setSyncSuccess] = useState(false);
  const [lastSyncedTime, setLastSyncedTime] = useState<string>('Just now');
  const [userProfile, setUserProfile] = useState<{
    name: string;
    email: string;
    role: string;
    organizationName: string;
  } | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadUserProfile() {
      try {
        const res = await fetch('/api/auth');
        const data = await res.json();
        if (data.authenticated && data.user) {
          setUserProfile(data.user);
        }
      } catch (err) {
        // fail silently
      }
    }
    loadUserProfile();
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setUserMenuOpen(false);
      }
    }
    if (userMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [userMenuOpen]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth', { method: 'DELETE' });
      router.push('/login');
      router.refresh();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  // Derive breadcrumb from current route
  const getBreadcrumb = () => {
    // Handle nested routes like /services/rds
    const segments = pathname.split('/').filter(Boolean);
    if (segments.length === 0) return { section: 'Core Platform', page: 'Overview' };

    const topLevel = '/' + segments[0];
    const pageLabel = ROUTE_LABELS[topLevel] ?? segments[0].charAt(0).toUpperCase() + segments[0].slice(1).replace(/-/g, ' ');

    // Determine section group
    const section =
      ['/', '/copilot', '/multicloud', '/migration', '/docs'].includes(topLevel)
        ? 'Core Platform'
        : ['/cost-explorer', '/services', '/tags', '/tag-enforcer', '/anomalies', '/savings-plans', '/sp-autopilot', '/unit-economics', '/pricing-radar', '/data-transfer', '/forecast'].includes(topLevel)
        ? 'Cost Intelligence'
        : ['/architecture', '/kubernetes', '/k8s-autoscale', '/k8s-headroom', '/autopilot', '/ec2-autopilot', '/ecs-autopilot', '/compatibility', '/canary', '/gitops', '/devops', '/cicd', '/iac'].includes(topLevel)
        ? 'Infrastructure & Modernization'
        : ['/database-tuner', '/rds-mysql', '/storage-lens', '/elasticache-tuner', '/opensearch-tuner', '/serverless-tuner', '/edge-optimizer'].includes(topLevel)
        ? 'Databases & Storage'
        : ['/circuit-breaker', '/sleep-wake', '/health-events', '/cloudwatch', '/cleanup', '/cloudtrail', '/resilience', '/alerts', '/organizations', '/trusted-advisor'].includes(topLevel)
        ? 'Operations & Reliability'
        : 'Governance & Billing';

    const subPage = segments.length > 1
      ? segments[segments.length - 1].replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      : null;

    return { section, page: pageLabel, subPage };
  };

  const crumb = getBreadcrumb();

  const { toast } = useToast();

  const handleSync = async () => {
    setIsSyncing(true);
    setSyncSuccess(false);
    try {
      const res = await fetch('/api/sync', { method: 'POST' });
      if (res.ok) {
        setSyncSuccess(true);
        setLastSyncedTime(
          new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        );
        toast.success('AWS telemetry and billing data synced successfully.', 'Sync Complete');
        setTimeout(() => setSyncSuccess(false), 4000);
        router.refresh();
      } else {
        const errorData = await res.json().catch(() => ({}));
        if (errorData.requiresReauth) {
          toast.warning(
            errorData.error || 'Direct IAM User credentials require re-entering keys to refresh. Go to Connect AWS to update.',
            'Direct Access Keys'
          );
        } else {
          toast.error(errorData.error || 'Failed to sync AWS telemetry. Please verify connection credentials.', 'Sync Error');
        }
      }
    } catch (e) {
      console.error(e);
      toast.error('Network or server error occurred during AWS sync.', 'Sync Failed');
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <>
      <ActiveDeploymentsBanner connectionStatus={connectionStatus} isDemoMode={isDemoMode} />
      <header className="h-14 shrink-0 sticky top-0 z-40 flex items-center justify-between border-b border-slate-800/80 bg-[#090d16]/95 backdrop-blur-md px-3 sm:px-4 gap-2 sm:gap-3">
        {/* ── Left Zone: Mobile toggle + Breadcrumb + Org Account ──────────────── */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
          {/* Mobile menu toggle */}
          <button
            onClick={handleMenuClick}
            aria-label="Open navigation menu"
            className="md:hidden flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none transition-colors shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Breadcrumb navigation */}
          <nav aria-label="Breadcrumb" className="hidden sm:flex items-center text-xs shrink-0 select-none">
            <span className="text-slate-500 hover:text-slate-400 transition-colors hidden xl:inline font-medium">
              {crumb.section}
            </span>
            <ChevronRight className="w-3 h-3 text-slate-600 mx-1.5 hidden xl:inline shrink-0" aria-hidden="true" />
            <span className="text-slate-100 font-semibold truncate max-w-[140px] sm:max-w-[200px]">
              {crumb.page}
            </span>
            {crumb.subPage && (
              <>
                <ChevronRight className="w-3 h-3 text-slate-600 mx-1.5 shrink-0" aria-hidden="true" />
                <span className="text-slate-400 font-medium truncate max-w-[120px]">
                  {crumb.subPage}
                </span>
              </>
            )}
          </nav>

          {/* Vertical divider */}
          <div className="hidden sm:block w-px h-5 bg-slate-800/80 shrink-0" aria-hidden="true" />

          {/* AWS Organization Consolidated Payer Switcher (Single Authority) */}
          <div className="shrink-0 flex items-center">
            <OrgAccountSwitcher />
          </div>

          {/* Execution & View Mode Switchers — cleanly exposed on ultra-wide desktop */}
          <div className="hidden 2xl:flex items-center gap-2 shrink-0 pl-1">
            <div className="w-px h-5 bg-slate-800/80 mr-1" aria-hidden="true" />
            <ExecutionModeSwitcher />
            <ViewModeSwitcher />
          </div>
        </div>

        {/* ── Center Zone: Global Search & Command Palette ─────────────────── */}
        <div className="flex-1 max-w-md hidden md:block min-w-[160px] mx-2">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('finpilot-open-command-palette'));
              }
            }}
            className="w-full relative flex items-center bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 focus-visible:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500/30 rounded-lg pl-9 pr-2 py-1.5 text-xs text-slate-400 hover:text-slate-300 transition-all text-left group min-w-0"
            aria-label="Search services, playbooks, anomalies, or commands"
            title="Search FinPilot (⌘K / Ctrl+K)"
          >
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 group-hover:text-slate-400 shrink-0" aria-hidden="true" />
            <span className="truncate mr-2 hidden lg:inline">Search services, playbooks, anomalies...</span>
            <span className="truncate mr-2 lg:hidden">Search...</span>
            <kbd className="ml-auto px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-slate-800/90 rounded border border-slate-700/80 shrink-0">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* ── Right Zone: Status, Sync, AI Copilot & Profile ──────────────── */}
        <div className="ml-auto flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Sync button — only shown when genuine live AWS is connected */}
          {connectionStatus === 'active' && !isDemoMode && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleSync}
                disabled={isSyncing}
                aria-label={isSyncing ? 'Syncing AWS data…' : 'Sync AWS data now'}
                className={`
                  inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all
                  focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none
                  ${syncSuccess
                    ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30'
                    : isSyncing
                    ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 active:scale-[0.98]'
                  }
                `}
              >
                {syncSuccess ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                )}
                <span className="hidden sm:inline">
                  {isSyncing ? 'Syncing…' : syncSuccess ? 'Synced!' : 'Sync AWS'}
                </span>
              </button>

              {syncSuccess && lastSyncedTime && (
                <span className="hidden xl:inline text-[10px] text-slate-500 font-mono">
                  {lastSyncedTime}
                </span>
              )}
            </div>
          )}

          {/* Unified Connection Status Badge */}
          <div
            className="flex items-center text-xs select-none"
            aria-label={`Connection status: ${connectionStatus === 'active' ? (isDemoMode ? 'Demo Account' : 'AWS Live') : 'Not Connected'}`}
          >
            {connectionStatus === 'active' ? (
              isDemoMode ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/25">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                  <span className="hidden sm:inline">Demo Account</span>
                  <span className="sm:hidden">Demo</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="hidden sm:inline">AWS Live</span>
                  <span className="sm:hidden">Live</span>
                </span>
              )
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-800/80 text-slate-400 border border-slate-700/60">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                <span className="hidden sm:inline">Not Connected</span>
                <span className="sm:hidden">Offline</span>
              </span>
            )}
          </div>

          {/* Vertical divider */}
          <div className="w-px h-5 bg-slate-800/80 hidden sm:block" aria-hidden="true" />

          {/* Ask FinPilot quick trigger */}
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('finpilot-open-copilot'));
              }
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-blue-600/15 via-indigo-600/15 to-cyan-600/15 text-blue-300 border border-blue-500/30 hover:border-blue-400 hover:text-white hover:bg-blue-600/25 transition-all shadow-sm group focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none active:scale-[0.98]"
            title="Open FinPilot AI Assistant & Cloud Q&A"
            aria-label="Open FinPilot AI Assistant"
          >
            <Bot className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
            <span className="hidden sm:inline">Ask FinPilot</span>
          </button>

          {/* User avatar & accessible dropdown */}
          <div className="relative" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => setUserMenuOpen((prev) => !prev)}
              aria-expanded={userMenuOpen}
              aria-haspopup="menu"
              aria-controls="user-profile-menu"
              className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-slate-800/80 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none transition-colors"
              aria-label="User profile menu"
            >
              <div
                className="w-7 h-7 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 border border-blue-500/30 flex items-center justify-center text-[11px] font-bold text-white shadow-sm select-none"
              >
                {userProfile?.name
                  ? userProfile.name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .toUpperCase()
                      .slice(0, 2)
                  : 'FP'}
              </div>
              <ChevronDown className="w-3 h-3 text-slate-400 hidden sm:block" />
            </button>

            {/* Dropdown Menu */}
            {userMenuOpen && (
              <div
                id="user-profile-menu"
                role="menu"
                aria-orientation="vertical"
                className="absolute right-0 mt-2 w-64 rounded-xl bg-[#0b101e] border border-slate-800 shadow-2xl shadow-black/80 py-2 z-50 text-xs animate-in fade-in zoom-in-95 duration-100"
              >
                <div className="px-3.5 py-2.5 border-b border-slate-800/80" role="none">
                  <p className="font-semibold text-white truncate">
                    {userProfile?.name || 'Administrator'}
                  </p>
                  <p className="text-slate-400 text-[11px] truncate">
                    {userProfile?.email || 'admin@company.internal'}
                  </p>
                  <div className="mt-2 flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-blue-500/10 text-blue-300 border border-blue-500/20 truncate max-w-[150px]">
                      {userProfile?.organizationName || 'Default Org'}
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono uppercase bg-slate-800 text-slate-400 border border-slate-700">
                      {userProfile?.role || 'owner'}
                    </span>
                  </div>
                </div>

                <div className="py-1" role="none">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setUserMenuOpen(false);
                      router.push('/connect');
                    }}
                    className="w-full text-left px-3.5 py-2 text-slate-300 hover:text-white hover:bg-slate-800/60 flex items-center gap-2 focus-visible:bg-slate-800/80 focus-visible:outline-none"
                  >
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    <span>Cloud Connections</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setUserMenuOpen(false);
                      router.push('/settings');
                    }}
                    className="w-full text-left px-3.5 py-2 text-slate-300 hover:text-white hover:bg-slate-800/60 flex items-center gap-2 focus-visible:bg-slate-800/80 focus-visible:outline-none"
                  >
                    <SettingsIcon className="w-3.5 h-3.5 text-slate-400" />
                    <span>Platform Settings</span>
                  </button>
                </div>

                <div className="pt-1 border-t border-slate-800/80" role="none">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="w-full text-left px-3.5 py-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 flex items-center gap-2 font-medium focus-visible:bg-red-500/20 focus-visible:outline-none"
                  >
                    <LogOut className="w-3.5 h-3.5 text-red-400" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
    </header>
    </>
  );
}
