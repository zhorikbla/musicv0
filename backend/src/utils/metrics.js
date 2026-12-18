const bounds = [0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10];
const http = new Map();
const duration = { count: 0, sum: 0, buckets: bounds.map(() => 0) };
const db = { count: 0, sum: 0 };
const observe = (seconds) => {
  duration.count += 1; duration.sum += seconds;
  bounds.forEach((bound, i) => { if (seconds <= bound) duration.buckets[i] += 1; });
};
export function observeHttp(status, seconds) {
  const family = Math.floor(status / 100) + 'xx';
  http.set(family, (http.get(family) || 0) + 1);
  observe(seconds);
}
export function observeDb(seconds) { db.count += 1; db.sum += seconds; }
export function metricsText() {
  const cpu = process.cpuUsage();
  const lines = [
    '# TYPE musnews_http_requests_total counter',
    ...['2xx','3xx','4xx','5xx'].map((status) => `musnews_http_requests_total{status="${status}"} ${http.get(status) || 0}`),
    '# TYPE musnews_http_duration_seconds histogram',
    ...bounds.map((bound,i) => `musnews_http_duration_seconds_bucket{le="${bound}"} ${duration.buckets[i]}`),
    `musnews_http_duration_seconds_bucket{le="+Inf"} ${duration.count}`,
    `musnews_http_duration_seconds_count ${duration.count}`,
    `musnews_http_duration_seconds_sum ${duration.sum}`,
    '# TYPE musnews_db_queries_total counter',
    `musnews_db_queries_total ${db.count}`,
    '# TYPE musnews_db_query_duration_seconds_total counter',
    `musnews_db_query_duration_seconds_total ${db.sum}`,
    '# TYPE musnews_process_cpu_seconds_total counter',
    `musnews_process_cpu_seconds_total ${(cpu.user + cpu.system) / 1e6}`,
    '# TYPE musnews_process_resident_memory_bytes gauge',
    `musnews_process_resident_memory_bytes ${process.memoryUsage().rss}`,
    '# TYPE musnews_process_uptime_seconds gauge',
    `musnews_process_uptime_seconds ${process.uptime()}`,
  ];
  return lines.join('\n') + '\n';
}
