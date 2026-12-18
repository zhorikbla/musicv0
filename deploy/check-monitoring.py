"""Verify live Prometheus samples on the disposable CI runner."""
import json
import math
import sys
import time
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

out = Path(sys.argv[1])
root = 'http://127.0.0.1:9090'


def read(path, query=None):
    if query is not None:
        path += '?' + urlencode({'query': query})
    with urlopen(root + path, timeout=5) as response:
        payload = json.load(response)
    if payload.get('status') != 'success':
        raise RuntimeError(f'Prometheus API unsuccessful: {path}')
    return payload


queries = {
    'api_up': ('up{job="musnews"}', lambda v: v == 1),
    'db_up': ('musnews_db_ready', lambda v: v == 1),
    'node_exporter_up': ('up{job="vm"}', lambda v: v == 1),
    'http_requests': ('musnews_http_requests_total{status="2xx"}', lambda v: v > 0),
    'http_latency_count': ('musnews_http_duration_seconds_count', lambda v: v > 0),
    'sql_queries': ('musnews_db_queries_total', lambda v: v > 0),
    'sql_time': ('musnews_db_query_duration_seconds_total', lambda v: v >= 0),
    'node_js_cpu': ('musnews_process_cpu_seconds_total', lambda v: v >= 0),
    'node_js_memory': ('musnews_process_resident_memory_bytes', lambda v: v > 0),
    'host_memory': ('node_memory_MemTotal_bytes', lambda v: v > 0),
    'host_cpu': ('sum(node_cpu_seconds_total)', lambda v: v > 0),
}
for attempt in range(24):
    results = {}
    failed = []
    for name, (query, check) in queries.items():
        try:
            payload = read('/api/v1/query', query)
            data = payload['data']['result']
            values = [float(item['value'][1]) for item in data]
            if not values or not all(math.isfinite(v) and check(v) for v in values):
                failed.append(name)
            results[name] = payload
        except (OSError, ValueError, RuntimeError, KeyError) as error:
            failed.append(name)
            results[name] = {'error': str(error)}
    (out/'prometheus-queries.json').write_text(json.dumps(results, ensure_ascii=False, indent=2))
    if not failed:
        break
    print('Waiting for live samples:', ', '.join(failed), flush=True)
    time.sleep(5)
else:
    raise SystemExit('Prometheus live sample check failed: ' + ', '.join(failed))

targets = read('/api/v1/targets')
rules = read('/api/v1/rules')
(out/'prometheus-targets.json').write_text(json.dumps(targets, ensure_ascii=False, indent=2))
(out/'prometheus-rules.json').write_text(json.dumps(rules, ensure_ascii=False, indent=2))
names = {r['name'] for g in rules['data']['groups'] for r in g['rules']}
assert {'ApiDown', 'DatabaseDown', 'HighErrorRate', 'HighLatency', 'HighHostMemory'} <= names
print('Prometheus live samples and five loaded alert rules: OK')
