'use client';

import React, { useState } from 'react';
import { ShieldAlert, Check, Copy, RefreshCw, Terminal, FileCode, AlertTriangle, ExternalLink } from 'lucide-react';
import { PermissionCheckResult } from '@/lib/aws/iam-wizard';

interface PermissionMissingCardProps {
  checkResult: PermissionCheckResult;
  onRetest?: () => void;
  onDismiss?: () => void;
  isRetesting?: boolean;
}

export function PermissionMissingCard({
  checkResult,
  onRetest,
  onDismiss,
  isRetesting = false,
}: PermissionMissingCardProps) {
  const [activeTab, setActiveTab] = useState<'cli' | 'json' | 'terraform'>('cli');
  const [copied, setCopied] = useState(false);

  const getActiveCode = () => {
    switch (activeTab) {
      case 'cli':
        return checkResult.cliFixCommand;
      case 'json':
        return checkResult.policySnippet;
      case 'terraform':
        return checkResult.terraformSnippet;
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(getActiveCode());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-amber-950/20 border border-amber-500/40 rounded-xl p-5 text-zinc-100 shadow-xl backdrop-blur-md">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-lg text-amber-400">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                IAM Action Required
              </span>
              <span className="text-xs text-zinc-400">Least-Privilege Safety Guarantee</span>
            </div>
            <h4 className="text-base font-bold text-zinc-100 mt-1">
              Missing IAM Permission:{' '}
              <span className="font-mono text-amber-400">
                {checkResult.missingPermissions.join(', ') || checkResult.requiredPermissions.join(', ')}
              </span>
            </h4>
          </div>
        </div>

        {onDismiss && (
          <button
            onClick={onDismiss}
            className="text-xs text-zinc-400 hover:text-zinc-200 px-2 py-1 rounded bg-zinc-800/60 hover:bg-zinc-800 transition"
          >
            Dismiss
          </button>
        )}
      </div>

      {/* Rationale & Educational Context */}
      <p className="text-xs text-zinc-300 leading-relaxed mb-4 bg-zinc-900/60 p-3 rounded-lg border border-zinc-800">
        <strong className="text-amber-300">Why is this needed?</strong> {checkResult.explanation}{' '}
        <span className="text-zinc-400">
          FinPilot follows zero-trust least-privilege principles and never requests <code>AdministratorAccess</code>.
          Attach only this minimal policy to grant execution.
        </span>
      </p>

      {/* Tabs */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-2 mb-3 text-xs">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('cli')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition font-medium ${
              activeTab === 'cli'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            AWS CLI Patch
          </button>
          <button
            onClick={() => setActiveTab('json')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition font-medium ${
              activeTab === 'json'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <FileCode className="w-3.5 h-3.5" />
            IAM JSON Policy
          </button>
          <button
            onClick={() => setActiveTab('terraform')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition font-medium ${
              activeTab === 'terraform'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <FileCode className="w-3.5 h-3.5" />
            Terraform HCL
          </button>
        </div>

        <button
          onClick={handleCopy}
          className="flex items-center gap-1 px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-md transition font-medium text-xs border border-zinc-700"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied to Clipboard!' : 'Copy Code'}
        </button>
      </div>

      {/* Code Snippet Box */}
      <div className="relative mb-4">
        <pre className="p-3.5 rounded-lg bg-zinc-950 font-mono text-xs text-amber-200/90 overflow-x-auto border border-zinc-800 leading-5">
          {getActiveCode()}
        </pre>
      </div>

      {/* Action Footer */}
      <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80">
        <div className="flex items-center gap-1.5 text-xs text-zinc-400">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
          <span>After updating in AWS IAM, click Re-test to verify and execute.</span>
        </div>

        {onRetest && (
          <button
            onClick={onRetest}
            disabled={isRetesting}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-zinc-950 font-semibold text-xs rounded-lg transition shadow-md"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRetesting ? 'animate-spin' : ''}`} />
            {isRetesting ? 'Checking AWS IAM...' : 'Re-test Permission'}
          </button>
        )}
      </div>
    </div>
  );
}
