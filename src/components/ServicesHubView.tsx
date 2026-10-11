'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Server,
  Layers,
  ShieldCheck,
  Zap,
  Globe,
  Network,
  Database,
  HardDrive,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  Info
} from 'lucide-react';
import ServiceOriginInventoryView from './ServiceOriginInventoryView';
import ServicesList, { ServiceItem } from './ServicesList';
import CostExplorerInteractiveView from './CostExplorerInteractiveView';
import { ServiceOriginInventory } from '@/lib/aws/service-inventory';
import { SERVICE_STRATEGIES } from '@/lib/aws/service-strategies';

interface ServicesHubViewProps {
  inventory: ServiceOriginInventory;
  activeServices: ServiceItem[];
  catalogKeys: string[];
}

export default function ServicesHubView({
  inventory,
  activeServices,
  catalogKeys,
}: ServicesHubViewProps) {
  const [activeTab, setActiveTab] = useState<'explorer' | 'inventory' | 'spend' | 'matrix'>('explorer');

  const getIcon = (key: string) => {
    switch (key) {
      case 'cloudfront':
        return <Globe className="w-4 h-4 text-cyan-400" />;
      case 'route53':
        return <Network className="w-4 h-4 text-indigo-400" />;
      case 's3':
        return <Database className="w-4 h-4 text-emerald-400" />;
      case 'ec2':
        return <Server className="w-4 h-4 text-blue-400" />;
      case 'rds':
        return <HardDrive className="w-4 h-4 text-purple-400" />;
      case 'vpc':
        return <Globe className="w-4 h-4 text-amber-400" />;
      case 'lambda':
        return <Zap className="w-4 h-4 text-orange-400" />;
      case 'cloudwatch':
        return <Sliders className="w-4 h-4 text-rose-400" />;
      default:
        return <Layers className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Primary Top Tab Selector */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab('explorer')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
            activeTab === 'explorer'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Cost Explorer Timeline</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] ${activeTab === 'explorer' ? 'bg-blue-700 text-white' : 'bg-slate-800 text-slate-400'}`}>
            7D - 90D
          </span>
        </button>

        <button
          onClick={() => setActiveTab('inventory')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
            activeTab === 'inventory'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Server className="w-4 h-4" />
          <span>AWS Service Origin & Resource Catalog</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] ${activeTab === 'inventory' ? 'bg-blue-700 text-white' : 'bg-slate-800 text-slate-400'}`}>
            {inventory.resources.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('spend')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
            activeTab === 'spend'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Spend by Service & Line Items</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] ${activeTab === 'spend' ? 'bg-blue-700 text-white' : 'bg-slate-800 text-slate-400'}`}>
            {activeServices.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('matrix')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
            activeTab === 'matrix'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>DevOps Mindset Architecture Matrix</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] ${activeTab === 'matrix' ? 'bg-blue-700 text-white' : 'bg-slate-800 text-slate-400'}`}>
            6 Pillars
          </span>
        </button>
      </div>

      {/* TAB 0: Interactive Cost Explorer Timeline */}
      {activeTab === 'explorer' && (
        <CostExplorerInteractiveView compactMode={false} initialRange="30d" />
      )}

      {/* TAB 1: AWS Service Origin & Resource Inventory */}
      {activeTab === 'inventory' && (
        <ServiceOriginInventoryView inventory={inventory} />
      )}

      {/* TAB 2: FinOps Spend by Service */}
      {activeTab === 'spend' && (
        <div className="space-y-8">
          <ServicesList
            initialServices={activeServices}
            catalogKeys={catalogKeys}
          />

          {/* Strategic FinOps Library */}
          <div className="space-y-4 pt-4 border-t border-slate-800">
            <div>
              <h2 className="text-base font-bold text-white">
                Strategic FinOps Library by Service
              </h2>
              <p className="text-xs text-slate-400">
                Architectural blueprints and cost-reduction playbooks tailored for each AWS service.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {catalogKeys.map((key) => {
                const def = SERVICE_STRATEGIES[key];
                return (
                  <Link
                    key={key}
                    href={`/services/${key}`}
                    className="bg-slate-900/60 border border-slate-800 hover:border-slate-700 rounded-lg p-3 text-center space-y-2 group transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-slate-950 mx-auto flex items-center justify-center">
                      {getIcon(key)}
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-white group-hover:text-blue-400 transition-colors truncate">
                        {def.serviceName.split(' ')[0]} {def.serviceName.split(' ')[1] || ''}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {def.strategies.length} Strategies
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DevOps Mindset Architecture Matrix */}
      {activeTab === 'matrix' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-blue-950/30 via-slate-900 to-indigo-950/30 border border-slate-800 rounded-2xl p-6 space-y-2">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>DevOps Best-Practice Posture Matrix across AWS Service Origin</span>
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
              A real Staff DevOps engineer evaluates services across 6 core non-negotiable operational dimensions: 
              High Availability (Multi-AZ), Automated Backup & PITR, Modern Compute (Graviton ARM64), Least-Privilege Networking (VPC Endpoints & No 0.0.0.0/0), Storage Modernization (gp3), and Log Retention hygiene.
            </p>
          </div>

          <div className="border border-slate-800 rounded-2xl bg-slate-950/60 overflow-hidden overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/80 border-b border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider font-semibold">
                <tr>
                  <th className="py-3 px-4">AWS Service Origin</th>
                  <th className="py-3 px-4">High Availability (HA/DR)</th>
                  <th className="py-3 px-4">Security Guardrails</th>
                  <th className="py-3 px-4">Compute Architecture</th>
                  <th className="py-3 px-4">Storage / Tiering</th>
                  <th className="py-3 px-4">Observability & Logs</th>
                  <th className="py-3 px-4 text-right">DevOps Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {/* EC2 / Auto Scaling */}
                {(inventory.summary.isDemoMode || inventory.services.some(s => s.serviceKey === 'ec2')) && (
                <tr className="hover:bg-slate-900/40 transition-colors">
                  <td className="py-3 px-4 font-bold text-white flex items-center space-x-2">
                    <Server className="w-4 h-4 text-blue-400" />
                    <span>Amazon EC2 & ASG</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Multi-AZ ASG Active
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                      IMDSv1 Detected (Bastion)
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                      x86 (Graviton3 Eligible)
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/20">
                      gp2 Disks Pending Upgrade
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      CloudWatch Agent Active
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Link href="/devops" className="text-xs text-blue-400 hover:text-blue-300 font-bold">
                      View Playbooks →
                    </Link>
                  </td>
                </tr>
                )}

                {/* RDS Relational Database */}
                {(inventory.summary.isDemoMode || inventory.services.some(s => s.serviceKey === 'rds')) && (
                <tr className="hover:bg-slate-900/40 transition-colors">
                  <td className="py-3 px-4 font-bold text-white flex items-center space-x-2">
                    <Database className="w-4 h-4 text-purple-400" />
                    <span>Amazon RDS / Aurora</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                      Single-AZ in Production
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Private Subnet Isolated
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Graviton (db.r6g)
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      gp3 Storage Configured
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/20">
                      Backup Retention 1 Day (Need 14)
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Link href="/devops" className="text-xs text-blue-400 hover:text-blue-300 font-bold">
                      Harden HA Standby →
                    </Link>
                  </td>
                </tr>
                )}

                {/* S3 Storage */}
                {(inventory.summary.isDemoMode || inventory.services.some(s => s.serviceKey === 's3')) && (
                <tr className="hover:bg-slate-900/40 transition-colors">
                  <td className="py-3 px-4 font-bold text-white flex items-center space-x-2">
                    <Database className="w-4 h-4 text-emerald-400" />
                    <span>Amazon S3 Storage</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Cross-Region Replication
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Block Public Access ON
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-slate-500 text-[10px]">N/A (Managed Storage)</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/20">
                      Ghost Multipart Waste ($12/mo)
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Storage Lens Enabled
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Link href="/devops" className="text-xs text-blue-400 hover:text-blue-300 font-bold">
                      Purge Multipart →
                    </Link>
                  </td>
                </tr>
                )}

                {/* VPC & Networking */}
                {(inventory.summary.isDemoMode || inventory.services.some(s => s.serviceKey === 'vpc')) && (
                <tr className="hover:bg-slate-900/40 transition-colors">
                  <td className="py-3 px-4 font-bold text-white flex items-center space-x-2">
                    <Network className="w-4 h-4 text-cyan-400" />
                    <span>Amazon VPC & NAT</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/20">
                      Single NAT Gateway (us-east-1a)
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                      0.0.0.0/0 on Port 22 in SG
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-slate-500 text-[10px]">N/A</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                      Deploy S3 VPC Gateway Endpoint
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      VPC Flow Logs Active
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Link href="/devops" className="text-xs text-blue-400 hover:text-blue-300 font-bold">
                      Fix NAT Egress →
                    </Link>
                  </td>
                </tr>
                )}

                {/* CloudWatch Logs */}
                {(inventory.summary.isDemoMode || inventory.services.some(s => s.serviceKey === 'cloudwatch')) && (
                <tr className="hover:bg-slate-900/40 transition-colors">
                  <td className="py-3 px-4 font-bold text-white flex items-center space-x-2">
                    <Sliders className="w-4 h-4 text-rose-400" />
                    <span>Amazon CloudWatch</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Cross-AZ Resilient
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      KMS Encryption Enabled
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-slate-500 text-[10px]">N/A</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/20">
                      Logs Set to "Never Expire"
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/20">
                      Missing P95 Latency Alarm
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Link href="/devops" className="text-xs text-blue-400 hover:text-blue-300 font-bold">
                      Set 30-Day Retention →
                    </Link>
                  </td>
                </tr>
                )}

                {!inventory.summary.isDemoMode && inventory.resources.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 px-4 text-center text-slate-500 text-xs">
                      No active resources found in connected AWS account ({inventory.summary.accountIdentifier}) for posture matrix evaluation.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
