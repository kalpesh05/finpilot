export type SplitMethod = 'proportional_spend' | 'fixed_percentage' | 'even_split';

export interface CostCategoryRule {
  id: string;
  name: string;
  priority: number; // 1 = highest
  targetValue: string;
  matchingDimension: 'account' | 'tag' | 'service';
  matchingKey?: string; // e.g. 'Project', 'CostCenter', 'Environment'
  matchingValues: string[]; // e.g. ['checkout', 'payment-gateway']
}

export interface SharedCostItem {
  id: string;
  name: string;
  category: string;
  monthlyCostUsd: number;
  description: string;
  resourceId: string;
}

export interface SplitAllocation {
  categoryValue: string;
  directSpendUsd: number;
  allocatedSharedSpendUsd: number;
  fullyLoadedSpendUsd: number;
  percentageOfTotal: number;
  effectiveSplitPercentage: number;
  isUnallocated?: boolean;
}

export interface CostCategoryDefinition {
  id: string;
  name: string;
  description: string;
  effectiveDate: string;
  defaultValue: string;
  rules: CostCategoryRule[];
  sharedCostPool: SharedCostItem[];
  splitMethod: SplitMethod;
  allocations: SplitAllocation[];
}

export interface ErpLedgerEntry {
  transactionId: string;
  accountingDate: string;
  costCenterCode: string;
  businessUnit: string;
  directExpenseUsd: number;
  sharedOverheadAllocationUsd: number;
  totalDebitedUsd: number;
  glAccount: string;
}

export interface CostCategoriesSummary {
  totalSpendUsd: number;
  totalDirectSpendUsd: number;
  totalSharedSpendUsd: number;
  sharedOverheadPercentage: number;
  unallocatedSpendUsd: number;
  activeDefinition: CostCategoryDefinition;
  availableDefinitions: Array<{ id: string; name: string }>;
  availableSplitMethods: Array<{ id: SplitMethod; name: string; description: string }>;
  erpLedgerEntries: ErpLedgerEntry[];
}
