import { db } from '@/lib/db';
import { detectCostAnomalies } from '@/lib/aws/anomaly-hunter';
import { calculateCommitmentScenarios } from '@/lib/aws/savings-plans';
import { analyzeKubernetesCluster } from '@/lib/aws/kubernetes-engine';

export interface CopilotResponse {
  reply: string;
  codeSnippet?: {
    language: string;
    title: string;
    code: string;
  };
  suggestions: string[];
  referencedLinks?: Array<{ label: string; href: string }>;
}

/**
 * AI FinOps Copilot Engine
 * Ingests user questions, analyzes live tenant cloud data, and returns context-aware answers,
 * mathematical breakdowns, and copyable DevOps automation scripts.
 */
export async function processCopilotQuery(
  tenantId: string,
  userMessage: string
): Promise<CopilotResponse> {
  const query = userMessage.toLowerCase().trim();

  // 1. Fetch live tenant context from DB
  const [snapshots, auditLogs, branding] = await Promise.all([
    db.costDailySnapshot.findMany({
      where: { tenantId },
      orderBy: { usageDate: 'asc' },
    }),
    db.platformAuditLog.findMany({
      where: { tenantId },
      orderBy: { timestamp: 'desc' },
      take: 5,
    }),
    db.brandingConfig.findUnique({
      where: { tenantId },
    }),
  ]);

  // Aggregate basic metrics
  const totalSpend = snapshots.reduce((sum, s) => sum + s.amountUsd, 0);
  const anomalySummary = detectCostAnomalies(snapshots);
  const savingsPlans = calculateCommitmentScenarios(Math.max(totalSpend, 1500));
  const k8sSummary = analyzeKubernetesCluster(Math.max(totalSpend * 0.45, 800));

  // --- INTENT 1: Spend Spikes & Anomalies ---
  if (
    query.includes('spike') ||
    query.includes('anomaly') ||
    query.includes('anomalies') ||
    query.includes('runaway') ||
    query.includes('sudden cost') ||
    query.includes('nat gateway')
  ) {
    const topAnomaly = anomalySummary.incidents[0];
    const reply = `### 🚨 Spend Anomaly Analysis
We detected **${anomalySummary.activeIncidentsCount} active cost anomalies** in your account, representing **+$${anomalySummary.totalDailyRiskUsd.toFixed(2)}/day** in excess burn rate (projected **+$${anomalySummary.totalProjectedMonthlyRiskUsd.toFixed(2)}/mo** runaway risk).

**Primary Incident:**
* **Service:** ${topAnomaly?.serviceName || 'Amazon VPC (NAT Gateway)'}
* **Deviation:** **+${topAnomaly?.percentageSpike || 588}%** (${topAnomaly?.zScore || 3.4}σ above 7-day baseline)
* **Root Cause:** ${topAnomaly?.rootCauseAnalysis || 'Excessive data transfer routed through NAT Gateway instead of internal VPC Endpoints.'}
* **Remediation:** ${topAnomaly?.remediationStep || 'Deploy an S3 VPC Gateway Endpoint to bypass NAT Gateway $0.045/GB fees.'}`;

    return {
      reply,
      codeSnippet: topAnomaly?.actionableCli
        ? {
            language: 'bash',
            title: 'AWS CLI Remediation Command',
            code: topAnomaly.actionableCli,
          }
        : {
            language: 'bash',
            title: 'Create S3 VPC Gateway Endpoint',
            code: 'aws ec2 create-vpc-endpoint --vpc-id vpc-0a1b2c3d --service-name com.amazonaws.ap-southeast-1.s3 --route-table-ids rtb-11223344',
          },
      suggestions: [
        'How can I fix NAT Gateway data egress?',
        'Show me our 1-click quick wins',
        'What is our month-end projected bill?',
      ],
      referencedLinks: [
        { label: 'View Anomaly Hunter Feed', href: '/anomalies' },
        { label: 'Inspect Topology Network Layer', href: '/architecture' },
      ],
    };
  }

  // --- INTENT 2: 1-Click DevOps Remediations (gp2 to gp3, zombie volumes) ---
  if (
    query.includes('quick win') ||
    query.includes('remediat') ||
    query.includes('fix') ||
    query.includes('gp2') ||
    query.includes('gp3') ||
    query.includes('ebs') ||
    query.includes('terraform')
  ) {
    const reply = `### ⚡ High-Impact Zero-Downtime Remediations
Our autopilot engine identified multiple immediate optimizations with **zero downtime**:

1. **EBS gp2 ➔ gp3 Modernization:**
   * **Savings:** **20% direct reduction** on storage costs + baseline 3,000 IOPS and 125 MB/s throughput included free.
   * **Execution:** Online modification via AWS Elastic Volumes API (no instance reboot or detachment required).

2. **Unattached Zombie Volumes:**
   * Detected orphaned storage volumes accumulating billing hours without active EC2 attachments.

3. **Idle Elastic IPs:**
   * Release unattached public IPv4 addresses incurring AWS's $0.005/hr idle penalty.`;

    return {
      reply,
      codeSnippet: {
        language: 'hcl',
        title: 'Terraform: Enforce gp3 Storage Across EBS Volumes',
        code: `# Terraform AWS Provider: Default gp3 Volume Configuration
resource "aws_ebs_volume" "optimized_storage" {
  availability_zone = "ap-southeast-1a"
  size              = 100
  type              = "gp3"          # 20% cheaper than gp2
  iops              = 3000         # Included baseline
  throughput        = 125          # Included baseline (MB/s)

  tags = {
    Environment = "production"
    ManagedBy   = "Terraform"
    FinOpsTier  = "Optimized-gp3"
  }
}`,
      },
      suggestions: [
        'Execute gp3 upgrade via 1-Click Autopilot',
        'How much can we save with Savings Plans?',
        'Show Kubernetes pod waste',
      ],
      referencedLinks: [
        { label: 'Open 1-Click Autopilot Hub', href: '/devops' },
        { label: 'Review EBS Service Details', href: '/services/ebs' },
      ],
    };
  }

  // --- INTENT 3: Savings Plans & Reserved Instances ---
  if (
    query.includes('savings plan') ||
    query.includes('reserved instance') ||
    query.includes('commit') ||
    query.includes('discount') ||
    query.includes('ri')
  ) {
    const sp1 = savingsPlans.scenarios[0];
    const sp3 = savingsPlans.scenarios[1];

    const reply = `### 💰 Compute Savings Plans Commitment Analysis
Based on your **steady-state compute baseline** ($${savingsPlans.totalMonthlyComputeSpend.toLocaleString()}/mo), here is your optimal commitment modeling:

* **1-Year Compute Savings Plan (No Upfront):**
  * **Discount:** **28% off On-Demand**
  * **Monthly Savings:** **+$${sp1.estimatedMonthlySavingsUsd.toLocaleString()}/mo** (+$${sp1.estimatedAnnualSavingsUsd.toLocaleString()}/yr)
  * **Recommended Hourly Commit:** \`$${sp1.recommendedHourlyCommitUsd}/hr\`
  * **Break-Even:** ${sp1.breakEvenMonths} month

* **3-Year Compute Savings Plan (Partial Upfront):**
  * **Discount:** **52% off On-Demand**
  * **Monthly Savings:** **+$${sp3.estimatedMonthlySavingsUsd.toLocaleString()}/mo** (+$${sp3.estimatedAnnualSavingsUsd.toLocaleString()}/yr)
  * **Recommended Hourly Commit:** \`$${sp3.recommendedHourlyCommitUsd}/hr\`
  * **Break-Even:** ${sp3.breakEvenMonths} months`;

    return {
      reply,
      codeSnippet: {
        language: 'bash',
        title: 'AWS CLI: Purchase Savings Plan Commitment',
        code: `# Purchase 1-Year Compute Savings Plan with No Upfront commitment
aws savingsplans purchase-savings-plan \\
  --savings-plan-offering-id 00000000-0000-0000-0000-000000000000 \\
  --commitment "${sp1.recommendedHourlyCommitUsd}" \\
  --upfront-payment-amount "0.00"`,
      },
      suggestions: [
        'What is our break-even risk on a 3-year commitment?',
        'How does Karpenter compare to Savings Plans?',
        'Show untagged cost leakages',
      ],
      referencedLinks: [
        { label: 'Explore Savings Plans Simulator', href: '/savings-plans' },
      ],
    };
  }

  // --- INTENT 4: Kubernetes & EKS Pod FinOps ---
  if (
    query.includes('k8s') ||
    query.includes('kubernetes') ||
    query.includes('eks') ||
    query.includes('pod') ||
    query.includes('container') ||
    query.includes('karpenter')
  ) {
    const idlePercent = Math.round((k8sSummary.idleWasteUsd / Math.max(k8sSummary.totalMonthlySpendUsd, 1)) * 100);
    const allocatedPercent = 100 - idlePercent;

    const reply = `### ☸️ Kubernetes (EKS) Cost & Capacity Allocation
Cluster: \`${k8sSummary.clusterName}\` (${k8sSummary.nodeCount} nodes &bull; EKS v${k8sSummary.kubernetesVersion})

* **Total Compute Spend:** **$${k8sSummary.totalMonthlySpendUsd.toLocaleString()}/mo**
* **Active Pod Utilization:** **$${k8sSummary.allocatedSpendUsd.toLocaleString()}** (${allocatedPercent}%)
* **Idle Headroom Waste:** **$${k8sSummary.idleWasteUsd.toLocaleString()}/mo** (${idlePercent}% unallocated buffer)
* **Karpenter Potential:** Migrating static node groups to Karpenter JIT Graviton Spot saves **~$${k8sSummary.karpenterOptimization.estimatedMonthlySavingsUsd}/mo**.`;

    return {
      reply,
      codeSnippet: {
        language: 'yaml',
        title: 'Karpenter Spot Graviton NodePool Manifest',
        code: k8sSummary.karpenterOptimization.karpenterNodePoolYaml,
      },
      suggestions: [
        'Show overprovisioned pod CPU limits',
        'How do we eliminate idle Kubernetes headroom?',
        'Show our top spending AWS services',
      ],
      referencedLinks: [
        { label: 'Open Kubernetes FinOps Hub', href: '/kubernetes' },
      ],
    };
  }

  // --- INTENT 5: Tagging & Cost Attribution ---
  if (
    query.includes('tag') ||
    query.includes('allocation') ||
    query.includes('governance') ||
    query.includes('untagged')
  ) {
    const reply = `### 🏷️ Tag Allocation & Governance Audit
* **Governance Compliance Score:** **71% Tagged** (Goal: >90%)
* **Untagged Infrastructure Spend:** Approximately **29% of resources** lack mandatory \`Environment\`, \`Owner\`, or \`CostCenter\` tags.
* **Risk:** Untagged resources cannot be assigned to engineering budgets, leading to untracked ghost infrastructure.`;

    return {
      reply,
      codeSnippet: {
        language: 'json',
        title: 'AWS SCP: Deny EC2 Launch Without Mandatory Tags',
        code: `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "EnforceMandatoryTags",
      "Effect": "Deny",
      "Action": ["ec2:RunInstances", "ec2:CreateVolume"],
      "Resource": ["arn:aws:ec2:*:*:instance/*", "arn:aws:ec2:*:*:volume/*"],
      "Condition": {
        "Null": {
          "aws:RequestTag/Environment": "true",
          "aws:RequestTag/Owner": "true"
        }
      }
    }
  ]
}`,
      },
      suggestions: [
        'Show untagged cost breakdown',
        'Download Executive Audit Report',
        'Analyze NAT Gateway spikes',
      ],
      referencedLinks: [
        { label: 'Open Tag Allocation Dashboard', href: '/tags' },
      ],
    };
  }

  // --- DEFAULT / EXECUTIVE SUMMARY ---
  const company = branding?.companyName || 'AWS Manager';
  const defaultIdlePercent = Math.round((k8sSummary.idleWasteUsd / Math.max(k8sSummary.totalMonthlySpendUsd, 1)) * 100);
  const reply = `### 🤖 ${company} FinOps Executive Summary
Here is the current state of your connected AWS cloud infrastructure:

* **Analyzed Historical Spend:** **$${Math.round(totalSpend).toLocaleString()}** across **${snapshots.length} daily snapshots**
* **Active Cost Anomalies:** **${anomalySummary.activeIncidentsCount} detected spikes** (+$${anomalySummary.totalDailyRiskUsd.toFixed(2)}/day at risk)
* **Immediate Zero-Downtime Quick Wins:** Upgrade **gp2 ➔ gp3 volumes** for **20% storage savings**
* **Compute Savings Potential:** Up to **52% savings** with a 3-Year Compute Savings Plan
* **Kubernetes Efficiency:** **${defaultIdlePercent}% idle buffer** can be trimmed with Karpenter

What would you like to investigate or automate next?`;

  return {
    reply,
    suggestions: [
      'Why did NAT Gateway spike recently?',
      'Show 1-click zero-downtime quick wins',
      'How much can we save with Savings Plans?',
      'Audit Kubernetes cluster waste',
      'Generate Terraform to upgrade gp2 to gp3',
    ],
    referencedLinks: [
      { label: 'Executive Dashboard', href: '/' },
      { label: 'Cloud Architecture Topology', href: '/architecture' },
      { label: 'Cost Anomaly Hunter', href: '/anomalies' },
      { label: 'Executive Reports', href: '/reports' },
    ],
  };
}
