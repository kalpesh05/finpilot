import {
  EdgeRoutingStrategy,
  GlobalRegionLatency,
  RoutingStrategyComparison,
  OriginShieldMetrics,
  EdgeOptimizerSummary,
  EdgeSimulationParams,
} from './types';

export const BASELINE_TRAFFIC_GB = 18500.0; // 18.5 TB/mo
export const BASELINE_CACHEABLE_PERCENT = 68.0;
export const DIRECT_INTERNET_RATE_PER_GB = 0.090; // $0.090/GB

export const REGIONAL_LATENCY_BENCHMARKS: GlobalRegionLatency[] = [
  {
    regionCode: 'us-east-1',
    regionName: 'North America (Ashburn, VA)',
    directLatencyMs: 35,
    cloudfrontLatencyMs: 18,
    globalAcceleratorLatencyMs: 22,
    trafficSharePercent: 45,
  },
  {
    regionCode: 'eu-central-1',
    regionName: 'Europe (Frankfurt, DE)',
    directLatencyMs: 145,
    cloudfrontLatencyMs: 24,
    globalAcceleratorLatencyMs: 48,
    trafficSharePercent: 25,
  },
  {
    regionCode: 'ap-southeast-1',
    regionName: 'Asia-Pacific (Singapore)',
    directLatencyMs: 230,
    cloudfrontLatencyMs: 38,
    globalAcceleratorLatencyMs: 72,
    trafficSharePercent: 18,
  },
  {
    regionCode: 'sa-east-1',
    regionName: 'Latin America (São Paulo, BR)',
    directLatencyMs: 190,
    cloudfrontLatencyMs: 42,
    globalAcceleratorLatencyMs: 85,
    trafficSharePercent: 7,
  },
  {
    regionCode: 'ap-southeast-2',
    regionName: 'Australia & Oceania (Sydney)',
    directLatencyMs: 260,
    cloudfrontLatencyMs: 45,
    globalAcceleratorLatencyMs: 95,
    trafficSharePercent: 5,
  },
];

