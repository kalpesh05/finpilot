'use client';

import React, { useMemo } from 'react';
import { ArchitectureTopology, TopologyNode } from '@/lib/aws/topology-engine';
import {
  Globe,
  Cloud,
  Network,
  Server,
  HardDrive,
  Zap,
  Database,
  Cpu,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';

interface TopologyGraphCanvasProps {
  topology: ArchitectureTopology;
  selectedNode: TopologyNode | null;
  onSelectNode: (node: TopologyNode) => void;
}

export default function TopologyGraphCanvas({
  topology,
  selectedNode,
  onSelectNode,
}: TopologyGraphCanvasProps) {
  // Layer column positioning
  const layerOrder = ['edge', 'network', 'compute', 'database', 'storage'] as const;

  // Compute positions for each node in a 5-column layout
  const { nodePositions, columnWidth, canvasHeight, edgesWithCoords } = useMemo(() => {
    const colWidth = 220;
    const paddingX = 40;
    const paddingY = 60;
    const nodeHeight = 84;
    const gapY = 32;

    const byLayer: Record<string, TopologyNode[]> = {
      edge: [],
      network: [],
      compute: [],
      database: [],
      storage: [],
    };

    topology.nodes.forEach((n) => {
      if (byLayer[n.layer]) {
        byLayer[n.layer].push(n);
      } else {
        byLayer.compute.push(n);
      }
    });

    const maxNodesInCol = Math.max(...Object.values(byLayer).map((arr) => arr.length), 1);
    const height = Math.max(maxNodesInCol * (nodeHeight + gapY) + paddingY * 2, 480);

    const positions = new Map<string, { x: number; y: number; node: TopologyNode }>();

    layerOrder.forEach((layerId, colIdx) => {
      const nodes = byLayer[layerId];
      const colX = paddingX + colIdx * (colWidth + 40);
      const totalColHeight = nodes.length * nodeHeight + (nodes.length - 1) * gapY;
      const startY = (height - totalColHeight) / 2;

      nodes.forEach((node, nodeIdx) => {
        const y = startY + nodeIdx * (nodeHeight + gapY);
        positions.set(node.id, { x: colX, y, node });
      });
    });

    // Edges with exact coordinates
    const edgesCoords = (topology.edges || [])
      .map((edge) => {
        const fromPos = positions.get(edge.from);
        const toPos = positions.get(edge.to);
        if (!fromPos || !toPos) return null;

        // From right middle of fromNode to left middle of toNode
        const startX = fromPos.x + 190;
        const startY = fromPos.y + nodeHeight / 2;
        const endX = toPos.x;
        const endY = toPos.y + nodeHeight / 2;

        // Bezier curve control points
        const midX = (startX + endX) / 2;
        const path = `M ${startX} ${startY} C ${midX} ${startY}, ${midX} ${endY}, ${endX} ${endY}`;

        return {
          ...edge,
          path,
          startX,
          startY,
          endX,
          endY,
          isHighTraffic: edge.isHighTraffic,
        };
      })
      .filter(Boolean);

    return {
      nodePositions: positions,
      columnWidth: colWidth,
      canvasHeight: height,
      edgesWithCoords: edgesCoords,
    };
  }, [topology]);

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

  const canvasWidth = 40 + layerOrder.length * (columnWidth + 40);

  return (
    <div className="bg-slate-950/80 border border-slate-800 rounded-2xl overflow-hidden shadow-inner relative">
      {/* Background grid pattern */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: `radial-gradient(#60a5fa 1px, transparent 1px)`,
          backgroundSize: '24px 24px',
        }}
      />

      {/* Layer Labels Bar */}
      <div className="flex border-b border-slate-800/80 bg-slate-900/50 px-6 py-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 overflow-x-auto">
        {topology.layers.map((layer) => (
          <div key={layer.id} style={{ width: columnWidth + 40 }} className="shrink-0 text-center">
            <span>{layer.name}</span>
            <span className="text-slate-500 font-normal ml-1.5 font-mono">
              (${layer.totalCostUsd.toLocaleString()})
            </span>
          </div>
        ))}
      </div>

      {/* Interactive Canvas */}
      <div className="overflow-x-auto overflow-y-hidden p-6">
        <div style={{ width: canvasWidth, height: canvasHeight, position: 'relative' }}>
          {/* SVG Connection Lines */}
          <svg
            className="absolute inset-0 pointer-events-none w-full h-full"
            style={{ overflow: 'visible' }}
          >
            <defs>
              <linearGradient id="edgeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.4" />
              </linearGradient>
              <linearGradient id="edgeGradTraffic" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#34d399" stopOpacity="0.8" />
              </linearGradient>
            </defs>

            {edgesWithCoords.map((edge: any, i: number) => (
              <g key={i}>
                {/* Background path line */}
                <path
                  d={edge.path}
                  fill="none"
                  stroke={edge.isHighTraffic ? 'url(#edgeGradTraffic)' : 'url(#edgeGrad)'}
                  strokeWidth={edge.isHighTraffic ? 2.5 : 1.5}
                  strokeDasharray={edge.isHighTraffic ? '6,4' : 'none'}
                  className={edge.isHighTraffic ? 'animate-pulse' : ''}
                />
                {/* Label on path */}
                {edge.label && (
                  <text
                    x={(edge.startX + edge.endX) / 2}
                    y={(edge.startY + edge.endY) / 2 - 8}
                    fill="#64748b"
                    fontSize="9"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    {edge.label}
                  </text>
                )}
              </g>
            ))}
          </svg>

          {/* Nodes */}
          {Array.from(nodePositions.values()).map(({ x, y, node }) => {
            const isSelected = selectedNode?.id === node.id;
            return (
              <button
                key={node.id}
                onClick={() => onSelectNode(node)}
                style={{
                  position: 'absolute',
                  left: x,
                  top: y,
                  width: 190,
                  height: 84,
                }}
                className={`text-left p-3 rounded-xl border transition-all shadow-md group flex flex-col justify-between ${
                  isSelected
                    ? 'bg-blue-950/80 border-blue-400 ring-2 ring-blue-500/50 shadow-blue-900/30'
                    : 'bg-slate-900/90 border-slate-800 hover:border-slate-700 hover:bg-slate-850'
                }`}
              >
                {/* Top: Icon + Label + Status dot */}
                <div className="flex items-center justify-between gap-1.5 w-full">
                  <div className="flex items-center space-x-2 truncate">
                    {getNodeIcon(node.serviceType)}
                    <span className="text-xs font-bold text-white truncate max-w-[120px]">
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

                {/* Bottom: Subtype + Monthly Spend */}
                <div className="flex items-end justify-between pt-1 border-t border-slate-800/60 w-full text-[11px]">
                  <span className="text-slate-400 truncate max-w-[90px] font-mono text-[10px]">
                    {node.details.tierOrType}
                  </span>
                  <span className="font-mono font-bold text-white tabular-nums">
                    ${node.monthlyCostUsd.toFixed(1)}/mo
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
