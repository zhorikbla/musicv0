import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

const directory = dirname(fileURLToPath(import.meta.url));
const backendDirectory = resolve(directory, '..');
dotenv.config({ path: resolve(backendDirectory, '../.env') });

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL не задан');
const schema = `musnews_check_${Date.now()}`;
const url = new URL(process.env.DATABASE_URL);
url.searchParams.set('schema', schema);
const environment = { ...process.env, DATABASE_URL: url.toString() };
const prismaCli = resolve(backendDirectory, 'node_modules/prisma/build/index.js');
const admin = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL } } });

try {
  execFileSync(process.execPath, [prismaCli, 'migrate', 'deploy', '--schema', 'prisma/schema.prisma'], { cwd: backendDirectory, env: environment, stdio: 'inherit' });
  execFileSync(process.execPath, ['prisma/seed.js'], { cwd: backendDirectory, env: environment, stdio: 'inherit' });
  execFileSync(process.execPath, ['prisma/seed.js'], { cwd: backendDirectory, env: environment, stdio: 'inherit' });
  console.log(`Clean database check OK: ${schema}`);
} finally {
  await admin.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
  await admin.$disconnect();
}
