#!/usr/bin/env bash
# Run as the dedicated deploy user on the Ubuntu server. Environment lives outside Git.
set -Eeuo pipefail
sha="${1:?release SHA required}"
[[ "$sha" =~ ^[a-f0-9]{40}$ ]] || { echo "Invalid release SHA"; exit 1; }
base=/opt/musnews
release="$base/releases/$sha"
export RELEASE_SHA="$sha"
cd "$release"
exec 9>"$base/shared/deploy.lock"
flock -w 900 9
dc=(docker compose --project-name musnews --env-file "$base/shared/.env" -f "$release/compose.prod.yml")
"${dc[@]}" config -q

build_service() {
  local service="$1"
  local attempt
  for attempt in 1 2 3; do
    if "${dc[@]}" build "$service"; then
      return 0
    fi
    if [[ "$attempt" == 3 ]]; then
      echo "Failed to build $service after $attempt attempts" >&2
      return 1
    fi
    echo "Transient build failure for $service; retrying ($attempt/3)" >&2
    sleep $((attempt * 15))
  done
}

# The local VM has a constrained NAT link. Sequential builds avoid two npm
# downloads competing for it, and bounded retries tolerate short TLS resets.
build_service backend
build_service frontend
"${dc[@]}" up -d --wait postgres
# Backup before applying migrations; only publish a complete file.
umask 077
backup="$base/shared/backups/$(date -u +%Y%m%dT%H%M%SZ)-$sha.sql.gz"
mkdir -p "$base/shared/backups"
"${dc[@]}" exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --no-acl' | gzip > "$backup.tmp"
mv "$backup.tmp" "$backup"
"${dc[@]}" run --rm backend npm run db:migrate
"${dc[@]}" up -d --wait --wait-timeout 180
curl --fail --silent --show-error --retry 5 --retry-connrefused http://127.0.0.1:8080/api/v1/ready
curl --fail --silent --show-error http://127.0.0.1:8080/ >/dev/null
# Confirm the deployed observability stack, not just the application.
curl --fail --silent --show-error --retry 5 --retry-connrefused http://127.0.0.1:3001/api/health >/dev/null
curl --fail --silent --show-error --retry 5 --retry-connrefused http://127.0.0.1:9090/-/ready >/dev/null
for _ in {1..15}; do
  if curl -fsSG http://127.0.0.1:9090/api/v1/query --data-urlencode 'query=up{job="musnews"} * on(instance) musnews_db_ready' | python3 -c 'import json,sys; items=json.load(sys.stdin)["data"]["result"]; sys.exit(0 if items and all(float(x["value"][1])==1 for x in items) else 1)'; then
    monitored=1
    break
  fi
  sleep 4
done
[[ "${monitored:-0}" == 1 ]] || { echo "Prometheus has not confirmed API+DB readiness"; exit 1; }
# Keep previous release for inspection and manual rollback. Never auto-restore a live DB.
ln -sfn "$release" "$base/current"
echo "Deployed $sha; database backup: $backup"
