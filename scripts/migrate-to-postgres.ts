import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Automated SQLite to PostgreSQL Migration & Provisioning Script for FinPilot
 */
async function main() {
  console.log('\n=============================================================');
  console.log('🐘 FinPilot: PostgreSQL Migration & Schema Provisioning');
  console.log('=============================================================\n');

  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl || (!databaseUrl.startsWith('postgresql://') && !databaseUrl.startsWith('postgres://'))) {
    console.error('❌ Error: DATABASE_URL must start with "postgresql://" or "postgres://".');
    console.error('Current DATABASE_URL:', databaseUrl || '(not set)');
    console.log('\n💡 To configure PostgreSQL:');
    console.log('   export DATABASE_URL="postgresql://user:password@host:5432/finpilot?schema=public"');
    console.log('   Or run docker-compose up -d postgres, then run this script.\n');
    process.exit(1);
  }

  const rootDir = path.resolve(__dirname, '..');
  const pgSchemaPath = path.join(rootDir, 'prisma', 'schema.postgresql.prisma');
  const mainSchemaPath = path.join(rootDir, 'prisma', 'schema.prisma');

  if (!fs.existsSync(pgSchemaPath)) {
    console.error(`❌ Error: ${pgSchemaPath} not found.`);
    process.exit(1);
  }

  try {
    console.log('1. Copying PostgreSQL schema definition to active schema...');
    fs.copyFileSync(pgSchemaPath, mainSchemaPath);
    console.log('   ✅ Active schema updated to PostgreSQL provider.');

    console.log('\n2. Pushing schema tables, relations, and indexes to PostgreSQL...');
    execSync('npx prisma db push --skip-generate', {
      cwd: rootDir,
      stdio: 'inherit',
      env: { ...process.env, DATABASE_URL: databaseUrl },
    });
    console.log('   ✅ PostgreSQL database tables and constraints initialized.');

    console.log('\n3. Generating optimized PostgreSQL Prisma Client...');
    execSync('npx prisma generate', {
      cwd: rootDir,
      stdio: 'inherit',
      env: { ...process.env, DATABASE_URL: databaseUrl },
    });
    console.log('   ✅ Prisma Client generated successfully.');

    console.log('\n=============================================================');
    console.log('🎉 SUCCESS: PostgreSQL Migration Complete!');
    console.log('   Your FinPilot deployment is now backed by production PostgreSQL.');
    console.log('=============================================================\n');
  } catch (error: any) {
    console.error('\n❌ PostgreSQL migration failed:', error.message || error);
    process.exit(1);
  }
}

main();
