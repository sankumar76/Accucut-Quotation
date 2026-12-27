#!/usr/bin/env bash
# CR-03 restore rehearsal (AQP-680): the database side. Plan: restore-rehearsal-cr03-plan.md. NOT YET RUN.
#
# It touches ONE throwaway container that it creates itself, `aqp680-db`, and refuses any container of that name
# that lacks its label. All settings are environment variables set by the person running it; it reads no settings file.
#
#   up                 start the container and create the database roles
#   backup <label>     record the read-only checks, then take a pg_dump custom-format copy
#   restore <label>    load that copy into the scratch database aqp680_<label> and compare the checks
#   compare <a> <b>    show what changed between two backups
#   estimate           print the ID and current calculation ID of each calculated estimate (read-only)
#   legacy <name>      save a checkpoint as the release before CR-03 did; only before CR-03's migration
#   check <label>      print the read-only checks of the scratch database aqp680_<label>
#   down               remove the container
#
# Needs: AQP680_DB_URL  (postgresql://postgres@127.0.0.1:5432 : the server as seen INSIDE the container, no database)
#        AQP680_OUT     (folder for the copies and check files, outside the repository)
#        PGPASSWORD     (the throwaway superuser password)
#        up also:       DB_OWNER_PASSWORD, DB_APP_PASSWORD
#        legacy also:   AQP680_ADMIN_EMAIL
# Optional: AQP680_REPO (the release candidate's folder; default: the repository that holds this script)
set -euo pipefail
export MSYS_NO_PATHCONV=1

CONTAINER=aqp680-db
LABEL_KEY=aqp680
LABEL_VALUE=rehearsal
HOST_PORT=55680
SOURCE_DB=accucut
# The digest pinned in compose.dev.yml at the time of writing; check it against the release candidate's file.
IMAGE='postgres:17@sha256:3b0cda93be7c8dba2ed484d19393d93845dc3dafb88973e248ba8e6d99d784e1'

fail() { printf 'aqp680: %s\n' "$1" >&2; exit 1; }
need() { [ -n "${!1:-}" ] || fail "$1 is not set"; }

need AQP680_DB_URL
need AQP680_OUT
need PGPASSWORD
[ "$AQP680_DB_URL" = 'postgresql://postgres@127.0.0.1:5432' ] || fail 'AQP680_DB_URL must be postgresql://postgres@127.0.0.1:5432'
REPO="${AQP680_REPO:-$(cd "$(dirname "$0")/../.." && pwd)}"
mkdir -p "$AQP680_OUT"

