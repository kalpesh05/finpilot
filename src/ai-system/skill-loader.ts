import fs from 'fs';
import path from 'path';
import { getConnectedAccountMemory } from './memory/memory-aggregator';
import { autoSynthesizeSkill, hasSkillOnDisk } from './skill-synthesizer';

interface ComposedAgentContext {
  systemPrompt: string;
  loadedSkills: string[];
  loadedActions: string[];
  activeRole: string;
}

// In-memory cache for static markdown files
const fileContentCache = new Map<string, string>();

function readFileSafe(relativeFilePath: string): string {
  if (fileContentCache.has(relativeFilePath)) {
    return fileContentCache.get(relativeFilePath)!;
  }
  const fullPath = path.join(process.cwd(), relativeFilePath);
  try {
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, 'utf-8');
      fileContentCache.set(relativeFilePath, content);
      return content;
    }
  } catch (err) {
    // fallback if file cannot be read
  }
  return '';
}

const SERVICE_KEYWORDS: Record<string, string[]> = {
  ec2: ['ec2', 'instance', 'graviton', 'm5', 'c5', 'r5', 't3', 't4g', 'burstable'],
  ecs: ['ecs', 'fargate', 'task definition', 'container service', 'fargate spot'],
  ecr: ['ecr', 'container registry', 'docker image', 'untagged', 'image digest'],
  route53: ['route53', 'route 53', 'dns', 'hosted zone', 'domain', 'nameserver'],
  'rds-aurora': ['rds', 'aurora', 'database', 'postgres', 'mysql', 'acu', 'serverless v2'],
  s3: ['s3', 'bucket', 'multipart', 'mpu', 'glacier', 'intelligent-tiering', 'storage class'],
  'eks-karpenter': ['eks', 'kubernetes', 'k8s', 'karpenter', 'nodepool', 'pod', 'node group'],
  'networking-nat': [
    'nat',
    'nat gateway',
    'vpc endpoint',
    'gateway endpoint',
    'cross-az',
    'egress',
    'ipv4',
    'ipv6',
    'dual-stack',
    'dualstack',
    'byoip',
    'elastic ip',
    'eip',
    'public ip',
    'eigw',
  ],
  eventbridge: ['eventbridge', 'scheduler', 'schedule', 'start/stop', 'cron', 'nightly'],
  lambda: ['lambda', 'serverless', 'gb-second', 'function', 'cold start'],
  dynamodb: ['dynamodb', 'nosql', 'wru', 'rru', 'partition key', 'ttl'],
  elasticache: ['elasticache', 'redis', 'memcached', 'cache'],
  ebs: ['ebs', 'volume', 'gp2', 'gp3', 'snapshot', 'unattached', 'zombie'],
  cloudfront: ['cloudfront', 'cdn', 'edge', 'priceclass', 'cache-control'],
  cloudwatch: ['cloudwatch', 'log group', 'logs', 'retention', 'metric alarm'],
};

// Recognized dynamic services that can be auto-synthesized
const DYNAMIC_SERVICES = ['kinesis', 'waf', 'opensearch', 'msk', 'redshift'];

/**
 * Dynamically builds a focused, modular agent context prompt based on user query and route.
 */
