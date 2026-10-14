export interface IacResourceChange {
  address: string;
  resourceType: string;
  action: 'create' | 'update' | 'delete' | 'no-op';
  currentMonthlyCost: number;
  projectedMonthlyCost: number;
  monthlyCostDelta: number;
  tags: Record<string, string>;
  specDetails: Record<string, any>;
}

export interface PolicyViolation {
  ruleId: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  message: string;
  resourceAddress: string;
  remediation: string;
}

export interface IacScanResult {
  toolType: 'terraform' | 'cloudformation' | 'cdk';
  projectName: string;
  status: 'passed' | 'warning' | 'blocked';
  currentMonthlyCost: number;
  projectedMonthlyCost: number;
  monthlyCostDelta: number;
  costChangePercent: number;
  counts: {
    created: number;
    updated: number;
    deleted: number;
    unchanged: number;
  };
  resourceChanges: IacResourceChange[];
  violations: PolicyViolation[];
  markdownPrComment: string;
}

// AWS Cost Benchmarks (Monthly 730h rates)
const EC2_MONTHLY_RATES: Record<string, number> = {
  't3.nano': 3.80,
  't3.micro': 7.60,
  't3.small': 15.20,
  't3.medium': 30.40,
  't3.large': 60.80,
  't3.xlarge': 121.60,
  't3.2xlarge': 243.20,
  't4g.nano': 3.07,
  't4g.micro': 6.13,
  't4g.small': 12.26,
  't4g.medium': 24.53,
  't4g.large': 49.06,
  't4g.xlarge': 98.11,
  'm5.large': 69.35,
  'm5.xlarge': 138.70,
  'm5.2xlarge': 277.40,
  'm6i.large': 70.08,
  'm6i.xlarge': 140.16,
  'c6g.medium': 24.82,
  'c6g.large': 49.64,
  'c6g.xlarge': 99.28,
  'r6g.large': 91.98,
  'r6g.xlarge': 183.96,
  'p3.2xlarge': 2233.80,
  'p3.8xlarge': 8935.20,
};

const RDS_MONTHLY_RATES: Record<string, number> = {
  'db.t3.micro': 12.41,
  'db.t3.small': 24.82,
  'db.t3.medium': 49.64,
  'db.t4g.micro': 10.95,
  'db.t4g.small': 21.90,
  'db.t4g.medium': 43.80,
  'db.m5.large': 124.10,
  'db.m5.xlarge': 248.20,
  'db.r6g.large': 154.76,
  'db.r6g.xlarge': 309.52,
};

function calculateResourceCost(type: string, spec: Record<string, any>): number {
  const normType = type.toLowerCase();

  // RDS Database
  if (normType.includes('db_instance') || normType.includes('rds') || normType === 'aws_db_instance' || normType === 'aws::rds::dbinstance') {
    const instClass = (spec.instance_class || spec.DBInstanceClass || 'db.t3.medium').toLowerCase();
    const base = RDS_MONTHLY_RATES[instClass] || 60.00;
    const multiAz = spec.multi_az === true || spec.MultiAZ === true;
    const allocatedStorage = Number(spec.allocated_storage || spec.AllocatedStorage || 20);
    const storageCost = allocatedStorage * 0.115;
    const total = (base * (multiAz ? 2 : 1)) + storageCost;
    return Number(total.toFixed(2));
  }

  // EC2 Instance
  if ((normType.includes('instance') && !normType.includes('db')) || normType === 'aws_instance' || normType === 'aws::ec2::instance') {
    const instType = (spec.instance_type || spec.InstanceType || 't3.medium').toLowerCase();
    const base = EC2_MONTHLY_RATES[instType] || 45.00;
    // Add root volume if specified
    const rootVolGb = spec.root_block_device?.volume_size || spec.BlockDeviceMappings?.[0]?.Ebs?.VolumeSize || 20;
    const rootVolType = (spec.root_block_device?.volume_type || spec.BlockDeviceMappings?.[0]?.Ebs?.VolumeType || 'gp3').toLowerCase();
    const rootVolRate = rootVolType === 'gp2' ? 0.10 : 0.08;
    const volCost = rootVolGb * rootVolRate;
    return Number((base + volCost).toFixed(2));
  }

  // EBS Volume
  if (normType.includes('volume') || normType === 'aws_ebs_volume' || normType === 'aws::ec2::volume') {
    const size = Number(spec.size || spec.Size || 50);
    const volType = (spec.type || spec.VolumeType || 'gp3').toLowerCase();
    const rate = volType === 'gp2' ? 0.10 : volType === 'gp3' ? 0.08 : volType.startsWith('io') ? 0.125 : 0.045;
    return Number((size * rate).toFixed(2));
  }

  // NAT Gateway
  if (normType.includes('nat_gateway') || normType === 'aws_nat_gateway' || normType === 'aws::ec2::natgateway') {
    return 36.90; // ~$32.40 base hourly + ~$4.50 data processing
  }

  // Load Balancer (ALB / NLB)
  if (normType.includes('lb') || normType.includes('load_balancer') || normType.includes('loadbalancer')) {
    return 22.50; // ~$16.20 base + ~$6.30 LCU
  }

  // S3 Bucket
  if (normType.includes('s3_bucket') || normType === 'aws_s3_bucket' || normType === 'aws::s3::bucket') {
    return 5.00; // Baseline storage & requests
  }

  // Lambda Function
  if (normType.includes('lambda_function') || normType === 'aws_lambda_function' || normType === 'aws::lambda::function') {
    return 3.50; // Standard compute tier
  }

  // Security Group / IAM / VPC (Zero direct cost)
  return 0.00;
}

