import { db } from '@/lib/db';

export interface LearnedRule {
  id: string;
  tenantId: string;
  category: 'exclusion' | 'fact' | 'preference' | 'budget' | 'correction';
  targetResource?: string;
  ruleSummary: string;
  rawUserInput: string;
  createdAt: string;
}

// In-memory store per tenant (synced with PlatformAuditLog in DB when reachable)
const inMemoryLearnedRules = new Map<string, LearnedRule[]>();
const dbLoadedTenants = new Set<string>();

const KNOWN_RESOURCES = [
  { id: 'vol-08f3e21a9c4b2d10', aliases: ['vol-08f3e21a9c4b2d10', 'vol-08f3e21a', 'old-test-db-volume'] },
  { id: 'vol-03a1b2c4d5e6f7a8', aliases: ['vol-03a1b2c4d5e6f7a8', 'vol-03a1b2c4', 'backup-disk-temp'] },
  { id: 'vol-04f7e8a9b0c1d2e3', aliases: ['vol-04f7e8a9b0c1d2e3', 'vol-04f7e8a9', 'staging-redis-vol'] },
  { id: 'vol-05b6c7d8e9f0a1b2', aliases: ['vol-05b6c7d8e9f0a1b2', 'vol-05b6c7d8', 'temp-worker-scratch'] },
  { id: 'vol-06c7d8e9f0a1b2c3', aliases: ['vol-06c7d8e9f0a1b2c3', 'vol-06c7d8e9', 'qa-env-root-backup'] },
  { id: 'eipalloc-07b9c812d4a', aliases: ['eipalloc-07b9c812d4a', '13.250.48.90'] },
  { id: 'eipalloc-014ac293e8b', aliases: ['eipalloc-014ac293e8b', '18.141.22.105'] },
  { id: 'eipalloc-098de714f3c', aliases: ['eipalloc-098de714f3c', '54.254.101.4'] },
  { id: 'blogprod', aliases: ['blogprod'] },
  { id: 'jenkins', aliases: ['jenkins'] },
  { id: 'redis_server', aliases: ['redis_server', 'redis-server'] },
  { id: 'prodrabbitmq', aliases: ['prodrabbitmq', 'rabbitmq'] },
  { id: 'dev9server', aliases: ['dev9server', 'dev9'] },
  { id: 'prod-interface', aliases: ['prod-interface'] },
  { id: 'prodrds-db-restored-cluster', aliases: ['prodrds-db-restored-cluster', 'prodrds-db-replica-2', 'prodrds'] },
  { id: 'stage9stackby-provisioned-cluster', aliases: ['stage9stackby-provisioned-cluster', 'stage9stackby'] },
];

/**
 * Loads learned rules for a tenant from DB (if not already cached) and returns active rules.
 */
export async function getTenantLearnedRules(tenantId: string): Promise<LearnedRule[]> {
  if (!dbLoadedTenants.has(tenantId)) {
    dbLoadedTenants.add(tenantId);
    try {
      const logs = await db.platformAuditLog.findMany({
        where: {
          tenantId,
          action: 'COPILOT_LEARNED_RULE',
          status: 'active',
        },
        orderBy: { timestamp: 'asc' },
        take: 50,
      });

      const loaded: LearnedRule[] = [];
      for (const log of logs) {
        if (log.errorDetails) {
          try {
            const parsed = JSON.parse(log.errorDetails) as LearnedRule;
            loaded.push({ ...parsed, id: log.id });
          } catch {}
        }
      }
      if (loaded.length > 0) {
        const existing = inMemoryLearnedRules.get(tenantId) || [];
        const mergedMap = new Map<string, LearnedRule>();
        for (const r of [...loaded, ...existing]) {
          mergedMap.set(r.ruleSummary.toLowerCase(), r);
        }
        inMemoryLearnedRules.set(tenantId, Array.from(mergedMap.values()));
      }
    } catch {
      // DB offline or unreachable in test environment; rely on in-memory store
    }
  }

  return inMemoryLearnedRules.get(tenantId) || [];
}

/**
 * Saves a new learned rule for a tenant into memory and asynchronously persists to DB.
 */
