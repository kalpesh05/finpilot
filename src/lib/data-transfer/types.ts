export type TransferCategory =
  | 'nat_gateway'
  | 'cross_az'
  | 'internet_egress'
  | 'cross_region'
  | 'transit_gateway';

export interface TransferFlow {
  id: string;
  sourceResource: string;
  sourceType: string;
  sourceVpcId: string;
  sourceAvailabilityZone: string;
  destination: string;
  destinationType: 's3' | 'dynamodb' | 'internet' | 'other_az' | 'other_region' | 'peered_vpc';
  category: TransferCategory;
  region: string;
  monthlyVolumeGb: number;
  ratePerGb: number;
  monthlyCostUsd: number;
  optimizedCostUsd: number;
  potentialSavingsUsd: number;
  savingsPercentage: number;
  remediationType: 's3_gateway_endpoint' | 'dynamodb_gateway_endpoint' | 'interface_endpoint' | 'k8s_topology_routing' | 'cloudfront_cdn' | 'vpc_peering';
  recommendationTitle: string;
  recommendationDetail: string;
  terraformSnippet: string;
  cliRemediation: string;
  athenaDiagnosticQuery: string;
}

export interface TopTalkerResource {
  resourceId: string;
  resourceName: string;
  resourceType: string;
  vpcId: string;
  availabilityZone: string;
  monthlyBytesGb: number;
  monthlyCostUsd: number;
  primaryDestination: string;
  riskLevel: 'high' | 'medium' | 'low';
}

export interface CategoryBreakdown {
  category: TransferCategory;
  name: string;
  totalVolumeGb: number;
  totalCostUsd: number;
  percentageOfSpend: number;
  potentialSavingsUsd: number;
  rateDescription: string;
  flowCount: number;
  primaryRemediation: string;
}

export interface FlowLogQueryTemplate {
  title: string;
  description: string;
  engine: 'athena' | 'cloudwatch_insights';
  query: string;
}

export interface DataTransferSummary {
  totalVolumeGb: number;
  totalVolumeTb: number;
  totalSpendUsd: number;
  totalPotentialSavingsUsd: number;
  savingsPercentage: number;
  highFeeNatVolumeGb: number;
  highFeeNatSpendUsd: number;
  categories: Record<TransferCategory, CategoryBreakdown>;
  flows: TransferFlow[];
  topTalkers: TopTalkerResource[];
  diagnosticQueries: FlowLogQueryTemplate[];
  awsAccountId?: string;
  awsAccountName?: string;
}
