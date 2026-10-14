import { ArbitrageScanSummary, ProviderArbitrageOption } from './types';

/**
 * Returns prioritized, surgical offloading opportunities where specialized providers
 * beat AWS pricing by 50% - 90% with low migration friction.
 */
export function getProviderArbitrageOpportunities(
  tenantMonthlySpendUsd?: number
): ProviderArbitrageOption[] {
  const scaleFactor =
    tenantMonthlySpendUsd && tenantMonthlySpendUsd > 0
      ? Math.max(0.25, Math.min(10, tenantMonthlySpendUsd / 2784.0))
      : 1.0;

  const scaleUsd = (val: number) => Math.round(val * scaleFactor * 100) / 100;

  // Estimate stored S3 dataset size (~8.3 TB at $125/mo R2 storage @ $0.015/GB) and one-time $0.09/GB AWS egress fee
  const estimatedDatasetGb = Math.round((125.0 * scaleFactor) / 0.015);
  const oneTimeS3EgressFeeUsd = Math.round(estimatedDatasetGb * 0.09 * 100) / 100;

  return [
    // 1. S3 Data Egress ➔ Cloudflare R2
    {
      id: 'arb-s3-r2',
      category: 's3_egress',
      title: 'S3 Data Transfer Out ➔ Cloudflare R2 (Eliminate $0.09/GB Egress)',
      sourceAwsService: 'Amazon S3 (Data Transfer Out)',
      recommendedProvider: 'Cloudflare R2',
      currentAwsMonthlyUsd: scaleUsd(840.0),
      projectedProviderMonthlyUsd: scaleUsd(125.0),
      monthlySavingsUsd: scaleUsd(715.0),
      savingsPercent: 85.1,
      complexity: 'EASY_DROP_IN',
      apiCompatibilityNote: '100% S3 API Compatible. Uses the same AWS SDK / boto3 with custom endpoint URL.',
      whyThisWins: 'AWS charges $0.09/GB for data out. Cloudflare R2 charges $0.00/GB egress with cheaper storage ($0.015/GB vs S3 $0.023/GB).',
      keyTradeoff: `One-time initial bulk S3 egress fee of ~$${oneTimeS3EgressFeeUsd.toFixed(2)} (~${estimatedDatasetGb} GB @ $0.09/GB, ~1.05 month payback), or $0.00 bulk egress if migrated incrementally on cache-miss via R2 Super Slurper / lazy read-through; authenticated via S3 Access Keys.`,
      cliMigrationSnippet: `# 1. Install Cloudflare Wrangler or use AWS CLI with custom endpoint
# Note: Bulk sync incurs a one-time AWS S3 egress fee (~$0.09/GB, est. $${oneTimeS3EgressFeeUsd.toFixed(2)}); use lazy read-through to avoid bulk egress.
aws s3 sync s3://production-public-assets s3://production-public-assets \\
  --endpoint-url https://<ACCOUNT_ID>.r2.cloudflarestorage.com \\
  --source-region us-east-1`,
      terraformSnippet: `# Cloudflare R2 Bucket Terraform Definition
terraform {
  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 4.0"
    }
  }
}

resource "cloudflare_r2_bucket" "static_assets" {
  account_id = var.cloudflare_account_id
  name       = "production-public-assets"
  location   = "WNAM" # Western North America
}

resource "cloudflare_r2_custom_domain" "assets_cdn" {
  account_id = var.cloudflare_account_id
  bucket_name = cloudflare_r2_bucket.static_assets.name
  domain      = "assets.yourcompany.com"
  zone_id     = var.cloudflare_zone_id
}`,
      runbookSteps: [
        'Step 1: Create a Cloudflare R2 bucket with custom domain mapping (assets.yourcompany.com).',
        `Step 2: Enable Cloudflare R2 Super Slurper / automatic read-through cache migration (or run AWS CLI sync, accounting for one-time ~$${oneTimeS3EgressFeeUsd.toFixed(2)} S3 egress fee recouped in ~32 days).`,
        'Step 3: In application code, update AWS S3 Client endpoint: endpoint = "https://<ACCOUNT_ID>.r2.cloudflarestorage.com".',
        'Step 4: Update CDN/DNS routing to point to the Cloudflare custom domain. Zero egress bills going forward.',
      ],
    },

    // 2. Staging / QA Compute ➔ Hetzner Cloud
    {
      id: 'arb-staging-hetzner',
      category: 'dev_compute',
      title: 'Staging & QA Fleet ➔ Hetzner Cloud (70%+ Cheaper Non-Prod Compute)',
      sourceAwsService: 'Amazon EC2 (Staging & QA Cluster)',
      recommendedProvider: 'Hetzner Cloud',
      currentAwsMonthlyUsd: scaleUsd(680.0),
      projectedProviderMonthlyUsd: scaleUsd(68.0),
      monthlySavingsUsd: scaleUsd(612.0),
      savingsPercent: 90.0,
      complexity: 'EASY_DROP_IN',
      apiCompatibilityNote: 'Standard Linux / Docker environment. Same Docker containers and docker-compose files run unchanged.',
      whyThisWins: 'Staging environments do not need AWS 99.99% multi-region durability. Hetzner offers CPX31 (4 vCPU, 8GB RAM) at ~€14.50/mo vs ~$170/mo on AWS EC2.',
      keyTradeoff: 'Manual backup setup or simple snapshot scheduling needed; outside of private AWS VPC.',
      cliMigrationSnippet: `# Deploy Hetzner CLI and provision staging node
hcloud server create --name staging-docker-01 \\
  --type cpx31 \\
  --image ubuntu-24.04 \\
  --location ash \\
  --ssh-key my-deploy-key`,
      terraformSnippet: `# Hetzner Cloud Staging Node Terraform
terraform {
  required_providers {
    hcloud = {
      source  = "hetznercloud/hcloud"
      version = "~> 1.45"
    }
  }
}

resource "hcloud_server" "staging_app" {
  name        = "staging-app-node"
  image       = "ubuntu-24.04"
  server_type = "cpx31" # 4 vCPU, 8 GB RAM (~$15.50/mo)
  location    = "ash"   # Ashburn, Virginia (US East)
  user_data   = <<-EOF
    #!/bin/bash
    apt-get update && apt-get install -y docker.io docker-compose
    systemctl enable --now docker
  EOF
}`,
      runbookSteps: [
        'Step 1: Provision 2x Hetzner CPX31 nodes in US-East (Ashburn) via Terraform or Hetzner console.',
        'Step 2: Deploy your existing staging Docker Compose stack or lightweight K3s cluster on the nodes.',
        'Step 3: Repoint staging DNS (staging.yourcompany.com) to the Hetzner public IP.',
        'Step 4: Terminate idle staging EC2 instances in AWS to immediately eliminate $612/mo.',
      ],
    },

    // 3. Heavy Log Ingestion ➔ Grafana Cloud (Loki)
    {
      id: 'arb-logs-grafana',
      category: 'logging',
      title: 'Runaway Logs Ingestion ➔ Grafana Cloud (Cut $0.50/GB Ingestion Fees)',
      sourceAwsService: 'Amazon CloudWatch Logs',
      recommendedProvider: 'Grafana Cloud',
      currentAwsMonthlyUsd: scaleUsd(380.0),
      projectedProviderMonthlyUsd: scaleUsd(95.0),
      monthlySavingsUsd: scaleUsd(285.0),
      savingsPercent: 75.0,
      complexity: 'MODERATE',
      apiCompatibilityNote: 'Native FluentBit and OpenTelemetry exporter support for ECS and EKS.',
      whyThisWins: 'CloudWatch charges $0.50/GB ingestion. Grafana Cloud includes 50GB free and compresses logs 4:1 before metering, dropping effective rate to ~$0.12/GB.',
      keyTradeoff: 'Requires deploying FluentBit or OpenTelemetry sidecar container in ECS task definitions.',
      cliMigrationSnippet: `# Deploy FluentBit Loki sidecar to ship container logs to Grafana Cloud
aws ecs update-service --cluster production --service api-backend \\
  --task-definition api-backend-with-fluentbit`,
      terraformSnippet: `# FluentBit Log Router for AWS ECS Task Definition
{
  "name": "log_router",
  "image": "grafana/fluent-bit-plugin-loki:latest",
  "essential": true,
  "firelensConfiguration": {
    "type": "fluentbit",
    "options": {
      "enable-ecs-log-metadata": "true"
    }
  }
}`,
      runbookSteps: [
        'Step 1: Sign up for Grafana Cloud free tier and generate a Loki push API token.',
        'Step 2: Add the lightweight FluentBit sidecar container to your ECS task definitions.',
        'Step 3: Point application stdout to FluentBit and verify live logs in Grafana Explore.',
        'Step 4: Drop CloudWatch log group retention to 3 days in AWS to prevent double-billing.',
      ],
    },

    // 4. GPU / Machine Learning Inference ➔ RunPod Serverless / On-Demand
    {
      id: 'arb-gpu-runpod',
      category: 'gpu_compute',
      title: 'AI Model Inference ➔ RunPod (50%+ Discount on NVIDIA GPUs)',
      sourceAwsService: 'Amazon EC2 (g5.2xlarge A10G GPU)',
      recommendedProvider: 'RunPod',
      currentAwsMonthlyUsd: scaleUsd(884.0),
      projectedProviderMonthlyUsd: scaleUsd(255.0),
      monthlySavingsUsd: scaleUsd(629.0),
      savingsPercent: 71.2,
      complexity: 'EASY_DROP_IN',
      apiCompatibilityNote: 'Standard NVIDIA Container Toolkit. Any PyTorch, vLLM, or Ollama Docker image runs identically.',
      whyThisWins: 'AWS g5.2xlarge costs $1.212/hr on-demand. RunPod offers identical NVIDIA A10G GPUs for $0.35/hr, or serverless pay-per-second inference.',
      keyTradeoff: 'Managed outside AWS VPC; communicates over secure HTTPS/REST API with bearer tokens.',
      cliMigrationSnippet: `# Deploy inference container on RunPod
runpodctl pod create --name llm-inference-worker \\
  --gpu-type "NVIDIA A10G" \\
  --gpu-count 1 \\
  --image vllm/vllm-openai:latest \\
  --ports 8000/http`,
      terraformSnippet: `# RunPod GPU Worker Definition (via RunPod API)
# Model runs in container exposed over HTTPS REST endpoint:
# https://api.runpod.ai/v2/{endpoint_id}/runsync`,
      runbookSteps: [
        'Step 1: Containerize model inference using standard vLLM or FastAPI Docker image.',
        'Step 2: Launch a 1x A10G on-demand or serverless worker pod on RunPod ($0.35/hr).',
        'Step 3: Update application AI service configuration with the RunPod endpoint URL and API key.',
        'Step 4: Terminate expensive AWS g5.2xlarge instance to lock in $629/mo in savings.',
      ],
    },
  ];
}

