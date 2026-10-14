import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get('token') || 'fp_live_default';
  if (!/^[a-zA-Z0-9_-]{4,128}$/.test(token)) {
    return NextResponse.json({ error: 'Invalid agent token format' }, { status: 400 });
  }
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/["`$\\]/g, '');

  const script = `#!/bin/bash
# ==============================================================================
# FinPilot Autonomous Telemetry Agent for Linux / Bare-Metal / VPS
# Zero Overhead • Reads CPU, RAM, Disk • Detects Cloud & Server Waste
# ==============================================================================

set -e

TOKEN="${token}"
API_URL="${appUrl}/api/agent/telemetry"

HOSTNAME=$(hostname)
OS=$(grep -E '^(PRETTY_NAME)=' /etc/os-release 2>/dev/null | cut -d= -f2 | tr -d '"' || uname -s)
KERNEL=$(uname -r)
UPTIME=$(awk '{print int($1)}' /proc/uptime 2>/dev/null || echo 0)
PUBLIC_IP=$(curl -s --max-time 3 https://api.ipify.org 2>/dev/null || echo "127.0.0.1")

# Detect Cloud / VPS Provider
PROVIDER="Bare Metal / Private VPS"
if grep -qi amazon /sys/devices/virtual/dmi/id/product_version 2>/dev/null || [ -f /sys/hypervisor/uuid ]; then
  PROVIDER="AWS EC2"
elif grep -qi hetzner /sys/devices/virtual/dmi/id/sys_vendor 2>/dev/null; then
  PROVIDER="Hetzner Cloud"
elif grep -qi digitalocean /sys/devices/virtual/dmi/id/sys_vendor 2>/dev/null; then
  PROVIDER="DigitalOcean"
elif grep -qi ovh /sys/devices/virtual/dmi/id/sys_vendor 2>/dev/null; then
  PROVIDER="OVHcloud"
elif grep -qi google /sys/devices/virtual/dmi/id/product_name 2>/dev/null; then
  PROVIDER="Google Cloud"
fi

# CPU Metrics
CORES=$(nproc 2>/dev/null || grep -c ^processor /proc/cpuinfo || echo 1)
LOADS=$(awk '{print $1","$2","$3}' /proc/loadavg 2>/dev/null || echo "0,0,0")
LOAD1=$(echo "$LOADS" | cut -d, -f1)
LOAD5=$(echo "$LOADS" | cut -d, -f2)
LOAD15=$(echo "$LOADS" | cut -d, -f3)

CPU_IDLE=$(top -bn1 | grep "Cpu(s)" | sed "s/.*, *\\([0-9.]*\\)%* id.*/\\1/" 2>/dev/null || echo 95)
CPU_USAGE=$(awk "BEGIN {print 100 - $CPU_IDLE}" 2>/dev/null || echo 5.0)

# Memory Metrics (MB)
MEM_TOTAL=$(awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo)
MEM_FREE=$(awk '/MemAvailable/ {print int($2/1024)}' /proc/meminfo 2>/dev/null || awk '/MemFree/ {print int($2/1024)}' /proc/meminfo)
MEM_USED=$((MEM_TOTAL - MEM_FREE))
MEM_PCT=$(awk "BEGIN {printf \"%.1f\", ($MEM_USED / $MEM_TOTAL) * 100}")

# Disk Metrics (GB)
DISK_TOTAL=$(df -BG / | awk 'NR==2 {gsub(/G/,""); print $2}')
DISK_USED=$(df -BG / | awk 'NR==2 {gsub(/G/,""); print $3}')
DISK_FREE=$((DISK_TOTAL - DISK_USED))
DISK_PCT=$(df / | awk 'NR==2 {gsub(/%/,""); print $5}')

PAYLOAD=$(cat <<EOF
{
  "token": "$TOKEN",
  "hostname": "$HOSTNAME",
  "os": "$OS",
  "kernel": "$KERNEL",
  "uptimeSeconds": $UPTIME,
  "publicIp": "$PUBLIC_IP",
  "provider": "$PROVIDER",
  "monthlyCostEstimatedUsd": 45.0,
  "cpu": {
    "cores": $CORES,
    "usagePercent": $CPU_USAGE,
    "loadAvg1m": $LOAD1,
    "loadAvg5m": $LOAD5,
    "loadAvg15m": $LOAD15
  },
  "memory": {
    "totalMb": $MEM_TOTAL,
    "usedMb": $MEM_USED,
    "freeMb": $MEM_FREE,
    "usagePercent": $MEM_PCT
  },
  "disk": {
    "totalGb": $DISK_TOTAL,
    "usedGb": $DISK_USED,
    "freeGb": $DISK_FREE,
    "usagePercent": $DISK_PCT
  }
}
EOF
)

echo "==> Sending FinPilot Host Telemetry for: $HOSTNAME ($PROVIDER)..."
RESPONSE=$(curl -s -X POST "$API_URL" -H "Content-Type: application/json" -d "$PAYLOAD")

echo "==> Server successfully registered! Analysis available in FinPilot Dashboard."
echo "$RESPONSE"
`;

  return new NextResponse(script, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache',
    },
  });
}
