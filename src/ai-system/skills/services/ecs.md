# SERVICE SKILL: Amazon ECS (Elastic Container Service)

## Core Economics & Cost Drivers
1. **Launch Type Economics:**
   - **AWS Fargate:** Pay strictly for vCPU and memory allocated to tasks per second. Ideal for unpredictable traffic or zero-management microservices.
   - **EC2 Launch Type:** Better unit economics at scale (>30 persistent containers), provided EC2 worker nodes are tightly bin-packed.
2. **Fargate Spot:**
   - Up to 70% cheaper than standard Fargate.
   - Recommended for asynchronous worker queues (Celery, Sidekiq, SQS workers) with built-in SIGTERM handling (2-minute warning).
3. **Graviton ARM64 Tasks:**
   - Specifying `cpuArchitecture: "ARM64"` in task definitions yields an immediate 20% discount on Fargate vCPU and memory rates.

## Traps & Operational Pitfalls
- **Task Over-Provisioning:** Setting task CPU to 2 vCPU and 4GB RAM when container metrics show P95 usage is 0.2 vCPU and 512MB RAM wastes 85% of Fargate spend.
- **Fargate Ephemeral Storage:** Tasks needing >20GB ephemeral storage incur additional storage per GB-hour fees.
- **Circuit Breaker Rollbacks:** Runaway deployment loops that fail health checks can spin up hundreds of transient tasks.

## Quick Terraform Snippet
```hcl
resource "aws_ecs_service" "app" {
  name            = "api-worker"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.app.arn
  desired_count   = 4

  capacity_provider_strategy {
    capacity_provider = "FARGATE_SPOT"
    weight            = 4
    base              = 1
  }
  capacity_provider_strategy {
    capacity_provider = "FARGATE"
    weight            = 1
  }
}
```