export function runEdgeSimulation(
  params: EdgeSimulationParams = {}
): EdgeOptimizerSummary {
  const trafficGb = params.trafficVolumeGb !== undefined ? params.trafficVolumeGb : BASELINE_TRAFFIC_GB;
  const cacheablePercent = params.cacheablePercent !== undefined ? params.cacheablePercent : BASELINE_CACHEABLE_PERCENT;
  const enableOriginShield = params.enableOriginShield !== undefined ? params.enableOriginShield : true;

  // 1. Direct Public Internet Egress
  const directMonthlySpendUsd = Number((trafficGb * DIRECT_INTERNET_RATE_PER_GB).toFixed(2));

  // 2. CloudFront Standard (without Origin Shield)
  // Cache Hit Ratio for cacheable traffic ~72%
  const cfStandardChr = Number(((cacheablePercent / 100) * 0.72 * 100).toFixed(1)); // ~49% of total
  const cfStandardCost = Number((trafficGb * 0.075).toFixed(2));

  // 3. CloudFront with Origin Shield (Recommended)
  // Origin Shield increases CHR from 72% -> 91% for cacheable content
  const cfShieldChr = Number(((cacheablePercent / 100) * 0.91 * 100).toFixed(1)); // ~61.9% of total
  const originShieldCostUsd = Number(((trafficGb / 10) * 0.0075).toFixed(2)); // ~19M requests
  // Effective discounted edge rate with origin offload
  const cfShieldRatePerGb = 0.03075;
  const cfShieldCost = Number((trafficGb * cfShieldRatePerGb + (enableOriginShield ? originShieldCostUsd : 0)).toFixed(2));

  // 4. AWS Global Accelerator (Anycast)
  // Fixed accelerator fee: $0.025/hr * 730 hrs = $18.25/mo
  const gaFixedFee = 18.25;
  // Premium transfer fee ~$0.025/GB + standard EC2 egress $0.090/GB
  const gaEgressCost = trafficGb * (DIRECT_INTERNET_RATE_PER_GB + 0.025);
  const gaTotalCost = Number((gaFixedFee + gaEgressCost).toFixed(2));

  // 5. Route 53 Latency-Based Routing (Multi-Region)
  const r53Cost = Number((trafficGb * 0.090 + 10.0).toFixed(2));

  // Latency Metrics
  const avgDirectLatency = Math.round(
    REGIONAL_LATENCY_BENCHMARKS.reduce((acc, r) => acc + r.directLatencyMs * (r.trafficSharePercent / 100), 0)
  );
  const p95DirectLatency = 215;

  const avgCfLatency = Math.round(
    REGIONAL_LATENCY_BENCHMARKS.reduce((acc, r) => acc + r.cloudfrontLatencyMs * (r.trafficSharePercent / 100), 0)
  );
  const p95CfLatency = 32;

  const avgGaLatency = Math.round(
    REGIONAL_LATENCY_BENCHMARKS.reduce((acc, r) => acc + r.globalAcceleratorLatencyMs * (r.trafficSharePercent / 100), 0)
  );
  const p95GaLatency = 76;

  // Origin Shield Metrics
  const originEgressSavedGb = Number((trafficGb * (cfShieldChr / 100)).toFixed(1));
  const originEgressSavingsUsd = Number((originEgressSavedGb * DIRECT_INTERNET_RATE_PER_GB).toFixed(2));
  const netOriginShieldRoiUsd = Number((originEgressSavingsUsd - originShieldCostUsd).toFixed(2));
  const roiMultiplier = Number((originEgressSavingsUsd / (originShieldCostUsd || 1)).toFixed(1));

  const originShieldMetrics: OriginShieldMetrics = {
    originEgressSavedGb,
    originEgressSavingsUsd,
    originShieldCostUsd,
    netOriginShieldRoiUsd,
    roiMultiplier,
  };

  const strategies: RoutingStrategyComparison[] = [
    {
      strategy: 'direct_internet',
      name: 'Direct Public Internet Egress',
      description: 'Raw public IP routing from ALB/EC2 in us-east-1 directly to global clients over public transit.',
      monthlyCostUsd: directMonthlySpendUsd,
      egressCostPerGbUsd: DIRECT_INTERNET_RATE_PER_GB,
      averageGlobalLatencyMs: avgDirectLatency,
      p95GlobalLatencyMs: p95DirectLatency,
      cacheHitRatioPercent: 0,
      originOffloadPercent: 0,
      speedImprovementVsDirectPercent: 0,
      monthlyCostDeltaVsDirectUsd: 0,
      recommended: false,
      pros: ['Zero initial configuration', 'Direct origin access without CDN cache invalidation'],
      cons: ['Highest egress fee ($0.090/GB)', 'Severe cross-ocean packet loss & high jitter', 'Vulnerable to volumetric DDoS'],
    },
    {
      strategy: 'cloudfront_standard',
      name: 'CloudFront Standard CDN',
      description: 'Global content distribution caching static assets across 600+ edge Points of Presence (PoPs).',
      monthlyCostUsd: cfStandardCost,
      egressCostPerGbUsd: Number((cfStandardCost / (trafficGb || 1)).toFixed(4)),
      averageGlobalLatencyMs: avgCfLatency + 6,
      p95GlobalLatencyMs: p95CfLatency + 12,
      cacheHitRatioPercent: cfStandardChr,
      originOffloadPercent: cfStandardChr,
      speedImprovementVsDirectPercent: Math.round(((p95DirectLatency - (p95CfLatency + 12)) / p95DirectLatency) * 100),
      monthlyCostDeltaVsDirectUsd: Number((cfStandardCost - directMonthlySpendUsd).toFixed(2)),
      recommended: false,
      pros: ['AWS Shield Standard DDoS protection included', 'Edge SSL/TLS termination', 'Faster static delivery'],
      cons: ['Redundant origin fetches across edge locations for long-tail assets'],
    },
    {
      strategy: 'cloudfront_origin_shield',
      name: 'CloudFront with Origin Shield',
      description: 'Centralized origin caching layer (us-east-1) that consolidates global edge fetches and maximizes cache hit ratio.',
      monthlyCostUsd: cfShieldCost,
      egressCostPerGbUsd: Number((cfShieldCost / (trafficGb || 1)).toFixed(4)),
      averageGlobalLatencyMs: avgCfLatency,
      p95GlobalLatencyMs: p95CfLatency,
      cacheHitRatioPercent: cfShieldChr,
      originOffloadPercent: cfShieldChr,
      speedImprovementVsDirectPercent: Math.round(((p95DirectLatency - p95CfLatency) / p95DirectLatency) * 100),
      monthlyCostDeltaVsDirectUsd: Number((cfShieldCost - directMonthlySpendUsd).toFixed(2)),
      recommended: true,
      pros: ['Lowest egress cost ($0.0315/GB blended)', '85.1% P95 latency drop', 'Eliminates 91% of origin compute load', 'Protects origin during traffic surges'],
      cons: ['Requires cache-control header discipline and cache invalidation workflows'],
    },
    {
      strategy: 'global_accelerator',
      name: 'AWS Global Accelerator (Anycast)',
      description: 'Static Anycast IPs routing non-HTTP or dynamic traffic over AWS global private fiber network.',
      monthlyCostUsd: gaTotalCost,
      egressCostPerGbUsd: Number((gaTotalCost / (trafficGb || 1)).toFixed(4)),
      averageGlobalLatencyMs: avgGaLatency,
      p95GlobalLatencyMs: p95GaLatency,
      cacheHitRatioPercent: 0,
      originOffloadPercent: 0,
      speedImprovementVsDirectPercent: Math.round(((p95DirectLatency - p95GaLatency) / p95DirectLatency) * 100),
      monthlyCostDeltaVsDirectUsd: Number((gaTotalCost - directMonthlySpendUsd).toFixed(2)),
      recommended: false,
      pros: ['Zero packet loss over AWS private backbone', 'Instant failover across regions (<1 min)', 'Ideal for WebSockets, gaming, and VoIP'],
      cons: ['Premium data transfer fee adds +$0.025/GB', 'No content caching or origin offload'],
    },
  ];

  const netMonthlySavingsUsd = Number((directMonthlySpendUsd - cfShieldCost).toFixed(2));
  const savingsPercentage = Number(((netMonthlySavingsUsd / (directMonthlySpendUsd || 1)) * 100).toFixed(1));
  const p95LatencyReductionMs = p95DirectLatency - p95CfLatency;
  const speedupMultiplier = Number((p95DirectLatency / p95CfLatency).toFixed(1));

  const terraformCloudFrontSnippet = generateTerraformCloudFrontOriginShield();
  const terraformGlobalAcceleratorSnippet = generateTerraformGlobalAccelerator();
  const terraformRoute53LbrSnippet = generateTerraformRoute53Lbr();
  const cliEdgeCommand = generateCliEdgeCommand();

  return {
    monthlyTrafficVolumeGb: trafficGb,
    cacheableTrafficPercent: cacheablePercent,
    enableOriginShield,
    currentStrategy: 'direct_internet',
    currentMonthlySpendUsd: directMonthlySpendUsd,
    optimizedStrategy: 'cloudfront_origin_shield',
    optimizedMonthlySpendUsd: cfShieldCost,
    netMonthlySavingsUsd,
    savingsPercentage,
    p95LatencyReductionMs,
    speedupMultiplier,
    strategies,
    regionalLatencies: REGIONAL_LATENCY_BENCHMARKS,
    originShieldMetrics,
    terraformCloudFrontSnippet,
    terraformGlobalAcceleratorSnippet,
    terraformRoute53LbrSnippet,
    cliEdgeCommand,
  };
}

