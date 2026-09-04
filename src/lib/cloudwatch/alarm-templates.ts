import { FinOpsAlarmTemplate } from './types';

export const FINOPS_ALARM_TEMPLATES: FinOpsAlarmTemplate[] = [
  {
    id: 'ec2-idle-zombie',
    title: 'EC2 Zombie Instance Detector (Idle CPU < 5%)',
    service: 'EC2',
    category: 'cost',
    description: 'Detects underutilized virtual machines running at under 5% average CPU for over 48 hours to trigger rightsizing or automated stop.',
    metricName: 'CPUUtilization',
    namespace: 'AWS/EC2',
    statistic: 'Average',
    periodSeconds: 3600,
    evaluationPeriods: 48,
    threshold: 5.0,
    comparisonOperator: 'LessThanOrEqualToThreshold',
    unit: 'Percent',
    severity: 'warning',
    terraformSnippet: `resource "aws_cloudwatch_metric_alarm" "ec2_zombie_idle_cpu" {
  alarm_name          = "finops-ec2-idle-zombie-alert"
  comparison_operator = "LessThanOrEqualToThreshold"
  evaluation_periods  = 48
  metric_name         = "CPUUtilization"
  namespace           = "AWS/EC2"
  period              = 3600
  statistic           = "Average"
  threshold           = 5.0
  alarm_description   = "Flag idle EC2 instances (<5% CPU for 48h) for rightsizing or termination"
  alarm_actions       = [var.finops_sns_topic_arn]

  dimensions = {
    AutoScalingGroupName = "production-app-asg"
  }
}`,
    awsCliSnippet: `aws cloudwatch put-metric-alarm \\
  --alarm-name "finops-ec2-idle-zombie-alert" \\
  --alarm-description "Flag idle EC2 instances (<5% CPU for 48h) for rightsizing or termination" \\
  --metric-name CPUUtilization \\
  --namespace AWS/EC2 \\
  --statistic Average \\
  --period 3600 \\
  --threshold 5.0 \\
  --comparison-operator LessThanOrEqualToThreshold \\
  --evaluation-periods 48 \\
  --alarm-actions arn:aws:sns:us-east-1:123456789012:finops-alerts`,
    cloudformationSnippet: `Type: AWS::CloudWatch::Alarm
Properties:
  AlarmName: finops-ec2-idle-zombie-alert
  AlarmDescription: Flag idle EC2 instances (<5% CPU for 48h) for rightsizing or termination
  MetricName: CPUUtilization
  Namespace: AWS/EC2
  Statistic: Average
  Period: 3600
  Threshold: 5.0
  ComparisonOperator: LessThanOrEqualToThreshold
  EvaluationPeriods: 48
  AlarmActions:
    - !Ref FinOpsSnsTopicArn`,
  },
  {
    id: 'nat-gateway-runaway-transfer',
    title: 'NAT Gateway Runaway Egress Spiker (>50GB/day)',
    service: 'VPC / NAT Gateway',
    category: 'cost',
    description: 'Catches runaway data transfer out of private subnets to external services, identifying missing S3/DynamoDB VPC Gateway Endpoints.',
    metricName: 'BytesOutToDestination',
    namespace: 'AWS/NATGateway',
    statistic: 'Sum',
    periodSeconds: 3600,
    evaluationPeriods: 24,
    threshold: 53687091200, // 50 GB in bytes
    comparisonOperator: 'GreaterThanOrEqualToThreshold',
    unit: 'Bytes',
    severity: 'critical',
    terraformSnippet: `resource "aws_cloudwatch_metric_alarm" "nat_runaway_egress" {
  alarm_name          = "finops-nat-gateway-runaway-egress"
  comparison_operator = "GreaterThanOrEqualToThreshold"
  evaluation_periods  = 24
  metric_name         = "BytesOutToDestination"
  namespace           = "AWS/NATGateway"
  period              = 3600
  statistic           = "Sum"
  threshold           = 53687091200 # 50 GB
  alarm_description   = "Catches cross-AZ and internet data egress exceeding 50GB daily to stop surprise VPC fees"
  alarm_actions       = [var.finops_sns_topic_arn]

  dimensions = {
    NatGatewayId = "nat-0a1b2c3d4e5f6g7h8"
  }
}`,
    awsCliSnippet: `aws cloudwatch put-metric-alarm \\
  --alarm-name "finops-nat-gateway-runaway-egress" \\
  --alarm-description "Catches cross-AZ and internet data egress exceeding 50GB daily" \\
  --metric-name BytesOutToDestination \\
  --namespace AWS/NATGateway \\
  --statistic Sum \\
  --period 3600 \\
  --threshold 53687091200 \\
  --comparison-operator GreaterThanOrEqualToThreshold \\
  --evaluation-periods 24 \\
  --alarm-actions arn:aws:sns:us-east-1:123456789012:finops-alerts`,
    cloudformationSnippet: `Type: AWS::CloudWatch::Alarm
Properties:
  AlarmName: finops-nat-gateway-runaway-egress
  AlarmDescription: Catches cross-AZ and internet data egress exceeding 50GB daily
  MetricName: BytesOutToDestination
  Namespace: AWS/NATGateway
  Statistic: Sum
  Period: 3600
  Threshold: 53687091200
  ComparisonOperator: GreaterThanOrEqualToThreshold
  EvaluationPeriods: 24
  AlarmActions:
    - !Ref FinOpsSnsTopicArn`,
  },
  {
    id: 'lambda-recursive-loop',
    title: 'Lambda Serverless Runaway / Recursive Loop Guard',
    service: 'Lambda',
    category: 'cost',
    description: 'Guards against infinite S3/SQS/DynamoDB triggers invoking Lambda functions rapidly and causing exponential serverless bills.',
    metricName: 'Invocations',
    namespace: 'AWS/Lambda',
    statistic: 'Sum',
    periodSeconds: 300,
    evaluationPeriods: 3,
    threshold: 250000,
    comparisonOperator: 'GreaterThanOrEqualToThreshold',
    unit: 'Count',
    severity: 'critical',
    terraformSnippet: `resource "aws_cloudwatch_metric_alarm" "lambda_runaway_loop" {
  alarm_name          = "finops-lambda-runaway-loop-detector"
  comparison_operator = "GreaterThanOrEqualToThreshold"
  evaluation_periods  = 3
  metric_name         = "Invocations"
  namespace           = "AWS/Lambda"
  period              = 300
  statistic           = "Sum"
  threshold           = 250000
  alarm_description   = "Immediate halt alert for runaway Lambda function loops exceeding 250k executions in 15min"
  alarm_actions       = [var.finops_emergency_pager_arn]

  dimensions = {
    FunctionName = "order-processor-lambda"
  }
}`,
    awsCliSnippet: `aws cloudwatch put-metric-alarm \\
  --alarm-name "finops-lambda-runaway-loop-detector" \\
  --alarm-description "Immediate halt alert for runaway Lambda function loops" \\
  --metric-name Invocations \\
  --namespace AWS/Lambda \\
  --statistic Sum \\
  --period 300 \\
  --threshold 250000 \\
  --comparison-operator GreaterThanOrEqualToThreshold \\
  --evaluation-periods 3 \\
  --alarm-actions arn:aws:sns:us-east-1:123456789012:finops-emergency`,
    cloudformationSnippet: `Type: AWS::CloudWatch::Alarm
Properties:
  AlarmName: finops-lambda-runaway-loop-detector
  AlarmDescription: Immediate halt alert for runaway Lambda function loops
  MetricName: Invocations
  Namespace: AWS/Lambda
  Statistic: Sum
  Period: 300
  Threshold: 250000
  ComparisonOperator: GreaterThanOrEqualToThreshold
  EvaluationPeriods: 3
  AlarmActions:
    - !Ref FinOpsEmergencyPagerArn`,
  },
  {
    id: 'rds-storage-critical',
    title: 'RDS Storage Auto-Expand Cost Hazard (<10GB Free)',
    service: 'RDS',
    category: 'reliability',
    description: 'Warns before database storage fills up and triggers expensive AWS automatic storage auto-scaling allocations or unrecoverable lockups.',
    metricName: 'FreeStorageSpace',
    namespace: 'AWS/RDS',
    statistic: 'Minimum',
    periodSeconds: 300,
    evaluationPeriods: 3,
    threshold: 10737418240, // 10 GB in bytes
    comparisonOperator: 'LessThanOrEqualToThreshold',
    unit: 'Bytes',
    severity: 'warning',
    terraformSnippet: `resource "aws_cloudwatch_metric_alarm" "rds_free_storage_critical" {
  alarm_name          = "finops-rds-storage-exhaustion-risk"
  comparison_operator = "LessThanOrEqualToThreshold"
  evaluation_periods  = 3
  metric_name         = "FreeStorageSpace"
  namespace           = "AWS/RDS"
  period              = 300
  statistic           = "Minimum"
  threshold           = 10737418240 # 10 GB
  alarm_description   = "Alert when RDS free disk space drops below 10GB to manage capacity without emergency overcharges"
  alarm_actions       = [var.finops_sns_topic_arn]

  dimensions = {
    DBInstanceIdentifier = "production-postgres-primary"
  }
}`,
    awsCliSnippet: `aws cloudwatch put-metric-alarm \\
  --alarm-name "finops-rds-storage-exhaustion-risk" \\
  --alarm-description "Alert when RDS free disk space drops below 10GB" \\
  --metric-name FreeStorageSpace \\
  --namespace AWS/RDS \\
  --statistic Minimum \\
  --period 300 \\
  --threshold 10737418240 \\
  --comparison-operator LessThanOrEqualToThreshold \\
  --evaluation-periods 3 \\
  --alarm-actions arn:aws:sns:us-east-1:123456789012:finops-alerts`,
    cloudformationSnippet: `Type: AWS::CloudWatch::Alarm
Properties:
  AlarmName: finops-rds-storage-exhaustion-risk
  AlarmDescription: Alert when RDS free disk space drops below 10GB
  MetricName: FreeStorageSpace
  Namespace: AWS/RDS
  Statistic: Minimum
  Period: 300
  Threshold: 10737418240
  ComparisonOperator: LessThanOrEqualToThreshold
  EvaluationPeriods: 3
  AlarmActions:
    - !Ref FinOpsSnsTopicArn`,
  },
  {
    id: 'ebs-burst-balance-depleted',
    title: 'EBS Burst Balance Throttle Warning (<20%)',
    service: 'EBS',
    category: 'performance',
    description: 'Identifies legacy gp2 volumes exhausting IOPS burst tokens, signaling that migration to gp3 will yield 20% savings and 3,000 baseline IOPS.',
    metricName: 'BurstBalance',
    namespace: 'AWS/EBS',
    statistic: 'Average',
    periodSeconds: 300,
    evaluationPeriods: 2,
    threshold: 20.0,
    comparisonOperator: 'LessThanOrEqualToThreshold',
    unit: 'Percent',
    severity: 'info',
    terraformSnippet: `resource "aws_cloudwatch_metric_alarm" "ebs_burst_balance_exhaustion" {
  alarm_name          = "finops-ebs-gp2-burst-exhausted"
  comparison_operator = "LessThanOrEqualToThreshold"
  evaluation_periods  = 2
  metric_name         = "BurstBalance"
  namespace           = "AWS/EBS"
  period              = 300
  statistic           = "Average"
  threshold           = 20.0
  alarm_description   = "EBS volume depleted IOPS burst tokens. Migrate to gp3 for instant 20% cost reduction and dedicated IOPS."
  alarm_actions       = [var.finops_sns_topic_arn]

  dimensions = {
    VolumeId = "vol-0123456789abcdef0"
  }
}`,
    awsCliSnippet: `aws cloudwatch put-metric-alarm \\
  --alarm-name "finops-ebs-gp2-burst-exhausted" \\
  --alarm-description "EBS volume depleted IOPS burst tokens. Migrate to gp3 for instant 20% cost cut." \\
  --metric-name BurstBalance \\
  --namespace AWS/EBS \\
  --statistic Average \\
  --period 300 \\
  --threshold 20.0 \\
  --comparison-operator LessThanOrEqualToThreshold \\
  --evaluation-periods 2 \\
  --alarm-actions arn:aws:sns:us-east-1:123456789012:finops-alerts`,
    cloudformationSnippet: `Type: AWS::CloudWatch::Alarm
Properties:
  AlarmName: finops-ebs-gp2-burst-exhausted
  AlarmDescription: EBS volume depleted IOPS burst tokens. Migrate to gp3 for 20% savings.
  MetricName: BurstBalance
  Namespace: AWS/EBS
  Statistic: Average
  Period: 300
  Threshold: 20.0
  ComparisonOperator: LessThanOrEqualToThreshold
  EvaluationPeriods: 2
  AlarmActions:
    - !Ref FinOpsSnsTopicArn`,
  },
  {
    id: 'estimated-charges-ceiling',
    title: 'Estimated Monthly Cloud Charges Cap Alert',
    service: 'Billing / CloudWatch',
    category: 'cost',
    description: 'Direct CloudWatch billing metric monitoring cumulative monthly AWS charges against tenant budget ceilings in us-east-1.',
    metricName: 'EstimatedCharges',
    namespace: 'AWS/Billing',
    statistic: 'Maximum',
    periodSeconds: 21600,
    evaluationPeriods: 1,
    threshold: 15000.0,
    comparisonOperator: 'GreaterThanOrEqualToThreshold',
    unit: 'None',
    severity: 'critical',
    terraformSnippet: `resource "aws_cloudwatch_metric_alarm" "monthly_estimated_charges" {
  alarm_name          = "finops-monthly-cloud-spend-cap"
  comparison_operator = "GreaterThanOrEqualToThreshold"
  evaluation_periods  = 1
  metric_name         = "EstimatedCharges"
  namespace           = "AWS/Billing"
  period              = 21600 # 6 hours
  statistic           = "Maximum"
  threshold           = 15000.0
  alarm_description   = "Executive alert triggered when total AWS account spend surpasses $15,000 in current cycle"
  alarm_actions       = [var.finops_sns_topic_arn]

  dimensions = {
    Currency = "USD"
  }
}`,
    awsCliSnippet: `aws cloudwatch put-metric-alarm \\
  --alarm-name "finops-monthly-cloud-spend-cap" \\
  --alarm-description "Executive alert triggered when total AWS account spend surpasses $15,000" \\
  --metric-name EstimatedCharges \\
  --namespace AWS/Billing \\
  --statistic Maximum \\
  --period 21600 \\
  --threshold 15000.0 \\
  --comparison-operator GreaterThanOrEqualToThreshold \\
  --evaluation-periods 1 \\
  --alarm-actions arn:aws:sns:us-east-1:123456789012:finops-alerts`,
    cloudformationSnippet: `Type: AWS::CloudWatch::Alarm
Properties:
  AlarmName: finops-monthly-cloud-spend-cap
  AlarmDescription: Executive alert triggered when total AWS account spend surpasses $15,000
  MetricName: EstimatedCharges
  Namespace: AWS/Billing
  Statistic: Maximum
  Period: 21600
  Threshold: 15000.0
  ComparisonOperator: GreaterThanOrEqualToThreshold
  EvaluationPeriods: 1
  AlarmActions:
    - !Ref FinOpsSnsTopicArn`,
  },
];
