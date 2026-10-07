import {
  TeamQuota,
  DailyBurnDownPoint,
  QuotaSummary,
  QuotaStatus,
  QuotaAlertEvent,
  UpdateQuotaPayload,
} from './types';

export const INITIAL_TEAM_QUOTAS: TeamQuota[] = [
  {
    id: 'quota-payments',
    teamName: 'Payments & Checkout',
    departmentHead: 'Elena Rostova (VP Eng)',
    costCenter: 'CC-104',
    awsAccountIds: ['111122223333', '444455556666'],
    allocatedMonthlyQuotaUsd: 11500.0,
    softLimitPercent: 80,
    hardLimitPercent: 100,
    currentMonthSpendUsd: 11250.0,
    projectedMonthEndSpendUsd: 11840.0,
    burnRateDailyUsd: 375.0,
    utilizationPercent: 97.8,
    varianceUsd: 250.0,
    status: 'warning',
    slackChannel: '#payments-finops-alerts',
    notificationEmail: 'elena.rostova@company.internal',
    recentAlertEvent: {
      teamId: 'quota-payments',
      teamName: 'Payments & Checkout',
      thresholdType: 'soft_warning',
      thresholdPercent: 80,
      spendUsd: 11250.0,
      quotaUsd: 11500.0,
      dispatchedAt: '2026-09-03T18:22:10Z',
      channel: '#payments-finops-alerts',
      payloadSnippet: '⚠️ Payments & Checkout consumed 97.8% of $11,500 monthly quota',
    },
  },
  {
    id: 'quota-logistics',
    teamName: 'Logistics & Global Fulfillment',
    departmentHead: 'Marcus Chen (Director of Ops)',
    costCenter: 'CC-209',
    awsAccountIds: ['222233334444'],
    allocatedMonthlyQuotaUsd: 7000.0,
    softLimitPercent: 80,
    hardLimitPercent: 100,
    currentMonthSpendUsd: 6800.0,
    projectedMonthEndSpendUsd: 7150.0,
    burnRateDailyUsd: 226.67,
    utilizationPercent: 97.1,
    varianceUsd: 200.0,
    status: 'warning',
    slackChannel: '#logistics-cloud-costs',
    notificationEmail: 'marcus.chen@company.internal',
    recentAlertEvent: {
      teamId: 'quota-logistics',
      teamName: 'Logistics & Global Fulfillment',
      thresholdType: 'soft_warning',
      thresholdPercent: 80,
      spendUsd: 6800.0,
      quotaUsd: 7000.0,
      dispatchedAt: '2026-09-03T19:40:05Z',
      channel: '#logistics-cloud-costs',
      payloadSnippet: '⚠️ Logistics consumed 97.1% of $7,000 monthly quota',
    },
  },
  {
    id: 'quota-data-ai',
    teamName: 'Data Science & AI / ML',
    departmentHead: 'Dr. Aris Vance (Head of AI)',
    costCenter: 'CC-315',
    awsAccountIds: ['333344445555'],
    allocatedMonthlyQuotaUsd: 5500.0,
    softLimitPercent: 80,
    hardLimitPercent: 100,
    currentMonthSpendUsd: 5850.0,
    projectedMonthEndSpendUsd: 6300.0,
    burnRateDailyUsd: 195.0,
    utilizationPercent: 106.4,
    varianceUsd: -350.0,
    status: 'breached',
    slackChannel: '#ai-infra-alerts',
    notificationEmail: 'aris.vance@company.internal',
    recentAlertEvent: {
      teamId: 'quota-data-ai',
      teamName: 'Data Science & AI / ML',
      thresholdType: 'hard_breach',
      thresholdPercent: 100,
      spendUsd: 5850.0,
      quotaUsd: 5500.0,
      dispatchedAt: '2026-09-04T08:15:30Z',
      channel: '#ai-infra-alerts',
      payloadSnippet: '🚨 CRITICAL: Data Science & AI breached hard quota by +$350.00 (106.4%)',
    },
  },
  {
    id: 'quota-platform-eng',
    teamName: 'Core Platform & SRE',
    departmentHead: 'Sarah Jenkins (Lead SRE)',
    costCenter: 'CC-401',
    awsAccountIds: ['555566667777'],
    allocatedMonthlyQuotaUsd: 6000.0,
    softLimitPercent: 80,
    hardLimitPercent: 100,
    currentMonthSpendUsd: 4550.0,
    projectedMonthEndSpendUsd: 4790.0,
    burnRateDailyUsd: 151.67,
    utilizationPercent: 75.8,
    varianceUsd: 1450.0,
    status: 'healthy',
    slackChannel: '#sre-finops-channel',
    notificationEmail: 'sarah.jenkins@company.internal',
  },
];