export async function saveTenantLearnedRule(
  tenantId: string,
  rule: Omit<LearnedRule, 'id' | 'tenantId' | 'createdAt'>
): Promise<LearnedRule> {
  const current = await getTenantLearnedRules(tenantId);

  const newRule: LearnedRule = {
    id: `rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    tenantId,
    category: rule.category,
    targetResource: rule.targetResource,
    ruleSummary: rule.ruleSummary,
    rawUserInput: rule.rawUserInput,
    createdAt: new Date().toISOString(),
  };

  // Deduplicate by targetResource + category or ruleSummary
  const filtered = current.filter(
    (r) =>
      !(
        (r.targetResource &&
          newRule.targetResource &&
          r.targetResource.toLowerCase() === newRule.targetResource.toLowerCase() &&
          r.category === newRule.category) ||
        r.ruleSummary.toLowerCase() === newRule.ruleSummary.toLowerCase()
      )
  );

  const updated = [...filtered, newRule];
  inMemoryLearnedRules.set(tenantId, updated);

  // Persist to DB asynchronously
  db.platformAuditLog
    .create({
      data: {
        tenantId,
        action: 'COPILOT_LEARNED_RULE',
        status: 'active',
        apiEndpoint: rule.category,
        errorDetails: JSON.stringify(newRule),
        initiatedBy: 'user_self_learning',
      },
    })
    .catch(() => {});

  return newRule;
}

/**
 * Clears learned rules for a tenant (either all or matching a specific resource/id).
 */
export async function clearTenantLearnedRules(tenantId: string, ruleIdOrResource?: string): Promise<number> {
  const current = await getTenantLearnedRules(tenantId);
  if (!ruleIdOrResource) {
    const count = current.length;
    inMemoryLearnedRules.set(tenantId, []);
    db.platformAuditLog
      .updateMany({
        where: { tenantId, action: 'COPILOT_LEARNED_RULE', status: 'active' },
        data: { status: 'archived' },
      })
      .catch(() => {});
    return count;
  }

  const needle = ruleIdOrResource.toLowerCase();
  const remaining = current.filter(
    (r) =>
      r.id.toLowerCase() !== needle &&
      (r.targetResource || '').toLowerCase() !== needle &&
      !r.ruleSummary.toLowerCase().includes(needle)
  );
  const removedCount = current.length - remaining.length;
  inMemoryLearnedRules.set(tenantId, remaining);
  return removedCount;
}

/**
 * Detects if a resource mention exists in the user message.
 */
export function extractReferencedResources(text: string): string[] {
  const q = text.toLowerCase();
  const matched: string[] = [];

  for (const res of KNOWN_RESOURCES) {
    if (res.aliases.some((alias) => q.includes(alias.toLowerCase()))) {
      matched.push(res.id);
    }
  }

  // Also match any dynamic AWS resource IDs (vol-xxx, i-xxx, eipalloc-xxx, sg-xxx, vpc-xxx)
  const dynamicMatches = text.match(/\b(vol-[a-z0-9]+|i-[a-z0-9]+|eipalloc-[a-z0-9]+|db-[a-z0-9-]+)\b/gi) || [];
  for (const dm of dynamicMatches) {
    const lowerDm = dm.toLowerCase();
    if (!matched.some((m) => m.toLowerCase().startsWith(lowerDm) || lowerDm.startsWith(m.toLowerCase()))) {
      matched.push(dm);
    }
  }

  return matched;
}

/**
 * Analyzes user input to automatically extract and persist any corrections, exclusions, facts, budgets, or preferences.
 */
export async function extractAndLearnFromUserInput(
  tenantId: string,
  userMessage: string
): Promise<{
  learnedRules: LearnedRule[];
  isDirectTeachingIntent: boolean;
  isMemoryQueryIntent: boolean;
  isForgetIntent: boolean;
  forgottenCount?: number;
}> {
  const text = userMessage.trim();
  const q = text.toLowerCase();

  // Check if user wants to forget / reset learned memory first
  const isForgetIntent =
    q.includes('forget all') ||
    q.includes('clear learned') ||
    q.includes('reset learned') ||
    q.includes('clear memory') ||
    q.startsWith('forget ');

  if (isForgetIntent) {
    const targetRes = extractReferencedResources(text)[0];
    const forgottenCount = await clearTenantLearnedRules(tenantId, targetRes);
    return {
      learnedRules: await getTenantLearnedRules(tenantId),
      isDirectTeachingIntent: false,
      isMemoryQueryIntent: false,
      isForgetIntent: true,
      forgottenCount,
    };
  }

  // Check if user is asking what the agent has learned
  const isMemoryQueryIntent =
    q.includes('what have you learned') ||
    q.includes('what did you learn') ||
    q.includes('show learned') ||
    q.includes('learned memory') ||
    q.includes('what do you remember') ||
    q.includes('saved rules');

  if (isMemoryQueryIntent) {
    const rules = await getTenantLearnedRules(tenantId);
    return {
      learnedRules: rules,
      isDirectTeachingIntent: false,
      isMemoryQueryIntent: true,
      isForgetIntent: false,
    };
  }

  const newlyLearned: LearnedRule[] = [];
  const referencedResources = extractReferencedResources(text);

  // 1. Detect Resource Exclusion / Protection instructions
  // e.g. "don't delete vol-08f3e21a", "exclude old-test-db-volume", "ignore eipalloc-...", "never stop blogprod", "keep old-test-db-volume"
  const isQuestion = q.endsWith('?') && (q.startsWith('are you sure') || q.startsWith('what ') || q.startsWith('can ') || q.startsWith('how ') || q.startsWith('why ') || q.startsWith('is it'));
  const hasExclusionCue =
    /\b(exclude|ignore|skip|do not delete|don't delete|dont delete|never delete|do not stop|don't stop|dont stop|never stop|do not release|don't release|keep|leave alone|do not touch|don't touch|protect|whitelist)\b/i.test(
      q
    );

  if (hasExclusionCue && referencedResources.length > 0 && !q.startsWith('are you sure')) {
    for (const resId of referencedResources) {
      const rule = await saveTenantLearnedRule(tenantId, {
        category: 'exclusion',
        targetResource: resId,
        ruleSummary: `Exclude & protect resource '${resId}' from deletion/stopping recommendations per user instruction: "${text}"`,
        rawUserInput: text,
      });
      newlyLearned.push(rule);
    }
  }

  // 2. Detect Output / Format Preferences (e.g., "don't give cli commands", "no cli", "terraform only", "keep answers concise")
  if (
    /\b(no cli|don't give cli|dont give cli|stop giving cli|no command|stop giving command|never show cli|hide cli|without cli)\b/i.test(
      q
    )
  ) {
    const rule = await saveTenantLearnedRule(tenantId, {
      category: 'preference',
      targetResource: 'output-format-no-cli',
      ruleSummary: 'Operator preference: Suppress CLI/terminal code snippets and provide direct human-readable tables & 1-click UI actions only.',
      rawUserInput: text,
    });
    newlyLearned.push(rule);
  } else if (/\b(only terraform|prefer terraform|always use terraform|terraform only)\b/i.test(q)) {
    const rule = await saveTenantLearnedRule(tenantId, {
      category: 'preference',
      targetResource: 'output-format-terraform',
      ruleSummary: 'Operator preference: Prioritize Terraform HCL over raw AWS CLI commands.',
      rawUserInput: text,
    });
    newlyLearned.push(rule);
  }

  // 3. Detect Budget / Spend Target instructions (e.g. "our monthly budget is $8000", "target spend is $5,000")
  const budgetMatch = text.match(/(?:monthly\s+budget|target\s+budget|budget\s+limit|budget\s+is|spend\s+target(?:\s+is)?)\s*(?:of|:)?\s*\$?([0-9,]+(?:\.[0-9]+)?)/i);
  if (budgetMatch) {
    const amount = budgetMatch[1].replace(/,/g, '');
    const rule = await saveTenantLearnedRule(tenantId, {
      category: 'budget',
      targetResource: `$${Number(amount).toLocaleString()}/mo`,
      ruleSummary: `Target monthly AWS budget set to $${Number(amount).toLocaleString()}/month by operator.`,
      rawUserInput: text,
    });
    newlyLearned.push(rule);
  }

  // 4. Detect Explicit Facts / Corrections / "Remember that..."
  const hasExplicitTeachingCue =
    /\b(remember that|remember:|please remember|note that|for your information|fyi:|correction:|actually,|actually |you are wrong|that's wrong|thats wrong|inaccurate|keep in mind)\b/i.test(
      q
    ) ||
    (referencedResources.length > 0 &&
      /\b(is used for|is our production|is critical|runs 24\/7|is needed for|belongs to|already migrated|already fixed)\b/i.test(q));

  if (hasExplicitTeachingCue && newlyLearned.length === 0) {
    const targetRes = referencedResources[0];
    const rule = await saveTenantLearnedRule(tenantId, {
      category: 'correction',
      targetResource: targetRes,
      ruleSummary: targetRes
        ? `Operator architectural fact for '${targetRes}': "${text}"`
        : `Operator correction / context rule: "${text}"`,
      rawUserInput: text,
    });
    newlyLearned.push(rule);
  }

  // Determine if the user's message was primarily a teaching/correction statement (vs a question that also contained an exclusion like "what is our saving if we exclude X?")
  const isDirectTeachingIntent =
    newlyLearned.length > 0 &&
    !isQuestion &&
    !/\b(what is|how much|show me|list|calculate|compare)\b/i.test(q);

  return {
    learnedRules: newlyLearned,
    isDirectTeachingIntent,
    isMemoryQueryIntent: false,
    isForgetIntent: false,
  };
}

/**
 * Checks whether a resource ID or name is excluded by the tenant's learned rules.
 */
export function isResourceExcludedByLearnedRules(
  resourceIdOrName: string,
  rules: LearnedRule[],
  inlineExclusions: string[] = []
): boolean {
  const lower = resourceIdOrName.toLowerCase();
  for (const inline of inlineExclusions) {
    if (lower.includes(inline.toLowerCase()) || inline.toLowerCase().includes(lower)) {
      return true;
    }
  }
  for (const r of rules) {
    if (r.category === 'exclusion' && r.targetResource) {
      const target = r.targetResource.toLowerCase();
      if (lower.includes(target) || target.includes(lower)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Formats the tenant's learned rules into a Markdown section for LLM system prompts and UI display.
 */
export function formatLearnedRulesForPrompt(rules: LearnedRule[]): string {
  if (!rules || rules.length === 0) {
    return 'No custom operator corrections or resource exclusions recorded yet.';
  }

  return rules
    .map(
      (r, idx) =>
        `${idx + 1}. **[${r.category.toUpperCase()}]** ${r.targetResource ? `(\`${r.targetResource}\`) ` : ''}${r.ruleSummary}`
    )
    .join('\n');
}
