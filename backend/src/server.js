import { app } from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { logEvent } from './utils/logger.js';

const server = app.listen(env.BACKEND_PORT, () => {
  logEvent('info', 'server.started', { port: env.BACKEND_PORT });
});
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => {
  logEvent('info', 'server.shutdown', { signal });
  const timer = setTimeout(() => process.exit(1), 10000).unref();
  server.close(async () => { await prisma.$disconnect(); clearTimeout(timer); });
});