// In-memory state store (initialized with copy of INITIAL_TEAM_QUOTAS)
let currentQuotas: TeamQuota[] = JSON.parse(JSON.stringify(INITIAL_TEAM_QUOTAS));

export function resetQuotasStore(): void {
  currentQuotas = JSON.parse(JSON.stringify(INITIAL_TEAM_QUOTAS));
}

// ─── Metrics Evaluator ────────────────────────────────────────────────────────
export function evaluateTeamMetrics(
  quota: Omit<TeamQuota, 'utilizationPercent' | 'varianceUsd' | 'status'>
): TeamQuota {
  const utilizationPercent = Number(
    ((quota.currentMonthSpendUsd / (quota.allocatedMonthlyQuotaUsd || 1)) * 100).toFixed(1)
  );
  const varianceUsd = Number(
    (quota.allocatedMonthlyQuotaUsd - quota.currentMonthSpendUsd).toFixed(2)
  );

  let status: QuotaStatus = 'healthy';
  if (utilizationPercent >= quota.hardLimitPercent) {
    status = 'breached';
  } else if (utilizationPercent >= quota.softLimitPercent) {
    status = 'warning';
  }

  return {
    ...quota,
    utilizationPercent,
    varianceUsd,
    status,
  };
}

// ─── 30-Day Burn-Down Series Generator ─────────────────────────────────────────
export function generateDailyBurnDownSeries(
  totalQuota: number,
  actualMonthSpend: number
): DailyBurnDownPoint[] {
  const points: DailyBurnDownPoint[] = [];
  const now = new Date();
  const currentDay = Math.min(30, Math.max(1, now.getDate()));
  const dailyIdealRate = totalQuota / 30; // Linear rate ~$1000/day
  const dailyActualRate = actualMonthSpend / 30; // Actual burn ~$948.33/day

  let actualAccumulator = 0;
  let projectedAccumulator = 0;

  for (let day = 1; day <= 30; day++) {
    const idealBurnUsd = Number((day * dailyIdealRate).toFixed(2));

    // Calculate simulated actual curve with slight weekend dampen
    const dayOfWeek = (day + 3) % 7; // Arbitrary offset
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const dayMultiplier = isWeekend ? 0.88 : 1.04;

    const dayActual = dailyActualRate * dayMultiplier;
    actualAccumulator += dayActual;

    if (day <= currentDay) {
      projectedAccumulator = actualAccumulator;
    } else {
      projectedAccumulator += dayActual;
    }

    const pad = (n: number) => n.toString().padStart(2, '0');
    const dateStr = `2026-09-${pad(day)}`;

    points.push({
      day,
      dateStr,
      idealBurnUsd,
      actualBurnUsd: day <= currentDay ? Number(actualAccumulator.toFixed(2)) : Number(actualAccumulator.toFixed(2)),
      projectedBurnUsd: Number(projectedAccumulator.toFixed(2)),
      quotaCeilingUsd: totalQuota,
    });
  }

  return points;
}

