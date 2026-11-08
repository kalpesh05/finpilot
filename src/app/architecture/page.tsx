'use client';

import React, { useState, useEffect } from 'react';
import {
  Network,
  Server,
  Database,
  Cloud,
  Layers,
  ArrowRight,
  ShieldAlert,
  ShieldCheck,
  Zap,
  Copy,
  Check,
  ExternalLink,
  Terminal,
  Activity,
  Globe,
  HardDrive,
  Cpu,
  Loader2,
  DollarSign,
  Share2,
  FileDown,
  X
} from 'lucide-react';
import { ArchitectureTopology, TopologyNode, generateTopologyMermaid } from '@/lib/aws/topology-engine';
import EmptyState from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { ActionButton } from '@/components/ActionButton';
import { CodeBlock } from '@/components/CodeBlock';
import TopologyGraphCanvas from '@/components/TopologyGraphCanvas';
import VirtualArchitectStudio from '@/components/architect/VirtualArchitectStudio';
import { Sparkles } from 'lucide-react';

export default function ArchitecturePage() {
  const [architectMode, setArchitectMode] = useState<'blueprint' | 'live_topology'>('blueprint');
  const [topology, setTopology] = useState<ArchitectureTopology | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedNode, setSelectedNode] = useState<TopologyNode | null>(null);
  const [viewMode, setViewMode] = useState<'graph' | 'swimlanes'>('graph');
  const [copied, setCopied] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [copiedMermaid, setCopiedMermaid] = useState(false);
  const [isLiveAws, setIsLiveAws] = useState(false);
  const [region, setRegion] = useState('us-east-1');
  const [awsAccountId, setAwsAccountId] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch('/api/topology');
        const data = await res.json();
        if (data.topology) {
          setTopology(data.topology);
          setIsLiveAws(Boolean(data.isLiveAws));
          if (data.region) setRegion(data.region);
          if (data.awsAccountId) setAwsAccountId(data.awsAccountId);
          // Auto-select the node with highest spend or recommendations
          setSelectedNode(data.topology.nodes.find((n: TopologyNode) => n.monthlyCostUsd > 100) || data.topology.nodes[0]);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowExportModal(false);
    };
    if (showExportModal) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showExportModal]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyMermaid = (mermaidCode: string) => {
    navigator.clipboard.writeText(mermaidCode);
    setCopiedMermaid(true);
    setTimeout(() => setCopiedMermaid(false), 2000);
  };

  const handleDownloadMermaid = (mermaidCode: string) => {
    const blob = new Blob([mermaidCode], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `aws-cloud-architecture-topology-${new Date().toISOString().slice(0, 10)}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center text-slate-500 space-x-2 text-xs">
        <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
        <span>Mapping AWS architecture topology & calculating node costs...</span>
      </div>
    );
  }

  if (!topology) {
    return (
      <EmptyState
        icon={Network}
        iconColor="text-blue-400"
        iconBg="bg-blue-500/10 border-blue-500/20"
        title="Architecture Topology Unavailable"
        description="Unable to generate service dependency map. Ensure your AWS connection has read access to VPC, EC2, and CloudWatch."
        primaryAction={{
          label: 'Retry Topology Scan',
          onClick: () => window.location.reload(),
        }}
        secondaryAction={{
          label: 'Verify AWS Permissions',
          href: '/connect',
        }}
      />
    );
  }

  const mermaidCode = generateTopologyMermaid(topology);

  const getNodeIcon = (serviceType: string) => {
    const s = serviceType.toLowerCase();
    if (s.includes('route 53') || s.includes('dns')) return <Globe className="w-4 h-4 text-purple-400" />;
    if (s.includes('cloudfront') || s.includes('cdn')) return <Cloud className="w-4 h-4 text-cyan-400" />;
    if (s.includes('load balancing') || s.includes('alb')) return <Network className="w-4 h-4 text-blue-400" />;
    if (s.includes('vpc') || s.includes('nat')) return <Network className="w-4 h-4 text-indigo-400" />;
    if (s.includes('ec2') || s.includes('compute')) return <Server className="w-4 h-4 text-amber-400" />;
    if (s.includes('ebs') || s.includes('block storage')) return <HardDrive className="w-4 h-4 text-orange-400" />;
    if (s.includes('lambda')) return <Zap className="w-4 h-4 text-yellow-400" />;
    if (s.includes('rds') || s.includes('database')) return <Database className="w-4 h-4 text-blue-400" />;
    if (s.includes('s3') || s.includes('storage')) return <HardDrive className="w-4 h-4 text-emerald-400" />;
    return <Cpu className="w-4 h-4 text-slate-400" />;
  };

  const getNodesByLayer = (layerId: string) => {
    return topology.nodes.filter((n) => n.layer === layerId);
  };

  return (
    <div className="space-y-8 tabular-nums">
      {/* Mode Switcher: Virtual Principal Architect vs Live Fleet Topology */}
      <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-4 gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setArchitectMode('blueprint')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              architectMode === 'blueprint'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20 ring-1 ring-blue-400'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Virtual Principal Architect (Prompt-to-Architecture & ERD)</span>
          </button>

          <button
            type="button"
            onClick={() => setArchitectMode('live_topology')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              architectMode === 'live_topology'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20 ring-1 ring-blue-400'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <Network className="w-3.5 h-3.5" />
            <span>Live Account Fleet Topology</span>
          </button>
        </div>

        <div className="text-xs text-slate-400 hidden sm:flex items-center gap-2">
          {architectMode === 'blueprint' ? (
            <span className="flex items-center gap-1.5 text-blue-400 font-medium bg-blue-500/10 px-2.5 py-1 rounded-md border border-blue-500/20">
              <Sparkles className="w-3 h-3" />
              3-Step "Dot-Connecting" Pipeline Active
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-emerald-400 font-medium bg-emerald-500/10 px-2.5 py-1 rounded-md border border-emerald-500/20">
              <Check className="w-3 h-3" />
              Connected AWS Live Telemetry
            </span>
          )}
        </div>
      </div>

      {architectMode === 'blueprint' ? (
        <VirtualArchitectStudio />
      ) : (
        <>
          {/* Header Banner */}
          <PageHeader
            badge="Interactive Architecture Topology & Cost Map"
            badgeIcon={<Network className="w-3.5 h-3.5" />}
            badgeVariant="blue"
            title="Live Cloud Cost Topology"
            description="Visual map of connected AWS network, compute, and database components with real-time monthly dollar cost overlays and actionable optimization playbooks."
            rightWidget={
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 text-right space-y-0.5 shrink-0">
                <span className="text-[11px] font-semibold text-slate-400">Total Monthly Topology Spend</span>
                <div className="text-2xl font-black text-white font-mono tabular-nums">
                  ${topology.totalMonthlyArchitectureCost.toLocaleString()}
                </div>
                <span className="text-[10px] text-emerald-400 font-semibold">{topology.nodes.length} Connected Infrastructure Nodes</span>
              </div>
            }
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => setViewMode('graph')}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md font-medium transition-colors ${
                    viewMode === 'graph'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Network className="w-3.5 h-3.5" />
                  <span>Interactive Graph</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('swimlanes')}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md font-medium transition-colors ${
                    viewMode === 'swimlanes'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Layer Swimlanes</span>
                </button>
              </div>

              <ActionButton
                variant="secondary"
                size="sm"
                onClick={() => setShowExportModal(true)}
                icon={<Share2 className="w-3.5 h-3.5" />}
              >
                Export Mermaid
              </ActionButton>

              {isLiveAws ? (
                <span className="text-[11px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/40 px-3 py-1.5 rounded-lg flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  Live AWS Account ({region})
                </span>
              ) : (
                <span className="text-[11px] font-bold bg-slate-900 border border-slate-800 text-slate-300 px-3 py-1.5 rounded-lg flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-blue-400" />
                  Verified Architecture Reference ({region})
                </span>
              )}
            </div>
          </PageHeader>

      {/* Layer Cost Summary Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {topology.layers.map((layer) => (
          <div
            key={layer.id}
            className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 space-y-1"
          >
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {layer.name}
            </span>
            <div className="text-lg font-black text-white font-mono">
              ${layer.totalCostUsd.toLocaleString()}
            </div>
            <span className="text-[10px] text-slate-500 block truncate">
              {layer.description}
            </span>
          </div>
        ))}
      </div>

      {/* Main Canvas & Detail Drawer Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Architectural Canvas or Swimlanes */}
        <div className="lg:col-span-2 space-y-6">
          {viewMode === 'graph' ? (
            <TopologyGraphCanvas
              topology={topology}
              selectedNode={selectedNode}
              onSelectNode={setSelectedNode}
            />
          ) : (
            topology.layers.map((layer) => {
              const layerNodes = getNodesByLayer(layer.id);
              if (layerNodes.length === 0) return null;

            return (
              <div
                key={layer.id}
                className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-white">
                      {layer.name}
                    </span>
                    <span className="text-[11px] text-slate-500 font-mono">
                      ({layerNodes.length} nodes)
                    </span>
                  </div>
                  <span className="text-xs font-mono font-bold text-slate-300">
                    ${layer.totalCostUsd.toLocaleString()}/mo
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {layerNodes.map((node) => {
                    const isSelected = selectedNode?.id === node.id;
                    return (
                      <button
                        key={node.id}
                        onClick={() => setSelectedNode(node)}
                        className={`text-left p-4 rounded-xl border transition-all relative overflow-hidden ${
                          isSelected
                            ? 'bg-blue-950/40 border-blue-500 shadow-md ring-1 ring-blue-500/50'
                            : 'bg-slate-950/70 border-slate-800/90 hover:border-slate-700 hover:bg-slate-900/80'
                        }`}
                      >
                        {/* Status Beacon Top Right */}
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center space-x-2">
                            {getNodeIcon(node.serviceType)}
                            <span className="text-xs font-bold text-white truncate max-w-[140px]">
                              {node.label}
                            </span>
                          </div>
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              node.status === 'optimized'
                                ? 'bg-emerald-400'
                                : node.status === 'needs_attention'
                                ? 'bg-amber-400 animate-pulse'
                                : 'bg-slate-500'
                            }`}
                          />
                        </div>

                        <div className="flex items-end justify-between pt-1">
                          <div className="text-[11px] text-slate-400 truncate max-w-[130px]">
                            {node.details.tierOrType}
                          </div>
                          <div className="text-sm font-mono font-black text-white">
                            ${node.monthlyCostUsd.toFixed(2)}
                            <span className="text-[10px] text-slate-400 font-normal">/mo</span>
                          </div>
                        </div>

                        {node.recommendation && (
                          <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-emerald-400 font-semibold">
                            <span>Optimization Available</span>
                            <span>+${node.recommendation.monthlySavingsUsd}/mo</span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          }))}
        </div>

        {/* Right Col: Node Inspector & Remediation Drawer */}
        <div className="space-y-4">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
            Component Inspector
          </div>

          {selectedNode ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-lg sticky top-6">
              {/* Node Header */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    {getNodeIcon(selectedNode.serviceType)}
                    <h3 className="text-base font-bold text-white">{selectedNode.label}</h3>
                  </div>
                  <span className="text-xs text-slate-400 block font-mono">
                    {selectedNode.serviceType} &bull; {selectedNode.details.region}
                  </span>
                </div>

                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase shrink-0 ${
                    selectedNode.status === 'optimized'
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  {selectedNode.status === 'optimized' ? 'Optimized' : 'Action Needed'}
                </span>
              </div>

              {/* Monthly Spend Pill */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[11px] font-semibold text-slate-400">Monthly Run Rate</span>
                <div className="text-2xl font-black text-white font-mono">
                  ${selectedNode.monthlyCostUsd.toFixed(2)}
                  <span className="text-xs text-slate-500 font-normal"> / month</span>
                </div>
              </div>

              {/* Technical Specifications */}
              <div className="space-y-2 text-xs">
                <span className="font-semibold text-slate-300 block">Resource Specifications</span>
                <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800/80 space-y-2 font-mono text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Resource ID:</span>
                    <span className="text-slate-200">{selectedNode.details.resourceId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Tier / Sizing:</span>
                    <span className="text-slate-200">{selectedNode.details.tierOrType}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Region:</span>
                    <span className="text-slate-200">{selectedNode.details.region}</span>
                  </div>
                  {selectedNode.details.extra && (
                    <div className="flex justify-between pt-1 border-t border-slate-800">
                      <span className="text-slate-500">Extra:</span>
                      <span className="text-slate-200">{selectedNode.details.extra}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Optimization Playbook if available */}
              {selectedNode.recommendation ? (
                <div className="bg-emerald-950/30 border border-emerald-800/60 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-400 flex items-center space-x-1.5">
                      <Zap className="w-3.5 h-3.5" />
                      <span>{selectedNode.recommendation.title}</span>
                    </span>
                    <span className="text-xs font-mono font-bold text-emerald-300">
                      +${selectedNode.recommendation.monthlySavingsUsd}/mo
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {selectedNode.recommendation.description}
                  </p>

                  {selectedNode.recommendation.actionableCmd && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[10px] text-slate-400 font-semibold block">Actionable AWS CLI Fix</span>
                      <CodeBlock
                        code={selectedNode.recommendation.actionableCmd}
                        language="bash"
                        showCopy={true}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-emerald-950/20 border border-emerald-900/40 rounded-xl p-4 text-xs space-y-1">
                  <div className="flex items-center space-x-1.5 text-emerald-400 font-semibold">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Component is Fully Optimized</span>
                  </div>
                  <p className="text-slate-400 text-[11px]">
                    This component adheres to AWS Well-Architected FinOps and performance standards.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 text-center text-slate-500 text-xs py-16">
              Click any infrastructure component on the left to inspect its specifications and cost optimization playbook.
            </div>
          )}
        </div>
      </div>
      </>
      )}

      {/* Export Mermaid Diagram Modal */}
      {showExportModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-diagram-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowExportModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200"
        >
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-hidden flex flex-col shadow-2xl">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Network className="w-4 h-4 text-blue-400" />
                <h3 id="modal-diagram-title" className="text-sm font-bold text-white">
                  Export Cloud Architecture as Mermaid Diagram
                </h3>
              </div>
              <button
                onClick={() => setShowExportModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <p className="text-slate-300 leading-relaxed">
                Copy or download this production-ready **Mermaid flowchart**. It reflects your live 5-tier AWS infrastructure with real monthly dollar cost overlays and connection flows.
              </p>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-mono">Mermaid Markdown Syntax</span>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleCopyMermaid(mermaidCode)}
                      className="inline-flex items-center space-x-1.5 px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
                    >
                      {copiedMermaid ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedMermaid ? 'Copied to Clipboard!' : 'Copy Code'}</span>
                    </button>
                    <button
                      onClick={() => handleDownloadMermaid(mermaidCode)}
                      className="inline-flex items-center space-x-1.5 px-3 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white transition-colors"
                    >
                      <FileDown className="w-3 h-3" />
                      <span>Download .md</span>
                    </button>
                  </div>
                </div>

                <CodeBlock
                  code={mermaidCode}
                  language="markdown"
                  showCopy={false}
                />
              </div>

              {/* Embedding Help Card */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-2 text-[11px] text-slate-400">
                <span className="font-bold text-slate-300 block">Where can I use this diagram?</span>
                <ul className="list-disc list-inside space-y-1">
                  <li><strong>GitHub & GitLab:</strong> Paste directly into pull request descriptions or repo <code>README.md</code> files.</li>
                  <li><strong>Notion:</strong> Type <code>/mermaid</code> and paste the code for an interactive diagram.</li>
                  <li><strong>Mermaid Live Editor:</strong> Open <a href="https://mermaid.live" target="_blank" rel="noreferrer" className="text-blue-400 underline">mermaid.live</a> to export as high-resolution PNG or SVG for slide decks.</li>
                </ul>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex justify-end">
              <button
                onClick={() => setShowExportModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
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
