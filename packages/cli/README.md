# finpilot-aws-cli

> **Autonomous Cloud Waste Scanner & Instant FinOps Optimizer for AWS**

Scan your AWS infrastructure for orphaned EBS volumes, legacy `gp2` disks, idle Elastic IPs, and stopped EC2 instances directly from your terminal—or gate CI/CD pull requests on Terraform cost deltas—without installing Docker or running the full web platform.

- **100% Read-Only:** Zero credentials stored, zero mutating AWS API calls.
- **Zero Install:** Run instantly via `npx`, or install globally as `finpilot`.
- **CI/CD Ready:** Evaluate Terraform plan JSON files against monthly budget ceilings.

> Want the **full FinPilot web dashboard** (PostgreSQL persistence, multi-account Cost Explorer, RDS/K8s/Serverless tuners, and AI copilot)? Run it locally with Docker using the root [docker-compose.yml](../../docker-compose.yml).

---

## Prerequisites

- **Node.js 18+** (`>=18.0.0`)
- **AWS Credentials** configured locally via any standard AWS SDK credential chain method:
  - `aws configure` (`~/.aws/credentials`), or
  - `AWS_PROFILE=<name>`, or
  - `AWS_ACCESS_KEY_ID` + `AWS_SECRET_ACCESS_KEY` (and `AWS_SESSION_TOKEN` if using temporary credentials)

---

## Installation

Run without installing:

```bash
npx finpilot-aws-cli scan
```

Or install globally to use the `finpilot` command directly:

```bash
npm install -g finpilot-aws-cli
finpilot scan
```

---

## Commands

| Command | Description |
| :--- | :--- |
| `scan` | *(Default)* Scan an AWS account/region for cloud waste and modernization opportunities. |
| `evaluate` | Analyze a Terraform plan JSON (`terraform show -json`) for monthly cost deltas against a budget. |
| `version` | Display the current CLI version (also `-v` / `--version`). |
| `help` | Show CLI usage and options (also `-h` / `--help`). |

Running `npx finpilot-aws-cli` with no command defaults to `scan`.

---

## CLI Options

| Option | Commands | Default | Description |
| :--- | :--- | :--- | :--- |
| `--region <region>` | `scan` | `AWS_REGION`, `AWS_DEFAULT_REGION`, or `us-east-1` | Target AWS region. |
| `--profile <name>` | `scan` | — | AWS credential profile to use (sets `AWS_PROFILE`). |
| `--endpoint <url>` | `scan` | — | Custom AWS endpoint URL (useful for LocalStack or Floci). |
| `--app-url <url>` | `scan` | `FINPILOT_APP_URL` or `https://finpilot-blush.vercel.app` | FinPilot web app URL used to generate remediation claim links. |
| `--json` | `scan` | `false` | Output machine-readable JSON instead of styled terminal output. |
| `--plan <path>` | `evaluate` | *(Required)* | Path to a Terraform plan JSON file. |
| `--budget <usd>` | `evaluate` | `200` | Maximum allowable monthly cost increase (USD) before failing. |

---

## Usage Examples

### 1. Scan Your AWS Account for Waste

```bash
# Scan default region (us-east-1 or AWS_REGION)
npx finpilot-aws-cli scan

# Scan a specific region and AWS profile
npx finpilot-aws-cli scan --region eu-west-1 --profile prod

# Output clean JSON for scripts or CI
npx finpilot-aws-cli scan --json

# Point remediation links to a local FinPilot web instance
npx finpilot-aws-cli scan --app-url http://localhost:3000

# Scan against a local AWS emulator (e.g. LocalStack / Floci)
npx finpilot-aws-cli scan --endpoint http://localhost:4566 --region us-east-1
```

#### What `scan` Detects & How Savings Are Estimated

