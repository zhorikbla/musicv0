import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import { registerRssSource } from './rss.service.js';

const [name, url] = process.argv.slice(2);

try {
  const source = await registerRssSource({ name, url });
  console.log(JSON.stringify({ id: source.id, name: source.name }));
} catch (error) {
  const details = error instanceof AppError ? error.details : undefined;
  console.error(JSON.stringify({ error: 'Не удалось зарегистрировать источник RSS', details }));
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
