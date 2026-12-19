import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';

if (!process.env.TEST_DATABASE_URL) throw new Error('TEST_DATABASE_URL is required');
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.JWT_SECRET = 'analytics-integration-only-secret-12345';
const { app } = await import('../src/app.js');
const { prisma } = await import('../src/config/prisma.js');
const { metricsText } = await import('../src/utils/metrics.js');

let server, base, admin, listener, postId;
async function request(path, { method = 'GET', token, body } = {}) {
  const response = await fetch(base + path, { method, headers: {
    ...(token ? { Authorization: 'Bearer ' + token } : {}),
    ...(body ? { 'Content-Type': 'application/json' } : {}),
  }, body: body && JSON.stringify(body) });
  return { status: response.status, cache: response.headers.get('x-musnews-cache'), data: response.status === 204 ? null : await response.json() };
}
async function login(email) {
  const r = await request('/auth/login', { method: 'POST', body: { email, password: 'MusNewsDemo2026!' } });
  assert.equal(r.status, 200);
  return r.data.data.token;
}
function sqlCount() {
  return Number(metricsText().match(/^musnews_db_queries_total (\d+)$/m)[1]);
}
before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port + '/api/v1';
  admin = await login('admin@musnews.local');
  listener = await login('listener@musnews.local');
  const r = await request('/posts', { method: 'POST', token: admin, body: {
    author: { type: 'ADMIN' }, title: 'CI Week 3: просмотры', category: 'NEWS', body: 'Тест аналитики.', media: [], mentionedArtistIds: [],
  }});
  assert.equal(r.status, 201);
  postId = r.data.data.post.id;
});
after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  try { if (postId) {
    await prisma.post.deleteMany({ where: { id: postId } });
    assert.equal(await prisma.postRead.count({ where: { postId } }), 0);
  } }
  finally { await prisma.$disconnect(); }
});

test('Public home cache reduces SQL queries and invalidates after a write', async () => {
  const start = sqlCount();
  const cold = await request('/home');
  const coldQueries = sqlCount() - start;
  const startWarm = sqlCount();
  const warm = await request('/home');
  const warmQueries = sqlCount() - startWarm;
  assert.equal(cold.status, 200);
  assert.equal(cold.cache, 'MISS');
  assert.equal(warm.cache, 'HIT');
  assert.deepEqual(cold.data, warm.data);
  assert.ok(coldQueries > 0);
  assert.equal(warmQueries, 0);
  const updated = await request('/posts/' + postId, { method: 'PATCH', token: admin, body: { title: 'CI Week 3: просмотры (обновлено)' } });
  assert.equal(updated.status, 200);
  assert.equal((await request('/home')).cache, 'MISS');
  console.log('WEEK3_CACHE ' + JSON.stringify({ coldQueries, warmQueries, invalidation: 'PASS' }));
});

test('Read events persist, retries do not duplicate, and only admins see analytics', async () => {
  const path = '/posts/' + postId + '/read';
  const eventId = randomUUID();
  const read = opts => request(path, { method: 'POST', body: { eventId: randomUUID() }, ...opts });
  assert.equal((await request('/posts/' + postId)).status, 200);
  assert.equal(await prisma.postRead.count({ where: { postId } }), 0);
  const guest = await read({ body: { eventId } });
  assert.equal(guest.status, 201);
  assert.deepEqual(guest.data.data, { recorded: true, readCount: 1 });
  const retry = await read({ body: { eventId } });
  assert.equal(retry.status, 200);
  assert.deepEqual(retry.data.data, { recorded: false, readCount: 1 });
  const signedIn = await read({ token: listener });
  assert.equal(signedIn.status, 201);
  assert.equal(signedIn.data.data.readCount, 2);
  assert.equal((await read({ body: { eventId: 'invalid' } })).status, 400);
  assert.equal((await read({ body: { eventId: randomUUID(), userId: randomUUID() } })).status, 400);
  assert.equal(await prisma.postRead.count({ where: { postId } }), 2);
  assert.equal((await request('/admin/analytics')).status, 401);
  assert.equal((await request('/admin/analytics', { token: listener })).status, 403);
  const result = await request('/admin/analytics?days=7', { token: admin });
  assert.equal(result.status, 200);
  assert.equal(result.data.data.total, result.data.data.guest + result.data.data.authenticated);
  assert.equal(result.data.data.topPosts.find(post => post.id === postId)?.count, 2);
  assert.equal((await request('/admin/analytics?days=30', { token: admin })).status, 200);
  assert.equal((await request('/admin/analytics?days=999', { token: admin })).status, 400);
  await prisma.post.update({ where: { id: postId }, data: { moderationState: 'HIDDEN' } });
  assert.equal((await read({})).status, 404);
  assert.equal(await prisma.postRead.count({ where: { postId } }), 2);
  console.log('WEEK3_READS ' + JSON.stringify({ submitted: 3, uniqueEvents: 2, guest: 1, authenticated: 1, duplicate: 1, hiddenRejected: true }));
});