/**
 * Parses Terraform Plan JSON, CloudFormation, or CDK Diff into structured changes
 */
export function parseIacInput(rawText: string): { toolType: 'terraform' | 'cloudformation' | 'cdk'; changes: IacResourceChange[] } {
  let parsedJson: any = null;
  let isJson = false;

  try {
    parsedJson = JSON.parse(rawText.trim());
    isJson = true;
  } catch {
    isJson = false;
  }

  // 1. Terraform Plan JSON format (standard from `terraform show -json tfplan.json`)
  if (isJson && parsedJson?.resource_changes && Array.isArray(parsedJson.resource_changes)) {
    const changes: IacResourceChange[] = [];
    for (const rc of parsedJson.resource_changes) {
      const actions: string[] = rc.change?.actions || [];
      let action: 'create' | 'update' | 'delete' | 'no-op' = 'no-op';

      if (actions.includes('create') && actions.includes('delete')) action = 'update';
      else if (actions.includes('create')) action = 'create';
      else if (actions.includes('delete')) action = 'delete';
      else if (actions.includes('update')) action = 'update';
      else if (actions.includes('no-op') || actions.includes('read')) action = 'no-op';

      const before = rc.change?.before || {};
      const after = rc.change?.after || {};
      const type = rc.type || 'unknown_resource';

      const currentMonthlyCost = action === 'create' ? 0 : calculateResourceCost(type, before);
      const projectedMonthlyCost = action === 'delete' ? 0 : calculateResourceCost(type, after);
      const monthlyCostDelta = Number((projectedMonthlyCost - currentMonthlyCost).toFixed(2));

      const tags = { ...(before.tags || {}), ...(after.tags || {}) };
      changes.push({
        address: rc.address || `${type}.${rc.name || 'res'}`,
        resourceType: type,
        action,
        currentMonthlyCost,
        projectedMonthlyCost,
        monthlyCostDelta,
        tags,
        specDetails: action === 'delete' ? before : after,
      });
    }
    return { toolType: 'terraform', changes };
  }

  // 2. CloudFormation Template JSON / YAML
  if (isJson && parsedJson?.Resources && typeof parsedJson.Resources === 'object') {
    const changes: IacResourceChange[] = [];
    for (const [resName, resDef] of Object.entries<any>(parsedJson.Resources)) {
      const type = resDef.Type || 'AWS::Generic::Resource';
      const props = resDef.Properties || {};
      const cost = calculateResourceCost(type, props);
      const tags: Record<string, string> = {};
      if (Array.isArray(props.Tags)) {
        props.Tags.forEach((t: any) => {
          if (t.Key && t.Value) tags[t.Key] = t.Value;
        });
      }

      changes.push({
        address: `${type}.${resName}`,
        resourceType: type,
        action: 'create',
        currentMonthlyCost: 0,
        projectedMonthlyCost: cost,
        monthlyCostDelta: cost,
        tags,
        specDetails: props,
      });
    }
    return { toolType: 'cloudformation', changes };
  }

  // 3. Fallback: Heuristic text parser (Terraform diff or CDK diff text)
  const changes: IacResourceChange[] = [];
  const lines = rawText.split('\n');

  let currentAddress = '';
  let currentType = '';
  let currentAction: 'create' | 'update' | 'delete' = 'create';

  for (const line of lines) {
    const trimmed = line.trim();
    // Terraform diff pattern: "+ resource \"aws_instance\" \"web\""
    const tfMatch = trimmed.match(/^([+\-~])\s+resource\s+"([^"]+)"\s+"([^"]+)"/);
    if (tfMatch) {
      const symbol = tfMatch[1];
      currentType = tfMatch[2];
      currentAddress = `${currentType}.${tfMatch[3]}`;
      currentAction = symbol === '+' ? 'create' : symbol === '-' ? 'delete' : 'update';

      const cost = calculateResourceCost(currentType, {});
      changes.push({
        address: currentAddress,
        resourceType: currentType,
        action: currentAction,
        currentMonthlyCost: currentAction === 'create' ? 0 : cost,
        projectedMonthlyCost: currentAction === 'delete' ? 0 : cost,
        monthlyCostDelta: currentAction === 'delete' ? -cost : cost,
        tags: {},
        specDetails: {},
      });
    }
  }

  // If nothing matched, generate a default sample if text is empty or minimal
  if (changes.length === 0) {
    changes.push({
      address: 'aws_instance.app_server',
      resourceType: 'aws_instance',
      action: 'create',
      currentMonthlyCost: 0,
      projectedMonthlyCost: 30.40,
      monthlyCostDelta: 30.40,
      tags: { Environment: 'production' },
      specDetails: { instance_type: 't3.medium' },
    });
  }

  return { toolType: 'terraform', changes };
}

