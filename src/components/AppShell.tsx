'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from './Sidebar';
import Header from './Header';
import { Sparkles, X } from 'lucide-react';
import { ToastProvider } from '@/lib/toast-context';
import { ToastContainer } from '@/components/Toast';
import { CommandPalette } from '@/components/CommandPalette';
import { PersonaProvider } from '@/lib/persona-context';
import FirstRunModal from '@/components/FirstRunModal';
import AmbientCopilotDrawer from '@/components/AmbientCopilotDrawer';

// ─── Types ────────────────────────────────────────────────────────────────────
interface AppShellProps {
  children: React.ReactNode;
  connectionStatus?: string;
  isDemoMode?: boolean;
  supportTier?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function AppShell({
  children,
  connectionStatus = 'disconnected',
  isDemoMode = false,
  supportTier = 'unknown',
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

  const isBasicPlan = supportTier === 'basic_developer';

  return (
    <PersonaProvider>
      <ToastProvider>
        <div className="flex h-screen overflow-hidden bg-[#090d16]">
          {/* ── Desktop Sidebar ───────────────────────────────────────────────── */}
          <div className="hidden md:flex">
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
              {/* Backdrop */}
              <div
                className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
                onClick={() => setIsMobileOpen(false)}
                aria-hidden="true"
              />
              {/* Drawer */}
              <div className="fixed inset-y-0 left-0 z-50 md:hidden">
                <div className="relative h-full">
                  {/* Close button */}
                  <button
                    onClick={() => setIsMobileOpen(false)}
                    aria-label="Close navigation"
                    className="absolute top-3 right-3 z-10 w-7 h-7 flex items-center justify-center rounded-lg bg-slate-800 text-slate-400 hover:text-white transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <Sidebar
                    connectionStatus={connectionStatus}
                    isDemoMode={isDemoMode}
                    onToggleDemo={handleToggleDemo}
                    isSyncing={isSyncing}
                    isCollapsed={false}
                    onToggleCollapse={() => setIsMobileOpen(false)}
                  />
                </div>
              </div>
            </>
          )}

          {/* ── Main Column ───────────────────────────────────────────────────── */}
          <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
            {/* Top Header */}
            <Header
              connectionStatus={connectionStatus}
              isDemoMode={isDemoMode}
              onMobileMenuOpen={() => setIsMobileOpen(true)}
            />

            {/* Demo Mode Banner — below header, not inside nav */}
            {isDemoMode && (
              <div className="shrink-0 flex items-center justify-between px-4 py-2 bg-amber-950/30 border-b border-amber-800/40 text-xs">
                <div className="flex items-center gap-2 text-amber-300">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>
                    <strong>Demo Mode Active</strong> — You are viewing simulated data, not your live AWS infrastructure.
                  </span>
                </div>
                <button
                  onClick={handleToggleDemo}
                  disabled={isSyncing}
                  className="ml-4 shrink-0 text-amber-400 hover:text-amber-200 underline underline-offset-2 transition-colors"
                >
                  Disable Demo
                </button>
              </div>
            )}

            {/* Support Plan Chip — compact, dismissible, non-intrusive */}
            {isBasicPlan && showSupportTip && !isDemoMode && (
              <div className="shrink-0 flex items-center justify-between px-4 py-1.5 bg-slate-900/60 border-b border-slate-800/60 text-[11px]">
                <span className="text-slate-400">
                  <span className="text-slate-300 font-medium">AWS Basic Plan detected</span>
                  {' '}— Health alerts &amp; full Trusted Advisor checks require Business/Enterprise support.{' '}
                  <a href="/settings" className="text-blue-400 hover:text-blue-300 underline underline-offset-2">
                    Upgrade info
                  </a>
                </span>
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
            <main className="flex-1 overflow-y-auto overflow-x-hidden">
              <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-7">
                {children}
              </div>
            </main>
          </div>
        </div>
        <ToastContainer />
        <CommandPalette />
        <FirstRunModal />
        <AmbientCopilotDrawer />
      </ToastProvider>
    </PersonaProvider>
  );
}
