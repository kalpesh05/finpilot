function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export function calculateRoi(monthlySpend: number, isAnnual: boolean = true) {
  const estimatedSavingsPercent = 0.28;
  const projectedMonthlySavings = Math.round(monthlySpend * estimatedSavingsPercent);
  const projectedAnnualSavings = projectedMonthlySavings * 12;
  const hoursReclaimedWeekly = Math.min(25, Math.round(8 + (monthlySpend / 15000) * 3));
  const annualToolCost = (isAnnual ? 159 : 199) * 12;
  const roiMultiple = Math.max(2, Math.round(projectedAnnualSavings / annualToolCost));

  return {
    projectedMonthlySavings,
    projectedAnnualSavings,
    hoursReclaimedWeekly,
    roiMultiple,
  };
}

export async function runLandingMatrixTests() {
  console.log('  🧪 Running Commercial SaaS Landing & Pricing Matrix Tests...');

  // 1. Test Low Spend Tier ($10,000/mo)
  const lowSpend = calculateRoi(10000);
  assert(lowSpend.projectedMonthlySavings === 2800, `Expected $2,800 monthly savings, got ${lowSpend.projectedMonthlySavings}`);
  assert(lowSpend.projectedAnnualSavings === 33600, `Expected $33,600 annual savings, got ${lowSpend.projectedAnnualSavings}`);
  assert(lowSpend.roiMultiple >= 15, `Expected high ROI multiple for $10k spend, got ${lowSpend.roiMultiple}`);
  assert(lowSpend.hoursReclaimedWeekly >= 8, `Expected at least 8 hours reclaimed, got ${lowSpend.hoursReclaimedWeekly}`);

  // 2. Test High Spend Tier ($100,000/mo)
  const highSpend = calculateRoi(100000);
  assert(highSpend.projectedMonthlySavings === 28000, `Expected $28,000 monthly savings, got ${highSpend.projectedMonthlySavings}`);
  assert(highSpend.projectedAnnualSavings === 336000, `Expected $336,000 annual savings, got ${highSpend.projectedAnnualSavings}`);
  assert(highSpend.hoursReclaimedWeekly <= 25, `Hours reclaimed should cap at 25 hrs/wk, got ${highSpend.hoursReclaimedWeekly}`);
  assert(highSpend.roiMultiple > 50, `Expected >50x ROI for enterprise spend, got ${highSpend.roiMultiple}`);

  // 3. Test Pricing Matrix Annual Discount Math (20% Savings)
  const tiers = [
    { name: 'Starter', monthly: 49, annual: 39 },
    { name: 'Growth', monthly: 199, annual: 159 },
    { name: 'Agency Enterprise', monthly: 499, annual: 399 },
  ];

  for (const t of tiers) {
    const discount = (t.monthly - t.annual) / t.monthly;
    assert(discount >= 0.19 && discount <= 0.22, `Expected ~20% discount on annual for ${t.name}, got ${(discount * 100).toFixed(1)}%`);
  }

  console.log('  ✅ Commercial SaaS Landing & Pricing Matrix Tests Passed!');
}

if (require.main === module) {
  runLandingMatrixTests().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
