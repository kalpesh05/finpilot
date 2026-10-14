export function buildPlainEnglishServiceAudit(
  serviceName: string,
  currentSpend: number,
  lastSpend: number,
  rankedActions: Array<{ moduleKey: string; monthlySavingsUsd: number; summary: string; title: string }> = [],
  multiRegionItems: Array<{ resourceType: string; monthlyWasteCostUsd: number; detectionReason: string }> = []
): { wastedUsd: number; savingsUsd: number; diagnosis: string; remedy: string } {
  const lower = serviceName.toLowerCase();

  if (lower.includes('ec2') || lower.includes('compute')) {
    const liveEc2Actions = rankedActions.filter(
      (a) => a.moduleKey.includes('ec2') || a.moduleKey.includes('savings-plan')
    );
    const liveSavings = liveEc2Actions.reduce((s, a) => s + a.monthlySavingsUsd, 0);
    const savings = Math.min(currentSpend, Math.round(liveSavings * 100) / 100);

    return {
      wastedUsd: savings,
      savingsUsd: savings,
      diagnosis:
        liveEc2Actions.length > 0
          ? `Spent $${lastSpend.toFixed(0)} last month vs $${currentSpend.toFixed(0)} this month. ${liveEc2Actions[0].summary}`
          : `Spent $${lastSpend.toFixed(0)} last month vs $${currentSpend.toFixed(0)} this month. Compute footprint is fully optimized.`,
      remedy:
        liveEc2Actions.length > 0
          ? 'Right-size or migrate instances to AWS Graviton3 (20% cheaper + 40% higher performance) and upgrade gp2 disks to gp3.'
          : 'Continue monitoring workload telemetry for seasonal drift.',
    };
  }

  if (lower.includes('rds') || lower.includes('database')) {
    const liveRdsActions = rankedActions.filter((a) => a.moduleKey.includes('database'));
    const liveSavings = liveRdsActions.reduce((s, a) => s + a.monthlySavingsUsd, 0);
    const savings = Math.min(currentSpend, Math.round(liveSavings * 100) / 100);

    return {
      wastedUsd: savings,
      savingsUsd: savings,
      diagnosis:
        liveRdsActions.length > 0
          ? `Spent $${lastSpend.toFixed(0)} last month vs $${currentSpend.toFixed(0)} this month. ${liveRdsActions[0].summary}`
          : `Spent $${lastSpend.toFixed(0)} last month vs $${currentSpend.toFixed(0)} this month. Database fleet is right-sized and optimal.`,
      remedy:
        liveRdsActions.length > 0
          ? 'Convert staging DBs to Single-AZ and upgrade production RDS nodes to Graviton3 (db.r7g).'
          : 'Maintain automated snapshots and parameter group hygiene.',
    };
  }

  if (lower.includes('ebs') || lower.includes('block store')) {
    const ebsWaste = multiRegionItems
      .filter((i) => i.resourceType === 'ebs_volume')
      .reduce((s, i) => s + i.monthlyWasteCostUsd, 0);
    const savings = Math.min(currentSpend, Math.round(ebsWaste * 100) / 100);

    return {
      wastedUsd: savings,
      savingsUsd: savings,
      diagnosis:
        ebsWaste > 0
          ? `Spent $${lastSpend.toFixed(0)} last month vs $${currentSpend.toFixed(0)} this month. Unattached EBS volumes and legacy storage detected.`
          : `Spent $${lastSpend.toFixed(0)} last month vs $${currentSpend.toFixed(0)} this month. Block storage volumes are actively attached.`,
      remedy:
        ebsWaste > 0
          ? 'Snapshot and delete unattached EBS volumes across regions and upgrade active gp2 volumes to gp3.'
          : 'Enforce gp3 defaults in Infrastructure-as-Code pipelines.',
    };
  }

  if (lower.includes('s3') || lower.includes('storage')) {
    const s3Actions = rankedActions.filter((a) => a.moduleKey.includes('s3') || a.moduleKey.includes('storage'));
    const s3Savings = s3Actions.reduce((s, a) => s + a.monthlySavingsUsd, 0);
    const savings = Math.min(currentSpend, Math.round(s3Savings * 100) / 100);
    return {
      wastedUsd: savings,
      savingsUsd: savings,
      diagnosis:
        s3Savings > 0
          ? `Spent $${lastSpend.toFixed(0)} last month vs $${currentSpend.toFixed(0)} this month. ${s3Actions[0]?.summary || 'Cold objects sitting in Standard tier.'}`
          : `Spent $${lastSpend.toFixed(0)} last month vs $${currentSpend.toFixed(0)} this month. S3 storage tiers and lifecycle rules are healthy.`,
      remedy:
        s3Savings > 0
          ? 'Enable S3 Intelligent-Tiering and configure a 7-day auto-abort rule for incomplete multipart uploads.'
          : 'Audit bucket access logs quarterly.',
    };
  }

  if (lower.includes('vpc') || lower.includes('nat') || lower.includes('transfer') || lower.includes('network')) {
    const eipWaste = multiRegionItems
      .filter((i) => i.resourceType === 'elastic_ip')
      .reduce((s, i) => s + i.monthlyWasteCostUsd, 0);
    const networkActions = rankedActions.filter((a) => a.moduleKey.includes('network') || a.moduleKey.includes('nat'));
    const networkSavings = networkActions.reduce((s, a) => s + a.monthlySavingsUsd, 0) + eipWaste;
    const savings = Math.min(currentSpend, Math.round(networkSavings * 100) / 100);
    return {
      wastedUsd: savings,
      savingsUsd: savings,
      diagnosis:
        networkSavings > 0
          ? `Spent $${lastSpend.toFixed(0)} last month vs $${currentSpend.toFixed(0)} this month. Network waste detected.`
          : `Spent $${lastSpend.toFixed(0)} last month vs $${currentSpend.toFixed(0)} this month. Networking topologies and VPC routing are efficient.`,
      remedy:
        networkSavings > 0
          ? 'Deploy free AWS Gateway VPC Endpoints for S3/DynamoDB and release unassociated Elastic IPs.'
          : 'Maintain VPC flow log surveillance.',
    };
  }

  const genericActions = rankedActions.filter((a) => a.moduleKey.includes(lower));
  const genericSavings = genericActions.reduce((s, a) => s + a.monthlySavingsUsd, 0);
  const savings = Math.min(currentSpend, Math.round(genericSavings * 100) / 100);
  return {
    wastedUsd: savings,
    savingsUsd: savings,
    diagnosis:
      savings > 0
        ? `Spent $${lastSpend.toFixed(0)} last month vs $${currentSpend.toFixed(0)} this month. Optimization opportunities identified.`
        : `Spent $${lastSpend.toFixed(0)} last month vs $${currentSpend.toFixed(0)} this month. Service utilization is within optimal boundaries.`,
    remedy:
      savings > 0
        ? 'Apply recommended configuration updates.'
        : 'Maintain standard telemetry monitoring.',
  };
}
