import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observeHttp, observeDb, metricsText } from '../src/utils/metrics.js';

test('HTTP and SQL measurements use Prometheus text format and cumulative buckets', () => {
  observeHttp(200, 0.02);
  observeHttp(503, 0.6);
  observeDb(0.25);
  const text = metricsText();
  assert.match(text, /musnews_http_requests_total\{status="2xx"\} 1/);
  assert.match(text, /musnews_http_requests_total\{status="5xx"\} 1/);
  assert.match(text, /musnews_http_duration_seconds_bucket\{le="0.05"\} 1/);
  assert.match(text, /musnews_http_duration_seconds_bucket\{le="\+Inf"\} 2/);
  assert.match(text, /musnews_db_queries_total 1/);
  assert.match(text, /musnews_db_query_duration_seconds_total 0.25/);
});