| Finding | Detection Rule | Estimated Monthly Savings |
| :--- | :--- | :--- |
| **Unattached Orphan EBS Volumes** | EBS volumes with no attachments | `$0.10 / GB-month` |
| **Legacy `gp2` EBS Volumes** | Volumes using `gp2` (`gp2` → `gp3` upgrade) | `$0.02 / GB-month` |
| **Idle Elastic IPs** | Elastic IPs with no `AssociationId` | `$3.65 / month` per IP (`$0.005/hr`) |
| **Stopped EC2 Instances** | Instances in `stopped` state (storage leakage) | `$15.00 / month` per instance |

#### JSON Output Format (`--json`)

```json
{
  "version": "1.0.2",
  "region": "us-east-1",
  "scannedAt": "2026-01-01T00:00:00.000Z",
  "summary": {
    "totalMonthlySavingsUsd": 45.65,
    "totalAnnualSavingsUsd": 547.8,
    "claimUrl": "https://finpilot-blush.vercel.app/connect?claim=clm_xxxxxxxx&savings=548&region=us-east-1"
  },
  "findings": {
    "orphanEbsVolumes": {
      "count": 1,
      "totalGb": 100,
      "monthlySavingsUsd": 10,
      "resourceIds": ["vol-0123456789abcdef0"]
    },
    "legacyGp2Volumes": {
      "count": 2,
      "totalGb": 200,
      "monthlySavingsUsd": 4,
      "resourceIds": ["vol-0abcdef1234567890", "vol-0fedcba9876543210"]
    },
    "idleElasticIps": {
      "count": 1,
      "monthlySavingsUsd": 3.65,
      "allocationIds": ["eipalloc-0123456789abcdef0"]
    },
    "stoppedInstances": {
      "count": 1,
      "monthlySavingsUsd": 15,
      "instanceIds": ["i-0123456789abcdef0"]
    }
  }
}
```

On failure with `--json`, an error object (`{"error": "<message>"}`) is written to `stderr` and the process exits with code `1`.

---

### 2. CI/CD Terraform Cost Guard (`evaluate`)

Fail a CI pipeline if a Terraform plan increases monthly spend beyond your budget ceiling:

```bash
terraform plan -out=tfplan.binary
terraform show -json tfplan.binary > tfplan.json

npx finpilot-aws-cli evaluate --plan tfplan.json --budget 200
```

#### How `evaluate` Works

- Inspects `resource_changes` in the Terraform plan JSON (`create` adds cost, `delete` subtracts cost).
- Baseline monthly estimates used for delta calculation:
  - `aws_instance`: `$36.50 / month` (`730 * $0.05`)
  - `aws_ebs_volume`: `$0.08 / GB-month` (defaults to `50` GB if `size` is omitted)
  - `aws_nat_gateway`: `$32.85 / month`
  - Other resource types: `$10.00 / month` baseline
- **Exit codes:**
  - `0`: Monthly cost delta is within `--budget` (default `$200/mo`).
  - `1`: Monthly cost delta exceeds `--budget`, or the plan file is missing/invalid.

---

## Environment Variables

| Variable | Description |
| :--- | :--- |
| `AWS_REGION` / `AWS_DEFAULT_REGION` | Default AWS region when `--region` is not provided. |
| `AWS_PROFILE` | AWS shared config/credentials profile (overridden by `--profile`). |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | Standard AWS SDK static credentials. |
| `FINPILOT_APP_URL` | Base URL for claim links when `--app-url` is not provided. |

---

## Security & Privacy

- **Never prompts for secret keys:** Uses your local AWS SDK credential chain.
- **100% Read-Only:** Only calls `ec2:DescribeVolumes`, `ec2:DescribeAddresses`, and `ec2:DescribeInstances`.
- **Local Execution:** All AWS metadata stays on your machine.

Minimal read-only IAM policy for `scan`:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ec2:DescribeVolumes",
        "ec2:DescribeAddresses",
        "ec2:DescribeInstances"
      ],
      "Resource": "*"
    }
  ]
}
```

---

## Publishing to npm

```bash
cd packages/cli
npm install
npm test
npm publish --access public
```

---

## License

MIT
