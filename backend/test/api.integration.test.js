import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

// Run explicitly against a migrated, seeded test-only DB.
if (!process.env.TEST_DATABASE_URL) throw new Error('TEST_DATABASE_URL is required');
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.JWT_SECRET = 'integration-only-not-a-production-secret-123';
const { app } = await import('../src/app.js');
const { prisma } = await import('../src/config/prisma.js');
const { registerRssSource } = await import('../src/modules/rss/rss.service.js');
let api, rss, base, source, feedBody, userToken, adminToken;
const close = (server) => server && new Promise((resolve) => server.close(resolve));
async function request(path, { method = 'GET', token, body } = {}) {
  const response = await fetch(base + path, { method, headers: {
    ...(token ? { Authorization: 'Bearer ' + token } : {}),
    ...(body ? { 'Content-Type': 'application/json' } : {}),
  }, body: body && JSON.stringify(body) });
  const result = await response.json();
  assert.match(response.headers.get('x-request-id'), /^[a-f0-9-]{36}$/);
  return { status: response.status, result };
}
async function login(email) {
  const res = await request('/api/v1/auth/login', { method:'POST', body:{ email, password:'MusNewsDemo2026!' } });
  assert.equal(res.status, 200);
  return res.result.data.token;
}
before(async () => {
  api = app.listen(0, '127.0.0.1');
  await once(api, 'listening');
  base = 'http://127.0.0.1:' + api.address().port;
  feedBody = await readFile(new URL('./fixtures/musnews.xml', import.meta.url));
  rss = createServer((req, res) => res.writeHead(200, {'Content-Type':'application/rss+xml; charset=utf-8'}).end(feedBody)).listen(0, '127.0.0.1');
  await once(rss, 'listening');
  source = await registerRssSource({ name: 'CI RSS', url: 'http://127.0.0.1:' + rss.address().port + '/feed?id=' + randomUUID() });
  userToken = await login('listener@musnews.local');
  adminToken = await login('admin@musnews.local');
});
after(async () => {
  await close(api); await close(rss);
  try {
    if (source) {
      await prisma.post.deleteMany({ where: { rssSourceId: source.id } });
      await prisma.rssSource.delete({ where: { id: source.id } });
      await prisma.adminAction.deleteMany({ where: { targetId: source.id, targetType: 'RSS_SOURCE' } });
    }
  } finally { await prisma.$disconnect(); }
});
test('readiness, anonymous feed, FAN MODE and role checks', async () => {
  assert.equal((await request('/api/v1/ready')).status, 200);
  assert.equal((await request('/api/v1/posts')).status, 200);
  assert.equal((await request('/api/v1/posts?mode=fan')).status, 401);
  const fan = await request('/api/v1/posts?mode=fan', {token: userToken});
  assert.equal(fan.status, 200);
  assert.equal(new Set(fan.result.data.map(p => p.id)).size, fan.result.data.length);
  assert.equal((await request('/api/v1/admin/overview', {token: userToken})).status, 403);
});
test('RSS import requires admin, imports fixture once, and rejects invalid feeds', async () => {
  const path = '/api/v1/admin/rss/sources/' + source.id + '/import';
  assert.equal((await request(path, {method:'POST'})).status, 401);
  assert.equal((await request(path, {method:'POST', token:userToken})).status, 403);
  const first = await request(path, {method:'POST', token:adminToken});
  assert.equal(first.status, 200);
  assert.equal(first.result.data.imported, 3);
  const second = await request(path, {method:'POST', token:adminToken});
  assert.equal(second.result.data.imported, 0);
  assert.equal(second.result.data.duplicates, 3);
  const imported = await prisma.post.findMany({ where: {rssSourceId:source.id}, include: {reactionOptions:true} });
  assert.equal(imported.length, 3);
  assert.equal(imported[0].reactionOptions.length, 3);
  const publicPost = await request('/api/v1/posts/' + imported[0].id);
  assert.equal(publicPost.result.data.post.rssSource.id, source.id);
  feedBody = '<html/>';
  assert.equal((await request(path, {method:'POST', token:adminToken})).status, 502);
});
test('exporter returns metrics without exposing credentials', async () => {
  const response = await fetch(base + '/metrics');
  const body = await response.text();
  assert.equal(response.status, 200);
  assert.match(body, /musnews_db_ready 1/);
  assert.match(body, /musnews_db_queries_total \d+/);
  assert.doesNotMatch(body, /integration-only|MusNewsDemo/);
});
