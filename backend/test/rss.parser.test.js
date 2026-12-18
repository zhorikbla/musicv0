import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseFeed } from '../src/modules/rss/rss.parser.js';

const baseUrl = 'https://example.com/feed.xml';

test('RSS converts XML to JSON, keeps a short summary and skips duplicates or invalid articles', async () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0"><channel><title>Музыка</title>
      <item><guid isPermaLink="false">track-1</guid><title>Трек &amp; альбом</title>
        <link>/music/1#intro</link><pubDate>Thu, 03 Dec 2026 12:00:00 +0300</pubDate>
        <description><![CDATA[<p>Вышел <b>альбом</b> &amp; клип.</p>]]></description></item>
      <item><guid>track-1</guid><title>Повтор</title><link>/music/1</link></item>
      <item><title>Нет ссылки</title></item>
      <item><title>Неподдерживаемая ссылка</title><link>javascript:alert(1)</link></item>
      <item><title>Без даты</title><link>/music/2</link><pubDate>bad date</pubDate></item>
    </channel></rss>`;

  const { articles, skipped, duplicates } = await parseFeed(xml, baseUrl);
  assert.equal(skipped, 2);
  assert.equal(duplicates, 1);
  assert.deepEqual(articles.map(({ key, ...article }) => article), [
    { title: 'Трек & альбом', body: 'Вышел альбом & клип.', sourceUrl: 'https://example.com/music/1', publishedAt: '2026-12-03T09:00:00.000Z' },
    { title: 'Без даты', body: '', sourceUrl: 'https://example.com/music/2', publishedAt: null },
  ]);
  assert.match(articles[0].key, /^[a-f0-9]{64}$/);
  assert.notEqual(articles[0].key, articles[1].key);
  assert.equal((await parseFeed(xml, baseUrl)).articles[1].key, articles[1].key);
});

test('Atom uses the entry ID, the alternate link, and the short summary', async () => {
  const { articles } = await parseFeed(`<feed xmlns="http://www.w3.org/2005/Atom">
    <entry><id>urn:article:1</id><title>Клип</title>
      <link rel="self" href="/feed/1"/><link rel="alternate" href="/music/1"/>
      <summary type="html">&lt;p&gt;Короткий текст.&lt;/p&gt;</summary>
      <content>Длинный текст.</content><updated>2026-12-05T14:00:00Z</updated>
    </entry></feed>`, baseUrl);
  assert.equal(articles.length, 1);
  assert.equal(articles[0].body, 'Короткий текст.');
  assert.equal(articles[0].sourceUrl, 'https://example.com/music/1');
  assert.equal(articles[0].publishedAt, '2026-12-05T14:00:00.000Z');
});

test('Invalid XML, non-feed documents, and DTDs produce errors', async () => {
  await assert.rejects(parseFeed('<rss><channel>', baseUrl));
  await assert.rejects(parseFeed('<html/>', baseUrl));
  await assert.rejects(parseFeed('<!DOCTYPE rss><rss version="2.0"><channel/></rss>', baseUrl), /document type/);
});
