import assert from 'assert';
import { PricingRadarEngine } from '../src/lib/pricing-radar/pricing-engine';
import { AWS_DOC_TRAPS, RECENT_AWS_DOC_UPDATES, SERVICE_PROFILES } from '../src/lib/pricing-radar/doc-catalog';

export async function runPricingRadarTests() {
  console.log('--- Running AWS Pricing Radar & Doc Fine-Print Extractor Tests ---');

  // Test 1: Validate Catalog Completeness
  assert(AWS_DOC_TRAPS.length >= 6, 'Doc trap catalog must contain at least 6 high-impact traps');
  assert(RECENT_AWS_DOC_UPDATES.length >= 4, 'Recent updates catalog must contain tracked AWS updates');
  assert(SERVICE_PROFILES.length >= 5, 'Service profiles must cover major AWS service families');

  // Test 2: Verify IPv4 Surcharge Trap Integrity
  const ipv4Trap = AWS_DOC_TRAPS.find((t) => t.id === 'trap-ec2-ipv4');
  assert(ipv4Trap, 'IPv4 surcharge trap must be registered');
  assert.strictEqual(ipv4Trap.severity, 'critical');
  assert(ipv4Trap.docQuote.includes('February 1, 2024'), 'Must quote official effective date');
  assert(ipv4Trap.docQuote.includes('$0.005 per IP per hour'), 'Must state exact rate');

  // Test 3: Verify S3 Lifecycle Transition Trap Integrity
  const s3Trap = AWS_DOC_TRAPS.find((t) => t.id === 'trap-s3-lifecycle-glacier-fees');
  assert(s3Trap, 'S3 lifecycle trap must be registered');
  assert.strictEqual(s3Trap.severity, 'critical');
  assert(s3Trap.docQuote.includes('90 days'), 'Must document Glacier Flexible Archive 90-day minimum');
  assert(s3Trap.docQuote.includes('$0.05 per 1,000'), 'Must document PUT request cost');

  // Test 4: Account Exposure Engine Calculation
  const summary = await PricingRadarEngine.analyzeAccountExposure('test-tenant-123');
  assert.strictEqual(summary.success, true);
  assert(summary.totalExposedResources > 0, 'Exposed resources count must be positive');
  assert(summary.totalMonthlyExposureUsd > 0, 'Total monthly exposure must be greater than zero');
  assert(summary.criticalTrapCount >= 2, 'Must detect at least 2 critical traps');
  assert(summary.liveExposures.length >= 4, 'Must generate exposures for account');

  // Test 5: Dynamic On-Demand Extractor Fallback
  const bedrockProfile = PricingRadarEngine.extractServiceDocPricing('bedrock');
  assert.strictEqual(bedrockProfile.serviceKey, 'bedrock');
  assert(bedrockProfile.baseDimensions.length > 0, 'Extracted profile must have base pricing dimensions');

  const ec2Profile = PricingRadarEngine.extractServiceDocPricing('ec2');
  assert.strictEqual(ec2Profile.serviceKey, 'ec2');
  assert(ec2Profile.docTraps.length > 0, 'EC2 profile must include indexed doc traps');

  console.log('✅ AWS Pricing Radar & Doc Fine-Print Extractor Tests Passed!');
}
