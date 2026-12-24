#!/usr/bin/env bash
# Applies every migration in order to a throwaway Postgres and then runs the
# SQL assertions in supabase/tests/. Needs the Postgres server binaries
# (initdb, pg_ctl, psql); scripts/db-check-pglite.mjs runs the same checks
# without a server.
#
#   ./scripts/db-check.sh
#   ./scripts/db-check.sh --migrations-only
set -euo pipefail

PGBIN="${PGBIN:-$(pg_config --bindir 2>/dev/null || echo /usr/lib/postgresql/16/bin)}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$(mktemp -d)"
DATA="$WORK/data"
SOCK="$WORK/sock"
PORT="${PORT:-54329}"
DB="lingovers_check"

cleanup() {
  if [ -f "$DATA/postmaster.pid" ]; then
    "$PGBIN/pg_ctl" -D "$DATA" -m immediate stop >/dev/null 2>&1 || true
  fi
  rm -rf "$WORK"
}
trap cleanup EXIT

"$PGBIN/initdb" -D "$DATA" -U postgres --auth=trust >/dev/null
mkdir -p "$SOCK"
"$PGBIN/pg_ctl" -D "$DATA" -o "-p $PORT -k $SOCK -c listen_addresses=''" -l "$WORK/pg.log" start >/dev/null
PSQL=("$PGBIN/psql" -h "$SOCK" -p "$PORT" -U postgres -v ON_ERROR_STOP=1 -q)
"${PSQL[@]}" -d postgres -c "create database $DB;"

# Supabase provides these; a bare Postgres does not. Only what the migrations
# and the tests actually use.
"${PSQL[@]}" -d "$DB" <<'SQL'
create schema if not exists auth;
create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  raw_user_meta_data jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);
create or replace function auth.uid() returns uuid
  language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
end $$;
grant usage on schema public, auth to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
SQL

echo "== migrations =="
for f in "$ROOT"/supabase/migrations/*.sql; do
  printf '   %s ... ' "$(basename "$f")"
  "${PSQL[@]}" -d "$DB" -f "$f" >/dev/null
  echo ok
  case "$(basename "$f")" in
    001_*)
      # 001 seeds ten languages; 007's seed covers twelve. The two extra rows
      # arrive with the curriculum work on feat/lingovers-final, which this
      # branch deliberately does not merge, so they are fixture data here.
      "${PSQL[@]}" -d "$DB" -c "insert into public.languages (code,name,flag) values ('pt','Portuguese','BR'),('ko','Korean','KR') on conflict (code) do nothing;" >/dev/null
      ;;
  esac
done

if [ "${1:-}" = "--migrations-only" ]; then
  echo "== migrations only: all applied =="
  exit 0
fi

echo "== sql tests =="
shopt -s nullglob
for f in "$ROOT"/supabase/tests/*.sql; do
  printf '   %s ... ' "$(basename "$f")"
  "${PSQL[@]}" -d "$DB" -f "$f" >/dev/null
  echo pass
done
echo "== done =="
