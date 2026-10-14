# SERVICE SKILL: VPC Networking, NAT Gateway & IPv4-to-IPv6 Dual-Stack Optimization

## Core Economics & Cost Drivers
1. **NAT Gateway Costs:**
   - Hourly Uptime: \$0.045/hour (~$32.85/month per NAT Gateway).
   - Data Processing: **\$0.045 per GB processed**. For 10 TB of monthly egress, this alone is **\$450/month**.
2. **Inter-Availability Zone (Cross-AZ) Traffic:**
   - \$0.01 per GB in each direction (\$0.02/GB total round-trip) when instances communicate across AZ boundaries within the same VPC.
3. **Public IPv4 Address Surcharge vs. Free IPv6:**
   - Since February 1, 2024, AWS charges **\$0.005/hour (\$3.65/month or \$43.80/year)** for **every public IPv4 address**—including active in-use public IPv4s attached to EC2, RDS, EKS/ECS nodes, ALBs/NLBs (per AZ), NAT Gateways, and unassociated Elastic IPs.
   - **IPv6 is 100% Free:** Amazon-provided `/56` VPC IPv6 CIDR blocks, `/64` subnet IPv6 addresses, and **Egress-Only Internet Gateways (`eigw`)** cost **\$0.00/hour and \$0.00/GB**.

## Traps & Operational Pitfalls
- **The NAT Gateway S3/DynamoDB Trap:** Private subnets downloading large datasets or Docker layers from Amazon S3 route through NAT Gateway by default, paying \$0.045/GB unnecessarily.
- **NAT Gateway in Every AZ for Dev:** Deploying 3 NAT Gateways across 3 AZs in a development or staging VPC incurs ~\$98.55/mo in idle uptime before any traffic flows.
- **Public IPv4 Sprawl on Backend/Dev Nodes:** Launching EC2 instances, ECS tasks, or RDS instances in public subnets with `AssociatePublicIpAddress: true` just for SSH/admin access or outbound internet access adds \$3.65/mo (\$43.80/yr) per node.

## Remediation 1: 1-Click Free VPC Gateway Endpoint (S3 & DynamoDB)
```hcl
resource "aws_vpc_endpoint" "s3" {
  vpc_id            = var.vpc_id
  service_name      = "com.amazonaws.${var.aws_region}.s3"
  vpc_endpoint_type = "Gateway"
  route_table_ids   = var.private_route_table_ids
  tags = {
    Name = "finpilot-s3-gateway-endpoint"
  }
}
```
*Impact:* Bypasses the NAT Gateway completely for all S3/DynamoDB traffic, routing it internally within the AWS network for **\$0.00/GB (100% Free)**.

## Remediation 2: Moving from Public IPv4 to IPv6 (Dual-Stack Safe Path)

### Step-by-Step Procedure
1. **Enable Dual-Stack on the VPC:** Request an Amazon-provided `/56` IPv6 CIDR block on your VPC (`aws ec2 associate-vpc-cidr-block --vpc-id <vpc-id> --amazon-provided-ipv6-cidr-block`).
2. **Assign `/64` IPv6 Subnets:** Allocate `/64` IPv6 CIDR blocks to your public and private subnets (`aws ec2 associate-subnet-cidr-block`) and enable IPv6 assignment (`--assign-ipv6-address-on-creation`).
3. **Deploy Free Egress-Only Internet Gateway (`eigw`):** Create an `aws_egress_only_internet_gateway` for outbound IPv6 traffic from private subnets and add route `::/0 -> eigw-id` to private route tables (and `::/0 -> igw-id` to public route tables).
4. **Harden Security Groups, NACLs & Firewalls for IPv6:** Explicitly audit and mirror inbound/outbound rules for IPv6 (`::/0` or internal VPC `/56` prefix) across all Security Groups, Network ACLs, and AWS WAF policies.
5. **Switch Edge Load Balancers to Dual-Stack & Strip Backend Public IPv4s:** Set ALB/NLB/CloudFront to `ip_address_type = "dualstack"`, disable `associate_public_ip_address` on backend EC2/ECS/EKS/RDS nodes (saving \$3.65/mo per node), and use **AWS SSM Session Manager** or **EC2 Instance Connect Endpoint (EICE)** for private SSH/admin access.

### Pros & Performance Benefits
- **Direct Cost Reduction:** Saves **\$3.65/mo (\$43.80/yr)** per eliminated public IPv4 address across EC2, ECS, EKS, and RDS fleets.
- **Zero-Fee Outbound Egress via `eigw`:** Outbound IPv6 traffic through an Egress-Only Internet Gateway incurs **\$0.00/hr and \$0.00/GB processing fees** (compared to \$0.045/hr + \$0.045/GB on NAT Gateway).
- **Performance & Reliability Gains:** Eliminates stateful NAT44 packet translation latency and prevents SNAT ephemeral port exhaustion (`ErrorPortAllocation`) during high-concurrency outbound spikes.
- **Infinite Container/Pod Address Space:** Each `/64` subnet provides $1.8 \times 10^{19}$ IPv6 addresses, permanently eliminating RFC1918 IPv4 CIDR exhaustion in high-density EKS/ECS clusters.

### Cons & Production Caveats (Must Disclose to Customers)
1. **Not every client, ISP, or third-party service supports IPv6 yet, so a full switch is rarely possible. Dual-stack is the safe path.** Legacy ISPs, corporate VPNs, and certain external SaaS APIs/webhooks (e.g., legacy GitHub endpoints or payment gateways) remain IPv4-only. Keep public ingress on **Dual-Stack (`ipv4` + `ipv6`)** and retain NAT Gateway or NAT64/DNS64 for IPv4-only outbound calls.
2. **Check that your Security Groups, NACLs, and firewall rules also cover IPv6. They are separate rules and easy to forget.** AWS treats IPv4 (`0.0.0.0/0`) and IPv6 (`::/0`) as completely separate rule entries. Forgetting to add or restrict IPv6 rules in NACLs, Security Groups, or WAF can either break connectivity or leave IPv6 ports unintentionally exposed.
3. **Not every public address is waste. The public endpoints that must exist will still cost money.** Internet-facing Dual-Stack ALBs, NLBs, and NAT Gateways still require one public IPv4 address per Availability Zone to serve IPv4 clients and will continue to cost \$3.65/mo per AZ ([OpsLyft — Elastic IP & Public IPv4 Charges](https://www.opslyft.com/blog/elastic-ip-charges)).
4. **BYOIP addresses are exempt from the charge, but that only makes sense at larger scale.** AWS exempts Bring Your Own IP (BYOIPv4) from the \$0.005/hr fee, but requires a minimum `/24` prefix (256 IPs), RIR (ARIN/RIPE/APNIC) ownership/lease fees, and BGP/ROA routing maintenance—making it economical only for large fleets ([RIPE Labs — AWS Introduces Charges for Public IPv4 Use](https://labs.ripe.net/author/dan-fidler/aws-introduces-charges-for-public-ipv4-use)).
