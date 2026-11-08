/**
 * Greenfield Architecture Blueprint Generator (Option 2)
 *
 * Provides opinionated, battle-tested AWS architecture designs, service combinations,
 * milestone cost forecasts, and production-ready Terraform blueprints for new projects.
 */

export interface ArchitectureArchetype {
  id: 'saas' | 'ai_rag' | 'mobile_backend' | 'event_driven' | 'general';
  title: string;
  tagline: string;
  bestServiceCombo: Array<{
    layer: string;
    recommendedService: string;
    whyThisService: string;
    avoidInstead: string;
    monthlyCostEst: string;
  }>;
  costProjections: {
    prototype: string; // 0 - 500 users
    growth: string;    // 500 - 10,000 users
    scale: string;     // 10,000+ users
  };
  devopsTrapsToAvoid: string[];
  terraformCode: string;
}

export const ARCHITECTURE_ARCHETYPES: Record<string, ArchitectureArchetype> = {
  saas: {
    id: 'saas',
    title: 'Modern Cloud-Native SaaS Platform',
    tagline: 'High-velocity, zero-ops architecture for multi-tenant web applications and B2B SaaS.',
    bestServiceCombo: [
      {
        layer: 'Frontend & Static Assets',
        recommendedService: 'Amazon CloudFront + S3 (or AWS Amplify Hosting)',
        whyThisService: 'Global edge caching, automatic TLS, zero compute costs when idle. Near-zero billing under 50k visitors.',
        avoidInstead: 'Running Next.js server on an always-on EC2 instance ($15–$40/mo idle waste).',
        monthlyCostEst: '$0.50 – $3.00/mo',
      },
      {
        layer: 'Backend API & Compute',
        recommendedService: 'AWS App Runner (or ECS Fargate on AWS Graviton3)',
        whyThisService: 'Fully managed container runtime with automatic load balancing, zero server maintenance, and scale-to-zero / auto-scaling.',
        avoidInstead: 'Managing an Amazon EKS (Kubernetes) cluster ($73/mo flat control plane fee before adding EC2 nodes).',
        monthlyCostEst: '$12.00 – $45.00/mo',
      },
      {
        layer: 'Relational Database',
        recommendedService: 'Amazon Aurora Serverless v2 (PostgreSQL or MySQL)',
        whyThisService: 'Scales ACUs dynamically in fractions of a second during traffic bursts, auto-pauses, and provides automated snapshots.',
        avoidInstead: 'Over-provisioning a multi-AZ `db.r5.xlarge` instance ($350+/mo) on day one.',
        monthlyCostEst: '$25.00 – $70.00/mo',
      },
      {
        layer: 'Asynchronous Tasks & Queues',
        recommendedService: 'Amazon SQS + AWS Lambda',
        whyThisService: 'Serverless background workers. Charges $0.00 when queues are empty; scales to thousands of concurrent executions.',
        avoidInstead: 'Running self-managed Celery/RabbitMQ on dedicated EC2 virtual machines.',
        monthlyCostEst: '$0.00 – $5.00/mo',
      },
      {
        layer: 'Networking & Egress Safety',
        recommendedService: 'VPC with S3 Gateway Endpoint (Zero Cost)',
        whyThisService: 'Keeps all internal S3 data access on the private AWS network, bypassing expensive NAT Gateway processing fees ($0.045/GB).',
        avoidInstead: 'Routing internal database backups or file uploads through a NAT Gateway.',
        monthlyCostEst: '$0.00 (100% Free)',
      },
    ],
    costProjections: {
      prototype: '$15 – $35 / month (Free Tier offsets most charges)',
      growth: '$85 – $180 / month (Handles 1,000–10,000 active users)',
      scale: '$350 – $750 / month (10,000–100,000 active users with read replicas)',
    },
    devopsTrapsToAvoid: [
      'Avoid launching AWS NAT Gateways if your containers do not need public outbound access; use VPC Endpoints instead.',
      'Never deploy an Amazon EKS Kubernetes cluster for an early-stage startup unless mandated by existing multi-cloud tooling.',
      'Configure S3 Intelligent-Tiering immediately on upload buckets to prevent cold files from sitting in standard storage.',
    ],
    terraformCode: `terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

variable "aws_region" {
  default = "us-east-1"
}

variable "project_name" {
  default = "saas-app"
}

# 1. Zero-Cost VPC Gateway Endpoint for S3
resource "aws_vpc" "main" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  enable_dns_support   = true
  tags = { Name = "\${var.project_name}-vpc" }
}

resource "aws_vpc_endpoint" "s3" {
  vpc_id          = aws_vpc.main.id
  service_name    = "com.amazonaws.\${var.aws_region}.s3"
  route_table_ids = [aws_vpc.main.default_route_table_id]
}

# 2. Managed App Runner Service (Scale-to-Zero Container)
resource "aws_apprunner_service" "api" {
  service_name = "\${var.project_name}-api"

  source_configuration {
    image_repository {
      image_identifier      = "public.ecr.aws/aws-containers/hello-app-runner:latest"
      image_repository_type = "ECR_PUBLIC"
    }
    auto_deployments_enabled = true
  }

  instance_configuration {
    cpu    = "1024" # 1 vCPU
    memory = "2048" # 2 GB
  }
}

# 3. Amazon Aurora Serverless v2 Cluster
resource "aws_rds_cluster" "db" {
  cluster_identifier = "\${var.project_name}-db-cluster"
  engine             = "aurora-postgresql"
  engine_mode        = "provisioned"
  engine_version     = "16.1"
  database_name      = "appdb"
  master_username    = "dbadmin"
  manage_master_user_password = true

  serverlessv2_scaling_configuration {
    min_capacity = 0.5 # Min 0.5 ACU (~$0.06/hour)
    max_capacity = 4.0 # Max 4.0 ACU during bursts
  }

  skip_final_snapshot = true
}

resource "aws_rds_cluster_instance" "db_instance" {
  cluster_identifier = aws_rds_cluster.db.id
  instance_class     = "db.serverless"
  engine             = aws_rds_cluster.db.engine
  engine_version     = aws_rds_cluster.db.engine_version
}

# 4. Asynchronous Task Queue
resource "aws_sqs_queue" "jobs" {
  name                      = "\${var.project_name}-jobs"
  message_retention_seconds = 86400 # 24 hours
}`,
  },

  ai_rag: {
    id: 'ai_rag',
    title: 'AI, LLM & Retrieval-Augmented Generation (RAG) Architecture',
    tagline: 'Cost-optimized generative AI pipeline with vector search, document indexing, and managed inference.',
    bestServiceCombo: [
      {
        layer: 'Foundation Model & LLM API',
        recommendedService: 'Amazon Bedrock (Claude 3.5 Sonnet / Llama 3)',
        whyThisService: 'Pay-per-token API with zero infrastructure to provision, patch, or keep warm. Up to 90% cheaper than maintaining GPU instances 24/7.',
        avoidInstead: 'Spinning up a `p4d.24xlarge` or `g5.2xlarge` EC2 instance on-demand ($1,000–$8,000/mo).',
        monthlyCostEst: '$5.00 – $50.00/mo (token-based)',
      },
      {
        layer: 'Vector Database & Embeddings',
        recommendedService: 'Amazon Aurora PostgreSQL with pgvector (or OpenSearch Serverless)',
        whyThisService: 'Native cosine similarity and vector search alongside relational metadata in a single transactional database.',
        avoidInstead: 'Provisioning multi-node Pinecone enterprise clusters or high-end dedicated Elasticsearch clusters before finding product-market fit.',
        monthlyCostEst: '$25.00 – $65.00/mo',
      },
      {
        layer: 'Document Storage & Ingestion',
        recommendedService: 'Amazon S3 + SQS + Lambda Async Chunker',
        whyThisService: 'Event-driven document processing. When a PDF or text file hits S3, Lambda extracts text and embeds vectors in parallel, paying only per millisecond.',
        avoidInstead: 'Synchronous API parsing that times out API Gateway requests (29s hard limit).',
        monthlyCostEst: '$1.00 – $10.00/mo',
      },
      {
        layer: 'RAG Application API',
        recommendedService: 'AWS App Runner (Python FastAPI / LangChain)',
        whyThisService: 'Fast container deployment with built-in concurrency and HTTPS endpoint out of the box.',
        avoidInstead: 'Self-hosted Docker instances on unmanaged EC2 servers.',
        monthlyCostEst: '$15.00 – $40.00/mo',
      },
    ],
    costProjections: {
      prototype: '$20 – $45 / month (Testing & initial document library)',
      growth: '$95 – $250 / month (5,000–25,000 user queries/day with cached embeddings)',
      scale: '$400 – $1,200 / month (Enterprise volume with provisioned throughput)',
    },
    devopsTrapsToAvoid: [
      'Cache frequent embedding calculations in Redis/DynamoDB to avoid re-paying Bedrock token fees for identical queries.',
      'Chunk documents into 500-1000 token segments; sending entire 50-page PDFs into the LLM context window burns token budgets instantly.',
      'Use Bedrock Guardrails to prevent prompt injection and filter toxic responses at the platform level.',
    ],
    terraformCode: `terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.0" }
  }
}

# 1. Document Ingestion S3 Bucket
resource "aws_s3_bucket" "knowledge_base" {
  bucket_prefix = "rag-docs-"
}

resource "aws_s3_bucket_server_side_encryption_configuration" "kb_enc" {
  bucket = aws_s3_bucket.knowledge_base.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

# 2. Aurora PostgreSQL with pgvector extension enabled
resource "aws_rds_cluster" "rag_db" {
  cluster_identifier = "rag-vector-cluster"
  engine             = "aurora-postgresql"
  engine_mode        = "provisioned"
  engine_version     = "16.1"
  database_name      = "vectordb"
  master_username    = "vectoradmin"
  manage_master_user_password = true

  serverlessv2_scaling_configuration {
    min_capacity = 0.5
    max_capacity = 2.0
  }

  skip_final_snapshot = true
}

resource "aws_rds_cluster_instance" "rag_db_instance" {
  cluster_identifier = aws_rds_cluster.rag_db.id
  instance_class     = "db.serverless"
  engine             = aws_rds_cluster.rag_db.engine
}

# 3. IAM Role for Bedrock Access from App Runner
resource "aws_iam_role" "app_runner_bedrock" {
  name = "apprunner-bedrock-access"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action    = "sts:AssumeRole"
      Effect    = "Allow"
      Principal = { Service = "tasks.apprunner.amazonaws.com" }
    }]
  })
}

resource "aws_iam_role_policy" "bedrock_invoke" {
  name = "bedrock-invoke-policy"
  role = aws_iam_role.app_runner_bedrock.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"]
      Resource = "*"
    }]
  })
}`,
  },

  mobile_backend: {
    id: 'mobile_backend',
    title: 'High-Throughput Mobile & IoT Backend',
    tagline: 'Low-latency serverless architecture designed for mobile APIs, push notifications, and global scale.',
    bestServiceCombo: [
      {
        layer: 'API Gateway & Ingress',
        recommendedService: 'Amazon API Gateway (HTTP API v2)',
        whyThisService: '$1.00/M requests (71% cheaper than REST API v1), sub-10ms baseline overhead, native JWT/OIDC authentication.',
        avoidInstead: 'API Gateway REST API v1 ($3.50/M) with unnecessary enterprise caching enabled.',
        monthlyCostEst: '$2.00 – $15.00/mo',
      },
      {
        layer: 'Primary Database',
        recommendedService: 'Amazon DynamoDB (On-Demand Mode)',
        whyThisService: 'Single-digit millisecond latency at any scale. On-demand billing charges $0.00 when the app is quiet.',
        avoidInstead: 'Spinning up a relational DB with connection pooling issues from thousands of mobile clients.',
        monthlyCostEst: '$1.00 – $25.00/mo',
      },
      {
        layer: 'Authentication & User Sync',
        recommendedService: 'AWS Cognito User Pools',
        whyThisService: 'First 50,000 monthly active users (MAUs) are completely free. Supports Apple Sign-In and Google Sign-In out of the box.',
        avoidInstead: 'Building and maintaining a custom auth server with bcrypt password hashing on EC2.',
        monthlyCostEst: '$0.00 (Under 50k MAUs)',
      },
      {
        layer: 'Media Storage & CDN',
        recommendedService: 'Amazon S3 + CloudFront with Pre-Signed URLs',
        whyThisService: 'Direct mobile upload via pre-signed S3 URLs bypasses the API Gateway 10MB payload limit and saves compute fees.',
        avoidInstead: 'Streaming large image/video bytes directly through Lambda functions.',
        monthlyCostEst: '$5.00 – $20.00/mo',
      },
    ],
    costProjections: {
      prototype: '$5 – $20 / month (Zero-idle cost across all tiers)',
      growth: '$45 – $120 / month (50,000 active mobile users)',
      scale: '$250 – $600 / month (250,000+ active mobile users)',
    },
    devopsTrapsToAvoid: [
      'Always upload media using S3 Pre-Signed URLs; never proxy multi-megabyte photo uploads through API Gateway and Lambda.',
      'Use DynamoDB On-Demand capacity during launch to avoid 429 ProvisionedThroughputExceeded errors, then switch to provisioned with auto-scaling once traffic patterns stabilize.',
    ],
    terraformCode: `terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.0" }
  }
}

# 1. DynamoDB On-Demand Table (Zero Idle Cost)
resource "aws_dynamodb_table" "users_and_data" {
  name         = "mobile-app-data"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "PK"
  range_key    = "SK"

  attribute {
    name = "PK"
    type = "S"
  }
  attribute {
    name = "SK"
    type = "S"
  }

  point_in_time_recovery {
    enabled = true
  }
}

# 2. HTTP API Gateway v2 (71% Cheaper than REST)
resource "aws_apigatewayv2_api" "mobile_http_api" {
  name          = "mobile-backend-api"
  protocol_type = "HTTP"
  cors_configuration {
    allow_origins = ["*"]
    allow_methods = ["GET", "POST", "PUT", "DELETE"]
    allow_headers = ["Authorization", "Content-Type"]
  }
}

# 3. AWS Cognito User Pool (First 50k MAUs Free)
resource "aws_cognito_user_pool" "pool" {
  name = "mobile-user-pool"
  auto_verified_attributes = ["email"]
  username_attributes      = ["email"]
}`,
  },
};