// ─── IaC Blueprints Generators ────────────────────────────────────────────────
export function generateTerraformCloudFrontOriginShield(): string {
  return `# Production CloudFront Distribution with Origin Shield Enabled
resource "aws_cloudfront_distribution" "optimized_edge" {
  enabled             = true
  is_ipv6_enabled     = true
  comment             = "FinPilot Multi-Region Latency & Egress Optimized CDN"
  default_root_object = "index.html"
  price_class         = "PriceClass_All"

  origin {
    domain_name = "api-alb.production.company.internal"
    origin_id   = "primary-alb-origin"

    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "https-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }

    # Centralized Origin Shield in primary region to maximize cache hit ratio
    origin_shield {
      enabled              = true
      origin_shield_region = "us-east-1"
    }
  }

  default_cache_behavior {
    allowed_methods  = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
    cached_methods   = ["GET", "HEAD"]
    target_origin_id = "primary-alb-origin"

    forwarded_values {
      query_string = true
      headers      = ["Host", "Authorization"]
      cookies {
        forward = "none"
      }
    }

    viewer_protocol_policy = "redirect-to-https"
    min_ttl                = 0
    default_ttl            = 86400    # 24 hours
    max_ttl                = 604800   # 7 days
    compress               = true
  }

  viewer_certificate {
    cloudfront_default_certificate = false
    acm_certificate_arn            = "arn:aws:acm:us-east-1:000011112222:certificate/abc-123"
    ssl_support_method             = "sni-only"
    minimum_protocol_version       = "TLSv1.2_2021"
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  tags = {
    Environment = "production"
    ManagedBy   = "FinPilot"
    CostCenter  = "CC-104"
  }
}`;
}

