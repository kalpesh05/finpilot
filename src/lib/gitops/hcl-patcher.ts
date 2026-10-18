/**
 * FinPilot HCL & Terraform Patching Engine
 * 
 * Safely parses, transforms, and generates unified diffs for Terraform / OpenTofu files.
 * Transforms detected AWS cost & architecture recommendations directly into syntax-valid
 * Infrastructure-as-Code Pull Request changes.
 */

import { HclFilePatch } from './types';

/**
 * Computes a standard unified diff string between original and modified text.
 */
export function generateUnifiedDiff(filePath: string, original: string, modified: string): string {
  const origLines = original.split('\n');
  const modLines = modified.split('\n');

  const diffHeader = [
    `--- a/${filePath}`,
    `+++ b/${filePath}`,
    `@@ -1,${origLines.length} +1,${modLines.length} @@`,
  ];

  const diffBody: string[] = [];
  const maxLen = Math.max(origLines.length, modLines.length);

  // Simple line-by-line diff generator for clear UI rendering
  let i = 0;
  let j = 0;

  while (i < origLines.length || j < modLines.length) {
    if (i < origLines.length && j < modLines.length && origLines[i] === modLines[j]) {
      diffBody.push(` ${origLines[i]}`);
      i++;
      j++;
    } else {
      if (i < origLines.length && (j >= modLines.length || !modLines.slice(j).includes(origLines[i]))) {
        diffBody.push(`-${origLines[i]}`);
        i++;
      }
      if (j < modLines.length && (i >= origLines.length || !origLines.slice(i).includes(modLines[j]))) {
        diffBody.push(`+${modLines[j]}`);
        j++;
      }
    }
  }

  return [...diffHeader, ...diffBody].join('\n');
}

/**
 * Counts added and removed lines from a unified diff string.
 */
export function countDiffMetrics(diffText: string): { added: number; removed: number } {
  const lines = diffText.split('\n');
  let added = 0;
  let removed = 0;
  for (const line of lines) {
    if (line.startsWith('+') && !line.startsWith('+++')) added++;
    if (line.startsWith('-') && !line.startsWith('---')) removed++;
  }
  return { added, removed };
}

/**
 * Generates an HCL patch upgrading EBS gp2 storage blocks to gp3 with baseline throughput.
 */
export function createEbsGp3Patch(
  filePath: string,
  sampleContent?: string
): HclFilePatch {
  const original = sampleContent || `resource "aws_ebs_volume" "app_data" {
  availability_zone = "us-east-1a"
  size              = 100
  type              = "gp2"

  tags = {
    Name        = "prod-api-data"
    Environment = "production"
  }
}`;

  // Replace gp2 with gp3 and inject baseline performance parameters
  const modified = original.replace(
    /type\s*=\s*"gp2"/g,
    `type       = "gp3"\n  iops       = 3000\n  throughput = 125`
  ).replace(
    /volume_type\s*=\s*"gp2"/g,
    `volume_type = "gp3"\n    iops        = 3000\n    throughput  = 125`
  );

  const unifiedDiff = generateUnifiedDiff(filePath, original, modified);
  const { added, removed } = countDiffMetrics(unifiedDiff);

  return {
    filePath,
    action: 'modify',
    originalCode: original,
    modifiedCode: modified,
    unifiedDiff,
    linesAdded: added,
    linesRemoved: removed,
    explanation: 'Upgrade EBS gp2 to modern gp3. Reduces storage cost by 20% while providing 3,000 IOPS and 125 MB/s baseline throughput.',
  };
}

/**
 * Generates an HCL patch adding a free AWS S3 Gateway VPC Endpoint to eliminate NAT Gateway egress charges.
 */
