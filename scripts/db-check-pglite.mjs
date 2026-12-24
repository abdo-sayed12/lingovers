#!/usr/bin/env node
/**
 * Applies every migration in order to a throwaway Postgres and then runs the
 * SQL assertions in supabase/tests/.
 *
 *   npm install --no-save @electric-sql/pglite
 *   node scripts/db-check-pglite.mjs            # migrations + tests
 *   node scripts/db-check-pglite.mjs --migrations-only
 *
 * PGlite is Postgres compiled to WebAssembly, so this needs no database
 * server. scripts/db-check.sh runs the same checks against a real Postgres
 * when one is available.
 *
 * Nothing here touches a real database: the instance lives in memory and is
 * thrown away when the process exits.
 */
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const migrationsDir = path.join(root, 'supabase', 'migrations');
const testsDir = path.join(root, 'supabase', 'tests');
const migrationsOnly = process.argv.includes('--migrations-only');

const db = await PGlite.create();

// PGlite ships without pgcrypto; gen_random_uuid() is core in Postgres 13+.
const strip = (sql) => sql.replace(/create extension if not exists pgcrypto;/gi, '');

const exec = (sql) => db.exec(sql);

async function main() {
  // Supabase provides these; a bare Postgres does not. Only what the
  // migrations and the tests actually use.
  await exec(`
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
  `);

  console.log('== migrations ==');
  const migrations = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();

  for (const file of migrations) {
    process.stdout.write(`   ${file} ... `);
    try {
      await exec(strip(fs.readFileSync(path.join(migrationsDir, file), 'utf8')));
    } catch (error) {
      console.log('FAIL');
      console.log(`     ${String(error.message).split('\n')[0]}`);
      try { await exec('rollback'); } catch { /* already out */ }
      process.exit(1);
    }

    // 001 seeds ten languages; 007's seed covers twelve. The two extra rows
    // arrive with the curriculum work on feat/lingovers-final, which this
    // branch deliberately does not merge, so they are fixture data here.
    if (file.startsWith('001')) {
      await exec(`
        insert into public.languages (code, name, flag) values
          ('pt', 'Portuguese', 'BR'), ('ko', 'Korean', 'KR')
        on conflict (code) do nothing;
      `);
    }

    console.log('ok');
  }

  if (migrationsOnly) {
    console.log('== migrations only: all applied ==');
    return;
  }

  console.log('== sql tests ==');
  const tests = fs.readdirSync(testsDir).filter((f) => f.endsWith('.sql')).sort();
  if (!tests.length) {
    console.log('   (none)');
    return;
  }

  for (const file of tests) {
    process.stdout.write(`   ${file} ... `);
    try {
      await exec(fs.readFileSync(path.join(testsDir, file), 'utf8'));
      console.log('pass');
    } catch (error) {
      console.log('FAIL');
      console.log(`     ${String(error.message).split('\n')[0]}`);
      try { await exec('rollback'); } catch { /* already out */ }
      process.exit(1);
    }
  }

  console.log('== done ==');
}

await main();
