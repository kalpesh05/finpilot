# SERVICE SKILL: AWS Lambda (Serverless Compute)

## Core Economics & Cost Drivers
1. **Pricing Metrics:**
   - Invocations: \$0.20 per 1M requests (1M free requests/month included in AWS Free Tier).
   - Compute Duration: Billed per GB-second in 1ms increments.
2. **Graviton2/Graviton3 ARM64 Architecture:**
   - Switching function architecture from x86_64 to `arm64` cuts invocation compute rates by **20%** and offers faster execution for Node.js, Python, Go, and Java runtimes.
3. **Serverless Memory Right-Sizing & AWS Lambda Power Tuning (Rule Framework 01):**
   - **Stop Blind Safety Oversizing:** Never suggest default high memory allocations (e.g. 5GB or 10GB) out of "safety" without empirical profiling.
   - **Enforce AWS Lambda Power Tuning:** Recommend and deploy the open-source **AWS Lambda Power Tuning** Step Functions state machine (`https://github.com/alexcasalboni/aws-lambda-power-tuning`). It executes concurrent multi-configuration test invocations to mathematically isolate the cheapest point along the power/performance execution curve.
   - *Example:* Bumping memory from 512MB to 1024MB doubles CPU share; if runtime drops from 400ms to 150ms, overall GB-second cost drops by ~25% while halving user-facing latency.

## Traps & Operational Pitfalls
- **Provisioned Concurrency Runaway:** Paying for idle provisioned concurrency instances 24/7 on functions that receive low or intermittent traffic.
- **Recursive Invocation Storms:** Lambda functions writing to an S3 bucket or SQS queue that recursively triggers the same Lambda function, resulting in thousands of dollars in runaway billing within hours. Always enforce Dead Letter Queues (DLQ) and `MaximumRetryAttempts: 2`.
- **Intermittent Batch Workloads on EC2:** Batch processes running 1-2 times daily belong on Lambda or AWS Fargate, never on dedicated always-on EC2 servers.

## Production-Ready IaC Snippet (Graviton ARM64 Lambda)
```hcl
resource "aws_lambda_function" "api_worker" {
  function_name = "api-event-processor"
  architectures = ["arm64"] # 20% cheaper GB-sec rate
  memory_size   = 1024    # Right-sized via AWS Lambda Power Tuning
  timeout       = 30

  environment {
    variables = {
      NODE_OPTIONS = "--enable-source-maps"
    }
  }
}
```