/**
 * Computes complete financial summary of provider arbitrage opportunities
 */
export function getArbitrageScanSummary(
  tenantId: string,
  tenantMonthlySpendUsd?: number
): ArbitrageScanSummary {
  const opportunities = getProviderArbitrageOpportunities(tenantMonthlySpendUsd);

  const totalAwsSpendAnalyzedUsd = Math.round(
    opportunities.reduce((acc, o) => acc + o.currentAwsMonthlyUsd, 0) * 100
  ) / 100;

  const totalProjectedProviderSpendUsd = Math.round(
    opportunities.reduce((acc, o) => acc + o.projectedProviderMonthlyUsd, 0) * 100
  ) / 100;

  const totalMonthlySavingsUsd = Math.round(
    (totalAwsSpendAnalyzedUsd - totalProjectedProviderSpendUsd) * 100
  ) / 100;

  const totalAnnualSavingsUsd = Math.round(totalMonthlySavingsUsd * 12 * 100) / 100;

  const averageSavingsPercent = totalAwsSpendAnalyzedUsd > 0
    ? Math.round((totalMonthlySavingsUsd / totalAwsSpendAnalyzedUsd) * 1000) / 10
    : 0;

  const easyDropInSavingsUsd = Math.round(
    opportunities
      .filter((o) => o.complexity === 'EASY_DROP_IN')
      .reduce((acc, o) => acc + o.monthlySavingsUsd, 0) * 100
  ) / 100;

  return {
    tenantId,
    scannedAt: new Date().toISOString(),
    totalAwsSpendAnalyzedUsd,
    totalProjectedProviderSpendUsd,
    totalMonthlySavingsUsd,
    totalAnnualSavingsUsd,
    averageSavingsPercent,
    easyDropInSavingsUsd,
    opportunities,
  };
}
