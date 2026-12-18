import { z } from 'zod';
import { env } from '../../config/env.js';
import { prisma } from '../../config/prisma.js';
import { logEvent } from '../../utils/logger.js';
import { AppError } from '../../utils/app-error.js';
import { parseInput as validate } from '../../utils/validation.js';
import { parseFeed } from './rss.parser.js';

const maxFeedBytes = 2 * 1024 * 1024;
const defaultReactionLabels = ['Завоз', 'Некстап', 'Мимо'];

function isAllowedSource(url) {
  const localTestFeed = env.NODE_ENV === 'test' && url.protocol === 'http:' && url.hostname === '127.0.0.1';
  const trustedHost = (process.env.RSS_ALLOWED_HOSTS || '').split(',').map((host) => host.trim().toLowerCase()).includes(url.hostname);
  return ((url.protocol === 'https:' && trustedHost && (!url.port || url.port === '443')) || localTestFeed) && !url.username && !url.password && !url.hash;
}

const sourceSchema = z.object({
  name: z.string().trim().min(1).max(120),
  url: z.url().transform((value) => new URL(value))
    .refine(isAllowedSource, 'Используйте HTTPS-адрес из RSS_ALLOWED_HOSTS без пароля и фрагмента. В тестах доступен HTTP на 127.0.0.1')
    .transform((url) => url.href).pipe(z.string().max(2048)),
});

export async function registerRssSource(input) {
  const { name, url } = validate(sourceSchema, input);
  return prisma.rssSource.upsert({ where: { url }, update: { name }, create: { name, url } });
}

async function downloadFeed(url) {
  if (!isAllowedSource(new URL(url))) throw new Error('RSS source address is invalid for this environment');
  const response = await fetch(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
    headers: { Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml' },
  });
  if (!response.ok || !response.body) {
    await response.body?.cancel();
    throw new Error('Unexpected response from RSS source');
  }

  const chunks = [];
  let bytes = 0;
  for await (const chunk of response.body) {
    bytes += chunk.byteLength;
    if (bytes > maxFeedBytes) throw new Error('RSS response exceeded the byte limit');
    chunks.push(chunk);
  }

  const buffer = Buffer.concat(chunks);
  const headerCharset = response.headers.get('content-type')?.match(/charset\s*=\s*["']?([\w-]+)/i)?.[1];
  const xmlEncoding = buffer.subarray(0, 256).toString('latin1').match(/^\s*<\?xml[^>]*encoding\s*=\s*["']([\w-]+)/i)?.[1];
  return new TextDecoder(headerCharset || xmlEncoding || 'utf-8', { fatal: true }).decode(buffer);
}

export async function importRssSource(sourceId, admin, requestId) {
  if (admin.role !== 'ADMIN') throw new AppError(403, 'FORBIDDEN', 'Требуются права администратора');
  const source = await prisma.rssSource.findUnique({ where: { id: sourceId } });
  if (!source) throw new AppError(404, 'RSS_SOURCE_NOT_FOUND', 'Источник RSS не найден');

  let feed;
  try {
    feed = await parseFeed(await downloadFeed(source.url), source.url);
  } catch (error) {
    logEvent('warn', 'rss.fetch_or_parse_failed', { sourceId, requestId, errorType: error.name });
    throw new AppError(502, 'RSS_SOURCE_ERROR', 'Не удалось загрузить или разобрать RSS-ленту');
  }

  const stats = await prisma.$transaction(async (transaction) => {
    const importedAt = new Date();
    const posts = await transaction.post.createManyAndReturn({
      data: feed.articles.map(({ key, publishedAt, ...article }) => ({
        ...article,
        category: 'NEWS',
        rssSourceId: source.id,
        rssItemKey: key,
        adminAuthorId: admin.id,
        publishedAt: publishedAt ? new Date(publishedAt) : importedAt,
      })),
      skipDuplicates: true,
      select: { id: true },
    });
    await transaction.reactionOption.createMany({
      data: posts.flatMap(({ id }) => defaultReactionLabels.map((label, sortOrder) => ({
        postId: id, label, sortOrder, isDefault: true,
      }))),
    });
    const details = {
      imported: posts.length,
      duplicates: feed.duplicates + feed.articles.length - posts.length,
      skipped: feed.skipped,
    };
    await transaction.adminAction.create({
      data: { adminUserId: admin.id, action: 'RSS_IMPORT', targetType: 'RSS_SOURCE', targetId: source.id, details },
    });
    return details;
  });
  logEvent('info', 'rss.imported', { sourceId, requestId, ...stats });
  return { sourceId, ...stats };
}
