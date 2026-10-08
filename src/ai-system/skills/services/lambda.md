# SERVICE SKILL: AWS Lambda (Serverless Compute)

## Core Economics & Cost Drivers
1. **Pricing Metrics:**
   - Invocations: \$0.20 per 1M requests (1M free/month).
   - Compute Duration: Billed per GB-second.
2. **Graviton2 ARM64 Architecture:**
   - Switching function architecture from x86_64 to `arm64` cuts execution rate by **20%** and often runs faster for Node.js/Python/Go runtimes.
3. **Power Tuning (Memory vs Duration Sweet Spot):**
   - Increasing allocated RAM from 512MB to 1024MB doubles CPU allocation. If function execution time drops from 400ms to 120ms, overall GB-second cost drops even though memory allocation increased!

## Traps & Operational Pitfalls
- **Provisioned Concurrency Runaway:** Paying for idle provisioned concurrency instances 24/7 on functions that receive low intermittent traffic.
- **Recursive Invocation Storms:** Lambda function writing to an S3 bucket that triggers the same Lambda function, resulting in runaway billing within hours. Always check DLQs and maximum retry attempts.
- **VPC Cold Starts:** Attaching Lambdas to a VPC without need adds ENI initialization latency (though Hyperplane ENIs have mitigated this significantly).

## Quick Terraform Snippet
```hcl
resource "aws_lambda_function" "api_handler" {
  function_name = "order-processor"
  architectures = ["arm64"]
  memory_size   = 1024
  timeout       = 15
}
```
