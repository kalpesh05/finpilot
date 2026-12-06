import React from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import PlaybookList from '@/components/PlaybookList';
import {
  Zap,
  TrendingDown,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  Sliders,
  Sparkles,
  Info,
  Server,
  ArrowRight,
  Database,
  Network
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { MetricCard } from '@/components/MetricCard';
import { getAwsServiceOriginInventory } from '@/lib/aws/service-inventory';

export const dynamic = 'force-dynamic';

export default async function DevOpsHubPage() {
  let tenantId = 'default-tenant';
  let recommendations: any[] = [];

  try {
    const tenant = await getOrCreateDefaultTenant();
    if (tenant?.id) {
      tenantId = tenant.id;
      recommendations = await db.computeRecommendation.findMany({
        where: { tenantId: tenant.id, isActive: true },
        orderBy: { estimatedMonthlySavingsUsd: 'desc' },
      });
    }
  } catch (err) {
    console.error('Error fetching recommendations in DevOpsHubPage:', err);
  }

  // Merge or populate from comprehensive inventory engine so all DevOps pillars (including IPv4 -> IPv6 Dual-Stack) are surfaced with procedure, pros & caveats
  const inventory = await getAwsServiceOriginInventory(tenantId);
  if (inventory.devopsInsights.length > 0) {
    const mappedInsights = inventory.devopsInsights.map((ins) => ({
      id: ins.id,
      tenantId,
      awsAccountId: inventory.summary.accountIdentifier,
      resourceType: ins.resourceType,
      resourceArn: `arn:aws:ec2:${inventory.summary.regionsUsed[0] || 'us-east-1'}:${inventory.summary.accountIdentifier}:resource/${ins.resourceId}`,
      resourceId: ins.resourceId,
      title: ins.title,
      category: ins.category,
      riskLevel: ins.riskLevel,
      currentSpec: JSON.stringify({ resourceId: ins.resourceId, type: ins.resourceType, pillar: ins.pillar }),
      recommendedSpec: JSON.stringify({ action: ins.title, impact: ins.performanceImpact, blastRadius: ins.blastRadius }),
      estimatedMonthlySavingsUsd: ins.estimatedMonthlySavingsUsd,
      findingReason: ins.findingReason,
      devopsRationale: ins.devopsRationale,
      performanceImpact: ins.performanceImpact,
      blastRadius: ins.blastRadius,
      procedureSteps: ins.procedureSteps,
      pros: ins.pros,
      consAndCaveats: ins.consAndCaveats,
      referenceLinks: ins.referenceLinks,
      cliPlaybook: ins.cliPlaybook,
      terraformPlaybook: ins.terraformPlaybook,
      consolePlaybook: ins.consolePlaybook,
      isActive: true,
      syncedAt: new Date(),
    }));

    if (recommendations.length === 0) {
      recommendations = mappedInsights;
    } else {
      const existingResources = new Set(recommendations.map((r) => r.resourceId));
      recommendations = recommendations.map((r) => {
        const match = mappedInsights.find((m) => m.resourceId === r.resourceId || m.id === r.id);
        return match ? { ...match, ...r, procedureSteps: match.procedureSteps, pros: match.pros, consAndCaveats: match.consAndCaveats, performanceImpact: match.performanceImpact, devopsRationale: match.devopsRationale, referenceLinks: match.referenceLinks, title: match.title } : r;
      });
      for (const m of mappedInsights) {
        if (!existingResources.has(m.resourceId)) {
          recommendations.push(m);
        }
      }
    }
  }

  const totalMonthlySavings = recommendations.reduce(
    (acc, curr) => acc + curr.estimatedMonthlySavingsUsd,
    0
  );
  const totalAnnualSavings = totalMonthlySavings * 12;

  const haRecommendations = recommendations.filter((r) => r.category === 'high_availability');
  const securityRecommendations = recommendations.filter((r) => r.category === 'security');
  const quickWins = recommendations.filter((r) => r.category === 'quick_win');
  const rightsizing = recommendations.filter((r) => r.category === 'rightsizing');
  const idle = recommendations.filter((r) => r.category === 'idle');
  const architecture = recommendations.filter((r) => r.category === 'architecture');

  return (
    <div className="space-y-8 tabular-nums">
      {/* Page Header & FinOps Banner */}
      <PageHeader
        badge="DevOps Decision Platform & FinOps Copilot"
        badgeIcon={<Zap className="w-3.5 h-3.5 text-emerald-400" />}
        badgeVariant="emerald"
        title="Real DevOps Mindset: Optimization, HA & Guardrails"
        description="Synthesized platform engineering solutions evaluated across your whole AWS service origin. Covers High Availability (Multi-AZ failover), Security Guardrails (IMDSv2, open ports), Graviton ARM64 modernization, and FinOps zero-downtime quick wins."
        rightWidget={
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-5 min-w-[220px] text-right space-y-1 shrink-0">
            <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Total Recoverable Spend</span>
            <div className="text-3xl font-extrabold text-emerald-400 tabular-nums">
              ${totalMonthlySavings.toFixed(2)}
              <span className="text-xs font-normal text-slate-400"> /mo</span>
            </div>
            <div className="text-xs text-emerald-500/90 font-medium tabular-nums">
              ${totalAnnualSavings.toLocaleString(undefined, { maximumFractionDigits: 0 })} /yr recurring savings
            </div>
          </div>
        }
      />

      {/* Cross-Link Banner: AWS Service Origin & Catalog */}
      <div className="bg-gradient-to-r from-blue-950/40 via-slate-900 to-indigo-950/40 border border-blue-500/20 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start space-x-3.5">
          <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 shrink-0 mt-0.5">
            <Server className="w-5 h-5 text-blue-400" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <span>Whole AWS Service Origin & Resource Inventory</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/20 text-blue-300">
                {inventory.summary.totalResourcesCount} Active Resources
              </span>
            </h3>
            <p className="text-xs text-slate-300">
              Explore all {inventory.summary.totalServicesCount} AWS services and infrastructure components currently in use across your account, correlated with DevOps health states.
            </p>
          </div>
        </div>

        <Link
          href="/services"
          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shrink-0 flex items-center space-x-1.5 transition-colors self-start sm:self-auto"
        >
          <span>Explore All AWS Services</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Highlights / Metric Badges across DevOps Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="High Availability & DR"
          value={`${haRecommendations.length} Hardening Targets`}
          icon={<ShieldCheck className="w-4 h-4" />}
          colorVariant="blue"
          subtext="Multi-AZ standby, ASG wrapping & 14-day PITR"
        />

        <MetricCard
          label="Security & Guardrails"
          value={`${securityRecommendations.length} Security Actions`}
          icon={<ShieldAlert className="w-4 h-4" />}
          colorVariant="rose"
          subtext="IMDSv2 enforcement & 0.0.0.0/0 port revocation"
        />

        <MetricCard
          label="Compute & Modernization"
          value={`${rightsizing.length} Graviton Targets`}
          icon={<Sliders className="w-4 h-4" />}
          colorVariant="purple"
          subtext="Graviton3 ARM64 migration & Lambda rightsizing"
        />

        <MetricCard
          label="Storage & Egress Quick Wins"
          value={`$${(quickWins.reduce((acc, c) => acc + c.estimatedMonthlySavingsUsd, 0) + idle.reduce((acc, c) => acc + c.estimatedMonthlySavingsUsd, 0)).toFixed(0)} /mo`}
          icon={<Zap className="w-4 h-4" />}
          colorVariant="emerald"
          subtext="gp3 baseline IOPS, VPC S3 endpoints & idle IPs"
        />
      </div>

      {/* Instructions & Advisory-Only Guarantee */}
      <div className="bg-blue-950/20 border border-blue-900/40 rounded-xl p-4 flex items-start space-x-3 text-xs text-blue-300">
        <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-white">Strict Advisory Principle:</strong> FinPilot does not execute silent out-of-band changes to your production infrastructure. 
          Every recommendation provides battle-tested Terraform HCL modules, AWS CLI commands, and Console steps with zero-downtime and safe rollback procedures.
        </p>
      </div>

      {/* Recommendations List with Category Filter */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">
            DevOps Optimization & Architecture Playbooks ({recommendations.length})
          </h2>
          <span className="text-xs text-slate-400">
            Multi-Pillar Platform Engineering Guidance
          </span>
        </div>

        <PlaybookList initialRecommendations={recommendations} />
      </div>
    </div>
  );
}
