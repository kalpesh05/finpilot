'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  Building2,
  ChevronDown,
  Check,
  Search,
  Shield,
  Layers,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  TrendingUp,
  FolderTree,
  Coins,
  Cpu,
  Lock,
} from 'lucide-react';
import { ActiveOrgSelection, OrganizationsSummary, AwsAccountNode } from '@/lib/organizations/types';

export default function OrgAccountSwitcher() {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSelection, setActiveSelection] = useState<ActiveOrgSelection | null>(null);
  const [summary, setSummary] = useState<OrganizationsSummary | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchActiveOrg = useCallback(async () => {
    try {
      const res = await fetch('/api/organizations/active-account');
      const data = await res.json();
      if (data.success) {
        if (data.activeSelection) {
          setActiveSelection(data.activeSelection);
        }
        if (data.summary) {
          setSummary(data.summary);
        }
      }
    } catch (err) {
      console.error('Failed to load active org account:', err);
    }
  }, []);

  useEffect(() => {
    fetchActiveOrg();
  }, [fetchActiveOrg]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleSelect = async (accountId: string, mode: 'consolidated_payer' | 'member_account') => {
    setLoading(true);
    try {
      const res = await fetch('/api/organizations/active-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId, mode }),
      });
      const data = await res.json();
      if (data.success && data.activeSelection) {
        setActiveSelection(data.activeSelection);
        setIsOpen(false);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('finpilot-org-account-switched', {
              detail: data.activeSelection,
            })
          );
        }
      }
    } catch (err) {
      console.error('Error switching org account:', err);
    } finally {
      setLoading(false);
    }
  };

  const getEnvBadge = (env?: string) => {
    switch (env) {
      case 'production':
        return (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">
            PROD
          </span>
        );
      case 'staging':
        return (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
            STAGE
          </span>
        );
      case 'core':
        return (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/30">
            CORE
          </span>
        );
      case 'sandbox':
        return (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30">
            SANDBOX
          </span>
        );
      default:
        return (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            ROOT
          </span>
        );
    }
  };

  if (!activeSelection) {
    return (
      <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900/60 text-slate-400 text-xs animate-pulse">
        <Building2 className="w-3.5 h-3.5 text-slate-500" />
        <span className="max-w-[120px] truncate">Loading AWS Org...</span>
      </div>
    );
  }

  if (activeSelection.mode === 'none' || activeSelection.accountId === 'not_connected') {
    return (
      <Link
        href="/connect"
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-xs font-medium transition-all shadow-sm group"
        title="No AWS Account Connected. Click to connect via IAM Role or Direct Credentials."
      >
        <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
        <Building2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span className="truncate max-w-[150px]">Connect AWS Account</span>
      </Link>
    );
  }

  const isRootSelected = activeSelection.mode === 'consolidated_payer';
  const masterAccountId = summary?.masterAccountId || activeSelection.accountId;
  const masterAccountName = summary?.masterAccountName || activeSelection.accountName;
  const masterMonthlySpend = Math.round(summary?.totalMonthlySpendUsd || activeSelection.monthlySpendUsd);

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs transition-all shadow-sm ${
          isRootSelected
            ? 'bg-gradient-to-r from-indigo-950/70 via-slate-900 to-indigo-950/70 border-indigo-500/40 text-indigo-200 hover:border-indigo-400'
            : 'bg-slate-900 border-slate-800 text-slate-200 hover:border-slate-700'
        }`}
        title="Toggle between AWS Organization Master Consolidated Payer & Member Accounts"
      >
        {isRootSelected ? (
          <span className="text-amber-400 font-bold shrink-0 text-sm">👑</span>
        ) : (
          <Building2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
        )}

        <div className="flex items-center gap-1.5 max-w-[170px] truncate text-left">
          <span className="font-semibold text-white truncate">
            {isRootSelected ? 'Master Payer (All)' : activeSelection.accountName}
          </span>
          {isRootSelected ? (
            <span className="hidden xl:inline text-[9px] font-bold uppercase tracking-wider px-1 py-0.2 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
              Rollup
            </span>
          ) : (
            getEnvBadge(activeSelection.environment)
          )}
        </div>

        <span className="font-mono text-[10px] text-slate-400 hidden lg:inline bg-slate-800/80 px-1 py-0.5 rounded border border-slate-700/60 shrink-0">
          ${Math.round(activeSelection.monthlySpendUsd).toLocaleString()}
        </span>

        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform shrink-0 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute left-0 mt-2 w-80 sm:w-96 rounded-2xl bg-slate-950/95 border border-slate-800 shadow-2xl z-50 p-3 text-xs backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150">
            {/* Header info */}
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5 mb-2.5">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                  <FolderTree className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-white text-xs flex items-center gap-1.5">
                    AWS Organization Payer &amp; Accounts
                  </h4>
                  <p className="text-[10px] text-slate-400">
                    {summary?.totalAccounts || 1} Connected Account{(summary?.totalAccounts || 1) > 1 ? 's' : ''} &bull; ${masterMonthlySpend.toLocaleString()}/mo
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                {summary?.pooledSavingsUsd ? `+$${Math.round(summary.pooledSavingsUsd).toLocaleString()}/mo Saved` : 'Live Account'}
              </span>
            </div>

            {/* Search Box */}
            <div className="relative mb-2.5">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filter by account name, ID, or OU..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            {/* Scrollable Accounts List */}
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {/* Option 1: Master Consolidated Payer Root */}
              {(!searchQuery ||
                'master consolidated payer root all'.includes(searchQuery.toLowerCase()) ||
                masterAccountId.includes(searchQuery)) && (
                <div
                  onClick={() => handleSelect(masterAccountId, 'consolidated_payer')}
                  className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                    isRootSelected
                      ? 'bg-indigo-950/50 border-indigo-500/50 shadow-md shadow-indigo-900/20'
                      : 'bg-slate-900/50 border-slate-800/80 hover:bg-slate-900 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 border ${
                          isRootSelected
                            ? 'bg-indigo-600 border-indigo-500 text-white'
                            : 'border-slate-700 bg-slate-950'
                        }`}
                      >
                        {isRootSelected && <Check className="w-2.5 h-2.5" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-white text-xs">
                            👑 {masterAccountName} (All Accounts)
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Account <span className="font-mono text-slate-300">{masterAccountId}</span> &bull; 100% Rollup
                        </p>
                        {summary?.pooledSavingsUsd ? (
                          <p className="text-[10px] text-indigo-300/80 mt-1 flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-indigo-400 shrink-0" />
                            <span>Pooled Compute SPs + Consolidated Volume Discounts</span>
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs font-bold font-mono text-emerald-400 block">
                        ${masterMonthlySpend.toLocaleString()}/mo
                      </span>
                      <span className="text-[9px] text-slate-500">Master Root</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Option 2: Member Accounts grouped by OU */}
              {(summary?.root.childOus || []).map((ou) => {
                const filteredAccounts = ou.accounts.filter(
                  (a) =>
                    !searchQuery ||
                    a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    a.id.includes(searchQuery) ||
                    ou.name.toLowerCase().includes(searchQuery.toLowerCase())
                );

                if (filteredAccounts.length === 0) return null;

                return (
                  <div key={ou.id} className="space-y-1 pt-1.5">
                    {/* OU Header */}
                    <div className="flex items-center justify-between px-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      <span className="flex items-center gap-1.5">
                        <Layers className="w-3 h-3 text-slate-500" />
                        {ou.name}
                      </span>
                      <span className="font-mono text-slate-500">
                        ${Math.round(ou.monthlySpendUsd).toLocaleString()}/mo
                      </span>
                    </div>

                    {/* Member Accounts in OU */}
                    <div className="space-y-1">
                      {filteredAccounts.map((acc) => {
                        const isAccSelected =
                          activeSelection.mode === 'member_account' &&
                          activeSelection.accountId === acc.id;

                        return (
                          <div
                            key={acc.id}
                            onClick={() => handleSelect(acc.id, 'member_account')}
                            className={`p-2 rounded-lg border cursor-pointer transition-all flex items-center justify-between ${
                              isAccSelected
                                ? 'bg-blue-950/40 border-blue-500/50 text-blue-200'
                                : 'bg-slate-900/40 border-slate-800/60 hover:bg-slate-900 hover:border-slate-700 text-slate-300'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1 mr-2">
                              <div
                                className={`w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0 border ${
                                  isAccSelected
                                    ? 'bg-blue-600 border-blue-500 text-white'
                                    : 'border-slate-700 bg-slate-950'
                                }`}
                              >
                                {isAccSelected && <Check className="w-2 h-2" />}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-semibold text-xs text-white truncate">
                                    {acc.name}
                                  </span>
                                  {getEnvBadge(acc.environment)}
                                </div>
                                <div className="text-[10px] font-mono text-slate-500 truncate flex items-center gap-2 mt-0.5">
                                  <span>ID: {acc.id}</span>
                                  {acc.effectiveScpIds?.length > 0 && (
                                    <span className="text-[9px] text-slate-400 bg-slate-800/80 px-1 rounded border border-slate-700/50">
                                      {acc.effectiveScpIds.length} SCPs
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="text-xs font-mono font-bold text-slate-200 block">
                                ${acc.monthlySpendUsd.toLocaleString()}
                              </span>
                              <span
                                className={`text-[9px] ${
                                  acc.spendChangePercent > 0
                                    ? 'text-rose-400'
                                    : 'text-emerald-400'
                                }`}
                              >
                                {acc.spendChangePercent > 0 ? '+' : ''}
                                {acc.spendChangePercent}% MoM
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Direct linked accounts when no OUs exist */}
              {(!summary?.root.childOus || summary.root.childOus.length === 0) &&
                (summary?.root.accounts || [])
                  .filter((a) => a.id !== masterAccountId)
                  .map((acc) => {
                    const isAccSelected =
                      activeSelection.mode === 'member_account' &&
                      activeSelection.accountId === acc.id;

                    return (
                      <div
                        key={acc.id}
                        onClick={() => handleSelect(acc.id, 'member_account')}
                        className={`p-2 rounded-lg border cursor-pointer transition-all flex items-center justify-between ${
                          isAccSelected
                            ? 'bg-blue-950/40 border-blue-500/50 text-blue-200'
                            : 'bg-slate-900/40 border-slate-800/60 hover:bg-slate-900 hover:border-slate-700 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1 mr-2">
                          <div
                            className={`w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0 border ${
                              isAccSelected
                                ? 'bg-blue-600 border-blue-500 text-white'
                                : 'border-slate-700 bg-slate-950'
                            }`}
                          >
                            {isAccSelected && <Check className="w-2 h-2" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-xs text-white truncate">
                                {acc.name}
                              </span>
                              {getEnvBadge(acc.environment)}
                            </div>
                            <div className="text-[10px] font-mono text-slate-500 truncate flex items-center gap-2 mt-0.5">
                              <span>ID: {acc.id}</span>
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-xs font-mono font-bold text-slate-200 block">
                            ${acc.monthlySpendUsd.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    );
                  })}
            </div>

            {/* Footer Links */}
            <div className="pt-2.5 mt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
              <Link
                href="/organizations"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-1 text-indigo-400 hover:text-indigo-300 font-semibold transition-colors"
              >
                <FolderTree className="w-3.5 h-3.5" />
                <span>Full Org &amp; SCP Explorer &rarr;</span>
              </Link>
              <Link
                href="/billing"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-1 text-slate-400 hover:text-slate-200 transition-colors"
              >
                <Coins className="w-3.5 h-3.5" />
                <span>Invoicing &rarr;</span>
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
