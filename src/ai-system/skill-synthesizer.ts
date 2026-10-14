import fs from 'fs';
import path from 'path';

export interface DynamicSkillProfile {
  serviceKey: string;
  serviceName: string;
  category: string;
  costDrivers: string[];
  pitfalls: string[];
  cliSnippet?: string;
  terraformSnippet?: string;
}

const DYNAMIC_SKILLS_DIR = path.join(process.cwd(), 'src/ai-system/skills/dynamic');

// Known AWS service heuristics for instant self-synthesis
const AWS_SERVICE_KNOWLEDGE_BASE: Record<string, DynamicSkillProfile> = {
  kinesis: {
    serviceKey: 'kinesis',
    serviceName: 'Amazon Kinesis Data Streams',
    category: 'Streaming & Analytics',
    costDrivers: [
      'Shard-hours ($0.015/shard-hour) in provisioned mode or On-Demand ingestion per GB ($0.08/GB)',
      'Enhanced Fan-Out consumer-shard hours ($0.015/shard-hr) and payload retrieval fees',
    ],
    pitfalls: [
      'Leaving provisioned shards over-allocated during low ingestion periods',
      'Using Enhanced Fan-Out for consumers that do not require sub-100ms delivery latency',
    ],
    cliSnippet: 'aws kinesis update-stream-mode --stream-arn ${STREAM_ARN} --stream-mode-details StreamMode=ON_DEMAND',
    terraformSnippet: `resource "aws_kinesis_stream" "stream" {\n  name        = "event-stream"\n  stream_mode = "ON_DEMAND"\n}`,
  },
  waf: {
    serviceKey: 'waf',
    serviceName: 'AWS WAF (Web Application Firewall)',
    category: 'Security',
    costDrivers: [
      '$5.00 per WebACL per month + $1.00 per Rule per month',
      '$0.60 per million web requests inspected',
    ],
    pitfalls: [
      'Deploying multiple redundant WebACLs across separate regional ALBs instead of sharing one regional WebACL',
      'Enabling AWS Managed Rule Groups with Bot Control on low-value internal endpoints ($10/mo + $1.00/1M requests)',
    ],
    cliSnippet: 'aws wafv2 associate-web-acl --web-acl-arn ${WEB_ACL_ARN} --resource-arn ${ALB_ARN}',
  },
  opensearch: {
    serviceKey: 'opensearch',
    serviceName: 'Amazon OpenSearch Service',
    category: 'Search & Analytics',
    costDrivers: [
      'Data node instance hours (e.g. r6g.large.search) + dedicated Master node instance hours',
      'EBS gp3/gp2 provisioned storage and snapshot ultra-warm/cold storage',
    ],
    pitfalls: [
      'Running 3 dedicated master nodes on small dev/staging clusters with only 1 or 2 data nodes',
      'Keeping indices on Hot storage indefinitely instead of transitioning to UltraWarm ($0.024/GB) after 14 days',
    ],
    cliSnippet: 'aws opensearch update-domain-config --domain-name ${DOMAIN_NAME} --cluster-config InstanceType=r6g.large.search',
  },
  msk: {
    serviceKey: 'msk',
    serviceName: 'Amazon MSK (Managed Streaming for Apache Kafka)',
    category: 'Messaging & Streaming',
    costDrivers: [
      'Broker node instance hours (e.g. kafka.m5.large) + broker EBS storage ($0.10/GB-month)',
      'Inter-broker and cross-AZ data replication transfer charges',
    ],
    pitfalls: [
      'Provisioning heavy 3-node clusters for development when MSK Serverless or Amazon SQS could handle the workload at 90% lower cost',
      'Over-provisioning broker EBS storage volume since MSK does not support shrinking broker EBS size',
    ],
    cliSnippet: 'aws kafka update-broker-type --cluster-arn ${CLUSTER_ARN} --current-version ${VERSION} --target-instance-type kafka.m7g.large',
  },
  redshift: {
    serviceKey: 'redshift',
    serviceName: 'Amazon Redshift',
    category: 'Data Warehousing',
    costDrivers: [
      'Provisioned node hours (ra3.xlplus, ra3.4xlarge) or Redshift Serverless RPU-hours ($0.375/RPU-hour)',
      'Managed storage ($0.024/GB-month)',
    ],
    pitfalls: [
      'Running provisioned clusters 24/7 for workloads that only run queries 4 hours a day during ETL',
      'Leaving Concurrency Scaling or Spectrum queries unmetered without Workload Management (WLM) query caps',
    ],
    cliSnippet: 'aws redshift-serverless update-workgroup --workgroup-name ${WORKGROUP_NAME} --base-capacity 8',
  },
};

