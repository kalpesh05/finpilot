import {
  CROSS_CLOUD_INSTANCE_CATALOG,
  CROSS_CLOUD_STORAGE_PARITY,
  NETWORK_EGRESS_PER_GB,
} from './instance-catalog';
import {
  CloudProvider,
  CrossCloudTerraformCode,
  InstanceMapping,
  MigrationEconomics,
  ProviderTcoBreakdown,
  TcoComparisonSummary,
  WorkloadProfile,
} from './types';

const HOURS_PER_MONTH = 730;

/**
 * Generates equivalent Terraform HCL for GCP and Azure workloads
 */
export function generateCrossCloudTerraform(
  instance: InstanceMapping,
  workload: WorkloadProfile
): CrossCloudTerraformCode {
  const gcpHcl = `# =========================================================================
# Google Cloud Platform (GCP) - Equivalent Workload Terraform HCL
# Converted from AWS: ${workload.instanceCount}x ${instance.aws.instanceType} -> ${instance.gcp.instanceType}
# =========================================================================

terraform {
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 5.0"
    }
  }
}

provider "google" {
  project = var.gcp_project_id
  region  = "us-central1"
  zone    = "us-central1-a"
}

# 1. Google Compute Engine VM Fleet (${instance.vCpu} vCPU, ${instance.ramGb}GB RAM)
resource "google_compute_instance" "app_workload" {
  count        = ${workload.instanceCount}
  name         = "finops-workload-\${count.index + 1}"
  machine_type = "${instance.gcp.instanceType}"
  zone         = "us-central1-a"

  boot_disk {
    initialize_params {
      image = "debian-cloud/debian-12"
      size  = ${Math.max(20, Math.round((workload.blockStorageTb * 1024) / Math.max(1, workload.instanceCount)))}
      type  = "pd-balanced" # Equivalent to AWS gp3
    }
  }

  network_interface {
    network = "default"
    access_config {} # Ephemeral public IP
  }

  labels = {
    migrated_from = "aws"
    workload      = "finops-production"
  }
}

# 2. Google Cloud Storage Bucket (${workload.objectStorageTb} TB Standard)
resource "google_storage_bucket" "object_store" {
  name          = "\${var.gcp_project_id}-finops-storage"
  location      = "US"
  storage_class = "STANDARD" # Equivalent to AWS S3 Standard

  uniform_bucket_level_access = true
  versioning {
    enabled = true
  }
}`;

  const azureHcl = `# =========================================================================
# Microsoft Azure - Equivalent Workload Terraform HCL
# Converted from AWS: ${workload.instanceCount}x ${instance.aws.instanceType} -> ${instance.azure.instanceType}
# =========================================================================

terraform {
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 3.0"
    }
  }
}

provider "azurerm" {
  features {}
}

resource "azurerm_resource_group" "rg" {
  name     = "rg-finops-migrated"
  location = "East US"
}

# 1. Virtual Network & Subnet
resource "azurerm_virtual_network" "vnet" {
  name                = "vnet-finops"
  address_space       = ["10.0.0.0/16"]
  location            = azurerm_resource_group.rg.location
  resource_group_name = azurerm_resource_group.rg.name
}

resource "azurerm_subnet" "subnet" {
  name                 = "snet-compute"
  resource_group_name  = azurerm_resource_group.rg.name
  virtual_network_name = azurerm_virtual_network.vnet.name
  address_prefixes     = ["10.0.1.0/24"]
}

# 2. Azure Virtual Machine Fleet (${instance.vCpu} vCPU, ${instance.ramGb}GB RAM)
resource "azurerm_linux_virtual_machine" "app_workload" {
  count               = ${workload.instanceCount}
  name                = "vm-finops-\${count.index + 1}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  size                = "${instance.azure.instanceType}"
  admin_username      = "azureuser"

  admin_ssh_key {
    username   = "azureuser"
    public_key = file("~/.ssh/id_rsa.pub")
  }

  os_disk {
    caching              = "ReadWrite"
    storage_account_type = "StandardSSD_LRS" # Equivalent to AWS gp3
    disk_size_gb         = ${Math.max(20, Math.round((workload.blockStorageTb * 1024) / Math.max(1, workload.instanceCount)))}
  }

  source_image_reference {
    publisher = "Canonical"
    offer     = "0001-com-ubuntu-server-jammy"
    sku       = "22_04-lts"
    version   = "latest"
  }
}

# 3. Azure Storage Account & Blob Container (${workload.objectStorageTb} TB Hot)
resource "azurerm_storage_account" "storage" {
  name                     = "stfinopsmigrated"
  resource_group_name      = azurerm_resource_group.rg.name
  location                 = azurerm_resource_group.rg.location
  account_tier             = "Standard"
  account_replication_type = "LRS"
  access_tier              = "Hot" # Equivalent to AWS S3 Standard
}`;

  return { gcpHcl, azureHcl };
}

