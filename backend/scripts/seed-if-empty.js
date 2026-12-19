import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { prisma } from '../src/config/prisma.js';

const count = await prisma.user.count().finally(() => prisma.$disconnect());
if (count === 0) {
  execFileSync(process.execPath, [fileURLToPath(new URL('../prisma/seed.js', import.meta.url))], { stdio: 'inherit' });
} else {
  console.log('Database already initialized; seed skipped (existing content and credentials preserved).');
}
