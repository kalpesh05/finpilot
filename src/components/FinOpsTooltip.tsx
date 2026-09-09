'use client';

import React, { useState } from 'react';
import { HelpCircle, Info } from 'lucide-react';

export const FINOPS_EXPLANATIONS: Record<string, { term: string; plainExplanation: string; whyItMatters: string }> = {
  'savings_plan_coverage': {
    term: 'Savings Plan Coverage',
    plainExplanation: 'The percentage of your servers and container compute running on discounted pre-committed rates versus expensive on-demand sticker prices.',
    whyItMatters: 'Aim for 70%-85% coverage. Higher coverage means you get 28% to 52% lower AWS bills automatically.',
  },
  'z_score_anomaly': {
    term: 'Cost Anomaly & Z-Score',
    plainExplanation: 'A mathematical measure of how abnormal a sudden cost spike is compared to your last 7 days of normal daily spending.',
    whyItMatters: 'A Z-score above 2.5 indicates a 99% probability of a runaway loop, untracked test, or data leak requiring immediate attention.',
  },
  'tag_governance_score': {
    term: 'Tag Governance Score',
    plainExplanation: 'The percentage of your cloud servers and databases that have proper labels (like Owner, Environment, and Team).',
    whyItMatters: 'Without tags, finance cannot tell which engineering team or customer is spending money, creating mystery bills.',
  },
  'gp3_modernization': {
    term: 'EBS gp3 Storage Upgrade',
    plainExplanation: 'AWS upgraded their default hard drive technology to gp3. It runs 20% cheaper than old gp2 disks with zero downtime or reboots required.',
    whyItMatters: 'Upgrading takes 1 click, saves 20% on storage immediately, and includes 3,000 baseline IOPS free.',
  },
  'idle_headroom': {
    term: 'Kubernetes Idle Buffer',
    plainExplanation: 'Spare capacity on your cluster servers that is paid for every hour but currently has no container pods scheduled on it.',
    whyItMatters: 'Trimming excessive idle buffer with tools like Karpenter can cut your Kubernetes bill in half.',
  },
  'unblended_cost': {
    term: 'Unblended Cost',
    plainExplanation: 'The exact direct cost charged by AWS for a specific resource without spreading volume discounts across other parent accounts.',
    whyItMatters: 'Provides the purest reflection of what each team or service actually burned.',
  },
  'nat_gateway_processing': {
    term: 'NAT Gateway Data Processing',
    plainExplanation: 'A hidden AWS fee ($0.045/GB) charged whenever private servers send data to the internet or AWS storage buckets.',
    whyItMatters: 'Using free VPC Gateway Endpoints bypasses NAT Gateways completely and eliminates this fee.',
  },
  'risk_tier': {
    term: 'Safe Automation Risk Tier',
    plainExplanation: 'Our 3-level safety classification that prevents destructive accidents. Tier 0 is harmless cleanup, Tier 1 is reversible with rollback, Tier 2 is strictly manual approval.',
    whyItMatters: 'Guarantees that production systems are never touched automatically.',
  },
};

interface FinOpsTooltipProps {
  termKey?: keyof typeof FINOPS_EXPLANATIONS | string;
  customTitle?: string;
  customText?: string;
  children?: React.ReactNode;
  iconOnly?: boolean;
}

export default function FinOpsTooltip({
  termKey,
  customTitle,
  customText,
  children,
  iconOnly = false,
}: FinOpsTooltipProps) {
  const [isVisible, setIsVisible] = useState(false);

  const entry = termKey ? FINOPS_EXPLANATIONS[termKey] : null;
  const title = customTitle || entry?.term || 'FinOps Plain English Guide';
  const text = customText || entry?.plainExplanation || 'Helps non-technical leaders and engineers understand cloud metrics at a glance.';
  const whyItMatters = entry?.whyItMatters;

  return (
    <span className="relative inline-flex items-center gap-1 group">
      {children}
      <button
        type="button"
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
        onClick={(e) => {
          e.stopPropagation();
          setIsVisible((prev) => !prev);
        }}
        aria-label={`Explanation for ${title}`}
        className="text-slate-500 hover:text-cyan-400 transition-colors p-0.5 rounded cursor-help"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>

      {isVisible && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 rounded-xl bg-[#090d16] border border-slate-700 shadow-2xl text-left z-50 pointer-events-none animate-in fade-in zoom-in-95 duration-150"
        >
          <span className="block text-xs font-bold text-white mb-1 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            {title}
          </span>
          <span className="block text-[11px] text-slate-300 leading-relaxed">
            {text}
          </span>
          {whyItMatters && (
            <span className="block mt-2 pt-1.5 border-t border-slate-800 text-[10px] text-emerald-400 font-medium">
              💡 <strong>Why it matters:</strong> {whyItMatters}
            </span>
          )}
          <span className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-slate-700" />
        </span>
      )}
    </span>
  );
}