/**
 * Shift-Left FinOps and Security Policy Evaluation
 */
export function evaluateFinOpsPolicies(changes: IacResourceChange[]): PolicyViolation[] {
  const violations: PolicyViolation[] = [];

  for (const res of changes) {
    if (res.action === 'delete') continue;
    const type = res.resourceType.toLowerCase();
    const spec = res.specDetails || {};
    const tags = res.tags || {};

    // 1. FINOPS-001: Legacy gp2 storage (20% savings switching $0.10/GB -> $0.08/GB gp3)
    if (type.includes('volume') || type.includes('block_device')) {
      const volType = (spec.type || spec.VolumeType || spec.volume_type || '').toLowerCase();
      if (volType === 'gp2') {
        const gp3SavingsUsd = Math.round(res.projectedMonthlyCost * 0.20 * 100) / 100;
        violations.push({
          ruleId: 'FINOPS-001',
          severity: 'critical',
          title: 'Legacy GP2 Storage Deprecated',
          message: `Resource '${res.address}' specifies legacy gp2 storage. gp3 provides 20% cost savings ($${gp3SavingsUsd.toFixed(2)}/mo saved) with higher baseline 3,000 IOPS.`,
          resourceAddress: res.address,
          remediation: 'Change `type = "gp2"` to `type = "gp3"` in the Terraform/CloudFormation resource block.',
        });
      }
    }

    // 2. FINOPS-002: Expensive Runaway Compute (> $200/mo)
    if (type.includes('instance')) {
      if (res.projectedMonthlyCost > 200 && !tags['FinOpsApproved'] && !tags['finops_approved']) {
        violations.push({
          ruleId: 'FINOPS-002',
          severity: 'critical',
          title: 'High-Cost Instance Without Approval Tag',
          message: `Resource '${res.address}' will incur \$${res.projectedMonthlyCost.toFixed(2)}/mo but lacks the required 'FinOpsApproved = "true"' tag.`,
          resourceAddress: res.address,
          remediation: 'Add tag `FinOpsApproved = "true"` and obtain FinOps lead sign-off before merging.',
        });
      }
    }

    // 3. FINOPS-003: NAT Gateway in Non-Production
    if (type.includes('nat_gateway')) {
      const env = (tags['Environment'] || tags['environment'] || '').toLowerCase();
      if (env && env !== 'production' && env !== 'prod') {
        violations.push({
          ruleId: 'FINOPS-003',
          severity: 'warning',
          title: 'Dedicated NAT Gateway in Non-Prod Environment',
          message: `Resource '${res.address}' provisions a dedicated NAT Gateway (\$36.90/mo) in a '${env}' environment.`,
          resourceAddress: res.address,
          remediation: 'Consider routing non-prod traffic via a shared Transit Gateway or using AWS VPC Endpoints to eliminate NAT egress fees.',
        });
      }
    }

    // 4. TAG-001: Required Enterprise Tags
    const requiredTags = ['Environment', 'Project', 'Owner'];
    const missing = requiredTags.filter((t) => !tags[t] && !tags[t.toLowerCase()]);
    if (missing.length > 0 && res.projectedMonthlyCost > 0) {
      violations.push({
        ruleId: 'TAG-001',
        severity: 'warning',
        title: 'Missing Required Enterprise Cost Allocation Tags',
        message: `Resource '${res.address}' is missing standard governance tags: ${missing.join(', ')}.`,
        resourceAddress: res.address,
        remediation: `Add the missing tags (${missing.join(', ')}) to ensure 100% cost attribution.`,
      });
    }

    // 5. SEC-001: Unencrypted or Public S3 Bucket
    if (type.includes('s3_bucket') && !type.includes('policy')) {
      const acl = spec.acl || spec.AccessControl;
      if (acl === 'public-read' || acl === 'public-read-write') {
        violations.push({
          ruleId: 'SEC-001',
          severity: 'critical',
          title: 'Public S3 Bucket ACL Detected',
          message: `Resource '${res.address}' has public ACL '${acl}' enabled.`,
          resourceAddress: res.address,
          remediation: 'Remove public ACL and attach `aws_s3_bucket_public_access_block` with all block settings set to true.',
        });
      }
    }
  }

  return violations;
}