export async function composeModularAgentContext(
  tenantId: string,
  userQuery: string,
  activeRoute?: string
): Promise<ComposedAgentContext> {
  const queryLower = userQuery.toLowerCase();
  const loadedSkills: string[] = [];
  const loadedActions: string[] = [];

  // 1. Global Grounding Rules
  const agentsMd = readFileSafe('src/ai-system/AGENTS.md');

  // 2. Persona Role Selection
  const isDevOpsQuery = /terraform|iac|docker|deploy|schedule|stop|start|karpenter|kubernetes|restart|failover/i.test(queryLower);
  const activeRole = isDevOpsQuery ? 'Principal DevOps Architect' : 'FinOps Auditor';
  const roleMd = isDevOpsQuery
    ? readFileSafe('src/ai-system/agents/devops-architect.md')
    : readFileSafe('src/ai-system/agents/finops-auditor.md');

  // 3. Live Connected Account Memory (Ground Truth)
  const accountMemory = await getConnectedAccountMemory(tenantId);

  // 4. On-Demand Service Skill Resolution
  const serviceSkillSnippets: string[] = [];

  // Route-based hints
  if (activeRoute) {
    if (activeRoute.includes('kubernetes')) {
      const eksSkill = readFileSafe('src/ai-system/skills/services/eks-karpenter.md');
      if (eksSkill) {
        serviceSkillSnippets.push(eksSkill);
        loadedSkills.push('eks-karpenter');
      }
    } else if (activeRoute.includes('database') || activeRoute.includes('rds')) {
      const rdsSkill = readFileSafe('src/ai-system/skills/services/rds-aurora.md');
      if (rdsSkill) {
        serviceSkillSnippets.push(rdsSkill);
        loadedSkills.push('rds-aurora');
      }
    } else if (activeRoute.includes('cleanup') || activeRoute.includes('storage')) {
      const ebsSkill = readFileSafe('src/ai-system/skills/services/ebs.md');
      if (ebsSkill) {
        serviceSkillSnippets.push(ebsSkill);
        loadedSkills.push('ebs');
      }
    } else if (activeRoute.includes('edge') || activeRoute.includes('data-transfer')) {
      const natSkill = readFileSafe('src/ai-system/skills/services/networking-nat.md');
      if (natSkill) {
        serviceSkillSnippets.push(natSkill);
        loadedSkills.push('networking-nat');
      }
    }
  }

  // Keyword-based matching across core skills
  for (const [serviceKey, keywords] of Object.entries(SERVICE_KEYWORDS)) {
    if (keywords.some((kw) => queryLower.includes(kw))) {
      if (!loadedSkills.includes(serviceKey)) {
        const skillContent = readFileSafe(`src/ai-system/skills/services/${serviceKey}.md`);
        if (skillContent) {
          serviceSkillSnippets.push(skillContent);
          loadedSkills.push(serviceKey);
        }
      }
    }
  }

  // Self-learning dynamic service auto-synthesis check
  for (const dynService of DYNAMIC_SERVICES) {
    if (queryLower.includes(dynService)) {
      if (!loadedSkills.includes(dynService)) {
        const synthesized = await autoSynthesizeSkill(dynService);
        serviceSkillSnippets.push(synthesized);
        loadedSkills.push(`${dynService} (self-learned)`);
      }
    }
  }

  // Default fallback skill if none matched
  if (serviceSkillSnippets.length === 0) {
    const ec2Skill = readFileSafe('src/ai-system/skills/services/ec2.md');
    if (ec2Skill) {
      serviceSkillSnippets.push(ec2Skill);
      loadedSkills.push('ec2 (default)');
    }
  }

  // 5. Action Protocol Resolution
  const actionSnippets: string[] = [];

  // Mutation / Deletion / Blast Radius
  if (/delete|remove|destroy|terminate|clean|stop|resize|modify|what happens|impact/i.test(queryLower)) {
    const blastRadius = readFileSafe('src/ai-system/skills/actions/blast-radius-protocol.md');
    const rollback = readFileSafe('src/ai-system/skills/actions/rollback-guarantee.md');
    if (blastRadius) {
      actionSnippets.push(blastRadius);
      loadedActions.push('blast-radius-protocol');
    }
    if (rollback) {
      actionSnippets.push(rollback);
      loadedActions.push('rollback-guarantee');
    }
  }

  // Start / Stop Automation
  if (/schedule|start.*stop|stop.*start|off-hours|nightly|weekend|standby/i.test(queryLower)) {
    const schedSkill = readFileSafe('src/ai-system/skills/actions/schedule-automation.md');
    if (schedSkill) {
      actionSnippets.push(schedSkill);
      loadedActions.push('schedule-automation');
    }
  }

  // Terraform Scaffolding
  if (/terraform|iac|code|snippet|main\.tf|resource/i.test(queryLower)) {
    const tfSkill = readFileSafe('src/ai-system/skills/actions/terraform-scaffolding.md');
    if (tfSkill) {
      actionSnippets.push(tfSkill);
      loadedActions.push('terraform-scaffolding');
    }
  }

  // 6. Assemble Final Composed System Prompt
  const assembledPrompt = `
${agentsMd}

---
## ACTIVE AGENT PERSONA: ${activeRole}
${roleMd}

---
${accountMemory}

---
## DYNAMICALLY LOADED SERVICE SKILLS (ON-DEMAND)
${serviceSkillSnippets.join('\n\n---\n\n')}

${
  actionSnippets.length > 0
    ? `---
## ACTIVE ACTION-ORIENTED PROTOCOLS
${actionSnippets.join('\n\n---\n\n')}`
    : ''
}
`.trim();

  return {
    systemPrompt: assembledPrompt,
    loadedSkills,
    loadedActions,
    activeRole,
  };
}
