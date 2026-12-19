import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAsyncCache } from '../src/utils/async-cache.js';

test('Public cache reuses a value, expires, and invalidates after a mutation', async () => {
  let now = 0, calls = 0;
  const cache = createAsyncCache(async () => ++calls, { ttlMs: 10000, now: () => now });
  assert.deepEqual(await cache.get(), { data: 1, cache: 'MISS' });
  assert.deepEqual(await cache.get(), { data: 1, cache: 'HIT' });
  now = 10000;
  assert.deepEqual(await cache.get(), { data: 2, cache: 'MISS' });
  cache.invalidate();
  assert.deepEqual(await cache.get(), { data: 3, cache: 'MISS' });
  assert.equal(calls, 3);
});

test('Concurrent reads share a query; old in-flight responses cannot resurrect invalidated data', async () => {
  const loaders = [];
  const cache = createAsyncCache(() => new Promise(resolve => loaders.push(resolve)), { ttlMs: 10000 });
  const a = cache.get();
  const b = cache.get();
  await Promise.resolve();
  assert.equal(loaders.length, 1);
  cache.invalidate();
  const c = cache.get();
  await Promise.resolve();
  assert.equal(loaders.length, 2);
  loaders[1]('new');
  assert.deepEqual(await c, { data: 'new', cache: 'MISS' });
  loaders[0]('old');
  assert.deepEqual(await a, { data: 'old', cache: 'MISS' });
  assert.deepEqual(await b, { data: 'old', cache: 'COALESCED' });
  assert.deepEqual(await cache.get(), { data: 'new', cache: 'HIT' });
});

test('A failed load is not cached', async () => {
  let calls = 0;
  const cache = createAsyncCache(async () => {
    if (++calls === 1) throw Error('test failure');
    return 'recovered';
  }, { ttlMs: 10000 });
  await assert.rejects(cache.get(), /test failure/);
  assert.deepEqual(await cache.get(), { data: 'recovered', cache: 'MISS' });
});
