# SERVICE SKILL: Amazon ECR (Elastic Container Registry)

## Core Economics & Cost Drivers
1. **Storage Rates:**
   - \$0.10 per GB-month for stored Docker layers.
2. **Data Transfer:**
   - In-region pulls via VPC Gateway/Interface endpoints are free or \$0.01/GB (interface endpoint).
   - Cross-region pulls or public internet pulls incur standard internet egress (\$0.09/GB).

## Traps & Operational Pitfalls
- **Orphaned Untagged Images:** CI/CD pipelines pushing each git commit overwrite the `:latest` tag, leaving gigabytes of previous untagged layers billing indefinitely.
- **Missing Lifecycle Policies:** Without an automated ECR lifecycle policy, older container images accumulate over months/years.
- **Cross-Region Replication Sprawl:** Automated multi-region replication copies every test image across 5 regions, multiplying storage by 5x.

## Remediation: 1-Click ECR Lifecycle Policy (Keep Last 10 Images)
```json
{
  "rules": [
    {
      "rulePriority": 1,
      "description": "Prune untagged images older than 7 days",
      "selection": {
        "tagStatus": "untagged",
        "countType": "sinceImagePushed",
        "countUnit": "days",
        "countNumber": 7
      },
      "action": { "type": "expire" }
    },
    {
      "rulePriority": 2,
      "description": "Retain only the latest 10 tagged deployment images",
      "selection": {
        "tagStatus": "any",
        "countType": "imageCountMoreThan",
        "countNumber": 10
      },
      "action": { "type": "expire" }
    }
  ]
}
```
