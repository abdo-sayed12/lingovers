# -*- coding: utf-8 -*-
import json, os
OUT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'))
items=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'.cache','items.json'),encoding='utf-8'))
LANGS=['en','es','fr','de','it','pt','ru','ar','tr','ja','ko','zh']
meta={"_note":"Open-licensed material merged into the LingoVerse library. Every item names its real source and licence; nothing is machine translated or invented. Regenerate with pipeline/open/build_items.py and emit.py.",
      "sources_register":"content/OPEN_SOURCES.json","licence_register":"content/OPEN_LICENCES.md"}
lib={"_meta":meta}
for l in LANGS: lib[l]={}
for it in items:
    lib[it['lang']].setdefault(it['cat'],[]).append({
        'slug':it['slug'],'title':it['title'],'level':it['level'],'summary':it.get('summary'),
        'body':it['body'],'tags':it['tags'],'source_type':it['source_type'],
        'source_title':it['source_title'],'source_author':it.get('source_author'),
        'source_url':it.get('source_url'),'license':it['license'],'license_url':it.get('license_url'),
        'is_adapted':it['is_adapted'],'adaptation_note':it.get('adaptation_note')})
os.makedirs(os.path.join(OUT,'content','library'),exist_ok=True)
p=os.path.join(OUT,'content','library','10-open-licensed.json')
json.dump(lib,open(p,'w',encoding='utf-8'),ensure_ascii=False,indent=1)
print('wrote',p,'items',len(items))

def q(v):
    if v is None: return 'null'
    return "'"+str(v).replace("'","''")+"'"
def tags(lst): return 'array['+', '.join(q(x) for x in (lst or []))+']::text[]'
rows=[]
for it in items:
    rows.append('  ('+', '.join([
        q(it['slug']),q(it['lang']),q(it['level']),q(it['cat']),q(it['title']),q(it.get('summary')),
        q(json.dumps(it['body'],ensure_ascii=False))+'::jsonb',str(it['word_count']),str(it['est_minutes']),
        tags(it['tags']),q(it['source_type']),q(it['source_title']),q(it.get('source_author')),
        q(it.get('source_url')),q(it['license']),q(it.get('license_url')),
        'true' if it['is_adapted'] else 'false',q(it.get('adaptation_note')),'true'])+')')