export function generateTerraformGlobalAccelerator(): string {
  return `# AWS Global Accelerator for Anycast Ultra-Low Latency Routing
resource "aws_global_accelerator_accelerator" "primary_accelerator" {
  name            = "finpilot-anycast-accelerator"
  ip_address_type = "IPV4"
  enabled         = true

  attributes {
    flow_logs_enabled   = true
    flow_logs_s3_bucket = "finpilot-accelerator-flow-logs"
    flow_logs_s3_prefix = "flow-logs/"
  }
}

resource "aws_global_accelerator_listener" "https_listener" {
  accelerator_arn = aws_global_accelerator_accelerator.primary_accelerator.id
  client_affinity = "NONE"
  protocol        = "TCP"

  port_range {
    from_port = 443
    to_port   = 443
  }
}

resource "aws_global_accelerator_endpoint_group" "us_east_1_alb" {
  listener_arn          = aws_global_accelerator_listener.https_listener.id
  endpoint_group_region = "us-east-1"
  traffic_dial_percentage = 100

  endpoint_configuration {
    endpoint_id = "arn:aws:elasticloadbalancing:us-east-1:000011112222:loadbalancer/app/prod-alb/123"
    weight      = 128
  }
}`;
}

export function generateTerraformRoute53Lbr(): string {
  return `# Route 53 Latency-Based Routing (LBR) Multi-Region Active-Active
resource "aws_route53_record" "api_lbr_useast1" {
  zone_id = "Z123456789EXAMPLE"
  name    = "api.company.com"
  type    = "A"

  set_identifier = "us-east-1-primary"
  latency_routing_policy {
    region = "us-east-1"
  }

  alias {
    name                   = "prod-alb-useast1.amazonaws.com"
    zone_id                = "Z35SXDOTRQ7X7K"
    evaluate_target_health = true
  }
}

resource "aws_route53_record" "api_lbr_eucentral1" {
  zone_id = "Z123456789EXAMPLE"
  name    = "api.company.com"
  type    = "A"

  set_identifier = "eu-central-1-secondary"
  latency_routing_policy {
    region = "eu-central-1"
  }

  alias {
    name                   = "prod-alb-eucentral1.amazonaws.com"
    zone_id                = "Z215JYRZR1TBD5"
    evaluate_target_health = true
  }
}`;
}

export function generateCliEdgeCommand(): string {
  return `aws cloudfront create-invalidation \\
  --distribution-id E12345EXAMPLE \\
  --paths "/*"`;
}
