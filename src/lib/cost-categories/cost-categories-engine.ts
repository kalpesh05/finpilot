import {
  SplitMethod,
  CostCategoryRule,
  SharedCostItem,
  SplitAllocation,
  CostCategoryDefinition,
  ErpLedgerEntry,
  CostCategoriesSummary,
} from './types';

// ─── Shared Platform Cost Pool ───────────────────────────────────────────────
export const SHARED_COST_POOL: SharedCostItem[] = [
  {
    id: 'shared-eks-platform',
    name: 'Central EKS Platform Core',
    category: 'Kubernetes Infrastructure',
    monthlyCostUsd: 3850.0,
    description: 'Shared cluster controllers: Istio service mesh, Karpenter autoscaling, CoreDNS, Prometheus & Grafana stack.',
    resourceId: 'arn:aws:eks:us-east-1:000011112222:cluster/shared-platform-prod',
  },
  {
    id: 'shared-enterprise-support',
    name: 'AWS Enterprise Support Plan',
    category: 'AWS Cloud Support',
    monthlyCostUsd: 1422.5,
    description: '24/7 designated Technical Account Manager (TAM) and 15-minute P1 incident response SLA fee.',
    resourceId: 'arn:aws:support:global:000011112222:subscription/enterprise',
  },
  {
    id: 'shared-transit-gateway',
    name: 'Shared Transit Gateway & Direct Connect',
    category: 'Networking & Backhaul',
    monthlyCostUsd: 1200.0,
    description: 'Central TGW inter-VPC hub connecting 9 production/staging accounts with on-premise datacenter.',
    resourceId: 'tgw-0987654321fedcba0',
  },
  {
    id: 'shared-observability-security',
    name: 'Security Hub, GuardDuty & Central Logging',
    category: 'Security & Compliance',
    monthlyCostUsd: 777.5,
    description: 'Organization-wide GuardDuty threat detectors, AWS Security Hub CIS benchmarks, and centralized CloudTrail bucket.',
    resourceId: 'arn:aws:securityhub:us-east-1:000011112222:hub/default',
  },
];

// ─── Base Direct Spending per Business Unit ──────────────────────────────────
export interface BusinessUnitDirectConfig {
  categoryValue: string;
  directSpendUsd: number;
  costCenterCode: string;
  glAccount: string;
  isUnallocated?: boolean;
}

export const BASE_BUSINESS_UNITS: BusinessUnitDirectConfig[] = [
  {
    categoryValue: 'Payments & Financial Services',
    directSpendUsd: 10600.0,
    costCenterCode: 'CC-1010',
    glAccount: '6010-CLOUD-PAYMENTS',
  },
  {
    categoryValue: 'Logistics & Global Fulfillment',
    directSpendUsd: 6360.0,
    costCenterCode: 'CC-2020',
    glAccount: '6020-CLOUD-LOGISTICS',
  },
  {
    categoryValue: 'Growth, Marketing & Analytics',
    directSpendUsd: 3180.0,
    costCenterCode: 'CC-3030',
    glAccount: '6030-CLOUD-GROWTH',
  },
  {
    categoryValue: 'Unallocated / Dark Spend',
    directSpendUsd: 1060.0,
    costCenterCode: 'CC-9999',
    glAccount: '6099-CLOUD-SUSPENSE',
    isUnallocated: true,
  },
];

// ─── Cost Category Matching Rules ───────────────────────────────────────────
export const BUSINESS_UNIT_RULES: CostCategoryRule[] = [
  {
    id: 'rule-bu-payments',
    name: 'Payments & Checkout Allocation Rule',
    priority: 1,
    targetValue: 'Payments & Financial Services',
    matchingDimension: 'tag',
    matchingKey: 'BusinessUnit',
    matchingValues: ['Payments', 'Checkout', 'FinTech', 'Billing'],
  },
  {
    id: 'rule-bu-logistics',
    name: 'Logistics & Supply Chain Allocation Rule',
    priority: 2,
    targetValue: 'Logistics & Global Fulfillment',
    matchingDimension: 'tag',
    matchingKey: 'BusinessUnit',
    matchingValues: ['Logistics', 'Fulfillment', 'Warehouse', 'Dispatch'],
  },
  {
    id: 'rule-bu-growth',
    name: 'Marketing & Analytics Allocation Rule',
    priority: 3,
    targetValue: 'Growth, Marketing & Analytics',
    matchingDimension: 'tag',
    matchingKey: 'BusinessUnit',
    matchingValues: ['Growth', 'Marketing', 'BI', 'DataScience'],
  },
];

