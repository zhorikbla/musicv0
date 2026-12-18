import { performance } from 'node:perf_hooks';
import { strict as assert } from 'node:assert';

// An intentionally small, bounded load test against an owned local/CI instance.
const base = new URL(process.env.LOAD_BASE_URL || 'http://127.0.0.1:3000');
assert.equal(base.protocol, 'http:', 'Use a local HTTP test instance');
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname), 'Use loopback only');
assert.ok(!base.username && !base.password && base.pathname === '/' && !base.search && !base.hash);
const endpoint = new URL('/api/v1/home', base).href;
const required = ['artists', 'communities', 'events', 'posts', 'searchItems', 'weeklyCharts', 'featured90'];
const rounds = 3;
const total = 120;
const concurrency = 6;

async function getHome() {
  const started = performance.now();
  let status = null;
  try {
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(10000) });
    status = response.status;
    assert.equal(status, 200);
    const { data } = await response.json();
    assert.ok(data && required.every(key => Array.isArray(data[key])), 'Unexpected home JSON structure');
    return { ms: performance.now() - started, status, ok: true };
  } catch (error) {
    return { ms: performance.now() - started, status, ok: false, error: String(error.message).slice(0, 180) };
  }
}

function percentile(sorted, fraction) {
  return Math.round(sorted[Math.max(0, Math.ceil(sorted.length * fraction) - 1)] * 100) / 100;
}

let failed = false;
for (let round = 1; round <= rounds; round++) {
  const warmup = await Promise.all(Array.from({ length: concurrency }, getHome));
  if (warmup.some(r => !r.ok)) {
    console.error(JSON.stringify({ round, phase: 'warmup', errors: warmup.filter(r => !r.ok) }));
    process.exitCode = 1;
    break;
  }
  const results = [];
  let next = 0;
  const started = performance.now();
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (next < total) {
      next++;
      results.push(await getHome());
    }
  }));
  const elapsed = performance.now() - started;
  const latencies = results.map(r => r.ms).sort((a, b) => a - b);
  const errors = results.filter(r => !r.ok);
  console.log(JSON.stringify({
    round, utc: new Date().toISOString(), node: process.version, endpoint,
    warmup: concurrency, requests: total, concurrency, successful: total - errors.length,
    failed: errors.length, p50_ms: percentile(latencies, .5), p95_ms: percentile(latencies, .95),
    max_ms: percentile(latencies, 1), duration_ms: Math.round(elapsed * 100) / 100,
    requests_per_second: Math.round(total / (elapsed / 1000) * 100) / 100,
    statuses: Object.fromEntries([...new Set(results.map(r => String(r.status)))].map(s => [s, results.filter(r => String(r.status) === s).length])),
    error_examples: errors.slice(0, 5),
  }));
  if (errors.length) failed = true;
}
if (failed) process.exitCode = 1;