/**
 * Detects if a user query is asking for new project architecture design,
 * service combinations, or greenfield stack recommendations.
 */
export function isGreenfieldArchitectureQuery(query: string): boolean {
  const q = query.toLowerCase();

  // Explicit architectural and system planning keywords
  const hasArchKeyword =
    q.includes('architecture') ||
    q.includes('architect') ||
    q.includes('design') ||
    q.includes('blueprint') ||
    q.includes('stack') ||
    q.includes('service combo') ||
    q.includes('best aws') ||
    q.includes('greenfield') ||
    q.includes('new project') ||
    q.includes('how to build') ||
    q.includes('what should i use') ||
    q.includes('start project') ||
    q.includes('starting a project') ||
    q.includes('setup system');

  // Workload archetype keywords
  const hasWorkloadKeyword =
    q.includes('saas') ||
    q.includes('rag') ||
    q.includes('llm') ||
    q.includes('ai') ||
    q.includes('mobile') ||
    q.includes('backend') ||
    q.includes('ecommerce') ||
    q.includes('e-commerce') ||
    q.includes('webapp') ||
    q.includes('web app') ||
    q.includes('microservice');

  // Building or planning action keywords
  const hasActionKeyword =
    q.includes('plan') ||
    q.includes('planning') ||
    q.includes('build') ||
    q.includes('building') ||
    q.includes('design') ||
    q.includes('designing') ||
    q.includes('setup') ||
    q.includes('create') ||
    q.includes('suggest') ||
    q.includes('recommend') ||
    q.includes('need') ||
    q.includes('want');

  return hasArchKeyword || (hasWorkloadKeyword && hasActionKeyword);
}

