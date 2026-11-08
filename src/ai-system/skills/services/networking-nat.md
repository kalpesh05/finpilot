# SERVICE SKILL: VPC Networking, NAT Gateway & Cross-AZ Traffic Optimization

## Core Economics & Cost Drivers
1. **NAT Gateway Interception (Rule Framework 03):**
   - **Hourly Uptime:** \$0.045/hour (~$32.85/month per NAT Gateway).
   - **Data Processing Fee:** **\$0.045 per GB processed**. Routing 10 TB of monthly internal data (e.g. S3 downloads, container image pulls from ECR, or DynamoDB queries) through a public NAT Gateway burns **\$450/month in pure waste**.
   - **Remediation:** Deploy **Gateway VPC Endpoints** for Amazon S3 and Amazon DynamoDB (100% Free, \$0.00/GB) and **Interface VPC Endpoints (AWS PrivateLink)** for internal services (ECR, Secrets Manager, SQS) to keep traffic within the AWS backbone fabric.
2. **Cross-Availability Zone (Cross-AZ) Traffic Drainage:**
   - Multi-AZ architecture is vital for high availability, but inter-AZ data transit costs **\$0.01 per GB in each direction (\$0.02/GB total round-trip)**.
   - **Remediation:** Configure microservices with **AZ-Aware Routing (Availability Zone Affinity)** using Application Load Balancers (ALB target groups with cross-zone load balancing disabled or tuned for intra-AZ communication) to keep internal application messaging within the local AZ.
3. **Public Subnet Data Exposure & Isolation:**
   - Enforce strict security validation. Databases (RDS, Aurora, DynamoDB) and backend business logic must NEVER reside in public subnets. Maintain a 3-tier VPC architecture:
     1. Public Ingress Subnets (ALB / NAT Gateway / CloudFront only)
     2. Private Application Subnets (Fargate / EC2 backend microservices)
     3. Private Isolated Database Subnets (RDS, ElastiCache with 0 outbound IGW route)
4. **Public IPv4 Surcharge vs. Free IPv6:**
   - AWS charges **\$0.005/hour (\$3.65/mo per IP)** for every active in-use or idle public IPv4 address.
   - Dual-Stack IPv6 + AWS SSM Session Manager / EC2 Instance Connect Endpoints (EICE) eliminate public IPs on backend nodes while keeping IPv6 egress completely free via Egress-Only Internet Gateways (`eigw`).

## Production-Ready IaC (S3 Gateway Endpoint & Isolated Subnet)
```hcl
resource "aws_vpc_endpoint" "s3_gateway" {
  vpc_id            = "<VPC_ID>"
  service_name      = "com.amazonaws.<REGION>.s3"
  vpc_endpoint_type = "Gateway"
  route_table_ids   = ["<PRIVATE_ROUTE_TABLE_ID>"]

  tags = {
    Name = "s3-gateway-endpoint-zero-cost"
  }
}
```
