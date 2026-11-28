'use client';

import React, { useState, useEffect } from 'react';
import {
  FolderTree,
  ShieldCheck,
  Building2,
  DollarSign,
  TrendingUp,
  Layers,
  ChevronDown,
  ChevronRight,
  Shield,
  Copy,
  Check,
  RefreshCw,
  ExternalLink,
  Lock,
  Terminal,
  FileCode,
  Sparkles,
  Users,
  CheckCircle2,
  AlertTriangle,
  Info,
} from 'lucide-react';
import {
  OrganizationsSummary,
  AwsAccountNode,
  OrganizationalUnit,
  ServiceControlPolicy,
} from '@/lib/organizations/types';

export default function OrganizationsPage() {
  const [data, setData] = useState<OrganizationsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'tree' | 'billing' | 'scps' | 'iac'>('tree');
  const [selectedAccount, setSelectedAccount] = useState<AwsAccountNode | null>(null);
  const [collapsedOus, setCollapsedOus] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedScp, setSelectedScp] = useState<ServiceControlPolicy | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch('/api/organizations');
      const json = await res.json();
      if (json.success) {
        setData(json);
        if (!selectedAccount) {
          const firstAcc = json.root?.accounts?.[0] || json.root?.childOus?.[0]?.accounts?.[0];
          if (firstAcc) setSelectedAccount(firstAcc);
        }
      }
    } catch (err) {
      console.error('Failed to load AWS Organizations data:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const handleOrgSwitch = (e: any) => {
      const detail = e.detail;
      if (detail && data) {
        for (const ou of data.root.childOus) {
          const found = ou.accounts.find((a) => a.id === detail.accountId);
          if (found) {
            setSelectedAccount(found);
            break;
          }
        }
      }
    };
    window.addEventListener('finpilot-org-account-switched', handleOrgSwitch);
    return () => window.removeEventListener('finpilot-org-account-switched', handleOrgSwitch);
  }, [data]);

  const toggleOuCollapse = (ouId: string) => {
    setCollapsedOus((prev) => ({ ...prev, [ouId]: !prev[ouId] }));
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const getEnvBadge = (env: string) => {
    switch (env) {
      case 'production':
        return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-rose-500/10 border border-rose-500/30 text-rose-400">Prod</span>;
      case 'staging':
        return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-amber-500/10 border border-amber-500/30 text-amber-400">Staging</span>;
      case 'core':
        return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-500/10 border border-blue-500/30 text-blue-400">Core Infra</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-purple-500/10 border border-purple-500/30 text-purple-400">Sandbox</span>;
    }
  };

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 p-6 md:p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <FolderTree className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
                AWS Organizations & Account Tree
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Strict Read-Only AWS Guarantee
                </span>
              </h1>
              <p className="text-slate-400 text-sm mt-0.5">
                Consolidated master billing roll-up, hierarchical organizational unit (OU) tree, cross-account volume tiering savings, and Service Control Policy (SCP) inheritance explorer.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('iac')}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition shadow-lg shadow-indigo-600/20"
          >
            <Sparkles className="w-4 h-4" />
            Terraform Blueprint
          </button>
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700/60 hover:bg-slate-800 text-slate-200 text-sm font-medium transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Top Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Consolidated Spend</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-bold text-white tracking-tight">
            ${(data?.totalMonthlySpendUsd ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-emerald-400 mt-2 flex items-center gap-1 font-medium">
            <TrendingUp className="w-3.5 h-3.5" /> +{data?.spendChangeMoMPercent}% vs Last Month
          </div>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Linked Accounts</span>
            <Building2 className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-3xl font-bold text-blue-400 tracking-tight">
            {data?.totalAccounts ?? 0}
          </div>
          <div className="text-xs text-slate-400 mt-2 truncate">
            Master: {data?.masterAccountId || 'None'}
          </div>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Organizational Units</span>
            <FolderTree className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-3xl font-bold text-white tracking-tight">
            {data?.totalOus ?? 0}
          </div>
          <div className="text-xs text-slate-400 mt-2">
            {data?.totalOus ? `${data.totalOus} Active OUs` : 'Direct Linked Accounts'}
          </div>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Pooled Volume Savings</span>
            <Sparkles className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-bold text-amber-400 tracking-tight">
            ${(data?.pooledSavingsUsd ?? 0).toLocaleString()}
            <span className="text-xs font-normal text-slate-400">/mo</span>
          </div>
          <div className="text-xs text-slate-400 mt-2 font-medium">
            {data?.pooledSavingsUsd ? 'Cross-account S3 & SP Sharing' : 'No pooled discounts active'}
          </div>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Active SCP Guardrails</span>
            <Shield className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-3xl font-bold text-white tracking-tight">
            {data?.scps?.length ?? 0}
          </div>
          <div className="text-xs text-slate-400 mt-2">
            {data?.scps?.length ? `${data.scps.length} Policies Enforced` : 'No SCPs Attached'}
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-800 gap-6">
        <button
          onClick={() => setActiveTab('tree')}
          className={`pb-3 text-sm font-semibold border-b-2 transition flex items-center gap-2 ${
            activeTab === 'tree'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <FolderTree className="w-4 h-4" />
          Hierarchy Tree View
        </button>
        <button
          onClick={() => setActiveTab('billing')}
          className={`pb-3 text-sm font-semibold border-b-2 transition flex items-center gap-2 ${
            activeTab === 'billing'
              ? 'border-emerald-500 text-emerald-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <DollarSign className="w-4 h-4" />
          Consolidated Billing & Volume Tiers
        </button>
        <button
          onClick={() => setActiveTab('scps')}
          className={`pb-3 text-sm font-semibold border-b-2 transition flex items-center gap-2 ${
            activeTab === 'scps'
              ? 'border-purple-500 text-purple-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Shield className="w-4 h-4" />
          Service Control Policies (SCPs)
        </button>
        <button
          onClick={() => setActiveTab('iac')}
          className={`pb-3 text-sm font-semibold border-b-2 transition flex items-center gap-2 ${
            activeTab === 'iac'
              ? 'border-blue-500 text-blue-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <FileCode className="w-4 h-4" />
          Terraform IaC Blueprint
        </button>
      </div>

      {/* TAB 1: HIERARCHY TREE VIEW */}
      {activeTab === 'tree' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Interactive Tree View (Left 7 Cols) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Root Node */}
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white flex items-center gap-2">
                    {data?.root.name}
                    <span className="text-xs font-mono text-slate-400">({data?.root.id})</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    Master Payer Account: <span className="font-mono text-slate-300">{data?.masterAccountId}</span>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold text-white">
                  ${(data?.root.monthlySpendUsd ?? 0).toLocaleString()}/mo
                </div>
                <div className="text-xs text-indigo-400 font-medium">100% Total Bill</div>
              </div>
            </div>

            {/* Child OUs */}
            <div className="pl-4 border-l-2 border-slate-800 space-y-4 ml-6">
              {(data?.root.childOus || []).map((ou) => {
                const isCollapsed = collapsedOus[ou.id];
                return (
                  <div key={ou.id} className="space-y-3">
                    {/* OU Header Card */}
                    <div
                      onClick={() => toggleOuCollapse(ou.id)}
                      className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 cursor-pointer flex items-center justify-between transition"
                    >
                      <div className="flex items-center gap-2.5">
                        {isCollapsed ? (
                          <ChevronRight className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        )}
                        <FolderTree className="w-4 h-4 text-amber-400" />
                        <span className="text-sm font-bold text-slate-200">{ou.name}</span>
                        <span className="text-xs font-mono text-slate-400">({ou.id})</span>
                        <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {ou.accounts.length} accounts
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-semibold text-white">
                          ${ou.monthlySpendUsd.toLocaleString()}/mo
                        </span>
                        <span className="text-xs text-slate-400 ml-2">({ou.spendSharePercent}%)</span>
                      </div>
                    </div>

                    {/* Member Accounts List */}
                    {!isCollapsed && (
                      <div className="pl-6 border-l-2 border-slate-800/80 space-y-2 ml-4">
                        {ou.accounts.map((acc) => {
                          const isSelected = selectedAccount?.id === acc.id;
                          return (
                            <div
                              key={acc.id}
                              onClick={() => setSelectedAccount(acc)}
                              className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between transition ${
                                isSelected
                                  ? 'bg-slate-900 border-indigo-500/80 shadow-md shadow-indigo-950/30 ring-1 ring-indigo-500/40'
                                  : 'bg-slate-950/60 border-slate-800/60 hover:bg-slate-900/60 hover:border-slate-700'
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-2 h-2 rounded-full bg-emerald-400" />
                                <div>
                                  <div className="text-xs font-bold text-white flex items-center flex-wrap gap-2">
                                    {acc.name}
                                    {getEnvBadge(acc.environment)}
                                    {data?.masterAccountId && acc.id === data.masterAccountId && (
                                      <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 animate-pulse">
                                        CONNECTED ACCOUNT
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-xs font-mono text-slate-400 mt-0.5">
                                    Account ID: <span className="text-slate-200 font-semibold">{acc.id}</span> • {acc.owner}
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-xs font-bold text-slate-200">
                                  ${acc.monthlySpendUsd.toLocaleString()}/mo
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  {acc.budgetUtilizationPercent}% of ${acc.budgetLimitUsd.toLocaleString()}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Direct Connected Accounts (when no OUs exist) */}
              {(!data?.root.childOus || data.root.childOus.length === 0) && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Connected Accounts ({data?.root.accounts?.length || 0})
                  </div>
                  {(data?.root.accounts || []).map((acc) => {
                    const isSelected = selectedAccount?.id === acc.id;
                    return (
                      <div
                        key={acc.id}
                        onClick={() => setSelectedAccount(acc)}
                        className={`p-3.5 rounded-xl border cursor-pointer flex items-center justify-between transition ${
                          isSelected
                            ? 'bg-slate-900 border-indigo-500/80 shadow-md shadow-indigo-950/30 ring-1 ring-indigo-500/40'
                            : 'bg-slate-950/60 border-slate-800/60 hover:bg-slate-900/60 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                          <div>
                            <div className="text-xs font-bold text-white flex items-center flex-wrap gap-2">
                              {acc.name}
                              <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                ACTIVE
                              </span>
                            </div>
                            <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                              ID: <span className="text-slate-300">{acc.id}</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-semibold text-white">
                            ${acc.monthlySpendUsd.toLocaleString()}/mo
                          </span>
                        </div>
                      </div>
                    );
                  })}
                  {(!data?.root.accounts || data.root.accounts.length === 0) && (
                    <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800 text-slate-400 text-xs">
                      No connected accounts. Connect an AWS account in Cloud Connections.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Account Detail Drawer (Right 5 Cols) */}
          <div className="lg:col-span-5">
            {selectedAccount ? (
              <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6 sticky top-20">
                <div className="border-b border-slate-800 pb-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-indigo-400" />
                      <span className="text-xs font-mono text-cyan-300 font-bold">
                        {selectedAccount.id}
                      </span>
                    </div>
                    {getEnvBadge(selectedAccount.environment)}
                  </div>
                  <h2 className="text-lg font-bold text-white">{selectedAccount.name}</h2>
                  <p className="text-xs text-slate-400 mt-1">{selectedAccount.email}</p>
                </div>

                {/* Financial Overview */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800">
                    <span className="text-slate-400 block mb-1">Monthly Spend</span>
                    <span className="text-base font-bold text-white">
                      ${selectedAccount.monthlySpendUsd.toLocaleString()}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800">
                    <span className="text-slate-400 block mb-1">Budget Limit</span>
                    <span className="text-base font-bold text-slate-200">
                      ${selectedAccount.budgetLimitUsd.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Budget Utilization Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Budget Utilization:</span>
                    <span
                      className={`font-semibold ${
                        selectedAccount.budgetUtilizationPercent > 90
                          ? 'text-rose-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      {selectedAccount.budgetUtilizationPercent}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        selectedAccount.budgetUtilizationPercent > 90
                          ? 'bg-rose-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, selectedAccount.budgetUtilizationPercent)}%` }}
                    />
                  </div>
                </div>

                {/* Effective Service Control Policies */}
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-purple-400" />
                    Effective SCPs Enforced ({selectedAccount.effectiveScpIds.length})
                  </div>
                  <div className="space-y-1.5">
                    {selectedAccount.effectiveScpIds.map((scpId) => {
                      const scp = data?.scps.find((s) => s.id === scpId);
                      return (
                        <div
                          key={scpId}
                          className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80 flex items-center justify-between text-xs"
                        >
                          <span className="font-semibold text-slate-200">{scp?.name ?? scpId}</span>
                          <span className="text-emerald-400 text-[11px] flex items-center gap-1 font-medium">
                            <CheckCircle2 className="w-3 h-3" /> Inherited
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* AssumeRole Quick CLI Command */}
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-mono text-emerald-400 flex items-center gap-1.5">
                      <Terminal className="w-3.5 h-3.5" /> AssumeRole CLI Command
                    </span>
                    <button
                      onClick={() =>
                        copyToClipboard(
                          `aws sts assume-role --role-arn arn:aws:iam::${selectedAccount.id}:role/FinPilotReadOnlyRole --role-session-name finpilot-session`,
                          `cli-${selectedAccount.id}`
                        )
                      }
                      className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-200 transition"
                    >
                      {copiedId === `cli-${selectedAccount.id}` ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copy
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="text-xs text-slate-300 font-mono overflow-x-auto whitespace-pre p-2 bg-slate-900/60 rounded-lg">
                    aws sts assume-role \<br />
                    &nbsp;&nbsp;--role-arn arn:aws:iam::{selectedAccount.id}:role/FinPilotReadOnlyRole \<br />
                    &nbsp;&nbsp;--role-session-name finpilot-session
                  </pre>
                </div>
              </div>
            ) : (
              <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800 text-center text-slate-400">
                Select an account from the tree to view member telemetry and governance rules.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CONSOLIDATED BILLING & VOLUME TIERS */}
      {activeTab === 'billing' && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 text-sm flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-white">Cross-Account Volume Discount Pooling: </span>
              AWS aggregates storage, data transfer, and compute usage across all linked member accounts under your management account, unlocking higher-tier discounts worth <span className="font-bold text-white">${(data?.pooledSavingsUsd ?? 0).toLocaleString()}/month</span>.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(data?.volumeDiscountTiers || []).map((tier, i) => (
              <div
                key={i}
                className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    {tier.service}
                  </div>
                  <h3 className="text-base font-bold text-white">{tier.metric}</h3>

                  <div className="mt-4 space-y-2 text-xs">
                    <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex justify-between">
                      <span className="text-slate-400">Standalone Rate:</span>
                      <span className="font-mono text-slate-300">{tier.standaloneUnitRate}</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex justify-between">
                      <span className="text-slate-400">Consolidated Rate:</span>
                      <span className="font-mono text-emerald-400 font-semibold">{tier.consolidatedUnitRate}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                  <span className="text-xs text-slate-400">Monthly Value:</span>
                  <span className="text-base font-bold text-emerald-400">
                    +${tier.monthlySavingsUsd.toLocaleString()}/mo
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* OU Spend Distribution Table */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-indigo-400" />
              Organizational Unit Spend Distribution
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider">
                  <tr>
                    <th className="p-3 rounded-l-lg">Organizational Unit</th>
                    <th className="p-3">OU Identifier</th>
                    <th className="p-3">Linked Accounts</th>
                    <th className="p-3">Monthly Spend</th>
                    <th className="p-3 rounded-r-lg">Share of Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {(data?.root.childOus || []).map((ou) => (
                    <tr key={ou.id} className="hover:bg-slate-800/40 transition">
                      <td className="p-3 font-semibold text-white">{ou.name}</td>
                      <td className="p-3 font-mono text-slate-400">{ou.id}</td>
                      <td className="p-3">{ou.accounts.length} accounts</td>
                      <td className="p-3 font-bold text-slate-200">
                        ${ou.monthlySpendUsd.toLocaleString()}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-slate-800 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="bg-indigo-500 h-full rounded-full"
                              style={{ width: `${ou.spendSharePercent}%` }}
                            />
                          </div>
                          <span>{ou.spendSharePercent}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SERVICE CONTROL POLICIES (SCPs) */}
      {activeTab === 'scps' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {(data?.scps || []).map((scp) => (
              <div
                key={scp.id}
                className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <span className="text-xs font-mono font-bold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                      {scp.id}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
                      {scp.targetCount} Target{scp.targetCount !== 1 ? 's' : ''} Attached
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-white">{scp.name}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{scp.description}</p>

                  {/* Attached Targets */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {scp.targets.map((tgt) => (
                      <span
                        key={tgt}
                        className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-950 text-slate-300 border border-slate-800"
                      >
                        {tgt}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Policy JSON Snippet */}
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>IAM Policy Document</span>
                    <button
                      onClick={() => copyToClipboard(scp.policyJson, `scp-${scp.id}`)}
                      className="flex items-center gap-1 text-xs text-slate-300 hover:text-white transition"
                    >
                      {copiedId === `scp-${scp.id}` ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copy JSON
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="text-[11px] font-mono p-3 rounded-xl bg-slate-950 text-slate-300 overflow-x-auto max-h-44 border border-slate-800">
                    {scp.policyJson}
                  </pre>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: TERRAFORM IAC BLUEPRINT */}
      {activeTab === 'iac' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <FileCode className="w-5 h-5 text-indigo-400" />
                Declarative Terraform AWS Organizations Blueprint
              </h3>
              <button
                onClick={() =>
                  copyToClipboard(data?.terraformSnippet || '', 'tf-snippet')
                }
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition"
              >
                {copiedId === 'tf-snippet' ? (
                  <>
                    <Check className="w-3.5 h-3.5" /> Copied Terraform
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy Terraform
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 rounded-xl bg-slate-950 font-mono text-xs text-slate-300 overflow-x-auto border border-slate-800">
              {data?.terraformSnippet}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
