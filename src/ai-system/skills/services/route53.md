# SERVICE SKILL: Amazon Route 53 (DNS & Traffic Routing)

## Core Economics & Cost Drivers
1. **Hosted Zones:**
   - \$0.50 per hosted zone per month (first 25 zones).
2. **DNS Query Pricing:**
   - \$0.40 per million queries for Standard queries.
   - \$0.60–\$0.70 per million queries for Geolocation or Latency-based queries.
3. **Health Checks:**
   - \$0.50/month per basic AWS endpoint health check; \$0.75–\$1.00/month for non-AWS endpoints or fast interval (10s) checks.

## Traps & Operational Pitfalls
- **Abandoned Dev/PR Hosted Zones:** Ephemeral preview environments creating permanent public hosted zones that bill \$0.50/mo indefinitely.
- **Micro-TTL DNS Floods:** Setting DNS TTL to 5 or 10 seconds forces client resolvers to query Route 53 on every request, creating unexpected query bill spikes. Recommended TTL is 300s (5 mins) for dynamic records and 86400s (1 day) for static records.
- **Redundant Health Checks:** Health checking staging or internal microservices directly with Route 53 instead of using internal ALB target group health checks.

## Action & Architecture Snippet
```terraform
# Point apex domain directly to ALB alias without paying Route 53 query fees
resource "aws_route53_record" "apex" {
  zone_id = "<HOSTED_ZONE_ID>"
  name    = "example.com"
  type    = "A"
  alias {
    name                   = aws_lb.prod.dns_name
    zone_id                = aws_lb.prod.zone_id
    evaluate_target_health = true
  }
}
```
