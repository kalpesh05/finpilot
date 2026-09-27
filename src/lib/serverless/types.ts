export type LambdaArchitecture = 'x86_64' | 'arm64';
export type ApiGatewayType = 'REST' | 'HTTP' | 'WEBSOCKET';

export interface LambdaFunction {
  functionName: string;
  functionArn: string;
  runtime: string;
  memorySizeMb: number;
  architecture: LambdaArchitecture;
  p99MemoryUsedMb: number;
  averageDurationMs: number;
  monthlyInvocations: number;
  hasProvisionedConcurrency: boolean;
  provisionedConcurrencyCount: number;
  monthlyCostUsd: number;
  environment: 'production' | 'staging' | 'development';
  region: string;
}

export interface ApiGatewayEndpoint {
  apiId: string;
  apiName: string;
  apiType: ApiGatewayType;
  monthlyRequests: number;
  monthlyCostUsd: number;
  environment: 'production' | 'staging' | 'development';
  region: string;
}

export type ServerlessRecommendationType =
  | 'memory_rightsizing'
  | 'graviton_arm64'
  | 'provisioned_concurrency_cleanup'
  | 'apigateway_http_migration';

export interface ServerlessRecommendation {
  id: string;
  resourceId: string;
  type: ServerlessRecommendationType;
  title: string;
  description: string;
  currentSpec: string;
  recommendedSpec: string;
  monthlySavingsUsd: number;
  savingsPercent: number;
  risk: 'Zero Downtime' | 'Low Risk' | 'Requires Testing';
  cliPlaybook: string;
  terraformPlaybook: string;
  serverlessYamlSnippet: string;
}

export interface ServerlessFleetSummary {
  totalFunctions: number;
  totalApiGateways: number;
  totalMonthlySpendUsd: number;
  potentialMonthlySavingsUsd: number;
  gravitonAdoptionPercent: number;
  overProvisionedMemoryCount: number;
  totalInvocationsMonthly: number;
}
