'use client';

import React, { useState, useEffect } from 'react';
import { LiveClonedConfig, ExecutionPipelineResult, EbsGp3UpgradeResult } from '@/lib/ec2-modernizer/types';

interface Ec2ModernizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  instanceId?: string;
  initialStrategy?: 'gp3_live_modernize' | 'blue_green_graviton_clone';
  onSuccess?: () => void;
}

export function Ec2ModernizationModal({
  isOpen,
  onClose,
  instanceId = 'i-0a8b9c1d2e3f4001',
  initialStrategy = 'blue_green_graviton_clone',
  onSuccess,
}: Ec2ModernizationModalProps) {
  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState<LiveClonedConfig | null>(null);
  const [activeTab, setActiveTab] = useState<'blueprint' | 'terraform' | 'rollback' | 'execution'>('blueprint');
  const [executing, setExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState<ExecutionPipelineResult | null>(null);
  const [gp3Result, setGp3Result] = useState<EbsGp3UpgradeResult | null>(null);
  const [copiedHcl, setCopiedHcl] = useState(false);
  const [copiedRollback, setCopiedRollback] = useState(false);
  const [strategy, setStrategy] = useState<'gp3_live_modernize' | 'blue_green_graviton_clone'>(initialStrategy);

  useEffect(() => {
    if (!isOpen) return;

    setLoading(true);
    fetch(`/api/ec2/modernize?instanceId=${instanceId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.config) {
          setConfig(data.config);
        }
      })
      .catch((err) => console.error('Failed to load instance config:', err))
      .finally(() => setLoading(false));
  }, [isOpen, instanceId]);

  if (!isOpen) return null;

  const handleExecute = async () => {
    setExecuting(true);
    setActiveTab('execution');

    try {
      if (strategy === 'gp3_live_modernize' && config?.volumes[0]?.volumeId) {
        const res = await fetch('/api/ec2/modernize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'gp3_live_modernize',
            volumeId: config.volumes[0].volumeId,
          }),
        });
        const data: EbsGp3UpgradeResult = await res.json();
        setGp3Result(data);
      } else {
        const res = await fetch('/api/ec2/modernize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'blue_green_graviton_clone',
            instanceId,
            targetType: config?.targetInstanceType,
            dryRun: false,
          }),
        });
        const data: ExecutionPipelineResult = await res.json();
        setExecutionResult(data);
      }

      if (onSuccess) onSuccess();
    } catch (e) {
      console.error('Modernization execution failed:', e);
    } finally {
      setExecuting(false);
    }
  };

  const copyToClipboard = (text: string, type: 'hcl' | 'rollback') => {
    navigator.clipboard.writeText(text);
    if (type === 'hcl') {
      setCopiedHcl(true);
      setTimeout(() => setCopiedHcl(false), 2000);
    } else {
      setCopiedRollback(true);
      setTimeout(() => setCopiedRollback(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden text-slate-100">
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 font-bold text-lg">
              ⚡
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight text-white">
                  Automated EC2 Modernization & Cloner
                </h2>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Zero-Downtime Pipeline
                </span>
              </div>
              <p className="text-sm text-slate-400">
                Target: {config?.instanceName || instanceId} ({config?.sourceInstanceType || 'Loading...'})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            ✕
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400">
              <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm">Extracting instance configuration DNA from AWS...</p>
            </div>
          ) : config ? (
            <>
              {/* Strategy Switcher */}
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setStrategy('blue_green_graviton_clone')}
                  className={`p-4 rounded-xl border text-left transition flex flex-col gap-1 ${
                    strategy === 'blue_green_graviton_clone'
                      ? 'border-blue-500 bg-blue-500/10 text-white'
                      : 'border-slate-800 bg-slate-800/40 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm flex items-center gap-1.5">
                      🚀 Blue/Green Graviton3 Cloner
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-mono">
                      ~20% Savings
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Provisions {config.targetInstanceType} (ARM64) side-by-side, replicates VPC/SGs/IAM, verifies health, and cuts over traffic via {config.ingressType.toUpperCase()}.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setStrategy('gp3_live_modernize')}
                  className={`p-4 rounded-xl border text-left transition flex flex-col gap-1 ${
                    strategy === 'gp3_live_modernize'
                      ? 'border-emerald-500 bg-emerald-500/10 text-white'
                      : 'border-slate-800 bg-slate-800/40 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm flex items-center gap-1.5">
                      ⚡ Live gp3 Storage Upgrade
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">
                      20% Storage Cut
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Converts volume to gp3 (3,000 baseline IOPS, 125 MB/s) with an automated safety snapshot. Zero downtime, zero instance reboot.
                  </p>
                </button>
              </div>

              {/* Source vs Target Spec Card */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 grid grid-cols-2 gap-6 text-sm">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Current Source Configuration
                  </h4>
                  <div className="space-y-1.5 font-mono text-xs text-slate-300">
                    <div><span className="text-slate-500">Instance ID:</span> {config.instanceId}</div>
                    <div><span className="text-slate-500">Instance Type:</span> <span className="text-amber-400">{config.sourceInstanceType}</span> ({config.sourceArch})</div>
                    <div><span className="text-slate-500">Subnet / VPC:</span> {config.subnetId} / {config.vpcId}</div>
                    <div><span className="text-slate-500">Security Groups:</span> {config.securityGroupIds.join(', ') || 'default'}</div>
                    <div><span className="text-slate-500">IAM Role:</span> {config.iamInstanceProfileArn?.split('/').pop() || 'None'}</div>
                    <div><span className="text-slate-500">Storage:</span> {config.volumes.map(v => `${v.device} (${v.sizeGb}GB ${v.sourceVolumeType})`).join(', ')}</div>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Target Modernized State
                  </h4>
                  <div className="space-y-1.5 font-mono text-xs text-slate-300">
                    <div><span className="text-slate-500">Target Type:</span> <span className="text-emerald-400 font-bold">{strategy === 'gp3_live_modernize' ? config.sourceInstanceType : config.targetInstanceType}</span> ({strategy === 'gp3_live_modernize' ? config.sourceArch : 'arm64'})</div>
                    <div><span className="text-slate-500">Target AMI:</span> {strategy === 'gp3_live_modernize' ? 'In-Place (Preserved)' : `${config.targetAmiId} (${config.osFamily} ARM64)`}</div>
                    <div><span className="text-slate-500">Volume Spec:</span> gp3 (3,000 IOPS, 125 MB/s baseline dedicated)</div>
                    <div><span className="text-slate-500">Cutover Mode:</span> {config.ingressType.toUpperCase()} (Zero dropped requests)</div>
                    <div><span className="text-slate-500">Safety Hold:</span> Old instance held in stopped state for 72h ($0 compute)</div>
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div className="border-b border-slate-800 flex gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('blueprint')}
                  className={`px-3 py-2 text-xs font-medium border-b-2 transition ${
                    activeTab === 'blueprint'
                      ? 'border-blue-500 text-blue-400 font-semibold'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Step-by-Step Blueprint
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('terraform')}
                  className={`px-3 py-2 text-xs font-medium border-b-2 transition ${
                    activeTab === 'terraform'
                      ? 'border-blue-500 text-blue-400 font-semibold'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Terraform / OpenTofu HCL
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('rollback')}
                  className={`px-3 py-2 text-xs font-medium border-b-2 transition ${
                    activeTab === 'rollback'
                      ? 'border-blue-500 text-blue-400 font-semibold'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Rollback Guarantee
                </button>
                {(executionResult || gp3Result) && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('execution')}
                    className={`px-3 py-2 text-xs font-medium border-b-2 transition ${
                      activeTab === 'execution'
                        ? 'border-emerald-500 text-emerald-400 font-semibold'
                        : 'border-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Execution Results
                  </button>
                )}
              </div>

              {/* Tab Contents */}
              {activeTab === 'blueprint' && (
                <div className="space-y-3">
                  <div className="p-3 bg-slate-950/40 border border-slate-800 rounded-lg flex items-start gap-3">
                    <span className="w-6 h-6 rounded bg-blue-500/20 text-blue-400 flex items-center justify-center text-xs font-bold">1</span>
                    <div>
                      <p className="text-xs font-semibold text-slate-200">Pre-Flight Safeguard Snapshot</p>
                      <p className="text-xs text-slate-400">Captures EBS snapshots of all volumes before initiating any changes. Tagged with FinPilot-SafetyHold.</p>
                    </div>
                  </div>
                  <div className="p-3 bg-slate-950/40 border border-slate-800 rounded-lg flex items-start gap-3">
                    <span className="w-6 h-6 rounded bg-blue-500/20 text-blue-400 flex items-center justify-center text-xs font-bold">2</span>
                    <div>
                      <p className="text-xs font-semibold text-slate-200">Side-by-Side Target Provisioning</p>
                      <p className="text-xs text-slate-400">Launches {config.targetInstanceType} in subnet {config.subnetId} with official ARM64 AMI and gp3 storage baseline.</p>
                    </div>
                  </div>
                  <div className="p-3 bg-slate-950/40 border border-slate-800 rounded-lg flex items-start gap-3">
                    <span className="w-6 h-6 rounded bg-blue-500/20 text-blue-400 flex items-center justify-center text-xs font-bold">3</span>
                    <div>
                      <p className="text-xs font-semibold text-slate-200">Zero-Downtime Ingress Cutover</p>
                      <p className="text-xs text-slate-400">Transfers traffic gracefully via {config.ingressType.toUpperCase()}. Once verified healthy, the old instance is placed into a stopped safety state for 72 hours.</p>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'terraform' && (
                <div className="relative">
                  <pre className="p-4 bg-slate-950 border border-slate-800 rounded-xl font-mono text-xs text-slate-300 overflow-x-auto max-h-72">
{`# FinPilot Modernized Graviton3 Instance (${config.targetInstanceType})
resource "aws_instance" "modernized" {
  ami           = "${config.targetAmiId}" # ${config.osFamily} ARM64
  instance_type = "${config.targetInstanceType}"
  subnet_id     = "${config.subnetId}"
  vpc_security_group_ids = ${JSON.stringify(config.securityGroupIds)}
  iam_instance_profile   = ${config.iamInstanceProfileArn ? `"${config.iamInstanceProfileArn}"` : "null"}

  root_block_device {
    volume_type = "gp3"
    volume_size = ${config.volumes[0]?.sizeGb || 50}
    iops        = 3000
    throughput  = 125
  }

  tags = {
    Name         = "${config.instanceName}-graviton3"
    ModernizedBy = "FinPilot-CloudArchitect"
  }
}`}
                  </pre>
                  <button
                    onClick={() => copyToClipboard(`resource "aws_instance" "modernized" {\n  ami = "${config.targetAmiId}"\n  instance_type = "${config.targetInstanceType}"\n}`, 'hcl')}
                    className="absolute top-3 right-3 px-2 py-1 rounded bg-slate-800 text-xs text-slate-300 hover:text-white border border-slate-700 transition"
                  >
                    {copiedHcl ? '✓ Copied' : 'Copy HCL'}
                  </button>
                </div>
              )}

              {activeTab === 'rollback' && (
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3 font-mono text-xs">
                  <p className="text-slate-300 font-sans text-xs">
                    Because the original instance <span className="text-white font-mono">{config.instanceId}</span> is kept in a stopped state for 72 hours, rolling back requires zero data restoration:
                  </p>
                  <pre className="p-3 bg-slate-900 rounded border border-slate-800 text-amber-300 overflow-x-auto">
{`# 1-Click Rollback Script:
aws ec2 start-instances --instance-ids ${config.instanceId}
aws ec2 wait instance-running --instance-ids ${config.instanceId}
# Re-point ${config.ingressType.toUpperCase()} traffic back to original instance`}
                  </pre>
                  <button
                    onClick={() => copyToClipboard(`aws ec2 start-instances --instance-ids ${config.instanceId}`, 'rollback')}
                    className="px-2.5 py-1 rounded bg-slate-800 text-xs text-slate-300 hover:text-white border border-slate-700 transition font-sans"
                  >
                    {copiedRollback ? '✓ Copied' : 'Copy Rollback Command'}
                  </button>
                </div>
              )}

              {activeTab === 'execution' && (
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-4">
                  {executing ? (
                    <div className="py-8 flex flex-col items-center justify-center gap-3 text-slate-300">
                      <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                      <p className="text-sm font-medium">Orchestrating modernization pipeline...</p>
                    </div>
                  ) : gp3Result ? (
                    <div className="space-y-3 text-sm">
                      <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                        <span>✓</span> {gp3Result.message}
                      </div>
                      <div className="grid grid-cols-3 gap-2 font-mono text-xs text-slate-300 pt-2">
                        <div className="bg-slate-900 p-2.5 rounded border border-slate-800">
                          <span className="text-slate-500">Volume:</span> {gp3Result.volumeId}
                        </div>
                        <div className="bg-slate-900 p-2.5 rounded border border-slate-800">
                          <span className="text-slate-500">Pre-Snapshot:</span> {gp3Result.preSnapshotId}
                        </div>
                        <div className="bg-slate-900 p-2.5 rounded border border-slate-800">
                          <span className="text-slate-500">New IOPS / MBps:</span> 3,000 / 125
                        </div>
                      </div>
                    </div>
                  ) : executionResult ? (
                    <div className="space-y-3 text-sm">
                      <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                        <span>✓</span> Blue/Green Graviton3 Clone Completed ({executionResult.cutoverStatus})
                      </div>
                      <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 space-y-1 text-xs font-mono text-slate-300">
                        {executionResult.stepsCompleted.map((step, idx) => (
                          <div key={idx} className="flex items-start gap-2">
                            <span className="text-emerald-400 font-bold">✓</span>
                            <span>{step}</span>
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-slate-400">
                        Pre-migration safety snapshots created: <span className="font-mono text-slate-300">{executionResult.preSnapshotIds.join(', ')}</span>.
                        Original instance held in stopped state for 72 hours.
                      </p>
                    </div>
                  ) : null}
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/60 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            Close
          </button>

          <button
            type="button"
            disabled={loading || executing}
            onClick={handleExecute}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-lg shadow-blue-500/20 disabled:opacity-50 transition flex items-center gap-2"
          >
            {executing ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Executing Pipeline...
              </>
            ) : strategy === 'gp3_live_modernize' ? (
              '⚡ Execute Live gp3 Upgrade'
            ) : (
              '🚀 Launch Blue/Green Graviton Cloner'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
