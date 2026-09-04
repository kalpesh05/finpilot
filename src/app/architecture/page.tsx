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

export default function ArchitecturePage() {
  const [topology, setTopology] = useState<ArchitectureTopology | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedNode, setSelectedNode] = useState<TopologyNode | null>(null);
  const [copied, setCopied] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [copiedMermaid, setCopiedMermaid] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch('/api/topology');
        const data = await res.json();
        if (data.topology) {
          setTopology(data.topology);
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
      <div className="max-w-5xl mx-auto p-8 text-center text-slate-400 text-xs">
        Unable to load architecture topology.
      </div>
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
    <div className="max-w-6xl mx-auto space-y-8 pb-32">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-950/40 via-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Network className="w-3.5 h-3.5" />
              <span>Interactive Architecture Topology & Cost Map</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Live Cloud Cost Topology
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-2xl">
              Visual map of connected AWS network, compute, and database components with real-time monthly dollar cost overlays and actionable optimization playbooks.
            </p>
            <div>
              <button
                onClick={() => setShowExportModal(true)}
                className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm transition-all"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Export Mermaid Diagram</span>
              </button>
            </div>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 text-right space-y-0.5 shrink-0">
            <span className="text-[11px] font-semibold text-slate-400">Total Monthly Topology Spend</span>
            <div className="text-2xl font-black text-white font-mono">
              ${topology.totalMonthlyArchitectureCost.toLocaleString()}
            </div>
            <span className="text-[10px] text-emerald-400 font-semibold">{topology.nodes.length} Connected Infrastructure Nodes</span>
          </div>
        </div>
      </div>

      {/* Layer Cost Summary Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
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
        {/* Left 2 Cols: Architectural Layers Swimlanes */}
        <div className="lg:col-span-2 space-y-6">
          {topology.layers.map((layer) => {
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
          })}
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
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span>Actionable AWS CLI Fix</span>
                        <button
                          onClick={() => handleCopy(selectedNode.recommendation!.actionableCmd!)}
                          className="flex items-center space-x-1 text-slate-300 hover:text-white"
                        >
                          {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          <span>{copied ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                      <pre className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-[10px] font-mono text-cyan-300 overflow-x-auto">
                        <code>{selectedNode.recommendation.actionableCmd}</code>
                      </pre>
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

      {/* Export Mermaid Diagram Modal */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-hidden flex flex-col shadow-2xl">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Network className="w-4 h-4 text-blue-400" />
                <h3 className="text-sm font-bold text-white">Export Cloud Architecture as Mermaid Diagram</h3>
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

                <pre className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-[11px] font-mono text-cyan-300 max-h-72 overflow-y-auto">
                  <code>{mermaidCode}</code>
                </pre>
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