export function getDefaultQuotasForAccount(accountId: string = '982081090299', accountName: string = 'Production Account'): TeamQuota[] {
  return [
    {
      id: 'team-infra-core',
      teamName: `${accountName} - Core Infrastructure`,
      departmentHead: 'Sarah Chen (VP Cloud Infra)',
      costCenter: 'CC-INFRA-101',
      awsAccountIds: [accountId],
      allocatedMonthlyQuotaUsd: 12500.0,
      softLimitPercent: 80,
      hardLimitPercent: 100,
      currentMonthSpendUsd: 10850.0,
      projectedMonthEndSpendUsd: 11950.0,
      burnRateDailyUsd: 361.67,
      utilizationPercent: 86.8,
      varianceUsd: 1650.0,
      status: 'warning',
      slackChannel: '#finops-infra-alerts',
      notificationEmail: 'infra-alerts@finpilot.io',
      recentAlertEvent: {
        teamId: 'team-infra-core',
        teamName: `${accountName} - Core Infrastructure`,
        thresholdType: 'soft_warning',
        thresholdPercent: 80,
        spendUsd: 10850.0,
        quotaUsd: 12500.0,
        dispatchedAt: new Date().toISOString(),
        channel: '#finops-infra-alerts',
        payloadSnippet: `Soft limit 80% exceeded on AWS Account ${accountId}`,
      },
    },
    {
      id: 'team-apps-backend',
      teamName: `${accountName} - Microservices & APIs`,
      departmentHead: 'Marcus Vance (Principal Architect)',
      costCenter: 'CC-ENG-204',
      awsAccountIds: [accountId],
      allocatedMonthlyQuotaUsd: 9000.0,
      softLimitPercent: 85,
      hardLimitPercent: 100,
      currentMonthSpendUsd: 9450.0,
      projectedMonthEndSpendUsd: 10200.0,
      burnRateDailyUsd: 315.0,
      utilizationPercent: 105.0,
      varianceUsd: -450.0,
      status: 'breached',
      slackChannel: '#backend-service-costs',
      notificationEmail: 'backend-leads@finpilot.io',
      recentAlertEvent: {
        teamId: 'team-apps-backend',
        teamName: `${accountName} - Microservices & APIs`,
        thresholdType: 'hard_breach',
        thresholdPercent: 100,
        spendUsd: 9450.0,
        quotaUsd: 9000.0,
        dispatchedAt: new Date().toISOString(),
        channel: '#backend-service-costs',
        payloadSnippet: `Hard quota 100% breached on AWS Account ${accountId} (+$450 overage)`,
      },
    },
    {
      id: 'team-data-ml',
      teamName: `${accountName} - Data Platform & ML`,
      departmentHead: 'Elena Rostova (Head of AI)',
      costCenter: 'CC-DATA-302',
      awsAccountIds: [accountId],
      allocatedMonthlyQuotaUsd: 8500.0,
      softLimitPercent: 80,
      hardLimitPercent: 100,
      currentMonthSpendUsd: 6150.0,
      projectedMonthEndSpendUsd: 6800.0,
      burnRateDailyUsd: 205.0,
      utilizationPercent: 72.4,
      varianceUsd: 2350.0,
      status: 'healthy',
      slackChannel: '#data-ml-finops',
      notificationEmail: 'data-ml@finpilot.io',
    },
  ];
}

// ─── Quota Summary Getter ─────────────────────────────────────────────────────
export function getQuotaSummary(accountContext?: { accountId?: string; accountName?: string }): QuotaSummary {
  if (currentQuotas.length === 0) {
    currentQuotas = getDefaultQuotasForAccount(
      accountContext?.accountId || '982081090299',
      accountContext?.accountName || 'Production Account'
    );
  } else if (accountContext?.accountId) {
    // Ensure active account ID is reflected in team quotas
    currentQuotas = currentQuotas.map((t) => ({
      ...t,
      awsAccountIds: t.awsAccountIds.length > 0 ? t.awsAccountIds : [accountContext.accountId!],
    }));
  }

  const teams = currentQuotas.map((t) => evaluateTeamMetrics(t));

  const totalOrgQuotaUsd = Number(
    teams.reduce((sum, t) => sum + t.allocatedMonthlyQuotaUsd, 0).toFixed(2)
  );
  const totalOrgSpendUsd = Number(
    teams.reduce((sum, t) => sum + t.currentMonthSpendUsd, 0).toFixed(2)
  );
  const totalOrgUtilizationPercent = Number(
    ((totalOrgSpendUsd / (totalOrgQuotaUsd || 1)) * 100).toFixed(1)
  );
  const netVarianceUsd = Number((totalOrgQuotaUsd - totalOrgSpendUsd).toFixed(2));

  const healthyTeamsCount = teams.filter((t) => t.status === 'healthy').length;
  const warningTeamsCount = teams.filter((t) => t.status === 'warning').length;
  const breachedTeamsCount = teams.filter((t) => t.status === 'breached').length;

  const burnDownSeries = generateDailyBurnDownSeries(totalOrgQuotaUsd, totalOrgSpendUsd);
  const terraformBudgetsSnippet = generateTerraformOrgBudgets(teams);
  const cliBudgetCommand = generateCliOrgBudgetCommand();

  return {
    totalOrgQuotaUsd,
    totalOrgSpendUsd,
    totalOrgUtilizationPercent,
    netVarianceUsd,
    healthyTeamsCount,
    warningTeamsCount,
    breachedTeamsCount,
    teams,
    burnDownSeries,
    terraformBudgetsSnippet,
    cliBudgetCommand,
    awsAccountId: accountContext?.accountId,
    awsAccountName: accountContext?.accountName,
  };
}

