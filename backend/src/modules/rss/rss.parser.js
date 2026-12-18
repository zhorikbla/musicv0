import { createHash } from 'node:crypto';
import Parser from 'rss-parser';

function text(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value.replace(/\0/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLength).toWellFormed();
}

function articleUrl(value, baseUrl) {
  if (typeof value !== 'string' || !value.trim()) return null;
  let url;
  try {
    url = new URL(value.trim(), baseUrl);
  } catch {
    return null;
  }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null;
  url.hash = '';
  return url.href.length <= 2048 ? url.href : null;
}

export async function parseFeed(xml, baseUrl) {
  if (/<!DOCTYPE/i.test(xml)) throw new Error('RSS document type declarations are unsupported');
  const parser = new Parser({
    defaultRSS: 2,
    customFields: { item: [['summary', 'summary', { includeSnippet: true }]] },
  });
  const feed = await parser.parseString(xml);
  const articles = new Map();
  let skipped = 0;
  let duplicates = 0;

  for (const item of feed.items) {
    const title = text(item.title, 300);
    const sourceUrl = articleUrl(item.link, baseUrl);
    if (!title || !sourceUrl) {
      skipped += 1;
      continue;
    }
    const externalId = text(item.guid ?? item.id ?? item['rdf:about'], 2048);
    const key = createHash('sha256').update(externalId ? `id:${externalId}` : `url:${sourceUrl}`).digest('hex');
    if (articles.has(key)) {
      duplicates += 1;
      continue;
    }
    articles.set(key, {
      key,
      title,
      body: text(item.summarySnippet || item.contentSnippet, 500),
      sourceUrl,
      publishedAt: item.isoDate ?? null,
    });
  }

  return { articles: [...articles.values()], skipped, duplicates };
}