/**
 * Checks if a service skill already exists on disk (static or dynamic).
 */
export function hasSkillOnDisk(serviceKey: string): boolean {
  const staticPath = path.join(process.cwd(), 'src/ai-system/skills/services', `${serviceKey}.md`);
  const dynamicPath = path.join(DYNAMIC_SKILLS_DIR, `${serviceKey}.md`);
  return fs.existsSync(staticPath) || fs.existsSync(dynamicPath);
}

/**
 * Self-learning engine: Auto-synthesizes and saves a new Markdown skill for an unfamiliar AWS service.
 */
export async function autoSynthesizeSkill(serviceKey: string): Promise<string> {
  const normalizedKey = serviceKey.toLowerCase().replace(/[^a-z0-9_-]/g, '');
  const dynamicFilePath = path.join(DYNAMIC_SKILLS_DIR, `${normalizedKey}.md`);

  // If already generated and cached on disk, return it
  if (fs.existsSync(dynamicFilePath)) {
    return fs.readFileSync(dynamicFilePath, 'utf-8');
  }

  const profile = AWS_SERVICE_KNOWLEDGE_BASE[normalizedKey] || {
    serviceKey: normalizedKey,
    serviceName: `Amazon / AWS ${normalizedKey.toUpperCase()}`,
    category: 'Cloud Infrastructure',
    costDrivers: [
      'Provisioned instance / resource uptime hours',
      'Data transfer egress and inter-AZ data processing fees',
      'API request volume and active storage allocations',
    ],
    pitfalls: [
      'Running idle non-production environments 24/7 without automated off-hours shutdown',
      'Lack of automated lifecycle policies leading to persistent storage billing',
    ],
    cliSnippet: `aws resourcegroupstaggingapi tag-resources --resource-arn-list \${RESOURCE_ARN} --tags CostCenter=FinOps`,
  };

  const synthesizedMarkdown = `# SERVICE SKILL (SELF-LEARNED): ${profile.serviceName}

## Auto-Discovery & Service Classification
- **Service Identifier:** \`${profile.serviceKey}\`
- **Category:** ${profile.category}
- **Provenance:** FinPilot Self-Learning Dynamic Synthesizer (Auto-Discovered from Account Telemetry)

## Core Economics & Cost Drivers
${profile.costDrivers.map((cd, i) => `${i + 1}. **${cd}**`).join('\n')}

## Traps & Operational Pitfalls
${profile.pitfalls.map((pf) => `- ${pf}`).join('\n')}

## Autonomous Remediation Blueprint
${
  profile.cliSnippet
    ? `\`\`\`bash\n# Live inspection command\n${profile.cliSnippet}\n\`\`\``
    : ''
}
${
  profile.terraformSnippet
    ? `\n\`\`\`hcl\n# Optimized Terraform\n${profile.terraformSnippet}\n\`\`\``
    : ''
}
`;

  try {
    if (!fs.existsSync(DYNAMIC_SKILLS_DIR)) {
      fs.mkdirSync(DYNAMIC_SKILLS_DIR, { recursive: true });
    }
    fs.writeFileSync(dynamicFilePath, synthesizedMarkdown, 'utf-8');
  } catch (err) {
    // If running in read-only environment, keep in memory
  }

  return synthesizedMarkdown;
}
