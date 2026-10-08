# SERVICE SKILL (SELF-LEARNED): Amazon Kinesis Data Streams

## Auto-Discovery & Service Classification
- **Service Identifier:** `kinesis`
- **Category:** Streaming & Analytics
- **Provenance:** FinPilot Self-Learning Dynamic Synthesizer (Auto-Discovered from Account Telemetry)

## Core Economics & Cost Drivers
1. **Shard-hours ($0.015/shard-hour) in provisioned mode or On-Demand ingestion per GB ($0.08/GB)**
2. **Enhanced Fan-Out consumer-shard hours ($0.015/shard-hr) and payload retrieval fees**

## Traps & Operational Pitfalls
- Leaving provisioned shards over-allocated during low ingestion periods
- Using Enhanced Fan-Out for consumers that do not require sub-100ms delivery latency

## Autonomous Remediation Blueprint
```bash
# Live inspection command
aws kinesis update-stream-mode --stream-arn <STREAM_ARN> --stream-mode-details StreamMode=ON_DEMAND
```

```hcl
# Optimized Terraform
resource "aws_kinesis_stream" "stream" {
  name        = "event-stream"
  stream_mode = "ON_DEMAND"
}
```
