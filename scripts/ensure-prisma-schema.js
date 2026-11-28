const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const mainSchema = path.join(rootDir, 'prisma', 'schema.prisma');
const pgSchema = path.join(rootDir, 'prisma', 'schema.postgresql.prisma');
const sqliteSchema = path.join(rootDir, 'prisma', 'schema.sqlite.prisma');

const dbUrl = process.env.DATABASE_URL || '';
const isPostgres = dbUrl.startsWith('postgresql://') || dbUrl.startsWith('postgres://');

if (isPostgres && fs.existsSync(pgSchema)) {
  fs.copyFileSync(pgSchema, mainSchema);
  console.log('[prisma] Using PostgreSQL schema for build.');

  if (process.env.VERCEL === '1') {
    console.log('[prisma] Vercel detected — syncing PostgreSQL schema with prisma db push...');
    execSync('npx prisma db push --skip-generate', {
      cwd: rootDir,
      stdio: 'inherit',
      env: process.env,
    });
  }
} else if (fs.existsSync(sqliteSchema)) {
  fs.copyFileSync(sqliteSchema, mainSchema);
  console.log('[prisma] Using SQLite schema for build.');
}
