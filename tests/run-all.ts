import { runAnomalyTests } from './anomaly-hunter.test';
import { runAuthTests } from './auth-crypto.test';
import { runSavingsPlansTests } from './savings-plans.test';
import { runCiTroubleshooterTests } from './ci-troubleshooter.test';
import { runKubernetesTests } from './kubernetes-engine.test';
import { runCopilotTests } from './copilot-engine.test';
import { runMultiCloudTests } from './multicloud-providers.test';
import { runIacGuardTests } from './iac-guard.test';
import { runLandingMatrixTests } from './landing-matrix.test';
import { runResilienceTests } from './resilience-auditor.test';
import { runAlertGatewayTests } from './alert-gateway.test';
import { runK8sAutoscaleTests } from './k8s-autoscale.test';
import { runExecutiveDigestTests } from './executive-digest.test';
import { runPolicyAsCodeTests } from './policy-as-code.test';
import { runBillingStripeTests } from './billing-stripe.test';
import { runCloudWatchTests } from './cloudwatch.test';
import { runCloudWasteTests } from './cloud-waste-cleaner.test';
import { runMigrationTcoTests } from './migration-tco.test';
import { runCloudTrailTests } from './cloudtrail-audit.test';
import { runTagEnforcerTests } from './tag-enforcer.test';
import { runSpAutopilotTests } from './sp-autopilot.test';
import { runUnitEconomicsTests } from './unit-economics.test';
import { runK8sHeadroomTests } from './k8s-headroom.test';

async function main() {
  const startTime = Date.now();
  console.log('\n=============================================================');
  console.log('🚀 FinPilot - Automated Integration & Unit Test Suite');
  console.log('=============================================================\n');

  try {
    await runAnomalyTests();
    await runAuthTests();
    await runSavingsPlansTests();
    await runCiTroubleshooterTests();
    await runKubernetesTests();
    await runCopilotTests();
    await runMultiCloudTests();
    await runIacGuardTests();
    await runLandingMatrixTests();
    await runResilienceTests();
    await runAlertGatewayTests();
    await runK8sAutoscaleTests();
    await runExecutiveDigestTests();
    await runPolicyAsCodeTests();
    await runBillingStripeTests();
    await runCloudWatchTests();
    await runCloudWasteTests();
    await runMigrationTcoTests();
    await runCloudTrailTests();
    await runTagEnforcerTests();
    await runSpAutopilotTests();
    await runUnitEconomicsTests();
    await runK8sHeadroomTests();

    const elapsed = Date.now() - startTime;
    console.log('\n=============================================================');
    console.log(`🎉 ALL TEST SUITES PASSED! (${elapsed}ms)`);
    console.log('   • Cost Anomaly Z-Score Mathematics: 100% Validated');
    console.log('   • Cryptographic Auth & RBAC Matrices: 100% Validated');
    console.log('   • Savings Plans & RI Commitment Engine: 100% Validated');
    console.log('   • CI/CD DevOps Troubleshooter Matchers: 100% Validated');
    console.log('   • Kubernetes EKS Pod Economics Engine: 100% Validated');
    console.log('   • AI FinOps Copilot Engine & Intents: 100% Validated');
    console.log('   • Multi-Cloud Framework (GCP & Azure): 100% Validated');
    console.log('   • IaC Cost Guard & Drift Radar: 100% Validated');
    console.log('   • Commercial SaaS ROI & Pricing Matrix: 100% Validated');
    console.log('   • Multi-Region Resilience & Disaster Recovery: 100% Validated');
    console.log('   • Multi-Channel Alert Gateway (Slack/PD/Discord/Teams): 100% Validated');
    console.log('   • Kubernetes Autoscaling & Node Right-Sizing Simulator: 100% Validated');
    console.log('   • Executive FinOps Scheduled Digest & Slack/Email Reporter: 100% Validated');
    console.log('   • Custom FinOps Policy as Code Engine (OPA Rego): 100% Validated');
    console.log('   • Multi-Tenant Customer Billing & Stripe Metering Gateway: 100% Validated');
    console.log('   • AWS CloudWatch Telemetry & Alarm Sentinel: 100% Validated');
    console.log('   • Cloud Waste Garbage Collector & Safe-Cleaner: 100% Validated');
    console.log('   • Multi-Cloud Migration & TCO Parity Calculator: 100% Validated');
    console.log('   • AWS CloudTrail FinOps & Security Audit Sentinel: 100% Validated');
    console.log('   • Cost Allocation Tags Hygiene & Enforcement Bot: 100% Validated');
    console.log('   • Savings Plans & RI Auto-Purchaser Simulator: 100% Validated');
    console.log('   • FinOps Unit Economics & SaaS COGS Margin Analyzer: 100% Validated');
    console.log('   • Container Fleet Rightsizing & K8s Headroom Optimizer: 100% Validated');
    console.log('=============================================================\n');
    process.exit(0);
  } catch (error: any) {
    console.error('\n❌ TEST SUITE FAILED:');
    console.error(error);
    process.exit(1);
  }
}

main();
