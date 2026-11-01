import {
  ComputeOptimizerClient,
  GetEC2InstanceRecommendationsCommand,
  GetEBSVolumeRecommendationsCommand,
  GetLambdaFunctionRecommendationsCommand,
} from '@aws-sdk/client-compute-optimizer';
import { AssumedCredentials } from './sts-client';
import { db } from '../db';

function createComputeOptimizerClient(creds: AssumedCredentials, region?: string): ComputeOptimizerClient {
  const credentials: any = {
    accessKeyId: creds.accessKeyId,
    secretAccessKey: creds.secretAccessKey,
  };
  if (creds.sessionToken) {
    credentials.sessionToken = creds.sessionToken;
  }
  return new ComputeOptimizerClient({
    region: region || process.env.AWS_REGION || 'us-east-1',
    credentials,
    maxAttempts: 3,
  });
}

export interface RecommendationResult {
  resourceType: string;
  resourceArn: string;
  resourceId: string;
  currentSpec: Record<string, any>;
  recommendedSpec: Record<string, any>;
  estimatedMonthlySavingsUsd: number;
  findingReason: string;
  category: string;
  riskLevel: string;
  cliPlaybook?: string;
  terraformPlaybook?: string;
  consolePlaybook?: string;
}

/**
 * Ingests Compute Optimizer recommendations for EC2, EBS, and Lambda.
 * Detects if the account has opted into Compute Optimizer.
 */
