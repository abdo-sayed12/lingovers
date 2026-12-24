#!/usr/bin/env node
/**
 * Validates the content library before it is turned into a migration.
 * Fails loudly on anything the content rules forbid.
 */
import fs from 'node:fs';
import path from 'node:path';

const LANGUAGES = ['en', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'ar', 'tr', 'zh', 'ja', 'ko'];
const LEVELS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1'];
const CATEGORIES = ['reading', 'dialogue', 'listening', 'writing_topic', 'conversation_topic'];
const FORBIDDEN = [/spotify/i, /youtube\.com/i, /music/i, /\bsong\b/i, /lyrics/i, /\bmp3\b/i, /soundcloud/i, /apple\.com\/music/i];

const dir = path.join(process.cwd(), 'content', 'library');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const errors = [];
const slugs = new Set();
const counts = {};
let total = 0;

function textOf(item) {
  const body = item.body || {};
  const parts = [];
  if (body.chapters) for (const c of body.chapters) parts.push(c.content || '');
  if (body.turns) for (const t of body.turns) parts.push(t.text || '');
  if (body.prompt) parts.push(body.prompt);
  if (body.questions) parts.push(body.questions.join(' '));
  if (body.guidance) parts.push(body.guidance.join(' '));
  if (body.quiz) parts.push(body.quiz.question || '', ...(body.quiz.options || []));
  return parts.join(' ');
}

for (const file of files) {
  const data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  for (const [lang, groups] of Object.entries(data)) {
    if (lang === '_meta') continue;
    if (!LANGUAGES.includes(lang)) errors.push(`${file}: unknown language "${lang}"`);
    for (const [category, items] of Object.entries(groups)) {
      if (!CATEGORIES.includes(category)) errors.push(`${file}: unknown category "${category}" for ${lang}`);
      if (!Array.isArray(items) || items.length === 0) errors.push(`${file}: ${lang}/${category} is empty`);
      for (const item of items) {
        total += 1;
        const where = `${lang}/${category}/${item.slug}`;
        if (!item.slug) errors.push(`${where}: missing slug`);
        if (slugs.has(item.slug)) errors.push(`${where}: duplicate slug`);
        slugs.add(item.slug);
        if (!item.title) errors.push(`${where}: missing title`);
        if (!LEVELS.includes(item.level)) errors.push(`${where}: bad level "${item.level}"`);
        if (!item.source_type) errors.push(`${where}: missing source_type`);
        if (!item.source_title) errors.push(`${where}: missing source_title`);
        if (!item.license) errors.push(`${where}: missing license`);
        if (item.is_adapted && !item.adaptation_note) errors.push(`${where}: adapted without a note`);
        if (item.source_type !== 'original' && !item.source_url) errors.push(`${where}: non-original item needs a source_url`);
        const text = textOf(item);
        if (text.trim().length < 40) errors.push(`${where}: body is too short to be usable`);
        if (text.length > 4000) errors.push(`${where}: body is too long for one item`);
        for (const pattern of FORBIDDEN) {
          if (pattern.test(JSON.stringify(item))) errors.push(`${where}: contains forbidden pattern ${pattern}`);
        }
        // A word count the reader can trust. Chinese and Japanese are not
        // whitespace-delimited, so their length is measured in characters.
        const cjk = lang === 'zh' || lang === 'ja';
        const words = cjk
          ? Math.round(text.replace(/\s+/g, '').length / 1.8)
          : text.trim().split(/\s+/).filter(Boolean).length;
        if (category === 'reading' && words < 60) errors.push(`${where}: reading text has only ${words} words`);
        counts[`${lang}/${category}`] = (counts[`${lang}/${category}`] || 0) + 1;
      }
    }
  }
}

const perLanguage = {};
for (const key of Object.keys(counts)) {
  const [lang] = key.split('/');
  perLanguage[lang] = (perLanguage[lang] || 0) + counts[key];
}

console.log(`files: ${files.length}`);
console.log(`items: ${total}`);
for (const lang of LANGUAGES) {
  const row = CATEGORIES.map((c) => `${c}=${counts[`${lang}/${c}`] || 0}`).join(' ');
  console.log(`  ${lang}: total=${perLanguage[lang] || 0}  ${row}`);
}

if (errors.length) {
  console.error(`\n${errors.length} problem(s):`);
  for (const error of errors) console.error('  - ' + error);
  process.exit(1);
}
console.log('\nOK: every language has content, every item carries a source and a licence.');
