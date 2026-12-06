'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Sidebar from './Sidebar';
import Header from './Header';
import { Sparkles, X } from 'lucide-react';
import { ToastProvider } from '@/lib/toast-context';
import { ToastContainer } from '@/components/Toast';
import { CommandPalette } from '@/components/CommandPalette';
import { PersonaProvider } from '@/lib/persona-context';
import FirstRunModal from '@/components/FirstRunModal';
import AmbientCopilotDrawer from '@/components/AmbientCopilotDrawer';
import { DataSourceProvider } from '@/lib/data-source/client-context';
import DevDataSourceInspector from '@/components/dev/DevDataSourceInspector';
import { ChatProvider } from '@/lib/chat-context';

// ─── Types ────────────────────────────────────────────────────────────────────
interface AppShellProps {
  children: React.ReactNode;
  connectionStatus?: string;
  isDemoMode?: boolean;
  supportTier?: string;
  isAuthenticated?: boolean;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function AppShell({
  children,
  connectionStatus = 'disconnected',
  isDemoMode = false,
  supportTier = 'unknown',
  isAuthenticated = false,
}: AppShellProps) {
  const router = useRouter();

  // Sidebar collapse state — persisted in localStorage
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showSupportTip, setShowSupportTip] = useState(true);

  // Rehydrate sidebar state from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem('sidebar_collapsed');
      if (stored !== null) setIsCollapsed(stored === 'true');
    } catch {
      // localStorage not available
    }
  }, []);

  const handleToggleCollapse = useCallback(() => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  }, []);

  const handleToggleDemo = useCallback(async () => {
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
  }, [router]);

  // Close mobile drawer on ESC key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const pathname = usePathname();

  useEffect(() => {
    if (!pathname) return;
    fetch('/api/telemetry/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'usage',
        route: pathname,
        feature: pathname === '/' ? 'overview' : pathname.replace(/^\//, ''),
        action: 'page_view',
      }),
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);

  const isPublicPreviewRoute =
    !isAuthenticated &&
    (pathname === '/reports' || pathname === '/founding' || pathname === '/architecture');
  const isPublicAuthPage =
    (!isAuthenticated && pathname === '/') ||
    isPublicPreviewRoute ||
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/landing' ||
    pathname === '/security' ||
    pathname === '/terms' ||
    pathname === '/privacy';

  if (isPublicAuthPage) {
    return (
      <ToastProvider>
        <div className="min-h-screen bg-[#070b14] text-slate-100">
          {isPublicPreviewRoute && (
            <header className="print:hidden border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md sticky top-0 z-40">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
                <a href="/" className="font-bold text-sm text-white hover:text-cyan-300 transition-colors">
                  FinPilot <span className="text-xs font-normal text-slate-400">• Read-Only Cloud Audit</span>
                </a>
                <div className="flex items-center gap-2.5 text-xs">
                  <a
                    href="/login"
                    className="px-3 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
                  >
                    Sign In
                  </a>
                  <a
                    href="/register"
                    className="px-3.5 py-1.5 rounded-lg font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors"
                  >
                    Connect AWS Free
                  </a>
                </div>
              </div>
            </header>
          )}
          <main className={isPublicPreviewRoute ? 'max-w-[1440px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-7' : ''}>
            {children}
          </main>
          <ToastContainer />
        </div>
      </ToastProvider>
    );
  }

  const isBasicPlan = supportTier === 'basic_developer';

  return (
    <DataSourceProvider>
      <PersonaProvider>
        <ToastProvider>
          <ChatProvider>
            <div className="flex h-screen overflow-hidden bg-[#090d16] print:block print:h-auto print:overflow-visible print:bg-white">
            {/* ── Desktop Sidebar ───────────────────────────────────────────────── */}
            <div className="hidden md:flex print:hidden">
              <Sidebar
                connectionStatus={connectionStatus}
                isDemoMode={isDemoMode}
                onToggleDemo={handleToggleDemo}
                isSyncing={isSyncing}
                isCollapsed={isCollapsed}
                onToggleCollapse={handleToggleCollapse}
              />
            </div>

            {/* ── Mobile Sidebar Overlay ────────────────────────────────────────── */}
            {isMobileOpen && (
              <>
                <div
                  className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm md:hidden print:hidden"
                  onClick={() => setIsMobileOpen(false)}
                />
                <div className="fixed inset-y-0 left-0 z-50 w-64 md:hidden print:hidden">
                  <Sidebar
                    connectionStatus={connectionStatus}
                    isDemoMode={isDemoMode}
                    onToggleDemo={handleToggleDemo}
                    isSyncing={isSyncing}
                    isCollapsed={false}
                    onToggleCollapse={() => setIsMobileOpen(false)}
                  />
                </div>
              </>
            )}

            {/* ── Main App Content ─────────────────────────────────────────────── */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden print:block print:h-auto print:overflow-visible">
              <div className="print:hidden">
                <Header
                  onMenuClick={() => setIsMobileOpen((prev) => !prev)}
                  connectionStatus={connectionStatus}
                  isDemoMode={isDemoMode}
                  supportTier={supportTier}
                />
              </div>

              {/* AWS Basic Plan Upgrade Banner */}
              {isBasicPlan && showSupportTip && (
                <div className="print:hidden bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border-b border-amber-500/20 px-4 py-2 flex items-center justify-between text-xs text-amber-300">
                  <div className="flex items-center space-x-2">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>
                      AWS Basic Plan detected &mdash; Health alerts &amp; full Trusted Advisor checks require Business/Enterprise support.{' '}
                      <a
                        href="https://aws.amazon.com/premiumsupport/plans/"
                        target="_blank"
                        rel="noreferrer"
                        className="underline hover:text-amber-200 ml-1 inline-flex items-center"
                      >
                        Upgrade info
                      </a>
                    </span>
                  </div>
                  <button
                    onClick={() => setShowSupportTip(false)}
                    aria-label="Dismiss support plan notice"
                    className="ml-3 shrink-0 text-slate-600 hover:text-slate-400 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* ── Page Canvas ─────────────────────────────────────────────────── */}
              <main className="flex-1 overflow-y-auto overflow-x-hidden print:overflow-visible print:h-auto">
                <div className="max-w-[1440px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-7 print:max-w-none print:p-0">
                  {children}
                </div>
              </main>
            </div>
          </div>
          <div className="print:hidden">
            <ToastContainer />
            <CommandPalette />
            <FirstRunModal />
            <AmbientCopilotDrawer />
            <DevDataSourceInspector />
          </div>
          </ChatProvider>
        </ToastProvider>
      </PersonaProvider>
    </DataSourceProvider>
  );
}
