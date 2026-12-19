import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';

if (!process.env.TEST_DATABASE_URL) throw new Error('TEST_DATABASE_URL is required');
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.JWT_SECRET = 'security-ci-only-secret-not-for-production-123';
process.env.FRONTEND_ORIGIN = 'http://127.0.0.1:4173';
delete process.env.TRUST_PROXY;
process.env.RSS_ALLOWED_HOSTS = '';
const { app } = await import('../src/app.js');
const { prisma } = await import('../src/config/prisma.js');
const { registerRssSource } = await import('../src/modules/rss/rss.service.js');
let server, base, admin, user, postId, registeredId;
const demoPassword = 'MusNewsDemo2026!';
async function req(path, { method = 'GET', token, body, raw, extra = {} } = {}) {
  const response = await fetch(base + path, { method, headers: {
    ...(token ? { Authorization: 'Bearer ' + token } : {}),
    ...(body !== undefined || raw !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...extra,
  }, body: raw ?? (body === undefined ? undefined : JSON.stringify(body)) });
  const result = await response.text();
  return { status: response.status, headers: response.headers, body: result ? JSON.parse(result) : null };
}
async function auth(email) {
  const r = await req('/auth/login', { method: 'POST', body: { email, password: demoPassword } });
  assert.equal(r.status, 200);
  assert.ok(!JSON.stringify(r.body).includes('passwordHash'));
  return r.body.data.token;
}
function status(r, n) { assert.equal(r.status, n, JSON.stringify(r.body)); }
before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening'); base = 'http://127.0.0.1:' + server.address().port + '/api/v1';
  admin = await auth('admin@musnews.local'); user = await auth('listener@musnews.local');
  const created = await req('/posts', { method: 'POST', token: admin, body: { author: { type:'ADMIN' }, title:'CI security probe', category:'NEWS', body:'Controlled fixture.', media: [] } });
  status(created, 201); postId = created.body.data.post.id;
});
after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  try {
    if (postId) await prisma.post.deleteMany({ where: { id: postId } });
    if (registeredId) await prisma.user.deleteMany({ where: { id: registeredId } });
  } finally { await prisma.$disconnect(); }
});

test('SQL injection probes are data, not commands; no login bypass and no SQL error disclosure', async () => {
  const probe = "' OR '1'='1";
  const before = await prisma.user.count();
  const search = await req('/search?q=' + encodeURIComponent(probe));
  status(search, 200); assert.deepEqual(search.body.data, []);
  const login = await req('/auth/login', { method:'POST', body:{ email:'admin@musnews.local', password:probe } });
  status(login, 401); assert.equal(login.body.error.code, 'INVALID_CREDENTIALS');
  const bad = await req('/posts/' + encodeURIComponent(probe));
  status(bad, 400);
  const post = await req('/posts?category=' + encodeURIComponent(probe));
  status(post, 400);
  const after = await prisma.user.count(); assert.equal(after, before);
  for (const r of [login,bad,post]) assert.ok(!/PrismaClient|SELECT\s|SQLSTATE|postgresql:\/\//i.test(JSON.stringify(r.body)));
  console.log('WEEK4_SQLI PASS search, login, UUID, category; users unchanged');
});

test('Every documented protected operation rejects guest; admin routes reject a listener', async () => {
  const spec = (await req('/openapi.json')).body;
  let protectedCount = 0, adminCount = 0;
  for (const [path, methods] of Object.entries(spec.paths)) {
    for (const [method, operation] of Object.entries(methods)) {
      if (!operation.security?.length) continue;
      const actual = path.replace(/\{[^}]+\}/g, postId);
      const opts = { method: method.toUpperCase() };
      status(await req(actual, opts), 401); protectedCount++;
      if (path.startsWith('/admin/')) { status(await req(actual, { ...opts, token: user }), 403); adminCount++; }
    }
  }
  assert.ok(protectedCount > 40); assert.ok(adminCount > 15);
  console.log('WEEK4_RBAC ' + JSON.stringify({ protectedOperations: protectedCount, adminOperations: adminCount }));
});