// ─── Update Quota ─────────────────────────────────────────────────────────────
export function updateTeamQuota(payload: UpdateQuotaPayload): TeamQuota {
  const index = currentQuotas.findIndex((t) => t.id === payload.teamId);
  if (index === -1) {
    throw new Error(`Team quota not found for ID: ${payload.teamId}`);
  }

  const existing = currentQuotas[index];
  const updated: TeamQuota = evaluateTeamMetrics({
    ...existing,
    allocatedMonthlyQuotaUsd:
      payload.allocatedMonthlyQuotaUsd !== undefined
        ? payload.allocatedMonthlyQuotaUsd
        : existing.allocatedMonthlyQuotaUsd,
    softLimitPercent:
      payload.softLimitPercent !== undefined
        ? payload.softLimitPercent
        : existing.softLimitPercent,
    hardLimitPercent:
      payload.hardLimitPercent !== undefined
        ? payload.hardLimitPercent
        : existing.hardLimitPercent,
    departmentHead: payload.departmentHead || existing.departmentHead,
    slackChannel: payload.slackChannel || existing.slackChannel,
    notificationEmail: payload.notificationEmail || existing.notificationEmail,
  });

  currentQuotas[index] = updated;
  return updated;
}

// ─── Notification Webhook Dispatchers ─────────────────────────────────────────
export function generateSlackAlertPayload(
  team: TeamQuota,
  thresholdType: 'soft_warning' | 'hard_breach'
): string {
  const isBreach = thresholdType === 'hard_breach';
  const emoji = isBreach ? '🚨' : '⚠️';
  const title = isBreach ? 'CRITICAL QUOTA BREACH' : 'SOFT QUOTA THRESHOLD WARNING';

  return JSON.stringify(
    {
      channel: team.slackChannel,
      username: 'FinPilot Quota Sentinel',
      icon_emoji: isBreach ? ':rotating_light:' : ':warning:',
      blocks: [
        {
          type: 'header',
          text: {
            type: 'plain_text',
            text: `${emoji} ${title}: ${team.teamName}`,
            emoji: true,
          },
        },
        {
          type: 'section',
          fields: [
            {
              type: 'mrkdwn',
              text: `*Department Head:*\n${team.departmentHead}`,
            },
            {
              type: 'mrkdwn',
              text: `*Cost Center:*\n\`${team.costCenter}\``,
            },
            {
              type: 'mrkdwn',
              text: `*Monthly Quota:*\n$${team.allocatedMonthlyQuotaUsd.toLocaleString()}`,
            },
            {
              type: 'mrkdwn',
              text: `*Actual Spend (MTD):*\n$${team.currentMonthSpendUsd.toLocaleString()} (${team.utilizationPercent}%)`,
            },
          ],
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: isBreach
              ? `*Action Required:* Team has exceeded budget by *+$${Math.abs(team.varianceUsd).toFixed(2)}*. Immediate workload rightsizing or executive quota adjustment required.`
              : `*Advisory Notice:* Spend has entered the ${team.softLimitPercent}% warning corridor. Review unallocated resources.`,
          },
        },
        {
          type: 'actions',
          elements: [
            {
              type: 'button',
              text: {
                type: 'plain_text',
                text: 'View Quotas Cockpit',
              },
              url: 'http://localhost:3000/quotas',
              style: isBreach ? 'danger' : 'primary',
            },
          ],
        },
      ],
    },
    null,
    2
  );
}