sql=f"""-- ============================================================
--  LingoVerse . 028 . Open-licensed library (first real-curriculum batch)
--  GENERATED FILE - do not edit by hand.
--  Source: content/library/10-open-licensed.json  ({len(items)} items, 12 languages)
--
--  Where the material comes from
--    Project Gutenberg (public domain) ................. readings, en/es/fr/de/pt
--    LibriVox (public-domain recordings) ............... listening with real audio
--    Wikisource (CC BY-SA 4.0 transcriptions) .......... ar/ko/zh/tr/ja/ru/it readings
--    U.S. Department of State, "Everyday Conversations"  English dialogues (public domain)
--    COERLL "Deutsch im Blick" (CC BY 4.0) ............. German speaking/writing tasks
--
--  Licence audit and share-alike obligations: content/OPEN_LICENCES.md
--  Mapping and coverage:                     docs/OPEN_CONTENT_PLAN.md
--
--  This migration inserts the {len(items)} items into content_items, then copies
--  reading and dialogue items into stories and listening items into podcasts,
--  including audio_url, which 014 left null because no audio file existed then.
--  It does not touch curriculum_units, curriculum_vocab or curriculum_exercises,
--  so no learner's progress denominator moves.
-- ============================================================

begin;

insert into public.content_items
  (slug, language_code, cefr_level, category, title, summary, body, word_count, est_minutes, tags,
   source_type, source_title, source_author, source_url, license, license_url, is_adapted, adaptation_note, is_published)
values
{','.join(chr(10)+r for r in rows)}
on conflict (slug) do update set
  language_code = excluded.language_code, cefr_level = excluded.cefr_level, category = excluded.category,
  title = excluded.title, summary = excluded.summary, body = excluded.body,
  word_count = excluded.word_count, est_minutes = excluded.est_minutes, tags = excluded.tags,
  source_type = excluded.source_type, source_title = excluded.source_title, source_author = excluded.source_author,
  source_url = excluded.source_url, license = excluded.license, license_url = excluded.license_url,
  is_adapted = excluded.is_adapted, adaptation_note = excluded.adaptation_note,
  is_published = excluded.is_published, updated_at = now();

-- ---------- readings and dialogues become stories ----------
insert into public.stories
  (slug, title, author, language_code, level, genre, cover, audio_minutes, word_count,
   chapters_count, chapters, vocab_words, is_published, source_type, source_title, source_author,
   source_url, license, license_url, is_adapted, adaptation_note)
select c.slug, c.title, coalesce(c.source_author, 'Unknown'),
       c.language_code, c.cefr_level,
       case when c.category = 'dialogue' then 'dialogue' else coalesce(c.tags[1], 'reading') end,
       case when c.category = 'dialogue' then '💬' else '📖' end,
       greatest(1, round(coalesce(c.word_count, 0) / 150.0))::integer,
       coalesce(c.word_count, 0), 1,
       case when c.category = 'dialogue'
            then jsonb_build_array(jsonb_build_object('number', 1, 'title', c.title,
                     'content', (select string_agg(t.value ->> 'speaker' || ': ' || (t.value ->> 'text'), E'\\n')
                                   from jsonb_array_elements(coalesce(c.body -> 'turns', '[]'::jsonb)) t)))
            else coalesce(c.body -> 'chapters', '[]'::jsonb) end,
       coalesce(c.body -> 'words', '{{}}'::jsonb), c.is_published,
       c.source_type, c.source_title, c.source_author, c.source_url, c.license, c.license_url,
       coalesce(c.is_adapted, false), c.adaptation_note
  from public.content_items c
 where c.slug like 'op-%'
   and c.category in ('reading', 'dialogue')
on conflict (slug) do update set
  title = excluded.title, author = excluded.author, language_code = excluded.language_code,
  level = excluded.level, genre = excluded.genre, cover = excluded.cover,
  audio_minutes = excluded.audio_minutes, word_count = excluded.word_count,
  chapters_count = excluded.chapters_count, chapters = excluded.chapters,
  is_published = excluded.is_published, source_type = excluded.source_type,
  source_title = excluded.source_title, source_author = excluded.source_author,
  source_url = excluded.source_url, license = excluded.license, license_url = excluded.license_url,
  is_adapted = excluded.is_adapted, adaptation_note = excluded.adaptation_note;

-- ---------- listening becomes podcasts, with the real audio file ----------
insert into public.podcasts
  (slug, title, hosts, language_code, level, episode_number, duration_seconds, audio_url, cover,
   transcript, words, quiz, is_published, source_type, source_title, source_author, source_url,
   license, license_url, is_adapted, adaptation_note)
select c.slug, c.title,
       coalesce(c.body ->> 'narrator', c.source_author, 'LingoVerse'),
       c.language_code, c.cefr_level,
       row_number() over (partition by c.language_code order by c.slug),
       coalesce((c.body ->> 'duration_seconds')::integer,
                greatest(30, round(coalesce(c.word_count, 0) * 60.0 / 150.0)::integer)),
       c.body ->> 'audio_url',
       '🎙',
       coalesce(c.body -> 'turns', '[]'::jsonb),
       coalesce(c.body -> 'words', '{{}}'::jsonb),
       case when jsonb_typeof(c.body -> 'quiz') = 'object' then c.body -> 'quiz' else '{{}}'::jsonb end,
       c.is_published, c.source_type, c.source_title, c.source_author, c.source_url,
       c.license, c.license_url, coalesce(c.is_adapted, false), c.adaptation_note
  from public.content_items c
 where c.slug like 'op-%'
   and c.category = 'listening'
on conflict (slug) do update set
  title = excluded.title, hosts = excluded.hosts, language_code = excluded.language_code,
  level = excluded.level, episode_number = excluded.episode_number,
  duration_seconds = excluded.duration_seconds, audio_url = excluded.audio_url, cover = excluded.cover,
  transcript = excluded.transcript, quiz = excluded.quiz, is_published = excluded.is_published,
  source_type = excluded.source_type, source_title = excluded.source_title, source_author = excluded.source_author,
  source_url = excluded.source_url, license = excluded.license, license_url = excluded.license_url,
  is_adapted = excluded.is_adapted, adaptation_note = excluded.adaptation_note;

commit;

-- ============================================================
--  Rollback (run by hand):
--    delete from public.stories       where slug like 'op-%';
--    delete from public.podcasts      where slug like 'op-%';
--    delete from public.content_items where slug like 'op-%';
-- ============================================================
"""
mp=os.path.join(OUT,'supabase','migrations','028_open_licensed_library.sql')
open(mp,'w',encoding='utf-8').write(sql)
print('wrote',mp,len(sql),'bytes')