test('JWT signature, role escalation, ownership and password hashing', async () => {
  const parts = user.split('.');
  const payload = JSON.parse(Buffer.from(parts[1], 'base64url'));
  const forged = [parts[0], Buffer.from(JSON.stringify({ ...payload, role:'ADMIN' })).toString('base64url'), parts[2]].join('.');
  status(await req('/auth/me', { token: forged }), 401);
  status(await req('/admin/overview', { token: user }), 403);
  status(await req('/posts/' + postId, { method:'PATCH', token:user, body:{title:'Forbidden edit'} }), 403);
  status(await req('/posts/' + postId, { method:'DELETE', token:user }), 403);
  assert.equal((await req('/posts/' + postId)).body.data.post.title, 'CI security probe');
  const suffix = randomUUID().replaceAll('-', '').slice(0, 12);
  const password = 'Test-only-security-password!';
  const r = await req('/auth/register', { method:'POST', body:{username:'security_' + suffix, email:suffix + '@example.invalid', password, role:'ADMIN'} });
  status(r, 201); registeredId = r.body.data.user.id;
  assert.equal(r.body.data.user.role,'USER');
  assert.ok(!JSON.stringify(r.body).includes('passwordHash'));
  const row = await prisma.user.findUniqueOrThrow({ where:{id:registeredId} });
  assert.notEqual(row.passwordHash, password); assert.match(row.passwordHash, /^\$2[aby]\$/);
  status(await req('/admin/analytics',{token:r.body.data.token}),403);
  status(await req('/posts/'+postId+'/bookmark',{method:'POST',token:user}),201);
  const own = await req('/bookmarks',{token:r.body.data.token});
  status(own,200); assert.equal(own.body.data.length,0);
  status(await req('/posts/'+postId+'/bookmark',{method:'DELETE',token:user}),204);
  console.log('WEEK4_AUTH PASS forged JWT, owner-only mutations, registration role, bcrypt, private bookmarks');
});

test('Invalid media and URL schemes, malformed JSON and private origins', async () => {
  const basePost = { author: { type:'ADMIN' }, title:'Invalid controlled fixture', category:'NEWS', body:'Validation.', media:[] };
  for (const path of ['../secret','/media/%2e%2e/private','/media/../private','https://example.invalid/a']) {
    status(await req('/posts',{method:'POST',token:admin,body:{...basePost,media:[{type:'IMAGE',path}]}}),400);
  }
  for (const sourceUrl of ['javascript:alert(1)','file:///tmp/test','data:text/plain,test']) {
    status(await req('/posts',{method:'POST',token:admin,body:{...basePost,sourceUrl}}),400);
  }
  status(await req('/posts',{method:'POST',token:admin,body:{...basePost,eventUrl:'//example.invalid'}}),400);
  status(await req('/auth/login',{method:'POST',raw:'{'}),400);
  status(await req('/charts/invalid-type'),400);
  const foreign = await req('/health',{extra:{Origin:'https://example.invalid'}});
  status(foreign,200); assert.equal(foreign.headers.get('access-control-allow-origin'),null);
  const allowed = await req('/health',{extra:{Origin:'http://127.0.0.1:4173'}});
  assert.equal(allowed.headers.get('access-control-allow-origin'),'http://127.0.0.1:4173');
  assert.equal(allowed.headers.get('x-content-type-options'),'nosniff');
  assert.equal(allowed.headers.get('x-frame-options'),'DENY');
  assert.equal(allowed.headers.get('cache-control'),'no-store');
  for (const url of ['http://192.0.2.1/rss','file:///tmp/rss','https://example.invalid/rss']) {
    await assert.rejects(registerRssSource({name:'invalid',url}), error => error.status === 400);
  }
  console.log('WEEK4_INPUT PASS media, URL, JSON, chart enum, CORS, headers, RSS allowlist');
});

test('Rate limit rejects excess login attempts even with untrusted forwarded headers', async () => {
  let rejected = false;
  for (let i=0;i<32;i++) {
    const r = await req('/auth/login', { method:'POST', body:{}, extra:{'X-Forwarded-For':'192.0.2.'+(i+1)} });
    if (r.status === 429) { rejected=true; break; }
    status(r,400);
  }
  assert.ok(rejected); console.log('WEEK4_RATE_LIMIT PASS status 429');
});