export function createVpcGatewayEndpointPatch(
  filePath: string,
  sampleContent?: string
): HclFilePatch {
  const original = sampleContent || `resource "aws_vpc" "main" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  enable_dns_support   = true

  tags = {
    Name = "primary-app-vpc"
  }
}`;

  const endpointHcl = `

# FinPilot Autopilot: Free S3 VPC Gateway Endpoint (Zero NAT Gateway Egress Fees)
resource "aws_vpc_endpoint" "s3_gateway" {
  vpc_id          = aws_vpc.main.id
  service_name    = "com.amazonaws.us-east-1.s3"
  route_table_ids = [aws_route_table.private.id]

  tags = {
    Name        = "s3-gateway-endpoint"
    ManagedBy   = "FinPilot-AutonomousArchitect"
    CostSavings = "bypass-nat-gateway-data-processing"
  }
}`;

  const modified = original + endpointHcl;
  const unifiedDiff = generateUnifiedDiff(filePath, original, modified);
  const { added, removed } = countDiffMetrics(unifiedDiff);

  return {
    filePath,
    action: 'modify',
    originalCode: original,
    modifiedCode: modified,
    unifiedDiff,
    linesAdded: added,
    linesRemoved: removed,
    explanation: 'Adds private S3 Gateway VPC Endpoint. Keeps internal S3 traffic within AWS backbone, eliminating $0.045/GB NAT Gateway charges.',
  };
}

/**
 * Generates an HCL patch modernizing x86 EC2 instances to AWS Graviton ARM64.
 */
export function createGravitonModernizerPatch(
  filePath: string,
  sampleContent?: string
): HclFilePatch {
  const original = sampleContent || `resource "aws_instance" "web_api" {
  ami           = "ami-0c55b159cbfafe1f0" # Ubuntu 22.04 LTS (x86_64)
  instance_type = "t3.large"
  subnet_id     = "subnet-0a1b2c3d4e5f6001"

  tags = {
    Name        = "web-api-node"
    Environment = "production"
  }
}`;

  const modified = original
    .replace(
      /instance_type\s*=\s*"[tT]3\.(micro|small|medium|large|xlarge|2xlarge)"/g,
      (match, size) => `instance_type = "t4g.${size}"`
    )
    .replace(
      /instance_type\s*=\s*"[mM]5\.(large|xlarge|2xlarge|4xlarge)"/g,
      (match, size) => `instance_type = "m7g.${size}"`
    )
    .replace(
      /ami\s*=\s*"[^"]+"/g,
      'ami           = "ami-0c7217cdde317cfec" # Ubuntu 22.04 LTS (ARM64 Graviton)'
    );

  const unifiedDiff = generateUnifiedDiff(filePath, original, modified);
  const { added, removed } = countDiffMetrics(unifiedDiff);

  return {
    filePath,
    action: 'modify',
    originalCode: original,
    modifiedCode: modified,
    unifiedDiff,
    linesAdded: added,
    linesRemoved: removed,
    explanation: 'Modernize compute instance from x86 to AWS Graviton3 (ARM64). Yields 20% direct compute savings with superior single-thread performance.',
  };
}

/**
 * Generates an HCL patch switching idle DynamoDB tables from provisioned capacity to On-Demand.
 */
export function createDynamoDbOnDemandPatch(
  filePath: string,
  sampleContent?: string
): HclFilePatch {
  const original = sampleContent || `resource "aws_dynamodb_table" "sessions" {
  name           = "legacy_user_sessions_v1"
  billing_mode   = "PROVISIONED"
  read_capacity  = 100
  write_capacity = 50
  hash_key       = "SessionId"

  attribute {
    name = "SessionId"
    type = "S"
  }
}`;

  const modified = original
    .replace(/billing_mode\s*=\s*"PROVISIONED"/g, 'billing_mode   = "PAY_PER_REQUEST"')
    .replace(/\s*read_capacity\s*=\s*\d+/g, '')
    .replace(/\s*write_capacity\s*=\s*\d+/g, '');

  const unifiedDiff = generateUnifiedDiff(filePath, original, modified);
  const { added, removed } = countDiffMetrics(unifiedDiff);

  return {
    filePath,
    action: 'modify',
    originalCode: original,
    modifiedCode: modified,
    unifiedDiff,
    linesAdded: added,
    linesRemoved: removed,
    explanation: 'Convert idle table from provisioned capacity to Pay-Per-Request (On-Demand). Eliminates idle baseline cost while maintaining auto-scaling readiness.',
  };
}