/**
 * Formats a clean Markdown comment for GitHub / GitLab Pull Requests
 */
export function generatePrCommentMarkdown(
  projectName: string,
  result: {
    status: 'passed' | 'warning' | 'blocked';
    currentCost: number;
    projectedCost: number;
    delta: number;
    percent: number;
    counts: { created: number; updated: number; deleted: number };
    changes: IacResourceChange[];
    violations: PolicyViolation[];
  }
): string {
  const statusBadge =
    result.status === 'passed'
      ? '🟢 **PASSED** (Ready to Merge)'
      : result.status === 'warning'
      ? '🟡 **WARNING** (FinOps Review Recommended)'
      : '🔴 **BLOCKED** (Critical Policy Violations)';

  const deltaFormatted =
    result.delta > 0
      ? `+$${result.delta.toFixed(2)}/mo (+${result.percent.toFixed(1)}%)`
      : result.delta < 0
      ? `-$${Math.abs(result.delta).toFixed(2)}/mo (${result.percent.toFixed(1)}%)`
      : '$0.00/mo (0.0%)';

  let md = `## 🛡️ FinPilot: Shift-Left FinOps & IaC Cost Guard\n\n`;
  md += `**Project:** \`${projectName}\` | **Gate Status:** ${statusBadge}\n\n`;
  md += `### 💰 Monthly Spend Forecast\n\n`;
  md += `| Metric | Current Baseline | Projected Monthly | Monthly Net Delta |\n`;
  md += `|---|---|---|---|\n`;
  md += `| **AWS Cloud Spend** | \$${result.currentCost.toFixed(2)}/mo | \$${result.projectedCost.toFixed(2)}/mo | **${deltaFormatted}** |\n\n`;
  md += `* **Resources Changed:** \`${result.counts.created}\` to add, \`${result.counts.updated}\` to change, \`${result.counts.deleted}\` to destroy.\n\n`;

  if (result.violations.length > 0) {
    md += `### ⚠️ FinOps & Policy Guard Findings (${result.violations.length})\n\n`;
    md += `| Severity | Rule | Resource | Finding & Recommended Action |\n`;
    md += `|:---:|---|---|---|\n`;
    for (const v of result.violations) {
      const badge = v.severity === 'critical' ? '🔴 **CRITICAL**' : v.severity === 'warning' ? '🟡 **WARNING**' : 'ℹ️ **INFO**';
      md += `| ${badge} | \`${v.ruleId}\` | \`${v.resourceAddress}\` | **${v.title}**: ${v.message}<br/>👉 *Fix:* ${v.remediation} |\n`;
    }
    md += `\n`;
  }

  md += `### 📋 Resource Cost Impact Breakdown\n\n`;
  md += `| Action | Resource | Monthly Delta | Projected Total |\n`;
  md += `|:---:|---|---|---|\n`;
  for (const c of result.changes.slice(0, 10)) {
    const actBadge = c.action === 'create' ? '➕ Create' : c.action === 'delete' ? '❌ Delete' : c.action === 'update' ? '🔄 Update' : '➖ Unchanged';
    const deltaStr = c.monthlyCostDelta > 0 ? `+\$${c.monthlyCostDelta.toFixed(2)}` : c.monthlyCostDelta < 0 ? `-\$${Math.abs(c.monthlyCostDelta).toFixed(2)}` : '\$0.00';
    md += `| ${actBadge} | \`${c.address}\` | ${deltaStr}/mo | \$${c.projectedMonthlyCost.toFixed(2)}/mo |\n`;
  }
  if (result.changes.length > 10) {
    md += `| ... | *and ${result.changes.length - 10} more resources* | | |\n`;
  }
  md += `\n---\n*Automated FinOps shift-left gate generated by [FinPilot](http://localhost:3000/iac).*`;

  return md;
}

