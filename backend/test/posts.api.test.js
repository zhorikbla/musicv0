import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { after, before, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

// Adapted from 4df8ae3 (backend/rss-news-bookmarks). Only a disposable test DB is allowed.
if (!testDatabaseUrl) throw new Error('TEST_DATABASE_URL is required');
describe('HTTP API with PostgreSQL — backend regression tests', () => {
  const runId = randomUUID();
  const ids = { admin: randomUUID(), listener: randomUUID(), artist: randomUUID(), community: randomUUID() };
  const posts = { first: randomUUID(), second: randomUUID(), hidden: randomUUID(), future: randomUUID() };
  const tokens = {};
  let prisma;
  let server;
  let feedServer;
  let feedBody;
  let source;
  let apiUrl;

  before(async () => {
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = testDatabaseUrl;
    process.env.JWT_SECRET = 'musnews-tests-only-secret-do-not-use-in-production';
    const { app } = await import('../src/app.js');
    ({ prisma } = await import('../src/config/prisma.js'));
    const { registerRssSource } = await import('../src/modules/rss/rss.service.js');

    await assert.rejects(registerRssSource({ name: 'HTTP', url: 'http://example.com/feed.xml' }), {
      status: 400, code: 'VALIDATION_ERROR',
    });

    for (const [role, id] of Object.entries({ admin: ids.admin, listener: ids.listener })) {
      await prisma.user.create({ data: {
        id, username: `${role}-${runId}`, email: `${role}-${runId}@example.com`,
        passwordHash: 'unused', role: role === 'admin' ? 'ADMIN' : 'USER',
      } });
      tokens[role] = jwt.sign({}, process.env.JWT_SECRET, {
        subject: id, issuer: 'musnews-api', audience: 'musnews-web', expiresIn: '5m',
      });
    }
    await prisma.artist.create({ data: { id: ids.artist, name: 'Артист теста', slug: `artist-${runId}` } });
    await prisma.community.create({ data: {
      id: ids.community, name: 'Сообщество теста', slug: `community-${runId}`, type: 'NEWS_OUTLET', ownerUserId: ids.admin,
    } });
    await prisma.artistSubscription.create({ data: { userId: ids.listener, artistId: ids.artist } });
    await prisma.communitySubscription.create({ data: { userId: ids.listener, communityId: ids.community } });

    const publishedAt = new Date();
    await prisma.post.createMany({ data: [
      { id: posts.first, category: 'NEWS', title: 'Первый пост', body: 'Текст', artistAuthorId: ids.artist, publishedAt },
      { id: posts.second, category: 'NEWS', title: 'Второй пост', body: 'Текст', communityAuthorId: ids.community, publishedAt },
      { id: posts.hidden, category: 'NEWS', title: 'Скрытый пост', body: 'Текст', communityAuthorId: ids.community, publishedAt, moderationState: 'HIDDEN' },
      { id: posts.future, category: 'NEWS', title: 'Будущая публикация', body: 'Текст', communityAuthorId: ids.community, publishedAt: new Date(Date.now() + 86400000) },
    ] });
    await prisma.postArtist.create({ data: { postId: posts.second, artistId: ids.artist } });
    feedBody = await readFile(new URL('./fixtures/musnews.xml', import.meta.url));
    feedServer = createServer((request, response) => {
      response.writeHead(200, { 'Content-Type': 'application/rss+xml; charset=UTF-8' }).end(feedBody);
    }).listen(0, '127.0.0.1');
    await once(feedServer, 'listening');
    const feedUrl = `http://127.0.0.1:${feedServer.address().port}/musnews.xml?test=${runId}`;
    source = await registerRssSource({ name: 'Музыка', url: feedUrl });

    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    apiUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
  });

  after(async () => {
    if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    if (feedServer) await new Promise((resolve, reject) => feedServer.close((error) => error ? reject(error) : resolve()));
    if (!prisma) return;
    try {
      await prisma.adminAction.deleteMany({ where: { adminUserId: ids.admin } });
      await prisma.post.deleteMany({ where: { OR: [
        { id: { in: Object.values(posts) } },
        ...(source ? [{ rssSourceId: source.id }] : []),
      ] } });
      if (source) await prisma.rssSource.deleteMany({ where: { id: source.id } });
      await prisma.artist.deleteMany({ where: { id: ids.artist } });
      await prisma.community.deleteMany({ where: { id: ids.community } });
      await prisma.user.deleteMany({ where: { id: { in: [ids.admin, ids.listener] } } });
    } finally {
      await prisma.$disconnect();
    }
  });

  async function request(path, role, method = 'GET') {
    const headers = role ? { Authorization: `Bearer ${tokens[role]}` } : {};
    const response = await fetch(`${apiUrl}${path}`, { headers, method });
    assert.match(response.headers.get('x-request-id'), /^[a-f0-9-]{36}$/);
    return { status: response.status, body: response.status === 204 ? null : await response.json() };
  }

  test('guests can read published news and use category filters and stable cursors', async () => {
    const first = await request('/posts?category=NEWS&limit=1');
    assert.equal(first.status, 200);
    assert.equal(first.body.page.hasMore, true);
    const next = await request(`/posts?category=NEWS&limit=1&cursor=${first.body.page.nextCursor}`);
    assert.deepEqual(new Set([first.body.data[0].id, next.body.data[0].id]), new Set([posts.first, posts.second]));
    assert.equal((await request(`/posts/${posts.first}`)).body.data.post.bookmarked, false);
    assert.equal((await request(`/posts/${posts.hidden}`)).status, 404);
    assert.equal((await request(`/posts/${posts.future}`)).status, 404);
    assert.equal((await request('/posts?category=bad')).status, 400);
    assert.equal((await request('/posts?cursor=abc')).status, 400);
    assert.ok((await request('/posts?category=RELEASE')).body.data.every(post => post.category === 'RELEASE'));
    assert.equal((await request('/posts?limit=100')).body.error.code, 'VALIDATION_ERROR');
    assert.equal((await request('/posts/not-a-uuid')).status, 400);
  });

  test('FAN MODE requires login and returns each matched post once', async () => {
    assert.equal((await request('/posts?mode=fan')).status, 401);
    const result = await request('/posts?mode=fan', 'listener');
    assert.deepEqual(new Set(result.body.data.map(({ id }) => id)), new Set([posts.first, posts.second]));
    assert.equal(result.body.data.length, 2);
  });

  test('bookmarks are private, idempotent, paginated and respect post visibility', async () => {
    const path = `/posts/${posts.first}/bookmark`;
    assert.equal((await request('/bookmarks')).status, 401);
    assert.equal((await request(path, null, 'POST')).status, 401);
    const additions = await Promise.all([request(path, 'listener', 'POST'), request(path, 'listener', 'POST')]);
    assert.deepEqual(additions.map(({ status, body }) => [status, body.data?.bookmarked]), [[201, true], [201, true]]);
    assert.equal((await request(`/posts/${posts.second}/bookmark`, 'listener', 'POST')).status, 201);
    assert.equal((await request(`/posts/${posts.hidden}/bookmark`, 'listener', 'POST')).status, 404);
    assert.equal((await request(`/posts/${posts.future}/bookmark`, 'listener', 'POST')).status, 404);
    assert.equal(await prisma.bookmark.count({ where: { userId: ids.listener, postId: posts.first } }), 1);
    assert.equal((await request(`/posts/${posts.first}`, 'listener')).body.data.post.bookmarked, true);
    assert.deepEqual((await request('/bookmarks', 'admin')).body.data, []);

    const first = await request('/bookmarks?limit=1', 'listener');
    const next = await request(`/bookmarks?limit=1&cursor=${first.body.page.nextCursor}`, 'listener');
    assert.equal(next.body.page.hasMore, false);
    assert.deepEqual(new Set([first.body.data[0].id, next.body.data[0].id]), new Set([posts.first, posts.second]));

    assert.equal((await request(path, 'admin', 'DELETE')).status, 204);
    assert.equal((await request(`/posts/${posts.first}`, 'listener')).body.data.post.bookmarked, true);
    await prisma.post.update({ where: { id: posts.second }, data: { moderationState: 'HIDDEN' } });
    assert.deepEqual((await request('/bookmarks', 'listener')).body.data.map(({ id }) => id), [posts.first]);
    assert.equal((await request(path, 'listener', 'DELETE')).status, 204);
    assert.equal((await request(path, 'listener', 'DELETE')).status, 204);
    assert.equal((await request(`/posts/${posts.second}/bookmark`, 'listener', 'DELETE')).status, 204);
    assert.equal(await prisma.bookmark.count({ where: { userId: ids.listener } }), 0);
  });

  test('RSS imports the three fixture articles over HTTP, rejects unauthorized imports, and avoids duplicate rows', async () => {
    const path = `/admin/rss/sources/${source.id}/import`;
    assert.equal((await request(path, null, 'POST')).status, 401);
    assert.equal((await request(path, 'listener', 'POST')).status, 403);
    assert.equal((await request(`/admin/rss/sources/${randomUUID()}/import`, 'admin', 'POST')).status, 404);
    const results = await Promise.all([request(path, 'admin', 'POST'), request(path, 'admin', 'POST')]);
    assert.deepEqual(results.map(({ status }) => status), [200, 200]);
    assert.deepEqual(results.map(({ body }) => body.data?.imported).sort(), [0, 3]);
    assert.deepEqual(results.map(({ body }) => body.data?.duplicates).sort(), [0, 3]);
    assert.deepEqual(results.map(({ body }) => body.data?.skipped), [0, 0]);
    const { data } = (await request('/posts?category=NEWS&limit=50')).body;
    const imported = data.filter(({ rssSource }) => rssSource?.id === source.id);
    assert.deepEqual(imported.map(({ title }) => title), [
      'Тест: вышел альбом «Север»', 'Тест: концерт в Москве', 'Тест: премьера клипа',
    ]);
    const [article] = imported;
    assert.equal(article.sourceUrl, 'https://example.com/musnews/release');
    assert.equal(article.reactions.length, 3);
    assert.ok((await request('/home')).body.data.posts.some((post) => post.id === article.id && post.sourceUrl === article.sourceUrl));
    assert.equal(await prisma.adminAction.count({ where: { adminUserId: ids.admin, action: 'RSS_IMPORT' } }), 2);

    feedBody = '<html/>';
    const failure = await request(path, 'admin', 'POST');
    assert.equal(failure.status, 502);
    assert.equal(failure.body.error.code, 'RSS_SOURCE_ERROR');
    assert.equal(await prisma.post.count({ where: { rssSourceId: source.id } }), 3);
  });
});
