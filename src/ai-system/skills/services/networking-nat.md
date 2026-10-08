# SERVICE SKILL: VPC Networking & NAT Gateway Optimization

## Core Economics & Cost Drivers
1. **NAT Gateway Costs:**
   - Hourly Uptime: \$0.045/hour (~$32.40/month per NAT Gateway).
   - Data Processing: **\$0.045 per GB processed**. For 10 TB of monthly egress, this alone is **\$450/month**.
2. **Inter-Availability Zone (Cross-AZ) Traffic:**
   - \$0.01 per GB in each direction (\$0.02/GB total round-trip) when instances communicate across AZ boundaries within the same VPC.

## Traps & Operational Pitfalls
- **The NAT Gateway S3/DynamoDB Trap:** Private subnets downloading large datasets or Docker layers from Amazon S3 route through NAT Gateway by default, paying \$0.045/GB unnecessarily.
- **NAT Gateway in Every AZ for Dev:** Deploying 3 NAT Gateways across 3 AZs in a development or staging VPC incurs \$100/mo in idle uptime before any traffic flows.

## Remediation: 1-Click Free VPC Gateway Endpoint
```hcl
resource "aws_vpc_endpoint" "s3" {
  vpc_id          = var.vpc_id
  service_name    = "com.amazonaws.${var.aws_region}.s3"
  route_table_ids = var.private_route_table_ids
  tags = {
    Name = "finpilot-s3-gateway-endpoint"
  }
}
```
*Impact:* Bypasses the NAT Gateway completely for all S3 traffic, routing it internally within AWS network for **\$0.00/GB (100% Free)**.
