import { db } from './db';

export interface PlatformConfig {
  pricingEnabled: boolean;
  freeBetaMessage: string;
}

const DEFAULT_FREE_BETA_MESSAGE = '100% Free Open Beta — Full FinOps & Cloud Audit Access ($0/mo)';

export async function getPlatformConfig(): Promise<PlatformConfig> {
  try {
    const rows = await db.platformSetting.findMany({
      where: {
        key: { in: ['pricing_enabled', 'free_beta_message'] },
      },
    });

    const map = new Map(rows.map((r) => [r.key, r.value]));
    const pricingEnabled = map.get('pricing_enabled') === 'true';
    const freeBetaMessage = map.get('free_beta_message') || DEFAULT_FREE_BETA_MESSAGE;

    return {
      pricingEnabled,
      freeBetaMessage,
    };
  } catch {
    return {
      pricingEnabled: false,
      freeBetaMessage: DEFAULT_FREE_BETA_MESSAGE,
    };
  }
}

export async function setPlatformSetting(
  key: string,
  value: string,
  opts?: { description?: string; updatedBy?: string }
) {
  return db.platformSetting.upsert({
    where: { key },
    update: {
      value,
      ...(opts?.description !== undefined ? { description: opts.description } : {}),
      ...(opts?.updatedBy !== undefined ? { updatedBy: opts.updatedBy } : {}),
    },
    create: {
      key,
      value,
      description: opts?.description || null,
      updatedBy: opts?.updatedBy || null,
    },
  });
}