// ─── Split Allocation Calculator ─────────────────────────────────────────────
export function calculateSplitAllocations(
  splitMethod: SplitMethod = 'proportional_spend',
  sharedPool: SharedCostItem[] = SHARED_COST_POOL,
  businessUnits: BusinessUnitDirectConfig[] = BASE_BUSINESS_UNITS
): SplitAllocation[] {
  const totalSharedSpend = sharedPool.reduce((sum, item) => sum + item.monthlyCostUsd, 0);
  const totalDirectSpend = businessUnits.reduce((sum, bu) => sum + bu.directSpendUsd, 0);
  const totalSpend = totalDirectSpend + totalSharedSpend;

  const activeUnits = businessUnits.filter((bu) => !bu.isUnallocated);

  return businessUnits.map((bu) => {
    let allocatedShared = 0;
    let effectiveSplitPct = 0;

    if (splitMethod === 'proportional_spend') {
      // Split strictly based on direct spend fraction
      const ratio = bu.directSpendUsd / (totalDirectSpend || 1);
      allocatedShared = Number((totalSharedSpend * ratio).toFixed(2));
      effectiveSplitPct = Number((ratio * 100).toFixed(1));
    } else if (splitMethod === 'fixed_percentage') {
      // Fixed: 50% Payments, 30% Logistics, 20% Growth (Unallocated gets $0 shared)
      if (bu.categoryValue === 'Payments & Financial Services') {
        effectiveSplitPct = 50.0;
        allocatedShared = Number((totalSharedSpend * 0.5).toFixed(2));
      } else if (bu.categoryValue === 'Logistics & Global Fulfillment') {
        effectiveSplitPct = 30.0;
        allocatedShared = Number((totalSharedSpend * 0.3).toFixed(2));
      } else if (bu.categoryValue === 'Growth, Marketing & Analytics') {
        effectiveSplitPct = 20.0;
        allocatedShared = Number((totalSharedSpend * 0.2).toFixed(2));
      } else {
        effectiveSplitPct = 0.0;
        allocatedShared = 0.0;
      }
    } else if (splitMethod === 'even_split') {
      // Divided equally across active units (unallocated gets $0 shared)
      if (!bu.isUnallocated) {
        const count = activeUnits.length || 1;
        effectiveSplitPct = Number((100 / count).toFixed(1));
        if (bu.categoryValue === 'Growth, Marketing & Analytics') {
          // Adjust 1 cent rounding so total allocated matches exactly
          allocatedShared = Number((totalSharedSpend / count - 0.01).toFixed(2));
        } else {
          allocatedShared = Number((totalSharedSpend / count).toFixed(2));
        }
      } else {
        effectiveSplitPct = 0.0;
        allocatedShared = 0.0;
      }
    }

    const fullyLoadedSpendUsd = Number((bu.directSpendUsd + allocatedShared).toFixed(2));
    const percentageOfTotal = Number(((fullyLoadedSpendUsd / (totalSpend || 1)) * 100).toFixed(1));

    return {
      categoryValue: bu.categoryValue,
      directSpendUsd: bu.directSpendUsd,
      allocatedSharedSpendUsd: allocatedShared,
      fullyLoadedSpendUsd,
      percentageOfTotal,
      effectiveSplitPercentage: effectiveSplitPct,
      isUnallocated: bu.isUnallocated,
    };
  });
}

// ─── ERP General Ledger Entry Generator ─────────────────────────────────────
export function generateErpLedgerEntries(
  allocations: SplitAllocation[],
  businessUnits: BusinessUnitDirectConfig[] = BASE_BUSINESS_UNITS
): ErpLedgerEntry[] {
  const nowStr = new Date().toISOString().split('T')[0];

  return allocations.map((alloc, idx) => {
    const cfg = businessUnits.find((b) => b.categoryValue === alloc.categoryValue);
    return {
      transactionId: `TXN-FIN-${idx + 101}`,
      accountingDate: nowStr,
      costCenterCode: cfg?.costCenterCode || 'CC-9999',
      businessUnit: alloc.categoryValue,
      directExpenseUsd: alloc.directSpendUsd,
      sharedOverheadAllocationUsd: alloc.allocatedSharedSpendUsd,
      totalDebitedUsd: alloc.fullyLoadedSpendUsd,
      glAccount: cfg?.glAccount || '6099-CLOUD-SUSPENSE',
    };
  });
}

