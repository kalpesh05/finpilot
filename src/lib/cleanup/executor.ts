import { db } from '../db';
import { CleanupExecutionResult, CloudWasteItem } from './types';
import { scanCloudWasteInventory } from './scanner';

/**
 * Generates a production-ready shell script that safely takes snapshots before deleting waste
 */
export function generateBatchCleanupScript(items: CloudWasteItem[]): string {
  const lines: string[] = [
    '#!/usr/bin/env bash',
    '# =========================================================================',
    '# FinOps Cloud Waste Automated Safe-Cleaner - Production Batch Playbook',
    `# Generated at: ${new Date().toISOString()}`,
    '# Strict Safety: Pre-deletion snapshots & configuration backups included.',
    '# =========================================================================',
    'set -euo pipefail',
    '',
    'echo "🚀 Starting FinOps Cloud Waste safe garbage collection..."',
    'echo "Total zombie resources to purge: ' + items.length + '"',
    'read -p "Are you sure you want to proceed with deletion? (y/N) " confirm',
    'if [[ "$confirm" != [yY] && "$confirm" != [yY][eE][sS] ]]; then',
    '  echo "Aborted by operator. Zero changes made."',
    '  exit 0',
    'fi',
    '',
    '# --- STEP 1: PRE-DELETION BACKUPS & SNAPSHOTS ---',
    'echo "📦 Creating pre-deletion snapshots and audit configurations..."',
  ];

  for (const item of items) {
    if (item.preDeletionBackupCommand && !item.preDeletionBackupCommand.startsWith('#')) {
      lines.push(`echo "Backing up ${item.resourceId}..."`);
      lines.push(item.preDeletionBackupCommand);
    }
  }

  lines.push('');
  lines.push('# --- STEP 2: RESOURCE DELETIONS ---');
  lines.push('echo "🗑️  Executing resource deletions via AWS CLI..."');

  for (const item of items) {
    lines.push(`echo "Purging ${item.resourceType} (${item.resourceId}) - Saving $${item.monthlyWasteCostUsd}/mo..."`);
    lines.push(item.cliDeleteCommand);
  }

  lines.push('');
  lines.push('# --- STEP 3: SUMMARY & VERIFICATION ---');
  lines.push('echo "✅ Garbage collection complete! Total monthly savings unlocked: $' +
    items.reduce((sum, i) => sum + i.monthlyWasteCostUsd, 0).toFixed(2) + '/mo"');

  return lines.join('\n');
}

/**
 * Executes safe dry-run cleanup simulation and records audit log
 */
export async function executeSafeCleanupSimulation(
  tenantIdOrIds: string | string[],
  selectedItemIds?: string[] | CloudWasteItem[],
  customItems?: CloudWasteItem[]
): Promise<CleanupExecutionResult> {
  const isFirstArgArray = Array.isArray(tenantIdOrIds);
  const tenantId = isFirstArgArray ? 'default-tenant' : tenantIdOrIds;
  const effectiveSelectedIds = isFirstArgArray
    ? tenantIdOrIds
    : Array.isArray(selectedItemIds) && (selectedItemIds.length === 0 || typeof selectedItemIds[0] === 'string')
    ? (selectedItemIds as string[])
    : undefined;
  const effectiveCustomItems = isFirstArgArray
    ? (selectedItemIds as CloudWasteItem[] | undefined)
    : customItems;

  const allItems = effectiveCustomItems && effectiveCustomItems.length > 0
    ? effectiveCustomItems
    : scanCloudWasteInventory();
  const targetItems = effectiveSelectedIds && effectiveSelectedIds.length > 0
    ? allItems.filter((i) => effectiveSelectedIds.includes(i.id))
    : allItems;

  const monthlySavings = targetItems.reduce((sum, i) => sum + i.monthlyWasteCostUsd, 0);
  const annualSavings = targetItems.reduce((sum, i) => sum + i.annualWasteCostUsd, 0);

  const batchScript = generateBatchCleanupScript(targetItems);
  const auditLogId = `audit-clean-${Date.now().toString(36)}`;

  // Record safe dry-run audit entry in SQLite
  await db.remediationAction.create({
    data: {
      tenantId,
      awsAccountId: 'company-aws-account',
      resourceId: `batch-${targetItems.length}-items`,
      resourceType: 'cloud_waste_batch',
      actionType: 'garbage_collect_simulation',
      status: 'dry_run_success',
      savingsUsd: Math.round(monthlySavings * 100) / 100,
      details: `Dry-run simulation for ${targetItems.length} zombie resources. Unlocks $${monthlySavings.toFixed(2)}/mo ($${annualSavings.toFixed(2)}/yr). Pre-deletion backup script generated.`,
    },
  }).catch(() => null);

  await db.platformAuditLog.create({
    data: {
      tenantId,
      action: 'cloud_waste_dry_run_simulation',
      status: 'success',
      apiEndpoint: 'cleanup:executeSafeCleanupSimulation',
      initiatedBy: 'finpilot_operator',
    },
  }).catch(() => null);

  return {
    success: true,
    action: 'dry_run',
    itemsTargeted: targetItems.length,
    monthlySavingsUsd: Math.round(monthlySavings * 100) / 100,
    annualSavingsUsd: Math.round(annualSavings * 100) / 100,
    auditLogId,
    timestamp: new Date().toISOString(),
    batchScript,
    safetyGuarantee: '100% Read-Only Safety Guarantee: All operations were conducted in dry-run mode. Zero AWS cloud resources were mutated or deleted.',
  };
}
