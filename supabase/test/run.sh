#!/usr/bin/env bash
# Spin up a throwaway Postgres, apply the shim + migrations + seeds, run RLS tests.
# Usage: bash supabase/test/run.sh   (needs Postgres 15+ binaries on PATH or in /usr/lib/postgresql/*/bin)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PGBIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1 || true)"
export PATH="${PGBIN:+$PGBIN:}$PATH"
PORT="${PGPORT_TEST:-54329}"
DIR="$(mktemp -d)"
RUN_AS=()
if [ "$(id -u)" = "0" ]; then chown postgres "$DIR"; RUN_AS=(runuser -u postgres --); fi
"${RUN_AS[@]}" initdb -D "$DIR/data" -U postgres -A trust >/dev/null
"${RUN_AS[@]}" pg_ctl -D "$DIR/data" -o "-p $PORT -k $DIR" -l "$DIR/log" start >/dev/null
trap '"${RUN_AS[@]}" pg_ctl -D "$DIR/data" stop -m immediate >/dev/null; rm -rf "$DIR"' EXIT
PSQL=(psql -h "$DIR" -p "$PORT" -U postgres -d postgres -v ON_ERROR_STOP=1 -q)
"${PSQL[@]}" -f "$ROOT/supabase/test/00_supabase_shim.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do echo "migrate $(basename "$f")"; "${PSQL[@]}" -f "$f"; done
for f in "$ROOT"/supabase/seed/*.sql; do echo "seed    $(basename "$f")"; "${PSQL[@]}" -f "$f"; done
echo "tests"
"${PSQL[@]}" -At -f "$ROOT/supabase/test/rls_test.sql" >/dev/null
echo "All database tests passed."