/**
 * Main Orchestrator: Analyzes IaC plan payload
 */
export function analyzeIacPlan(rawInput: string, projectName: string = 'Production Infrastructure'): IacScanResult {
  const { toolType, changes } = parseIacInput(rawInput);

  let currentMonthlyCost = 0;
  let projectedMonthlyCost = 0;
  let created = 0;
  let updated = 0;
  let deleted = 0;
  let unchanged = 0;

  for (const c of changes) {
    currentMonthlyCost += c.currentMonthlyCost;
    projectedMonthlyCost += c.projectedMonthlyCost;
    if (c.action === 'create') created++;
    else if (c.action === 'update') updated++;
    else if (c.action === 'delete') deleted++;
    else unchanged++;
  }

  currentMonthlyCost = Number(currentMonthlyCost.toFixed(2));
  projectedMonthlyCost = Number(projectedMonthlyCost.toFixed(2));
  const monthlyCostDelta = Number((projectedMonthlyCost - currentMonthlyCost).toFixed(2));

  const costChangePercent = currentMonthlyCost > 0
    ? Number(((monthlyCostDelta / currentMonthlyCost) * 100).toFixed(1))
    : projectedMonthlyCost > 0 ? 100 : 0;

  const violations = evaluateFinOpsPolicies(changes);

  const hasCritical = violations.some((v) => v.severity === 'critical');
  const hasWarning = violations.some((v) => v.severity === 'warning');
  const status = hasCritical ? 'blocked' : hasWarning ? 'warning' : 'passed';

  const markdownPrComment = generatePrCommentMarkdown(projectName, {
    status,
    currentCost: currentMonthlyCost,
    projectedCost: projectedMonthlyCost,
    delta: monthlyCostDelta,
    percent: costChangePercent,
    counts: { created, updated, deleted },
    changes,
    violations,
  });

  return {
    toolType,
    projectName,
    status,
    currentMonthlyCost,
    projectedMonthlyCost,
    monthlyCostDelta,
    costChangePercent,
    counts: {
      created,
      updated,
      deleted,
      unchanged,
    },
    resourceChanges: changes,
    violations,
    markdownPrComment,
  };
}
