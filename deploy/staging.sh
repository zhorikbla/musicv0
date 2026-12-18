#!/usr/bin/env bash
# Disposable GitHub-hosted CI runner only; never run teardown on production.
set -Eeuo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "${GITHUB_REF:-}" == refs/heads/week2-ci-cd ]] || {
  echo "This script is for the temporary week2-ci-cd GitHub Actions runner only." >&2
  exit 1
}
cd "$(dirname "$0")/.."
export RELEASE_SHA="${GITHUB_SHA:?}"
[[ "$RELEASE_SHA" =~ ^[a-f0-9]{40}$ ]]
stage_env="${RUNNER_TEMP:?}/musnews-staging.env"
evidence="$PWD/staging-evidence"
mkdir -p "$evidence"
dc=(docker compose --project-name musnews-ci --env-file "$stage_env" -f compose.prod.yml)

if [[ "${1:-}" == --cleanup ]]; then
  if [[ -f "$stage_env" ]]; then
    "${dc[@]}" ps -a > "$evidence/containers.txt" 2>&1 || true
    "${dc[@]}" logs --no-color --no-log-prefix backend > "$evidence/backend-runtime.log" 2>&1 || true
    "${dc[@]}" down -v --remove-orphans
    rm -f "$stage_env"
  fi
  exit 0
fi

umask 077
db_pass=$(openssl rand -hex 24)
jwt_secret=$(openssl rand -hex 32)
grafana_pass=$(openssl rand -hex 24)
export DEMO_SEED_PASSWORD="$(openssl rand -hex 24)"
export DEMO_ADMIN_PASSWORD="$(openssl rand -hex 24)"
for secret in "$db_pass" "$jwt_secret" "$grafana_pass" "$DEMO_SEED_PASSWORD" "$DEMO_ADMIN_PASSWORD"; do
  printf '::add-mask::%s\n' "$secret"
done
cat > "$stage_env" <<ENV
POSTGRES_DB=musnews
POSTGRES_USER=musnews
POSTGRES_PASSWORD=$db_pass
FRONTEND_ORIGIN=http://127.0.0.1:8080
JWT_SECRET=$jwt_secret
GRAFANA_ADMIN_PASSWORD=$grafana_pass
VITE_YANDEX_MAPS_API_KEY=
RSS_ALLOWED_HOSTS=
ENV
chmod 600 "$stage_env"
# Record immutable revision, not the environment contents.
printf 'SHA=%s\nEnvironment=temporary GitHub Actions runner\n' "$RELEASE_SHA" > "$evidence/revision.txt"
"${dc[@]}" config -q
"${dc[@]}" build backend frontend
"${dc[@]}" up -d --wait postgres
"${dc[@]}" run --rm backend npm run db:migrate 2>&1 | tee "$evidence/migrations.log"
# The DB is a fresh, runner-local volume; production SSH deployment never seeds.
"${dc[@]}" run --rm -e DEMO_SEED_PASSWORD -e DEMO_ADMIN_PASSWORD backend npm run db:seed 2>&1 | tee "$evidence/seed.log"
"${dc[@]}" up -d --wait --wait-timeout 180
curl -fsS --retry 5 --retry-connrefused http://127.0.0.1:8080/api/v1/ready | tee "$evidence/readiness.json"
curl -fsS http://127.0.0.1:8080/ > "$evidence/index.html"
[[ "$(curl -sS -o /dev/null -w '%{http_code}' http://127.0.0.1:8080/metrics)" == 404 ]]
for i in {1..30}; do
  curl -fsS http://127.0.0.1:8080/api/v1/home >/dev/null
  sleep 0.3
done
# Metrics use loopback only; actual Prometheus queries also test exporter data.
curl -fsS --retry 10 --retry-connrefused http://127.0.0.1:9090/-/ready >/dev/null
curl -fsS --retry 10 --retry-connrefused http://127.0.0.1:3001/api/health > "$evidence/grafana-health.json"
python3 deploy/check-monitoring.py "$evidence"
curl -fsS -u "admin:$grafana_pass" http://127.0.0.1:3001/api/dashboards/uid/musnews > "$evidence/grafana-dashboard.json"
curl -fsS -u "admin:$grafana_pass" http://127.0.0.1:3001/api/datasources/uid/musnews-prometheus/health > "$evidence/grafana-datasource.json"
python3 - "$evidence" <<'PY'
import json, sys
from pathlib import Path
p = Path(sys.argv[1])
assert json.loads((p/'grafana-health.json').read_text())['database'] == 'ok'
dashboard = json.loads((p/'grafana-dashboard.json').read_text())['dashboard']
assert dashboard['uid'] == 'musnews' and len(dashboard['panels']) >= 10
assert json.loads((p/'grafana-datasource.json').read_text())['status'].upper() == 'OK'
print('Grafana database, provisioned dashboard and Prometheus datasource: OK')
PY
docker run --rm --entrypoint promtool -v "$PWD/monitoring:/etc/prometheus:ro" -w /etc/prometheus prom/prometheus:v3.5.0 test rules alerts.test.yml 2>&1 | tee "$evidence/alert-tests.log"
container_id=$("${dc[@]}" ps -q backend)
docker inspect --format '{{.HostConfig.LogConfig.Type}}' "$container_id" | tee "$evidence/logging-driver.txt"
grep -qx journald "$evidence/logging-driver.txt"
"${dc[@]}" logs --no-color --no-log-prefix backend > "$evidence/backend-runtime.log"
grep -q '"event":"http.request"' "$evidence/backend-runtime.log"
printf '\nDeployment verified: Nginx, API, PostgreSQL, Prometheus/Node Exporter, Grafana, alert rule tests and journald.\n' | tee "$evidence/result.txt"