export async function fetchComputeOptimizerRecommendations(
  tenantId: string,
  creds: AssumedCredentials,
  region: string = 'us-east-1'
): Promise<{ isOptedIn: boolean; recommendations: RecommendationResult[] }> {
  const co = createComputeOptimizerClient(creds, region);
  const recommendations: RecommendationResult[] = [];

  try {
    // 1. EC2 Instance Recommendations
    try {
      const ec2Cmd = new GetEC2InstanceRecommendationsCommand({});
      const ec2Res = await co.send(ec2Cmd);

      for (const item of ec2Res.instanceRecommendations || []) {
        const finding = item.finding as string | undefined;
        if (finding === 'Overprovisioned' || finding === 'NotOptimized' || finding === 'OVER_PROVISIONED') {
          const topOption = item.recommendationOptions?.[0] as any;
          const estimatedSavings = parseFloat(
            topOption?.savingsOpportunity?.estimatedMonthlySavings?.value?.toString() ||
              topOption?.estimatedMonthlySavings?.value?.toString() ||
              '0'
          );

          if (estimatedSavings > 1.0) {
            const currentType = item.currentInstanceType || 'unknown';
            const targetType = topOption?.instanceType || 'unknown';
            const instanceId = item.instanceArn?.split('/').pop() || 'i-instance';

            recommendations.push({
              resourceType: 'EC2',
              resourceArn: item.instanceArn || '',
              resourceId: instanceId,
              category: 'rightsizing',
              riskLevel: 'low',
              currentSpec: {
                instanceType: currentType,
                finding: item.finding,
                findingReasonCodes: item.findingReasonCodes,
              },
              recommendedSpec: {
                instanceType: targetType,
                performanceRisk: topOption?.performanceRisk || 0,
              },
              estimatedMonthlySavingsUsd: estimatedSavings,
              findingReason: `EC2 instance is overprovisioned. Downsize from ${currentType} to ${targetType} for identical workload performance.`,
              cliPlaybook: `aws ec2 stop-instances --instance-ids ${instanceId}\naws ec2 modify-instance-attribute --instance-id ${instanceId} --instance-type "{\\"Value\\": \\"${targetType}\\"}"\naws ec2 start-instances --instance-ids ${instanceId}`,
              terraformPlaybook: `resource "aws_instance" "app" {\n  # Changed from ${currentType} to ${targetType}\n  instance_type = "${targetType}"\n  # ... other configuration\n}`,
              consolePlaybook: `1. Open AWS EC2 Console > Instances.\n2. Select ${instanceId} and click Instance State > Stop instance.\n3. Click Actions > Instance settings > Change instance type.\n4. Select ${targetType} and click Apply.\n5. Click Instance State > Start instance.`,
            });
          }
        }
      }
    } catch (err: any) {
      if (err.name === 'OptInRequiredException' || err.message?.includes('opt-in')) {
        return { isOptedIn: false, recommendations: [] };
      }
    }

    // 2. EBS Volume Recommendations
    try {
      const ebsCmd = new GetEBSVolumeRecommendationsCommand({});
      const ebsRes = await co.send(ebsCmd);

      for (const item of ebsRes.volumeRecommendations || []) {
        const ebsFinding = item.finding as string | undefined;
        if (ebsFinding === 'NotOptimized' || ebsFinding === 'NOT_OPTIMIZED') {
          const topOption = item.volumeRecommendationOptions?.[0] as any;
          const estimatedSavings = parseFloat(
            topOption?.savingsOpportunity?.estimatedMonthlySavings?.value?.toString() ||
              topOption?.estimatedMonthlySavings?.value?.toString() ||
              '0'
          );

          const volId = item.volumeArn?.split('/').pop() || 'vol-volume';
          recommendations.push({
            resourceType: 'EBS',
            resourceArn: item.volumeArn || '',
            resourceId: volId,
            category: 'rightsizing',
            riskLevel: 'none',
            currentSpec: {
              type: item.currentConfiguration?.volumeType,
              sizeGb: item.currentConfiguration?.volumeSize,
              iops: item.currentConfiguration?.volumeBaselineIOPS,
            },
            recommendedSpec: {
              type: topOption?.configuration?.volumeType,
              sizeGb: topOption?.configuration?.volumeSize,
              iops: topOption?.configuration?.volumeBaselineIOPS,
            },
            estimatedMonthlySavingsUsd: Math.round(estimatedSavings * 100) / 100,
            findingReason: `EBS volume ${volId} has provisioned IOPS/throughput exceeding actual utilization.`,
            cliPlaybook: `aws ec2 modify-volume --volume-id ${volId} --volume-type ${topOption?.configuration?.volumeType || 'gp3'}`,
            terraformPlaybook: `resource "aws_ebs_volume" "disk" {\n  type = "${topOption?.configuration?.volumeType || 'gp3'}"\n}`,
            consolePlaybook: `1. Open EC2 Console > Volumes.\n2. Select ${volId} > Actions > Modify volume.\n3. Change type to ${topOption?.configuration?.volumeType || 'gp3'}.\n4. Click Modify (zero downtime - modifies live).`,
          });
        }
      }
    } catch (err) {
      // Non-blocking
    }

    // 3. Lambda Recommendations
    try {
      const lambdaCmd = new GetLambdaFunctionRecommendationsCommand({});
      const lambdaRes = await co.send(lambdaCmd);

      for (const item of lambdaRes.lambdaFunctionRecommendations || []) {
        const lambdaFinding = item.finding as string | undefined;
        if (lambdaFinding === 'NotOptimized' || lambdaFinding === 'NOT_OPTIMIZED') {
          const topOption = item.memorySizeRecommendationOptions?.[0] as any;
          const funcName = item.functionArn?.split(':').pop() || 'lambda-fn';
          const estimatedSavings = parseFloat(
            topOption?.savingsOpportunity?.estimatedMonthlySavings?.value?.toString() ||
              topOption?.estimatedMonthlySavings?.value?.toString() ||
              '0'
          );

          recommendations.push({
            resourceType: 'Lambda',
            resourceArn: item.functionArn || '',
            resourceId: funcName,
            category: 'rightsizing',
            riskLevel: 'low',
            currentSpec: {
              memoryMb: item.currentMemorySize,
            },
            recommendedSpec: {
              memoryMb: topOption?.memorySize,
            },
            estimatedMonthlySavingsUsd: Math.round(estimatedSavings * 100) / 100,
            findingReason: `Lambda function ${funcName} is allocated ${item.currentMemorySize}MB but consumes less than ${topOption?.memorySize}MB during peak executions.`,
            cliPlaybook: `aws lambda update-function-configuration --function-name ${funcName} --memory-size ${topOption?.memorySize || 256}`,
            terraformPlaybook: `resource "aws_lambda_function" "fn" {\n  function_name = "${funcName}"\n  memory_size   = ${topOption?.memorySize || 256}\n}`,
            consolePlaybook: `1. Open AWS Lambda Console > Functions > ${funcName}.\n2. Configuration tab > General configuration > Edit.\n3. Adjust Memory to ${topOption?.memorySize || 256} MB and Save.`,
          });
        }
      }
    } catch (err) {
      // Non-blocking
    }

    await db.platformAuditLog.create({
      data: {
        tenantId,
        action: 'compute_opt_get_recommendations',
        status: 'success',
        apiEndpoint: 'compute-optimizer:Get*Recommendations',
        initiatedBy: 'system_ingest',
      },
    });

    return { isOptedIn: true, recommendations };
  } catch (error: any) {
    if (error.name === 'OptInRequiredException' || error.message?.includes('opt-in')) {
      return { isOptedIn: false, recommendations: [] };
    }
    throw error;
  }
}
