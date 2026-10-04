'use client';

import React, { useState, useEffect } from 'react';
import {
  Tag,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  DollarSign,
  Terminal,
  Code,
  Copy,
  Check,
  RefreshCw,
  Search,
  Filter,
  Sparkles,
  Server,
  Database,
  HardDrive,
  Cloud,
  Layers,
  ArrowRight,
  ExternalLink,
  BookOpen,
  GitPullRequest,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ResourceTagAudit,
  TagEnforcementSummary,
  TerraformTagPatch,
  TagComplianceStatus,
} from '@/lib/tag-enforcer/types';
import SubNavTabs from '@/components/SubNavTabs';
import { Tags } from 'lucide-react';

const TAG_SUB_TABS = [
  { label: 'Tag Allocation & Chargeback', href: '/tags', icon: Tags },
  { label: 'PR Tag Enforcer Bot', href: '/tag-enforcer', icon: Tag, badge: 'PR Bot', badgeColor: 'indigo' as const },
];

export default function TagEnforcerPage() {
  const [data, setData] = useState<{
    summary: TagEnforcementSummary;
    patches: TerraformTagPatch;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'inventory' | 'schema' | 'patches'>('inventory');
  const [selectedResource, setSelectedResource] = useState<ResourceTagAudit | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    loadTagAudit();
  }, [statusFilter, typeFilter]);

  async function loadTagAudit() {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/tag-enforcer?status=${statusFilter}&resourceType=${typeFilter}`
      );
      const json = await res.json();
      if (json.success) {
        setData(json);
      }
    } catch (err) {
      console.error('Failed to load tag enforcer audit:', err);
    } finally {
      setLoading(false);
    }
  }

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const getStatusBadge = (status: TagComplianceStatus) => {
    switch (status) {
      case 'compliant':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3" /> Fully Compliant
          </span>
        );
      case 'missing_all':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <XCircle className="w-3 h-3" /> Ghost (0 Tags)
          </span>
        );
      case 'missing_partial':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <AlertTriangle className="w-3 h-3" /> Partial Tags
          </span>
        );
      case 'invalid_value':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-500/10 text-purple-400 border border-purple-500/20">
            <SlidersHorizontal className="w-3 h-3" /> Invalid Value
          </span>
        );
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'ec2':
        return <Server className="w-4 h-4 text-blue-400" />;
      case 'rds':
        return <Database className="w-4 h-4 text-indigo-400" />;
      case 'ebs':
        return <HardDrive className="w-4 h-4 text-amber-400" />;
      case 's3':
        return <Layers className="w-4 h-4 text-emerald-400" />;
      case 'lambda':
        return <Sparkles className="w-4 h-4 text-orange-400" />;
      case 'nat_gateway':
        return <Cloud className="w-4 h-4 text-cyan-400" />;
      default:
        return <Tag className="w-4 h-4 text-slate-400" />;
    }
  };

  const filteredResources =
    data?.summary.resources.filter((res) => {
      if (!searchQuery) return true;
      const query = searchQuery.toLowerCase();
      return (
        res.resourceName.toLowerCase().includes(query) ||
        res.resourceId.toLowerCase().includes(query) ||
        Object.keys(res.currentTags).some((k) => k.toLowerCase().includes(query)) ||
        Object.values(res.currentTags).some((v) => v.toLowerCase().includes(query))
      );
    }) || [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <Tag className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
                Cost Allocation Tags Hygiene & Auto-Enforcement Bot
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Strict Read-Only AWS Guarantee
                </span>
              </h1>
              <p className="text-slate-400 text-sm mt-0.5">
                Continuously audits cloud resources for mandatory FinOps tags, computes unallocated dark spend, and delivers automated Terraform & CLI remediation PRs.
              </p>
              {data?.summary.awsAccountId && (
                <div className="flex items-center gap-2 mt-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    AWS Account: {data.summary.awsAccountName || 'Active Account'} ({data.summary.awsAccountId})
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('patches')}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition shadow-lg shadow-indigo-600/20"
          >
            <GitPullRequest className="w-4 h-4" />
            Terraform PR Patch
          </button>
          <button
            onClick={loadTagAudit}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700/60 hover:bg-slate-800 text-slate-200 text-sm font-medium transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Tags Sub-Navigation Hub */}
      <SubNavTabs tabs={TAG_SUB_TABS} />

      {/* KPI Cockpit */}
      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Governance Score */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 relative overflow-hidden backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <span>Tag Governance Score</span>
              <Tag className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span
                className={`text-3xl font-extrabold ${
                  data.summary.overallComplianceScorePercent >= 80
                    ? 'text-emerald-400'
                    : data.summary.overallComplianceScorePercent >= 50
                    ? 'text-amber-400'
                    : 'text-rose-400'
                }`}
              >
                {data.summary.overallComplianceScorePercent}%
              </span>
              <span className="text-xs text-slate-400">mandatory coverage</span>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-1.5 mt-3 overflow-hidden">
              <div
                className={`h-1.5 rounded-full ${
                  data.summary.overallComplianceScorePercent >= 80
                    ? 'bg-emerald-500'
                    : data.summary.overallComplianceScorePercent >= 50
                    ? 'bg-amber-500'
                    : 'bg-rose-500'
                }`}
                style={{ width: `${data.summary.overallComplianceScorePercent}%` }}
              />
            </div>
          </div>

          {/* Unallocated Dark Spend */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 relative overflow-hidden backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <span>Unallocated Dark Spend</span>
              <DollarSign className="w-4 h-4 text-rose-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-rose-400">
                ${data.summary.unallocatedSpendUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
              <span className="text-xs text-slate-400">/mo</span>
            </div>
            <div className="text-xs text-slate-400 mt-2">
              {Math.round(
                (data.summary.unallocatedSpendUsd / (data.summary.totalMonthlySpendUsd || 1)) * 100
              )}
              % of total ${data.summary.totalMonthlySpendUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}/mo untracked
            </div>
          </div>

          {/* Ghost Resources */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 relative overflow-hidden backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <span>Ghost Resources</span>
              <XCircle className="w-4 h-4 text-rose-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-rose-400">
                {data.summary.ghostResourcesCount}
              </span>
              <span className="text-xs text-slate-400">zero tags attached</span>
            </div>
            <div className="text-xs text-slate-400 mt-2">
              High risk for unmonitored runaway cloud billing
            </div>
          </div>

          {/* Compliant Inventory */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 relative overflow-hidden backdrop-blur-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <span>Resource Compliance</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white">
                {data.summary.compliantCount} / {data.summary.totalResources}
              </span>
              <span className="text-xs text-emerald-400 font-medium">compliant</span>
            </div>
            <div className="text-xs text-slate-400 mt-2">
              {data.summary.nonCompliantCount} resources need remediation
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('inventory')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
            activeTab === 'inventory'
              ? 'bg-slate-800 text-white border border-slate-700'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Server className="w-4 h-4" />
          Resource Tag Audits ({filteredResources.length})
        </button>
        <button
          onClick={() => setActiveTab('schema')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
            activeTab === 'schema'
              ? 'bg-slate-800 text-white border border-slate-700'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Enterprise Tag Schema & Aliases
        </button>
        <button
          onClick={() => setActiveTab('patches')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
            activeTab === 'patches'
              ? 'bg-slate-800 text-white border border-slate-700'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <GitPullRequest className="w-4 h-4" />
          Terraform & CLI Playbooks
        </button>
      </div>

      {/* Tab 1: Resource Tag Inventory */}
      {activeTab === 'inventory' && (
        <div className="space-y-4">
          {/* Filters & Search */}
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-slate-900/40 p-4 rounded-xl border border-slate-800">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Search by resource name, ID, or tag..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Filter className="w-3.5 h-3.5" />
                <span>Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">All Statuses</option>
                  <option value="non_compliant">All Non-Compliant</option>
                  <option value="missing_all">Ghost (Missing All)</option>
                  <option value="missing_partial">Missing Partial</option>
                  <option value="invalid_value">Invalid Value</option>
                  <option value="compliant">Compliant</option>
                </select>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>Type:</span>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">All Types</option>
                  <option value="ec2">EC2 Instance</option>
                  <option value="rds">RDS Database</option>
                  <option value="ebs">EBS Volume</option>
                  <option value="s3">S3 Bucket</option>
                  <option value="lambda">Lambda Function</option>
                  <option value="nat_gateway">NAT Gateway</option>
                </select>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden backdrop-blur-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-300">
                <thead className="bg-slate-950 text-slate-400 uppercase text-xs font-semibold tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3.5">Resource</th>
                    <th className="px-4 py-3.5">Type & Region</th>
                    <th className="px-4 py-3.5">Monthly Spend</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Current Tags</th>
                    <th className="px-4 py-3.5">Missing / Invalid</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredResources.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-500 text-sm">
                        No resources match the selected criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredResources.map((res) => (
                      <tr
                        key={res.resourceId}
                        className="hover:bg-slate-800/40 transition group"
                      >
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-white">{res.resourceName}</div>
                          <div className="text-xs text-slate-500 font-mono">{res.resourceId}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-1.5 text-xs text-slate-300">
                            {getTypeIcon(res.resourceType)}
                            <span className="uppercase font-mono">{res.resourceType}</span>
                          </div>
                          <div className="text-xs text-slate-500">{res.region}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-slate-200">
                            ${res.monthlyCostUsd.toFixed(2)}
                          </div>
                          <div className="text-xs text-slate-500">/month</div>
                        </td>
                        <td className="px-4 py-3.5">{getStatusBadge(res.complianceStatus)}</td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {Object.entries(res.currentTags).length === 0 ? (
                              <span className="text-xs text-slate-500 italic">None</span>
                            ) : (
                              Object.entries(res.currentTags).map(([k, v]) => (
                                <span
                                  key={k}
                                  className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-mono bg-slate-800 text-slate-300 border border-slate-700/60"
                                >
                                  {k}: <span className="text-indigo-300 ml-1">{v}</span>
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="space-y-1">
                            {res.missingTags.length > 0 && (
                              <div className="text-xs text-rose-400 flex flex-wrap gap-1">
                                <span className="text-slate-500">Missing:</span>
                                {res.missingTags.map((m) => (
                                  <span
                                    key={m}
                                    className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-rose-500/10 border border-rose-500/20 text-rose-400"
                                  >
                                    {m}
                                  </span>
                                ))}
                              </div>
                            )}
                            {res.invalidTags.length > 0 && (
                              <div className="text-xs text-amber-400 flex flex-wrap gap-1">
                                <span className="text-slate-500">Invalid:</span>
                                {res.invalidTags.map((inv) => (
                                  <span
                                    key={inv.key}
                                    className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-amber-500/10 border border-amber-500/20 text-amber-400"
                                    title={`Expected: ${inv.expected}`}
                                  >
                                    {inv.key}={inv.value}
                                  </span>
                                ))}
                              </div>
                            )}
                            {res.missingTags.length === 0 && res.invalidTags.length === 0 && (
                              <span className="text-xs text-emerald-400">100% Valid</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => setSelectedResource(res)}
                              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-medium text-indigo-300 border border-slate-700 transition"
                            >
                              Remediate
                            </button>
                            <button
                              onClick={() => copyToClipboard(res.cliCommand, res.resourceId)}
                              title="Copy CLI Tag Command"
                              className="p-1.5 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-slate-200 border border-slate-700 transition"
                            >
                              {copiedId === res.resourceId ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <Terminal className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Enterprise Tag Schema & Aliases */}
      {activeTab === 'schema' && data && (
        <div className="space-y-6">
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-sm">
            <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-400" />
              Standard Enterprise FinOps Tagging Rules
            </h3>
            <p className="text-sm text-slate-400 mb-6">
              AWS Analyzer enforces 4 foundational cost allocation tags to guarantee 100% cost visibility and GAAP-compliant cloud financial accounting.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.summary.rules.map((rule) => (
                <div
                  key={rule.key}
                  className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-mono font-bold text-sm">
                      {rule.key}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 font-medium">
                      Mandatory
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{rule.description}</p>
                  <div className="text-xs text-slate-400">
                    <strong className="text-slate-200">Financial Impact:</strong> {rule.financialImpact}
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 mb-1 font-semibold uppercase tracking-wider">
                      Allowed Values:
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {rule.allowedValues.map((val) => (
                        <span
                          key={val}
                          className="px-2 py-0.5 rounded text-xs font-mono bg-slate-900 border border-slate-800 text-slate-300"
                        >
                          {val}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Normalizer Table */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-sm">
            <h4 className="text-sm font-bold text-slate-200 uppercase tracking-wider mb-3">
              Automated Tag Alias & Casing Normalizer
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg">
                <div className="font-semibold text-slate-300 mb-1">Key Normalization</div>
                <div className="space-y-1 font-mono text-slate-400">
                  <div>env, environment, stage &rarr; <span className="text-emerald-400">Environment</span></div>
                  <div>team, lead, author &rarr; <span className="text-emerald-400">Owner</span></div>
                  <div>service, app, application &rarr; <span className="text-emerald-400">Project</span></div>
                  <div>cc, costcenter, cost_center &rarr; <span className="text-emerald-400">CostCenter</span></div>
                </div>
              </div>
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg">
                <div className="font-semibold text-slate-300 mb-1">Environment Values</div>
                <div className="space-y-1 font-mono text-slate-400">
                  <div>prod, prd, live &rarr; <span className="text-emerald-400">production</span></div>
                  <div>stg, stage &rarr; <span className="text-emerald-400">staging</span></div>
                  <div>dev &rarr; <span className="text-emerald-400">development</span></div>
                  <div>test, qa &rarr; <span className="text-emerald-400">sandbox</span></div>
                </div>
              </div>
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg">
                <div className="font-semibold text-slate-300 mb-1">Cost Center Values</div>
                <div className="space-y-1 font-mono text-slate-400">
                  <div>1042, cc-1042 &rarr; <span className="text-emerald-400">CC-1042</span></div>
                  <div>2088, cc-2088 &rarr; <span className="text-emerald-400">CC-2088</span></div>
                  <div>3015, cc-3015 &rarr; <span className="text-emerald-400">CC-3015</span></div>
                  <div>4099, cc-4099 &rarr; <span className="text-emerald-400">CC-4099</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Terraform & CLI Playbooks */}
      {activeTab === 'patches' && data && (
        <div className="space-y-6">
          {/* Terraform default_tags */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Code className="w-5 h-5 text-indigo-400" />
                  Root Module Terraform <code className="text-indigo-300 font-mono">default_tags</code> Provider Block
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Best Practice: Enforcing baseline tags at the AWS Provider level guarantees that all newly provisioned resources automatically inherit enterprise tags.
                </p>
              </div>
              <button
                onClick={() =>
                  copyToClipboard(data.patches.rootModuleDefaultTagsHcl, 'tf-default-tags')
                }
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition"
              >
                {copiedId === 'tf-default-tags' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy HCL
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-indigo-300 overflow-x-auto">
              {data.patches.rootModuleDefaultTagsHcl}
            </pre>
          </div>

          {/* Git Diff Patch */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <GitPullRequest className="w-5 h-5 text-indigo-400" />
                  Terraform Infrastructure Git Diff PR Patch
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Ready-to-apply diff patch for committing directly into your Terraform repository.
                </p>
              </div>
              <button
                onClick={() => copyToClipboard(data.patches.gitDiffPatch, 'tf-git-diff')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition"
              >
                {copiedId === 'tf-git-diff' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy Diff
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-emerald-300 overflow-x-auto">
              {data.patches.gitDiffPatch}
            </pre>
          </div>

          {/* AWS CLI Batch Script */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-indigo-400" />
                  AWS CLI Batch Tagging Remediation Script
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Non-destructively tags all {data.summary.nonCompliantCount} non-compliant resources across EC2, RDS, EBS, S3, and Lambda in batch.
                </p>
              </div>
              <button
                onClick={() => copyToClipboard(data.patches.bashCliScript, 'bash-cli-script')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition"
              >
                {copiedId === 'bash-cli-script' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy Script
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-slate-300 overflow-x-auto max-h-96">
              {data.patches.bashCliScript}
            </pre>
          </div>
        </div>
      )}

      {/* Resource Detail & Quick-Fix Modal */}
      {selectedResource && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  {getTypeIcon(selectedResource.resourceType)}
                  {selectedResource.resourceName}
                </h3>
                <span className="text-xs font-mono text-slate-400">
                  {selectedResource.resourceId} &bull; {selectedResource.region}
                </span>
              </div>
              <button
                onClick={() => setSelectedResource(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                &times;
              </button>
            </div>

            {/* Current vs Suggested Tags */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Current Tags
                </div>
                {Object.entries(selectedResource.currentTags).length === 0 ? (
                  <div className="text-xs text-slate-500 italic">No tags attached (Ghost)</div>
                ) : (
                  <div className="space-y-1 font-mono text-xs">
                    {Object.entries(selectedResource.currentTags).map(([k, v]) => (
                      <div key={k} className="text-slate-300">
                        {k}: <span className="text-slate-400">{v}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-4 bg-slate-950 border border-indigo-900/40 rounded-xl">
                <div className="text-xs font-semibold uppercase tracking-wider text-indigo-400 mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Suggested Remediated Tags
                </div>
                <div className="space-y-1 font-mono text-xs">
                  {Object.entries(selectedResource.suggestedTags).map(([k, v]) => (
                    <div key={k} className="text-indigo-200">
                      {k}: <span className="text-emerald-400 font-semibold">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Corrections Made */}
            {selectedResource.corrections.length > 0 && (
              <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-xs space-y-1">
                <div className="font-semibold text-indigo-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Automated Schema Corrections:
                </div>
                {selectedResource.corrections.map((c, i) => (
                  <div key={i} className="text-indigo-200">
                    &bull; {c.reason}
                  </div>
                ))}
              </div>
            )}

            {/* Terraform Snippet */}
            <div>
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                <span className="font-semibold uppercase tracking-wider">Terraform HCL Snippet</span>
                <button
                  onClick={() =>
                    copyToClipboard(selectedResource.terraformSnippet, `tf-${selectedResource.resourceId}`)
                  }
                  className="text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                >
                  {copiedId === `tf-${selectedResource.resourceId}` ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="p-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-indigo-300 overflow-x-auto">
                {selectedResource.terraformSnippet}
              </pre>
            </div>

            {/* CLI Command */}
            <div>
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                <span className="font-semibold uppercase tracking-wider">AWS CLI Remediation Command</span>
                <button
                  onClick={() =>
                    copyToClipboard(selectedResource.cliCommand, `cli-${selectedResource.resourceId}`)
                  }
                  className="text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                >
                  {copiedId === `cli-${selectedResource.resourceId}` ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="p-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-300 overflow-x-auto">
                {selectedResource.cliCommand}
              </pre>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedResource(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium rounded-lg transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
