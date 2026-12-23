#!/usr/bin/env node
/**
 * Turns content/library/*.json into a re-runnable SQL migration.
 * Upserts on slug, so editing an item and re-running updates it in place.
 */
import fs from 'node:fs';
import path from 'node:path';

const dir = path.join(process.cwd(), 'content', 'library');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const out = path.join(process.cwd(), 'supabase', 'migrations', '007_content_library_seed.sql');

const q = (value) => {
  if (value === null || value === undefined) return 'null';
  return `'${String(value).replace(/'/g, "''")}'`;
};
const tags = (list) => `array[${(list || []).map(q).join(', ')}]::text[]`;

function bodyText(item) {
  const body = item.body || {};
  const parts = [];
  if (body.chapters) for (const c of body.chapters) parts.push(c.content || '');
  if (body.turns) for (const t of body.turns) parts.push(t.text || '');
  if (body.prompt) parts.push(body.prompt);
  if (body.questions) parts.push(body.questions.join(' '));
  if (body.guidance) parts.push(body.guidance.join(' '));
  return parts.join(' ').trim();
}

const rows = [];
let count = 0;
for (const file of files) {
  const data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  for (const [lang, groups] of Object.entries(data)) {
    if (lang === '_meta') continue;
    for (const [category, items] of Object.entries(groups)) {
      for (const item of items) {
        count += 1;
        const text = bodyText(item);
        const words = ['zh', 'ja'].includes(lang)
          ? Math.round(text.replace(/\s+/g, '').length / 1.8)
          : text.split(/\s+/).filter(Boolean).length;
        rows.push(
          `  (${q(item.slug)}, ${q(lang)}, ${q(item.level)}, ${q(category)}, ${q(item.title)}, ${q(item.summary || null)}, ` +
            `${q(JSON.stringify(item.body))}::jsonb, ${words}, ${Math.max(1, Math.round(words / 130))}, ${tags(item.tags)}, ` +
            `${q(item.source_type)}, ${q(item.source_title)}, ${q(item.source_author || null)}, ${q(item.source_url || null)}, ` +
            `${q(item.license)}, ${q(item.license_url || null)}, ${item.is_adapted ? 'true' : 'false'}, ${q(item.adaptation_note || null)}, true)`,
        );
      }
    }
  }
}

const sql = `-- ============================================================
--  LingoVerse · 007 · Content library seed
--  GENERATED FILE - do not edit by hand.
--  Source: content/library/*.json  ·  Regenerate: node scripts/build-content-seed.mjs
--
--  ${count} items across 12 languages and 5 categories. Every row states its
--  real source and licence. Re-running updates rows in place (slug is unique).
-- ============================================================

begin;

insert into public.content_items
  (slug, language_code, cefr_level, category, title, summary, body, word_count, est_minutes, tags,
   source_type, source_title, source_author, source_url, license, license_url, is_adapted, adaptation_note, is_published)
values
${rows.join(',\n')}
on conflict (slug) do update set
  language_code = excluded.language_code,
  cefr_level = excluded.cefr_level,
  category = excluded.category,
  title = excluded.title,
  summary = excluded.summary,
  body = excluded.body,
  word_count = excluded.word_count,
  est_minutes = excluded.est_minutes,
  tags = excluded.tags,
  source_type = excluded.source_type,
  source_title = excluded.source_title,
  source_author = excluded.source_author,
  source_url = excluded.source_url,
  license = excluded.license,
  license_url = excluded.license_url,
  is_adapted = excluded.is_adapted,
  adaptation_note = excluded.adaptation_note,
  is_published = excluded.is_published,
  updated_at = now();

commit;
`;

fs.writeFileSync(out, sql);
console.log(`wrote ${out} with ${count} items`);
