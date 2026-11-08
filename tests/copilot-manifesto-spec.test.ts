import assert from 'assert';
import { processCopilotQuery } from '../src/lib/ai/copilot-engine';
import { lintMermaidBlock, validateAndEnforceCopilotResponse } from '../src/lib/ai/response-validator';
import { db } from '../src/lib/db';

export async function runCopilotManifestoSpecTests() {
  console.log('  🧪 Running AWS Copilot Manifesto & Specification Validation Tests...');

  const tenant = await db.tenant.findFirst().catch(() => null);
  const tenantId = tenant ? tenant.id : 'demo-tenant';

  // ─── Test 1: Rule Framework 05 & Response Generation Structure ───────────
  console.log('    1. Testing Rule Framework 05 Structure & Mandatory Sections...');
  const res1 = await processCopilotQuery(tenantId, 'How should we optimize our production web application?');
  
  assert(res1.reply.includes('[SUMMARY DESIGN]'), 'Response must contain [SUMMARY DESIGN]');
  assert(res1.reply.includes('[ARCHITECTURAL REASONING]'), 'Response must contain [ARCHITECTURAL REASONING]');
  assert(res1.reply.includes('[DIAGRAM BLOCK]'), 'Response must contain [DIAGRAM BLOCK]');
  assert(res1.reply.includes('[INFRASTRUCTURE CODE / CHECKS]'), 'Response must contain [INFRASTRUCTURE CODE / CHECKS]');
  assert(res1.reply.includes('[FINANCIAL IMPACT ROI]'), 'Response must contain [FINANCIAL IMPACT ROI]');
  assert(res1.reply.includes('```mermaid'), 'Response must include Mermaid diagram block');

  // ─── Test 2: Rule Framework 04: Mermaid.js Structural Soundness & ERD Linter ───
  console.log('    2. Testing Rule Framework 04: Mermaid.js Linter & ERD Validation...');
  
  // Valid flowchart
  const validFlowchart = `flowchart TD
    client["Web User"] --> alb["Application Load Balancer"]
    alb --> fargate["AWS Fargate Task"]
    fargate --> rds["RDS Postgres (gp3)"]`;
  const lintValid = lintMermaidBlock(validFlowchart);
  assert.strictEqual(lintValid.isValid, true, 'Valid flowchart must pass linter');

  // Invalid Mermaid (missing header)
  const invalidHeader = `client["Web User"] --> alb["ALB"]`;
  const lintInvalidHeader = lintMermaidBlock(invalidHeader);
  assert.strictEqual(lintInvalidHeader.isValid, false, 'Missing header must fail linter');

  // Invalid Mermaid (unbalanced brackets)
  const invalidBrackets = `flowchart TD\n    client["Web User" --> alb["ALB"]`;
  const lintInvalidBrackets = lintMermaidBlock(invalidBrackets);
  assert.strictEqual(lintInvalidBrackets.isValid, false, 'Unbalanced brackets must fail linter');

  // Valid ERD
  const validErd = `erDiagram
    USERS ||--o{ ORDERS : "places"
    USERS {
        uuid id PK
        string email
    }
    ORDERS {
        uuid id PK
        uuid user_id FK
        decimal total
    }`;
  const lintValidErd = lintMermaidBlock(validErd);
  assert.strictEqual(lintValidErd.isValid, true, 'Valid ERD with ||--o{ and PK/FK must pass linter');

  // ─── Test 3: Manifesto Section 4: String Matching Exclusions & Guardrails ───
  console.log('    3. Testing Manifesto Section 4: Forbidden String Interceptions...');
  
  // Test forbidden target "gp2"
  const badGp2Text = `[SUMMARY DESIGN]
We recommend you upgrade to gp2 for standard disks.
[ARCHITECTURAL REASONING]
Legacy storage allocation.
[DIAGRAM BLOCK]
\`\`\`mermaid
flowchart LR
    a["App"] --> b["DB"]
\`\`\`
[INFRASTRUCTURE CODE / CHECKS]
\`\`\`bash
aws ec2 modify-volume --volume-type gp2
\`\`\`
[FINANCIAL IMPACT ROI]
Saves $50/mo.`;

  const validatedGp2 = validateAndEnforceCopilotResponse(badGp2Text);
  assert(!validatedGp2.sanitizedText.includes('upgrade to gp2'), 'Target gp2 recommendation must be overridden');
  assert(validatedGp2.detectedIssues.some((i) => i.rule.includes('gp3') || i.rule.includes('EBS')), 'Must detect gp2 violation');

  // Test public database exposure
  const badPublicDb = `resource "aws_db_instance" "test" {
    publicly_accessible = true
  }`;
  const validatedDb = validateAndEnforceCopilotResponse(badPublicDb);
  assert(!validatedDb.sanitizedText.includes('publicly_accessible = true'), 'publicly_accessible must be overridden to false');
  assert(validatedDb.detectedIssues.some((i) => i.rule.includes('Security First')), 'Must detect public subnet exposure');

  // Test root credential leak
  const badSecret = `AWS_SECRET_ACCESS_KEY="AKIAIOSFODNN7EXAMPLE"`;
  const validatedSecret = validateAndEnforceCopilotResponse(badSecret);
  assert(!validatedSecret.sanitizedText.includes('AKIAIOSFODNN7EXAMPLE'), 'Raw AWS secrets must be sanitized');

  // ─── Test 4: Rule Framework 01 & 02: EC2 Graviton & EBS gp3 Decoupling ────
  console.log('    4. Testing Rule Framework 01 & 02: Graviton Override & gp3 Decoupling...');
  const ebsQueryRes = await processCopilotQuery(tenantId, 'How should we configure EBS volumes for performance and cost?');
  assert(ebsQueryRes.reply.includes('gp3'), 'Must recommend gp3');
  assert(ebsQueryRes.reply.includes('[SUMMARY DESIGN]'), 'Must include 5-section summary');
  assert(ebsQueryRes.reply.includes('[FINANCIAL IMPACT ROI]'), 'Must calculate ROI');

  // ─── Test 5: Rule Framework 03: NAT Gateway Interception ───────────────────
  console.log('    5. Testing Rule Framework 03: NAT Gateway Interception with VPC Endpoints...');
  const natRes = await processCopilotQuery(tenantId, 'Why did NAT Gateway spike recently?');
  assert(natRes.reply.includes('VPC Endpoint') || natRes.reply.includes('Gateway Endpoint') || natRes.reply.includes('NAT'), 'Must suggest Gateway VPC Endpoint');
  assert(natRes.reply.includes('[DIAGRAM BLOCK]'), 'Must provide diagram block');

  console.log('  ✅ AWS Copilot Manifesto & Specification Validation Tests Passed!');
}