// ─── CSV Export Builder ──────────────────────────────────────────────────────
export function exportLedgerToCsv(entries: ErpLedgerEntry[]): string {
  const headers = [
    'TransactionID',
    'AccountingDate',
    'CostCenterCode',
    'BusinessUnit',
    'DirectExpenseUSD',
    'SharedOverheadUSD',
    'TotalDebitedUSD',
    'GLAccount',
  ];

  const rows = entries.map((e) => [
    e.transactionId,
    e.accountingDate,
    e.costCenterCode,
    `"${e.businessUnit}"`,
    e.directExpenseUsd.toFixed(2),
    e.sharedOverheadAllocationUsd.toFixed(2),
    e.totalDebitedUsd.toFixed(2),
    e.glAccount,
  ]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

// ─── Summary Generator ───────────────────────────────────────────────────────
export function getCostCategoriesSummary(
  splitMethod: SplitMethod = 'proportional_spend'
): CostCategoriesSummary {
  const sharedPool = SHARED_COST_POOL;
  const businessUnits = BASE_BUSINESS_UNITS;

  const totalSharedSpendUsd = Number(
    sharedPool.reduce((sum, item) => sum + item.monthlyCostUsd, 0).toFixed(2)
  );
  const totalDirectSpendUsd = Number(
    businessUnits.reduce((sum, bu) => sum + bu.directSpendUsd, 0).toFixed(2)
  );
  const totalSpendUsd = Number((totalDirectSpendUsd + totalSharedSpendUsd).toFixed(2));
  const sharedOverheadPercentage = Number(
    ((totalSharedSpendUsd / (totalSpendUsd || 1)) * 100).toFixed(1)
  );

  const unallocatedConfig = businessUnits.find((bu) => bu.isUnallocated);
  const unallocatedSpendUsd = unallocatedConfig ? unallocatedConfig.directSpendUsd : 0;

  const allocations = calculateSplitAllocations(splitMethod, sharedPool, businessUnits);
  const erpLedgerEntries = generateErpLedgerEntries(allocations, businessUnits);

  const activeDefinition: CostCategoryDefinition = {
    id: 'cc-def-business-units',
    name: 'Enterprise Business Units (With Shared Cost Splits)',
    description:
      'Maps AWS account and tag telemetry into business units, and redistributes shared platform and enterprise support costs across departments.',
    effectiveDate: '2026-01-01',
    defaultValue: 'Unallocated / Dark Spend',
    rules: BUSINESS_UNIT_RULES,
    sharedCostPool: sharedPool,
    splitMethod,
    allocations,
  };

  return {
    totalSpendUsd,
    totalDirectSpendUsd,
    totalSharedSpendUsd,
    sharedOverheadPercentage,
    unallocatedSpendUsd,
    activeDefinition,
    availableDefinitions: [
      { id: 'cc-def-business-units', name: 'Business Units & Shared Splits' },
      { id: 'cc-def-environments', name: 'Environment Tiering (Prod/Stage/Dev)' },
    ],
    availableSplitMethods: [
      {
        id: 'proportional_spend',
        name: 'Spend-Proportional (Default)',
        description: 'Allocates shared overhead in direct proportion to each department’s monthly cloud spend.',
      },
      {
        id: 'fixed_percentage',
        name: 'Fixed 50/30/20 Ratio',
        description: 'Enforces fixed executive chargeback ratios: 50% Payments, 30% Logistics, 20% Growth.',
      },
      {
        id: 'even_split',
        name: 'Equal Division',
        description: 'Divides shared overhead equally across all 3 active business units regardless of spend.',
      },
    ],
    erpLedgerEntries,
  };
}

// ─── IaC Blueprint Generator ─────────────────────────────────────────────────
export function generateCostCategoryTerraform(definition: CostCategoryDefinition): string {
  return `# AWS Cost Category Definition with Split Chargeback Rules
resource "aws_ce_cost_category" "business_units" {
  name         = "FinPilot-Business-Units"
  rule_version = "CostCategoryExpression.v1"
  default_value = "${definition.defaultValue}"

  # Priority 1: Payments & Financial Services
  rule {
    value = "Payments & Financial Services"
    rule {
      and {
        dimension {
          key           = "BusinessUnit"
          values        = ["Payments", "Checkout", "FinTech", "Billing"]
          match_options = ["EQUALS"]
        }
      }
    }
  }

  # Priority 2: Logistics & Global Fulfillment
  rule {
    value = "Logistics & Global Fulfillment"
    rule {
      and {
        dimension {
          key           = "BusinessUnit"
          values        = ["Logistics", "Fulfillment", "Warehouse"]
          match_options = ["EQUALS"]
        }
      }
    }
  }

  # Priority 3: Growth, Marketing & Analytics
  rule {
    value = "Growth, Marketing & Analytics"
    rule {
      and {
        dimension {
          key           = "BusinessUnit"
          values        = ["Growth", "Marketing", "BI"]
          match_options = ["EQUALS"]
        }
      }
    }
  }

  # Split Chargeback Rule for Shared Platform Services
  split_charge_rule {
    source = "Shared Platform Services"
    targets = [
      "Payments & Financial Services",
      "Logistics & Global Fulfillment",
      "Growth, Marketing & Analytics"
    ]
    method = "${definition.splitMethod === 'proportional_spend' ? 'PROPORTIONAL' : 'EVEN'}"
  }

  tags = {
    ManagedBy = "FinPilot"
    FinOps    = "Chargeback-v1"
  }
}`;
}

export function generateCostCategoryCli(definition: CostCategoryDefinition): string {
  return `aws ce create-cost-category-definition \\
  --name "FinPilot-Business-Units" \\
  --rule-version "CostCategoryExpression.v1" \\
  --default-value "${definition.defaultValue}" \\
  --rules file://cost-category-rules.json`;
}
