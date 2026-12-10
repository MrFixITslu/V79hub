#!/usr/bin/env bash
set -euo pipefail

# Refuse a source rollback that silently removes working Sentinel safeguards.
# This runs BEFORE the source rsync or any container restart. It never changes
# running services, data, releases, or Docker images.
incoming="${1:?Specify the extracted release directory}"
container="${2:-v79-hub}"
test -d "$incoming" || { echo "Hub release stage missing" >&2; exit 31; }
test -s "$incoming/server.ts" || { echo "Hub release server source missing" >&2; exit 32; }
if ! docker inspect "$container" >/dev/null 2>&1; then
  # An inspect failure alone is not proof of absence (daemon outage, access
  # failure, or a container that still exists but cannot be inspected).
  if ! listed="$(docker container ls --all --format '{{.Names}}')"; then
    echo "BLOCKED: existing Hub container state cannot be established" >&2
    exit 36
  fi
  if grep -Fxq -- "$container" <<< "$listed"; then
    echo "BLOCKED: existing Hub container cannot be inspected" >&2
    exit 36
  fi
  # A successful container inventory with no exact name establishes absence.
  echo "No existing Hub container; source preservation guard not applicable"
  exit 0
fi
state="$(docker inspect "$container" --format '{{.State.Status}}')"
test "$state" = "running" || {
  echo "Existing Hub is not running: refuse an unsafe blind replacement" >&2
  exit 33
}
docker exec "$container" test -d /app/server || {
  echo "Existing Hub module directory cannot be inspected: block release" >&2
  exit 35
}
for file in \
  server/sentinel-qa-routes.mjs \
  server/sentinel-qa-cleanup.mjs \
  server/sentinel-write-fence.mjs \
  server/sentinel-audit-retention.mjs
do
  if docker exec "$container" test -s "/app/$file"; then
    if [ ! -s "$incoming/$file" ]; then
      echo "BLOCKED: release would remove protected runtime module: $file" >&2
      exit 34
    fi
  fi
done
echo "Existing Hub Sentinel runtime modules preserved by incoming source"
