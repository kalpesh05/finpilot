'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Server,
  Database,
  HardDrive,
  Globe,
  Network,
  Zap,
  Sliders,
  ShieldAlert,
  ShieldCheck,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Layers,
  Terminal,
  FileCode,
  Copy,
  Check,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Download,
  RefreshCw,
  Sparkles,
  Info,
  X
} from 'lucide-react';
import { ServiceOriginInventory, DiscoveredAwsResource, ServiceOriginSummary } from '@/lib/aws/service-inventory';

interface ServiceOriginInventoryViewProps {
  inventory: ServiceOriginInventory;
}

export default function ServiceOriginInventoryView({ inventory }: ServiceOriginInventoryViewProps) {
  const [activeTab, setActiveTab] = useState<'resources' | 'services'>('resources');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedRegion, setSelectedRegion] = useState<string>('all');
  const [expandedResourceId, setExpandedResourceId] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [activePlaybookTab, setActivePlaybookTab] = useState<Record<string, 'cli' | 'terraform' | 'console'>>({});

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(id);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const categories = [
    { id: 'all', label: 'All Categories' },
    { id: 'compute', label: 'Compute (EC2/Lambda)' },
    { id: 'storage', label: 'Storage (S3/EBS)' },
    { id: 'database', label: 'Databases (RDS/Dynamo)' },
    { id: 'networking', label: 'Networking (VPC/NAT/ALB)' },
    { id: 'security', label: 'Security (SG/IAM)' },
    { id: 'observability', label: 'Observability (CloudWatch)' },
  ];

  const statuses = [
    { id: 'all', label: 'All Health' },
    { id: 'action_needed', label: 'Action Needed' },
    { id: 'at_risk', label: 'At Risk (HA/Sec)' },
    { id: 'idle', label: 'Idle / Waste' },
    { id: 'healthy', label: 'Healthy' },
  ];

  // Filter resources
  const filteredResources = useMemo(() => {
    return inventory.resources.filter((res) => {
      // Category filter
      if (selectedCategory !== 'all' && res.category !== selectedCategory) return false;
      // Status filter
      if (selectedStatus !== 'all' && res.devopsStatus !== selectedStatus) return false;
      // Region filter
      if (selectedRegion !== 'all' && !res.region.includes(selectedRegion)) return false;
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = res.name.toLowerCase().includes(q);
        const matchId = res.id.toLowerCase().includes(q);
        const matchService = res.service.toLowerCase().includes(q);
        const matchCategory = res.category.toLowerCase().includes(q);
        const matchTags = Object.entries(res.tags).some(
          ([k, v]) => k.toLowerCase().includes(q) || v.toLowerCase().includes(q)
        );
        return matchName || matchId || matchService || matchCategory || matchTags;
      }
      return true;
    });
  }, [inventory.resources, selectedCategory, selectedStatus, selectedRegion, searchQuery]);

  // Export JSON catalog
  const handleExportJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(inventory, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `aws-service-origin-inventory-${inventory.summary.accountIdentifier}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Export unified Cost + Owner + Endpoints Lineage CSV
  const handleExportLineageCsv = () => {
    const params = new URLSearchParams({
      format: 'csv',
      category: selectedCategory,
      status: selectedStatus,
      region: selectedRegion,
      search: searchQuery,
    });
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', `/api/reports/lineage-export?${params.toString()}`);
    downloadAnchor.setAttribute('download', `finpilot-aws-lineage-${inventory.summary.accountIdentifier}.csv`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const getServiceIcon = (serviceKey: string) => {
    switch (serviceKey) {
      case 'ec2':
        return <Server className="w-4 h-4 text-blue-400" />;
      case 'ebs':
        return <HardDrive className="w-4 h-4 text-amber-400" />;
      case 'rds':
        return <Database className="w-4 h-4 text-purple-400" />;
      case 's3':
        return <Database className="w-4 h-4 text-emerald-400" />;
      case 'vpc':
        return <Network className="w-4 h-4 text-cyan-400" />;
      case 'alb':
        return <Globe className="w-4 h-4 text-indigo-400" />;
      case 'lambda':
        return <Zap className="w-4 h-4 text-orange-400" />;
      case 'cloudwatch':
        return <Sliders className="w-4 h-4 text-rose-400" />;
      case 'dynamodb':
        return <Database className="w-4 h-4 text-teal-400" />;
      case 'security-group':
      case 'iam':
        return <ShieldCheck className="w-4 h-4 text-emerald-400" />;
      default:
        return <Layers className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {inventory.summary.accountIdentifier && (
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Connected AWS Account: {inventory.summary.accountIdentifier} ({inventory.summary.isDemoMode ? 'Local / Fallback Mode' : 'Live IAM Role Connection'})
          </span>
        </div>
      )}

      {/* Top AWS Estate Overview KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">AWS Services in Use</span>
          <div className="text-2xl font-extrabold text-white flex items-baseline space-x-2">
            <span>{inventory.summary.totalServicesCount}</span>
            <span className="text-xs font-normal text-slate-400">Origins</span>
          </div>
          <div className="text-[10px] text-slate-500">Across {inventory.summary.regionsUsed.length} regions</div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Discovered Resources</span>
          <div className="text-2xl font-extrabold text-white flex items-baseline space-x-2">
            <span>{inventory.summary.totalResourcesCount}</span>
            <span className="text-xs font-normal text-slate-400">Active Items</span>
          </div>
          <div className="text-[10px] text-slate-500">Tracked in live catalog</div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Architecture Health</span>
          <div className="text-2xl font-extrabold text-emerald-400 flex items-baseline space-x-2">
            <span>{inventory.summary.healthyPercent}%</span>
            <span className="text-xs font-normal text-slate-400">Compliance</span>
          </div>
          <div className="text-[10px] text-emerald-400/80">HA, Security & FinOps</div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">DevOps Suggestions</span>
          <div className="text-2xl font-extrabold text-amber-400 flex items-baseline space-x-2">
            <span>{inventory.summary.devopsActionsCount}</span>
            <span className="text-xs font-normal text-slate-400">Action Items</span>
          </div>
          <div className="text-[10px] text-amber-400/80">Zero-downtime playbooks</div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-1 col-span-2 sm:col-span-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Recoverable Savings</span>
          <div className="text-2xl font-extrabold text-cyan-400 flex items-baseline space-x-2">
            <span>${inventory.summary.totalMonthlySavingsUsd.toFixed(0)}</span>
            <span className="text-xs font-normal text-slate-400">/mo</span>
          </div>
          <div className="text-[10px] text-cyan-400/80">${(inventory.summary.totalMonthlySavingsUsd * 12).toLocaleString(undefined, { maximumFractionDigits: 0 })}/yr recurring</div>
        </div>
      </div>

      {/* View Switcher & Action Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveTab('resources')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
              activeTab === 'resources'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            <span>All Cloud Resources ({inventory.resources.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('services')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
              activeTab === 'services'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Service Origin Groups ({inventory.services.length})</span>
          </button>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleExportLineageCsv}
            className="px-3 py-1.5 rounded-lg bg-blue-600/15 border border-blue-500/30 hover:bg-blue-600/25 text-blue-300 hover:text-white text-xs font-semibold flex items-center space-x-1.5 transition-colors"
            title="Export Cost + Creator + Last Used + Endpoints CSV"
          >
            <Download className="w-3.5 h-3.5 text-blue-400" />
            <span>Export Lineage CSV</span>
          </button>

          <button
            onClick={handleExportJson}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white text-xs font-medium flex items-center space-x-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            <span>Export Catalog</span>
          </button>

          <Link
            href="/devops"
            className="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 text-xs font-bold flex items-center space-x-1.5 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>DevOps Playbook Hub ({inventory.summary.devopsActionsCount})</span>
          </Link>
        </div>
      </div>

      {activeTab === 'resources' ? (
        <div className="space-y-4">
          {/* Filters & Search Row */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search resources by name, ID, type, or tags..."
                className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-blue-500"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>

              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-blue-500"
              >
                {statuses.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Resources Table / List */}
          <div className="border border-slate-800 rounded-2xl bg-slate-950/60 overflow-hidden divide-y divide-slate-800/80">
            {filteredResources.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs space-y-2">
                <div className="font-semibold text-slate-300 text-sm">No Cloud Resources Discovered</div>
                <p className="max-w-md mx-auto text-slate-500">
                  {inventory.summary.isDemoMode
                    ? 'No AWS resources matched your search and filter criteria.'
                    : `No active resources were discovered in connected AWS account (${inventory.summary.accountIdentifier}). Either this account is newly created, uses regions not probed, or an account sync is needed.`}
                </p>
              </div>
            ) : (
              filteredResources.map((res) => {
                const isExpanded = expandedResourceId === res.id;
                const matchingInsight = inventory.devopsInsights.find(
                  (ins) => ins.id === res.devopsInsightId || ins.resourceId === res.id || ins.id.includes(res.id)
                );
                const currentPlaybookTab = activePlaybookTab[res.id] || 'cli';

                return (
                  <div key={res.id} className="transition-colors hover:bg-slate-900/40">
                    <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      {/* Left: Icon, Name, ID, Service */}
                      <div className="flex items-start space-x-3 min-w-[280px]">
                        <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0 mt-0.5">
                          {getServiceIcon(res.serviceKey)}
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <span className="text-sm font-bold text-white hover:text-blue-400 transition-colors">
                              {res.name}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                              {res.id}
                            </span>
                            <button
                              onClick={() => handleCopy(res.id, `id-${res.id}`)}
                              className="text-slate-500 hover:text-slate-300 transition-colors"
                              title="Copy Resource ID"
                            >
                              {copiedText === `id-${res.id}` ? (
                                <Check className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                            <span className="text-slate-300 font-medium">{res.service}</span>
                            <span>&bull;</span>
                            <span className="text-[11px] font-mono text-slate-400">{res.region}</span>
                            {res.tags['Environment'] && (
                              <>
                                <span>&bull;</span>
                                <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-900 text-blue-300 border border-slate-800">
                                  env:{res.tags['Environment']}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Middle: Configuration Specs & Provenance */}
                      <div className="text-xs text-slate-300 space-y-1 max-w-sm">
                        <div className="text-[11px] font-mono text-slate-400 truncate">
                          {Object.entries(res.specs)
                            .slice(0, 3)
                            .map(([k, v]) => `${k}: ${v}`)
                            .join(' | ')}
                        </div>
                        {res.provenance && (
                          <div className="text-[10px] text-slate-400 truncate">
                            <span className="text-slate-500">By:</span>{' '}
                            <span className="text-cyan-300 font-medium">{res.provenance.createdBy}</span>
                            {res.provenance.endpoints.length > 0 && (
                              <>
                                {' · '}
                                <span className="text-slate-500">EP:</span>{' '}
                                <span className="font-mono text-slate-300">{res.provenance.endpoints[0]}</span>
                              </>
                            )}
                          </div>
                        )}
                        <div className="flex items-center space-x-2 text-[10px]">
                          {res.haStatus === 'multi_az' && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                              Multi-AZ Protected
                            </span>
                          )}
                          {res.haStatus === 'single_az' && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 font-medium">
                              Single-AZ
                            </span>
                          )}
                          {res.securityStatus === 'imdsv1' && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 font-medium">
                              IMDSv1 Vulnerable
                            </span>
                          )}
                          {res.securityStatus === 'open_ingress' && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 font-medium">
                              Open 0.0.0.0/0
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Right: Cost & DevOps Status */}
                      <div className="flex items-center justify-between lg:justify-end space-x-4 shrink-0">
                        <div className="text-right">
                          <span className="text-xs text-slate-500 block">Estimated Cost</span>
                          <span className="text-sm font-extrabold text-white tabular-nums">
                            ${res.monthlyCostUsd.toFixed(2)}
                            <span className="text-[10px] text-slate-500 font-normal"> /mo</span>
                          </span>
                        </div>

                        <div>
                          {res.devopsStatus === 'healthy' && (
                            <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Healthy</span>
                            </span>
                          )}
                          {res.devopsStatus === 'action_needed' && (
                            <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                              <Sparkles className="w-3 h-3" />
                              <span>Optimize</span>
                            </span>
                          )}
                          {res.devopsStatus === 'at_risk' && (
                            <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                              <ShieldAlert className="w-3 h-3" />
                              <span>At Risk</span>
                            </span>
                          )}
                          {res.devopsStatus === 'idle' && (
                            <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/20">
                              <Clock className="w-3 h-3" />
                              <span>Idle Waste</span>
                            </span>
                          )}
                        </div>

                        {matchingInsight && (
                          <button
                            onClick={() => setExpandedResourceId(isExpanded ? null : res.id)}
                            className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-colors"
                            title="Inspect DevOps Recommendation"
                          >
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Expandable DevOps Drawer */}
                    {isExpanded && matchingInsight && (
                      <div className="bg-slate-950/90 border-t border-slate-800/80 p-5 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div className="space-y-1.5">
                            <div className="flex items-center space-x-2">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-500/15 text-blue-400 border border-blue-500/30">
                                Real DevOps Engineer Finding
                              </span>
                              <span className="text-xs font-semibold text-slate-400">
                                Pillar: {matchingInsight.pillar.replace('_', ' ').toUpperCase()}
                              </span>
                            </div>
                            <h4 className="text-sm font-bold text-white">{matchingInsight.title}</h4>
                            <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
                              {matchingInsight.findingReason}
                            </p>
                          </div>

                          {matchingInsight.estimatedMonthlySavingsUsd > 0 && (
                            <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-xl p-3 text-right shrink-0">
                              <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider block">
                                Potential Savings
                              </span>
                              <span className="text-lg font-extrabold text-emerald-400 tabular-nums">
                                +${matchingInsight.estimatedMonthlySavingsUsd.toFixed(2)}/mo
                              </span>
                              <span className="text-[10px] text-slate-400 block">
                                ${(matchingInsight.estimatedMonthlySavingsUsd * 12).toLocaleString(undefined, { maximumFractionDigits: 0 })}/yr
                              </span>
                            </div>
                          )}
                        </div>

                        {/* DevOps Rationale */}
                        <div className="bg-blue-950/20 border border-blue-900/30 rounded-xl p-3.5 flex items-start space-x-3 text-xs text-blue-300">
                          <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <strong className="text-white">Why Staff DevOps Engineers recommend this:</strong>
                            <p className="text-slate-300 leading-relaxed">{matchingInsight.devopsRationale}</p>
                            <div className="pt-1 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                              <span><strong>Blast Radius:</strong> {matchingInsight.blastRadius}</span>
                              <span>&bull;</span>
                              <span><strong>Performance Impact:</strong> {matchingInsight.performanceImpact}</span>
                            </div>
                          </div>
                        </div>

                        {/* Playbook Tabs: CLI / Terraform / Console */}
                        <div className="space-y-2 pt-2">
                          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => setActivePlaybookTab({ ...activePlaybookTab, [res.id]: 'cli' })}
                                className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center space-x-1.5 transition-colors ${
                                  currentPlaybookTab === 'cli'
                                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                                    : 'text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                <Terminal className="w-3.5 h-3.5" />
                                <span>AWS CLI</span>
                              </button>

                              <button
                                onClick={() => setActivePlaybookTab({ ...activePlaybookTab, [res.id]: 'terraform' })}
                                className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center space-x-1.5 transition-colors ${
                                  currentPlaybookTab === 'terraform'
                                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                                    : 'text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                <FileCode className="w-3.5 h-3.5" />
                                <span>Terraform</span>
                              </button>

                              <button
                                onClick={() => setActivePlaybookTab({ ...activePlaybookTab, [res.id]: 'console' })}
                                className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center space-x-1.5 transition-colors ${
                                  currentPlaybookTab === 'console'
                                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                                    : 'text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                <Globe className="w-3.5 h-3.5" />
                                <span>AWS Console</span>
                              </button>
                            </div>

                            <button
                              onClick={() => {
                                const content =
                                  currentPlaybookTab === 'cli'
                                    ? matchingInsight.cliPlaybook
                                    : currentPlaybookTab === 'terraform'
                                    ? matchingInsight.terraformPlaybook
                                    : matchingInsight.consolePlaybook;
                                handleCopy(content, `code-${res.id}`);
                              }}
                              className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-[11px] text-slate-300 hover:text-white flex items-center space-x-1 transition-colors"
                            >
                              {copiedText === `code-${res.id}` ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-400" />
                                  <span>Copied!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy Playbook</span>
                                </>
                              )}
                            </button>
                          </div>

                          <div className="bg-slate-900/90 rounded-xl p-3 border border-slate-800 font-mono text-xs overflow-x-auto text-slate-300">
                            {currentPlaybookTab === 'cli' && <pre>{matchingInsight.cliPlaybook}</pre>}
                            {currentPlaybookTab === 'terraform' && <pre>{matchingInsight.terraformPlaybook}</pre>}
                            {currentPlaybookTab === 'console' && (
                              <div className="font-sans text-xs text-slate-300 whitespace-pre-line leading-relaxed">
                                {matchingInsight.consolePlaybook}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        /* Service Origin Groups View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {inventory.services.map((svc) => (
            <div
              key={svc.service}
              className="bg-slate-900/90 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-sm space-y-4 flex flex-col justify-between transition-all"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center">
                    {getServiceIcon(svc.serviceKey)}
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800">
                    {svc.category}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-white truncate">{svc.service}</h3>
                  <p className="text-xs text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                    {svc.description}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80 text-xs">
                  <div>
                    <span className="text-[11px] text-slate-500 block">Resources</span>
                    <span className="text-sm font-extrabold text-white">{svc.resourceCount} Active</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">Monthly Spend</span>
                    <span className="text-sm font-extrabold text-white tabular-nums">
                      ${svc.monthlySpendUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                <div className="flex items-center space-x-1.5">
                  <span className="text-[11px] text-slate-400 font-medium">Health:</span>
                  <span
                    className={`text-xs font-bold ${
                      svc.healthScore >= 90
                        ? 'text-emerald-400'
                        : svc.healthScore >= 70
                        ? 'text-amber-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {svc.healthScore}%
                  </span>
                  {svc.actionItemsCount > 0 && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 font-semibold">
                      {svc.actionItemsCount} action{svc.actionItemsCount > 1 ? 's' : ''}
                    </span>
                  )}
                </div>

                <Link
                  href={`/services/${svc.serviceKey !== 'other' ? svc.serviceKey : 'ec2'}`}
                  className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center space-x-1"
                >
                  <span>Line Items ↗</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