import { runFullArchitectPipeline } from '@/lib/architect/pipeline-orchestrator';

/**
 * Generates an end-to-end Greenfield Architecture Blueprint response
 * using the 3-Step "Dot-Connecting" Pipeline & Multi-Agent Inference Engine.
 */
export function generateGreenfieldBlueprint(query: string, region: string = 'us-east-1', accountId: string = '123456789012') {
  // Execute the 3-Step Pipeline: Semantic Parser -> Multi-Agent Inference -> Dual Compiler
  const pipelineResult = runFullArchitectPipeline({
    prompt: query,
    region,
    accountId,
  });

  const { step1_metaState: meta, step2_multiAgentInference: agents, step3_compiledBlueprint: compiled } = pipelineResult;

  const componentRows = agents.topologyComponents
    .map(
      (c) =>
        `| **${c.category.toUpperCase()}** | **\`${c.service}\`** | ${c.specs} | \`${c.securityControls.join(', ')}\` | **$${c.monthlyCostUsd.toFixed(2)}/mo** |`
    )
    .join('\n');

  const deterministicRules = agents.deterministicRuleAudit.checks
    .slice(0, 5)
    .map((c) => `* ✅ **${c.rule}:** ${c.description}`)
    .join('\n');

  const reply = `### 🏛️ Virtual Principal Cloud Architect: ${compiled.title}
* **Design Summary:** ${meta.promptSummary}
* **Deployment Target:** AWS Global / Primary Region (\`${region}\`) &bull; **Target SLA:** \`${meta.targetSlaPercent}%\`
* **Compliance Standards Enforced:** \`${meta.regulatoryBaselines.join(', ') || 'SOC2 Baseline'}\`

---

#### 1️⃣ Natural Semantic Parser (Architecture JSON Meta-State):
* **Workload Type:** \`${meta.workloadType}\` &bull; **Scale Tier:** \`${meta.targetScaleTier.toUpperCase()}\`
* **Traffic Criteria:** ~${meta.traffic.dailyActiveUsers.toLocaleString()} DAU &bull; ~${meta.traffic.peakQps} Peak QPS &bull; ${meta.traffic.concurrency} concurrent connections
* **Data Retention:** ${meta.dataRetentionRequirements.hotStorageDays}d hot / ${meta.dataRetentionRequirements.coldArchiveDays}d cold archive

---

#### 2️⃣ Multi-Agent Inference Engine Validation:
* 🛡️ **${agents.securityAgent.agentName} (${agents.securityAgent.verdict}):** ${agents.securityAgent.rationale}
* 🗄️ **${agents.databaseAgent.agentName} (${agents.databaseAgent.verdict}):** ${agents.databaseAgent.rationale}
* ⚡ **${agents.devopsAgent.agentName} (${agents.devopsAgent.verdict}):** ${agents.devopsAgent.rationale}

##### 🔒 Deterministic Rule Engine Audit (${agents.deterministicRuleAudit.passedChecksCount} Passed Checks):
${deterministicRules}

---

#### 3️⃣ Validated Architecture Topology & Bill of Materials:
| Layer | Service | Provisioning Specs | Security & High-Availability | Estimated Spend |
|---|---|---|---|---|
${componentRows}

---

#### 📊 System Architecture Diagram:
\`\`\`mermaid
${compiled.systemArchitectureMermaid}
\`\`\`

---

#### 🗄️ Entity-Relationship Diagram (ERD):
\`\`\`mermaid
${compiled.erdMermaid}
\`\`\`

---

#### 💰 Milestone FinOps Run-Rate & Cost Checkpoint:
* **Stage 1 (Prototype / MVP - 0 to 500 users):** **${compiled.costCheckpoint.prototypeMonthlyUsd}**
* **Stage 2 (Growth / Traction - 1k to 10k users):** **${compiled.costCheckpoint.growthMonthlyUsd}**
* **Stage 3 (Scale / Enterprise - 10k+ users):** **${compiled.costCheckpoint.scaleMonthlyUsd}**
* **Active Infrastructure Run-Rate:** **$${compiled.costCheckpoint.totalActiveMonthlyRunRateUsd.toFixed(2)} / month**

---

#### 🚀 Deployable Infrastructure-as-Code (Terraform \`main.tf\`):
You can copy this verified Terraform HCL or deploy it through the **[1-Click Blueprint Exporter](/iac)**:`;

  return {
    reply,
    codeSnippet: {
      language: 'hcl',
      title: `${compiled.title} - Terraform Foundation (main.tf)`,
      code: compiled.terraformCode.mainTf,
    },
    suggestions: [
      'Export Terraform variables.tf & outputs.tf',
      'Explain the Database ERD relationships in detail',
      'How to connect GitHub Actions CI/CD to this architecture?',
      'Check SOC2 / HIPAA compliance audit baselines',
    ],
    referencedLinks: [
      { label: 'Interactive Architecture Visualizer', href: '/architecture' },
      { label: 'Database & RDS Studio', href: '/database-tuner' },
      { label: '1-Click Blueprint Exporter', href: '/iac' },
      { label: 'DevOps Autopilot Center', href: '/devops' },
    ],
    provider: 'finpilot-expert' as const,
    verifiedFacts: [
      { label: 'Workload Type', value: meta.workloadType, sourceApi: 'FinPilot Semantic Parser' },
      { label: 'Multi-Agent Verdict', value: agents.overallStatus, sourceApi: 'FinPilot Multi-Agent Inference' },
      { label: 'Growth Run-Rate', value: compiled.costCheckpoint.growthMonthlyUsd, sourceApi: 'AWS Pricing Calculator Verified' },
      { label: 'Well-Architected Score', value: `${compiled.wellArchitectedAudit.overallScore}%`, sourceApi: 'AWS Well-Architected Framework' },
    ],
  };
}