/**
 * Calculates complete multi-cloud TCO parity for a given workload profile
 */
export function calculateWorkloadTco(workload: WorkloadProfile): {
  instanceDetails: InstanceMapping;
  providers: {
    aws: ProviderTcoBreakdown;
    gcp: ProviderTcoBreakdown;
    azure: ProviderTcoBreakdown;
  };
  migrationEconomics: {
    gcp: MigrationEconomics;
    azure: MigrationEconomics;
  };
  terraform: CrossCloudTerraformCode;
} {
  const instance =
    CROSS_CLOUD_INSTANCE_CATALOG.find((i) => i.id === workload.instanceMappingId) ||
    CROSS_CLOUD_INSTANCE_CATALOG[1]; // default general-standard

  const blockStorageGb = workload.blockStorageTb * 1024;
  const objectStorageGb = workload.objectStorageTb * 1024;
  const egressGb = workload.internetEgressTbMonth * 1024;

  const storageBlock = CROSS_CLOUD_STORAGE_PARITY[0]; // block_gp
  const storageObject = CROSS_CLOUD_STORAGE_PARITY[2]; // object_standard

  // Function to calculate provider breakdown
  const computeProvider = (p: CloudProvider, displayName: string): ProviderTcoBreakdown => {
    let hourly = instance[p].onDemandHourlyUsd;
    if (workload.commitmentPeriod === '1_year') {
      hourly = instance[p].oneYearHourlyUsd;
    } else if (workload.commitmentPeriod === '3_year') {
      hourly = instance[p].threeYearHourlyUsd;
    }

    const computeMonthly = workload.instanceCount * hourly * HOURS_PER_MONTH;
    const blockMonthly = blockStorageGb * storageBlock[p].costPerGbMonthUsd;
    const objectMonthly = objectStorageGb * storageObject[p].costPerGbMonthUsd;
    const storageMonthly = blockMonthly + objectMonthly;
    const networkMonthly = egressGb * NETWORK_EGRESS_PER_GB[p];

    const totalMonthly = computeMonthly + storageMonthly + networkMonthly;
    const threeYearTco = totalMonthly * 36;

    return {
      provider: p,
      providerDisplayName: displayName,
      computeMonthlyUsd: Math.round(computeMonthly * 100) / 100,
      storageMonthlyUsd: Math.round(storageMonthly * 100) / 100,
      networkMonthlyUsd: Math.round(networkMonthly * 100) / 100,
      totalMonthlyUsd: Math.round(totalMonthly * 100) / 100,
      threeYearTcoUsd: Math.round(threeYearTco * 100) / 100,
      variancePercentageVsAws: 0, // calculated below
    };
  };

  const awsBreakdown = computeProvider('aws', 'Amazon Web Services (AWS)');
  const gcpBreakdown = computeProvider('gcp', 'Google Cloud Platform (GCP)');
  const azureBreakdown = computeProvider('azure', 'Microsoft Azure');

  // Compute variance vs AWS
  gcpBreakdown.variancePercentageVsAws =
    Math.round(((gcpBreakdown.totalMonthlyUsd - awsBreakdown.totalMonthlyUsd) / awsBreakdown.totalMonthlyUsd) * 1000) / 10;
  azureBreakdown.variancePercentageVsAws =
    Math.round(((azureBreakdown.totalMonthlyUsd - awsBreakdown.totalMonthlyUsd) / awsBreakdown.totalMonthlyUsd) * 1000) / 10;

  // Migration Friction Economics Calculation
  // 1. Data transfer out from AWS ($0.09/GB for all block + object storage)
  const totalDataGb = blockStorageGb + objectStorageGb;
  const dataTransferEgressCost = Math.round(totalDataGb * 0.09 * 100) / 100;
  const estHours = Math.max(
    16,
    Math.min(
      400,
      12 + workload.instanceCount * 2 + Math.round((workload.blockStorageTb + workload.objectStorageTb) * 0.5)
    )
  );
  const engineeringHoursCost = estHours * 120; // Dynamic labor hours @ $120/hr

  const computeEconomics = (target: 'gcp' | 'azure', targetName: string, breakdown: ProviderTcoBreakdown): MigrationEconomics => {
    const parallelBuffer = breakdown.totalMonthlyUsd; // 1 month dual-run
    const totalFriction = dataTransferEgressCost + parallelBuffer + engineeringHoursCost;
    const monthlyGrossSavings = Math.max(0, awsBreakdown.totalMonthlyUsd - breakdown.totalMonthlyUsd);
    const threeYearGrossSavings = monthlyGrossSavings * 36;
    const threeYearNetSavings = Math.round((threeYearGrossSavings - totalFriction) * 100) / 100;
    const paybackMonths =
      monthlyGrossSavings > 0
        ? Math.round((totalFriction / monthlyGrossSavings) * 10) / 10
        : 999;

    const isEconomicallyViable = paybackMonths <= 18 && threeYearNetSavings > 5000;

    return {
      targetProvider: target,
      targetProviderName: targetName,
      dataTransferEgressCostUsd: dataTransferEgressCost,
      parallelRunBufferCostUsd: parallelBuffer,
      estimatedEngineeringCostUsd: engineeringHoursCost,
      totalMigrationFrictionCostUsd: Math.round(totalFriction * 100) / 100,
      monthlyGrossSavingsUsd: Math.round(monthlyGrossSavings * 100) / 100,
      threeYearNetSavingsUsd: threeYearNetSavings,
      paybackMonths,
      isEconomicallyViable,
    };
  };

  const gcpEcon = computeEconomics('gcp', 'Google Cloud (GCP)', gcpBreakdown);
  const azureEcon = computeEconomics('azure', 'Microsoft Azure', azureBreakdown);

  const terraform = generateCrossCloudTerraform(instance, workload);

  return {
    instanceDetails: instance,
    providers: {
      aws: awsBreakdown,
      gcp: gcpBreakdown,
      azure: azureBreakdown,
    },
    migrationEconomics: {
      gcp: gcpEcon,
      azure: azureEcon,
    },
    terraform,
  };
}

/**
 * Returns default TCO comparison summary for the current tenant
 */
export function getDefaultMigrationTcoSummary(tenantId: string): TcoComparisonSummary {
  const defaultWorkload: WorkloadProfile = {
    instanceCount: 12,
    instanceMappingId: 'general-standard',
    blockStorageTb: 4,
    objectStorageTb: 12,
    internetEgressTbMonth: 6,
    commitmentPeriod: '1_year',
  };

  const calc = calculateWorkloadTco(defaultWorkload);

  return {
    tenantId,
    analyzedAt: new Date().toISOString(),
    workload: defaultWorkload,
    instanceDetails: calc.instanceDetails,
    providers: calc.providers,
    migrationEconomics: calc.migrationEconomics,
    catalog: CROSS_CLOUD_INSTANCE_CATALOG,
    storageParity: CROSS_CLOUD_STORAGE_PARITY,
    terraform: calc.terraform,
  };
}