ours() {
  [ "$(docker inspect -f "{{index .Config.Labels \"$LABEL_KEY\"}}" "$CONTAINER" 2>/dev/null || true)" = "$LABEL_VALUE" ] ||
    fail "container $CONTAINER is missing or was not created by this script"
}

label_ok() { [[ "$1" =~ ^[a-z0-9]+$ ]] || fail 'a label is lower-case letters and digits'; }

# psql against one database of the container, SQL on standard input. $1 = database, $2 = PGOPTIONS.
sql() {
  docker exec -i -e PGPASSWORD -e PGOPTIONS="$2" "$CONTAINER" \
    psql -X -q -A -t -F '|' -v ON_ERROR_STOP=1 "$AQP680_DB_URL/$1" -f -
}

READ_ONLY='-c default_transaction_read_only=on -c timezone=UTC'

# Read-only checks S1, S3, S4 and S5 of the plan.
checks() {
  sql "$1" "$READ_ONLY" <<'SQL'
\echo '## tables: name|rows|checksum'
SELECT format(
  'SELECT %L, count(*), md5(coalesce(string_agg(md5(t::text), '''' ORDER BY md5(t::text)), '''')) FROM public.%I AS t',
  tablename, tablename)
FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename
\gexec
\echo '## checkpoints: name|kind|where|saved|copy'
SELECT c.name, c.kind, CASE WHEN c.hidden_at IS NULL THEN 'listed' ELSE 'deleted' END, c.created_at, left(s.content_hash, 12)
FROM config_checkpoints c LEFT JOIN master_snapshots s ON s.id = c.master_snapshot_id
ORDER BY c.created_at, c.name;
\echo '## stored copies: hash|content checksum'
SELECT left(content_hash, 12), md5(snapshot::text) FROM master_snapshots ORDER BY content_hash;
\echo '## stored copies no checkpoint names (expected 0)'
SELECT count(*) FROM master_snapshots s WHERE NOT EXISTS (SELECT 1 FROM config_checkpoints c WHERE c.master_snapshot_id = s.id);
\echo '## checkpoint audit entries: event|count'
SELECT event, count(*) FROM audit_log WHERE event = 'config.reverted' OR event LIKE 'config.checkpoint%' GROUP BY event ORDER BY event;
SQL
}

# Read-only check S6: one line per audit row.
audit_rows() {
  sql "$1" "$READ_ONLY" <<'SQL' | LC_ALL=C sort
SELECT id, md5(a::text) FROM audit_log AS a;
SQL
}

cmd_up() {
  need DB_OWNER_PASSWORD
  need DB_APP_PASSWORD
  [ -z "$(docker ps -aq -f "name=^${CONTAINER}$")" ] || fail "a container named $CONTAINER already exists"
  POSTGRES_PASSWORD="$PGPASSWORD" docker run -d --name "$CONTAINER" --label "$LABEL_KEY=$LABEL_VALUE" \
    -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD -e "POSTGRES_DB=$SOURCE_DB" \
    -p "127.0.0.1:$HOST_PORT:5432" "$IMAGE" >/dev/null
  # TCP on 127.0.0.1: during first-run initialisation the image's temporary server listens on its socket only.
  for _ in $(seq 1 60); do
    docker exec "$CONTAINER" pg_isready -q -h 127.0.0.1 -U postgres -d "$SOURCE_DB" && break
    sleep 2
  done
  docker exec "$CONTAINER" pg_isready -q -h 127.0.0.1 -U postgres -d "$SOURCE_DB" || fail 'the database did not start'
  docker exec -i -e PGPASSWORD -e "POSTGRES_DB=$SOURCE_DB" -e DB_OWNER_PASSWORD -e DB_APP_PASSWORD "$CONTAINER" \
    psql -X -q -v ON_ERROR_STOP=1 "$AQP680_DB_URL/$SOURCE_DB" -f - <"$REPO/deploy/db/create-roles.psql"
  echo "up: $CONTAINER on 127.0.0.1:$HOST_PORT, roles created"
}

cmd_backup() {
  label_ok "$1"
  ours
  local out="$AQP680_OUT/$1"
  [ ! -e "$out.dump" ] || fail "$out.dump exists; a backup is never overwritten"
  checks "$SOURCE_DB" >"$out.source.txt"
  audit_rows "$SOURCE_DB" >"$out.source.audit"
  docker exec -e PGPASSWORD "$CONTAINER" pg_dump -Fc "$AQP680_DB_URL/$SOURCE_DB" >"$out.dump"
  sha256sum "$out.dump" | cut -d ' ' -f 1 >"$out.sha256"
  echo "backup $1: sha256 $(cut -c 1-12 "$out.sha256")"
  cat "$out.source.txt"
}

cmd_restore() {
  label_ok "$1"
  ours
  local out="$AQP680_OUT/$1" scratch="aqp680_$1"
  [ -s "$out.dump" ] || fail "no backup named $1"
  [ "$(sha256sum "$out.dump" | cut -d ' ' -f 1)" = "$(cat "$out.sha256")" ] || fail 'the copy does not match its SHA-256'
  # The same owner and connect rights as New-AccucutRestoreDatabase (deploy/windows/AccucutOps.psm1).
  sql postgres '' <<SQL
DROP DATABASE IF EXISTS "$scratch" WITH (FORCE);
CREATE DATABASE "$scratch" TEMPLATE template0 ENCODING 'UTF8' OWNER accucut_owner;
REVOKE ALL ON DATABASE "$scratch" FROM PUBLIC;
GRANT CONNECT ON DATABASE "$scratch" TO accucut_owner, accucut_app, accucut_backup;
SQL
  docker exec -i -e PGPASSWORD "$CONTAINER" \
    pg_restore --exit-on-error --single-transaction -d "$AQP680_DB_URL/$scratch" <"$out.dump"
  checks "$scratch" >"$out.restored.txt"
  audit_rows "$scratch" >"$out.restored.audit"
  if diff "$out.source.txt" "$out.restored.txt" && diff "$out.source.audit" "$out.restored.audit"; then
    echo "restore $1: identical to the record taken with the backup"
  else
    fail "restore $1: DIFFERS from the record taken with the backup (lines above)"
  fi
}

cmd_compare() {
  label_ok "$1"
  label_ok "$2"
  local a="$AQP680_OUT/$1" b="$AQP680_OUT/$2"
  echo "== changes from $1 to $2 (< before, > after) =="
  diff "$a.source.txt" "$b.source.txt" || true
  echo "== audit rows of $1 missing or changed in $2 (expected none) =="
  LC_ALL=C comm -23 "$a.source.audit" "$b.source.audit"
  echo "== new audit rows in $2: $(LC_ALL=C comm -13 "$a.source.audit" "$b.source.audit" | wc -l) =="
}

cmd_estimate() {
  ours
  sql "$SOURCE_DB" "$READ_ONLY" <<'SQL'
SELECT e.id, e.current_calculation_id FROM estimates AS e WHERE e.current_calculation_id IS NOT NULL;
SQL
}

cmd_legacy() {
  [[ "$1" =~ ^[A-Za-z0-9\ -]+$ ]] || fail 'an older checkpoint name is letters, digits, spaces and hyphens'
  need AQP680_ADMIN_EMAIL
  [[ "$AQP680_ADMIN_EMAIL" =~ ^[a-z0-9._-]+@example\.test$ ]] || fail 'AQP680_ADMIN_EMAIL must be an invented address at example.test'
  ours
  local upgraded made
  upgraded="$(sql "$SOURCE_DB" "$READ_ONLY" <<'SQL'
SELECT count(*) FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'config_checkpoints' AND column_name = 'master_snapshot_id';
SQL
)"
  [ "$upgraded" = 0 ] || fail 'the CR-03 migration is already applied; older checkpoints are saved before it'
  # The three columns the previous release wrote, as the runtime role.
  made="$(sql "$SOURCE_DB" '-c timezone=UTC' <<SQL
SET ROLE accucut_app;
INSERT INTO config_checkpoints (name, config_version_id, created_by)
SELECT '$1', v.id, u.id
FROM users AS u, (SELECT id FROM config_versions ORDER BY number DESC LIMIT 1) AS v
WHERE u.email = '$AQP680_ADMIN_EMAIL'
RETURNING name;
SQL
)"
  [ "$made" = "$1" ] || fail 'no older checkpoint was saved: the Admin and configuration version 1 must exist'
  echo "older checkpoint saved: $1"
}

cmd_check() {
  label_ok "$1"
  ours
  checks "aqp680_$1"
}

cmd_down() {
  ours
  docker rm -f -v "$CONTAINER" >/dev/null
  echo "down: $CONTAINER removed"
}

case "${1:-}" in
  up) cmd_up ;;
  backup) cmd_backup "${2:?label}" ;;
  restore) cmd_restore "${2:?label}" ;;
  compare) cmd_compare "${2:?first label}" "${3:?second label}" ;;
  estimate) cmd_estimate ;;
  legacy) cmd_legacy "${2:?name}" ;;
  check) cmd_check "${2:?label}" ;;
  down) cmd_down ;;
  *) fail 'use: up | backup <label> | restore <label> | compare <a> <b> | estimate | legacy <name> | check <label> | down' ;;
esac
