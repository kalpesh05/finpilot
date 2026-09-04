import { getOrCreateDefaultTenant } from '../src/lib/tenant';
import { seedDemoDataset } from '../src/lib/aws/mock-provider';
import { db } from '../src/lib/db';

async function main() {
  console.log('Seeding demo AWS dataset...');
  const tenant = await getOrCreateDefaultTenant();
  console.log(`Tenant ID: ${tenant.id} (${tenant.name})`);
  
  await seedDemoDataset(tenant.id);
  console.log('Demo dataset successfully seeded!');
  
  const recs = await db.computeRecommendation.count({ where: { tenantId: tenant.id } });
  const costs = await db.costDailySnapshot.count({ where: { tenantId: tenant.id } });
  console.log(`Summary: ${costs} daily cost records, ${recs} DevOps recommendations generated.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