export function generateTeamsAdaptiveCard(
  team: TeamQuota,
  thresholdType: 'soft_warning' | 'hard_breach'
): string {
  const isBreach = thresholdType === 'hard_breach';
  return JSON.stringify(
    {
      type: 'AdaptiveCard',
      version: '1.4',
      body: [
        {
          type: 'TextBlock',
          size: 'Medium',
          weight: 'Bolder',
          color: isBreach ? 'Attention' : 'Warning',
          text: `${isBreach ? '🚨 Critical Quota Breach' : '⚠️ Soft Quota Warning'}: ${team.teamName}`,
        },
        {
          type: 'FactSet',
          facts: [
            { title: 'Cost Center', value: team.costCenter },
            { title: 'Department Head', value: team.departmentHead },
            { title: 'Allocated Quota', value: `$${team.allocatedMonthlyQuotaUsd.toLocaleString()}` },
            { title: 'Current Spend', value: `$${team.currentMonthSpendUsd.toLocaleString()} (${team.utilizationPercent}%)` },
            { title: 'Variance', value: `$${team.varianceUsd.toLocaleString()}` },
          ],
        },
      ],
    },
    null,
    2
  );
}

// ─── IaC Blueprint Generators ─────────────────────────────────────────────────
export function generateTerraformOrgBudgets(teams: TeamQuota[]): string {
  const resources = teams
    .map(
      (t) => `
# Departmental Quota Budget for ${t.teamName}
resource "aws_budgets_budget" "budget_${t.id.replace(/-/g, '_')}" {
  name         = "finpilot-quota-${t.costCenter.toLowerCase()}"
  budget_type  = "COST"
  limit_amount = "${t.allocatedMonthlyQuotaUsd}"
  limit_unit   = "USD"
  time_unit    = "MONTHLY"

  cost_filter {
    name   = "TagKeyValue"
    values = ["user:CostCenter$${t.costCenter}"]
  }

  # Soft Warning Siren at ${t.softLimitPercent}% ($${(t.allocatedMonthlyQuotaUsd * (t.softLimitPercent / 100)).toFixed(0)})
  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = ${t.softLimitPercent}
    threshold_type             = "PERCENTAGE"
    notification_type          = "ACTUAL"
    subscriber_email_addresses = ["${t.notificationEmail}"]
  }

  # Hard Breach Siren at ${t.hardLimitPercent}% ($${t.allocatedMonthlyQuotaUsd.toFixed(0)})
  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = ${t.hardLimitPercent}
    threshold_type             = "PERCENTAGE"
    notification_type          = "FORECASTED"
    subscriber_email_addresses = ["${t.notificationEmail}", "finops-leads@company.internal"]
  }
}`
    )
    .join('\n');

  return `# FinPilot Departmental Quota Blueprints (Strict Read-Only Guarantee)
# Deploy via Terraform to provision tag-filtered AWS Budgets with dual-threshold sirens
${resources}`;
}

export function generateCliOrgBudgetCommand(): string {
  return `aws budgets create-budget \\
  --account-id 000011112222 \\
  --budget file://team-quotas-config.json \\
  --notifications-with-subscribers file://team-alerts.json`;
}

// ─── CSV Showback Ledger Exporter ─────────────────────────────────────────────
export function exportShowbackToCsv(teams: TeamQuota[]): string {
  const headers = [
    'Team ID',
    'Team Name',
    'Department Head',
    'Cost Center',
    'Allocated Quota (USD)',
    'Current Spend MTD (USD)',
    'Projected Month-End (USD)',
    'Daily Burn (USD)',
    'Utilization (%)',
    'Variance (USD)',
    'Status',
    'Slack Channel',
    'Notification Email',
  ];

  const rows = teams.map((t) => [
    `"${t.id}"`,
    `"${t.teamName}"`,
    `"${t.departmentHead}"`,
    `"${t.costCenter}"`,
    t.allocatedMonthlyQuotaUsd.toFixed(2),
    t.currentMonthSpendUsd.toFixed(2),
    t.projectedMonthEndSpendUsd.toFixed(2),
    t.burnRateDailyUsd.toFixed(2),
    `${t.utilizationPercent}%`,
    t.varianceUsd.toFixed(2),
    `"${t.status.toUpperCase()}"`,
    `"${t.slackChannel}"`,
    `"${t.notificationEmail}"`,
  ]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
