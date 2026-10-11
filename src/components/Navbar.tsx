'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Cloud,
  ShieldCheck,
  Zap,
  TrendingDown,
  PlaneTakeoff,
  Settings,
  RefreshCw,
  Sparkles,
  KeyRound,
  Layers,
  Tags,
  Coins,
  FileText,
  Cpu,
  Boxes,
  Network,
  AlertTriangle,
  Bot,
  FileCode,
  Activity,
  Bell,
  Sliders,
  Mail,
  CreditCard,
  LineChart,
  Trash2,
  ArrowLeftRight,
  ShieldAlert,
  Tag
} from 'lucide-react';
import AccountSwitcher from './AccountSwitcher';

interface NavbarProps {
  connectionStatus?: string;
  isDemoMode?: boolean;
  supportTier?: string;
}

export default function Navbar({
  connectionStatus = 'disconnected',
  isDemoMode = false,
  supportTier = 'unknown',
}: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncSuccess, setSyncSuccess] = useState(false);
  const [lastSyncedTime, setLastSyncedTime] = useState<string>('Just now');

  const handleToggleDemo = async () => {
    setIsSyncing(true);
    try {
      await fetch('/api/demo', { method: 'POST' });
      router.refresh();
      window.location.reload();
    } catch (e) {
      console.error(e);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch('/api/sync', { method: 'POST' });
      if (res.ok) {
        setSyncSuccess(true);
        setLastSyncedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        setTimeout(() => setSyncSuccess(false), 3000);
        router.refresh();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSyncing(false);
    }
  };

  const navLinks = [
    { href: '/', label: 'Overview', icon: TrendingDown },
    { href: '/cost-explorer', label: 'Cost Explorer', icon: LineChart },
    { href: '/multicloud', label: 'Multi-Cloud', icon: Cloud },
    { href: '/migration', label: 'Migration TCO', icon: ArrowLeftRight },
    { href: '/copilot', label: 'AI Copilot', icon: Bot },
    { href: '/services', label: 'Services', icon: Layers },
    { href: '/tags', label: 'Tags & Costs', icon: Tags },
    { href: '/anomalies', label: 'Anomalies', icon: AlertTriangle },
    { href: '/savings-plans', label: 'Savings Plans', icon: Coins },
    { href: '/sp-autopilot', label: 'SP Autopilot', icon: Coins },
    { href: '/architecture', label: 'Topology', icon: Network },
    { href: '/kubernetes', label: 'Kubernetes', icon: Boxes },
    { href: '/k8s-autoscale', label: 'K8s Autoscale', icon: Sliders },
    { href: '/k8s-headroom', label: 'K8s Headroom', icon: Boxes },
    { href: '/devops', label: 'DevOps & Fixes', icon: Zap },
    { href: '/cicd', label: 'CI/CD Hub', icon: Cpu },
    { href: '/iac', label: 'IaC Guard', icon: FileCode },
    { href: '/governance', label: 'Guardrails', icon: ShieldCheck },
    { href: '/cloudwatch', label: 'CloudWatch', icon: LineChart },
    { href: '/cleanup', label: 'Cloud Waste', icon: Trash2 },
    { href: '/cloudtrail', label: 'CloudTrail', icon: ShieldAlert },
    { href: '/tag-enforcer', label: 'Tag Enforcer', icon: Tag },
    { href: '/resilience', label: 'Resilience', icon: Activity },
    { href: '/alerts', label: 'Alerts Hub', icon: Bell },
    { href: '/digest', label: 'Exec Digest', icon: Mail },
    { href: '/reports', label: 'Report', icon: FileText },
    { href: '/connect', label: 'Connect', icon: KeyRound },
    { href: '/billing', label: 'Billing', icon: CreditCard },
    { href: '/unit-economics', label: 'Unit Economics', icon: LineChart },
    { href: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand / Logo */}
          <div className="flex items-center space-x-3 shrink-0">
            <Link href="/" className="flex items-center space-x-3 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 flex items-center justify-center shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
                <PlaneTakeoff className="w-5 h-5 text-white" />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-base text-white tracking-tight">FinPilot</span>
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    FinOps
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 -mt-0.5">Don&apos;t just see costs. Fix them.</span>
              </div>
            </Link>
            <div className="hidden sm:block pl-2 border-l border-slate-800">
              <AccountSwitcher />
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center space-x-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-blue-600/15 text-blue-400 shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center space-x-2.5 shrink-0">
            {/* SaaS Tour & Pricing Link */}
            <Link
              href="/landing"
              className="hidden xl:inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-blue-500/10 text-blue-300 border border-blue-500/20 hover:bg-blue-500/20 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>SaaS Tour & Pricing</span>
            </Link>

            {/* Demo Mode Switch */}
            <button
              onClick={handleToggleDemo}
              disabled={isSyncing}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                isDemoMode
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25'
                  : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>{isDemoMode ? 'Demo Mode Active' : 'Load Demo Data'}</span>
            </button>

            {/* Live Sync AWS Now Button */}
            {connectionStatus === 'active' && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleSync}
                  disabled={isSyncing}
                  className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    syncSuccess
                      ? 'bg-emerald-600/25 text-emerald-300 border border-emerald-500/40 shadow-sm'
                      : isSyncing
                      ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40'
                      : 'bg-blue-600 hover:bg-blue-500 text-white shadow-sm'
                  }`}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-blue-300' : syncSuccess ? 'text-emerald-400' : 'text-white'}`} />
                  <span>{isSyncing ? 'Syncing AWS...' : syncSuccess ? 'Synced!' : 'Sync AWS Now'}</span>
                </button>
                {lastSyncedTime && (
                  <span className="text-[10px] text-slate-500 hidden xl:inline font-mono">
                    Synced {lastSyncedTime}
                  </span>
                )}
              </div>
            )}

            {/* Status Indicator */}
            <div className="flex items-center space-x-2 pl-2 border-l border-slate-800 text-xs">
              <span
                className={`w-2 h-2 rounded-full ${
                  connectionStatus === 'active'
                    ? 'bg-emerald-400 ring-2 ring-emerald-500/30 animate-pulse'
                    : 'bg-slate-500'
                }`}
              />
              <span className="text-slate-300 text-[11px] font-medium hidden sm:inline">
                {connectionStatus === 'active' ? (isDemoMode ? 'Demo Account' : 'AWS Live') : 'Not Connected'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
