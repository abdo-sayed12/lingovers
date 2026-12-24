"""Step 4 - emit the SQL seed, the coverage manifest and the attribution file.

The seed is a normal Supabase migration: re-runnable (upsert on slug), scoped
deletes only for the rows it owns (slugs starting with cv1-), and every row
carries its source and licence.
"""

import json
from collections import Counter, defaultdict

import config as C

BATCH = 400
SEED_HEADER = """-- ============================================================
--  LingoVerse · 012 · Curriculum seed (v1)
--  GENERATED FILE - do not edit by hand.
--  Regenerate: python3 pipeline/run.py emit
--
--  Source data: Tatoeba sentences (CC BY 2.0 FR) and Wiktionary
--  entries via Kaikki (CC BY-SA 3.0).  Every row states its own
--  source and licence; the per-item provenance is in the row, not
--  only in this header.  See content/curriculum/ATTRIBUTION.md.
-- ============================================================

begin;

-- Rows owned by this seed are replaced wholesale so the migration can be
-- re-run after the pipeline changes.
delete from public.curriculum_exercises where unit_id in
  (select id from public.curriculum_units where slug like 'cv1-%');
delete from public.curriculum_vocab where unit_id in
  (select id from public.curriculum_units where slug like 'cv1-%');
delete from public.curriculum_units where slug like 'cv1-%';
delete from public.content_items where slug like 'cv1-%';

"""

SEED_FOOTER = """
commit;
"""


def q(value):
    if value is None:
        return "null"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)):
        return str(value)
    return "'" + str(value).replace("'", "''") + "'"


def _audio(rec, key):
    """The recording attached to a sentence, if it has an acceptable one."""
    if not rec:
        return None
    audio = rec.get("audio") or {}
    return audio.get(key)


def qjson(value):
    return "'" + json.dumps(value, ensure_ascii=False).replace("'", "''") + "'::jsonb"


def qarr(values):
    if not values:
        return "'{}'::text[]"
    return "array[" + ", ".join(q(v) for v in values) + "]::text[]"


def emit(seed_path):
    units = []
    vocab = []
    exercises = []
    content_items = []
    per = defaultdict(Counter)

    for code in C.LANGUAGE_ORDER:
        upath = C.BUILD / code / "units.jsonl"
        if not upath.exists():
            continue
        with open(upath, encoding="utf-8") as fh:
            for line in fh:
                unit = json.loads(line)
                slug = f"cv1-{code}-{unit['level'].lower()}-u{unit['unit_number']:02d}"
                unit["slug"] = slug
                units.append(unit)
                per[code][unit["level"]] += 1
                for w in unit["words"]:
                    vocab.append((slug, w))
                epath = C.BUILD / code / "exercises.jsonl"
                # exercises are read once per language below, not per unit
        epath = C.BUILD / code / "exercises.jsonl"
        if epath.exists():
            with open(epath, encoding="utf-8") as fh:
                for line in fh:
                    exercises.append(json.loads(line))
        for unit in [u for u in units if u["language"] == code]:
            reading = unit.get("reading") or []
            dialogue = unit.get("dialogue") or []
            if reading:
                text = " ".join(r["text"] for r in reading)
                content_items.append(dict(
                    slug=unit["slug"] + "-reading",
                    language_code=code, level=unit["level"], category="reading",
                    title=unit["title"], summary=unit["can_do"],
                    body={"chapters": [{"number": 1, "title": unit["title"], "content": text}],
                          "sentence_ids": [r["sentence_id"] for r in reading],
                          "audio": [dict(sentence_id=r["sentence_id"], url=r["audio"]["url"],
                                         license=r["audio"]["license"],
                                         attribution=r["audio"]["attribution"])
                                    for r in reading if r.get("audio")],
                          "unit_slug": unit["slug"]},
                    tags=["curriculum", "unit-text"], word_count=len(text.split()),
                ))
            if dialogue:
                text = " ".join(t["text"] for t in dialogue)
                content_items.append(dict(
                    slug=unit["slug"] + "-dialogue",
                    language_code=code, level=unit["level"], category="dialogue",
                    title=unit["title"], summary=unit["can_do"],
                    body={"setting": unit["can_do"],
                          "turns": [{"speaker": t["speaker"], "gender": t.get("gender"),
                                     "time": t.get("time"), "text": t["text"]}
                                    for t in dialogue],
                          "sentence_ids": [t["sentence_id"] for t in dialogue],
                          "audio": [dict(sentence_id=t["sentence_id"], url=t["audio"]["url"],
                                         license=t["audio"]["license"],
                                         attribution=t["audio"]["attribution"])
                                    for t in dialogue if t.get("audio")],
                          "unit_slug": unit["slug"]},
                    tags=["curriculum", "unit-dialogue"], word_count=len(text.split()),
                ))

    out = [SEED_HEADER]
    out.append("insert into public.languages (code, name, flag) values\n"
               "  ('pt', 'Portuguese', 'PT'), ('ko', 'Korean', 'KR')\n"
               "on conflict (code) do nothing;\n\n")

    # ---- units
    out.append("-- Units: one row per language, level and unit number.\n")
    for i in range(0, len(units), BATCH):
        chunk = units[i:i + BATCH]
        rows = []
        for u in chunk:
            rows.append(
                "(" + ", ".join([
                    q(u["slug"]), q(u["language"]), q(u["level"]), str(u["unit_number"]),
                    q(u["title"]), q(u["can_do"]), str(len(u["words"])),
                    q("open_license"), q("Tatoeba sentences + Wiktionary (via Kaikki)"),
                    q("https://tatoeba.org"), q(C.TATOEBA_LICENSE), q(C.TATOEBA_LICENSE_URL),
                ]) + ")")
        out.append(
            "insert into public.curriculum_units\n"
            "  (slug, language_code, cefr_level, unit_number, title, can_do, word_count,\n"
            "   source_type, source_title, source_url, license, license_url) values\n"
            + ",\n".join(rows) +
            "\non conflict (slug) do update set\n"
            "  title = excluded.title, can_do = excluded.can_do, word_count = excluded.word_count,\n"
            "  cefr_level = excluded.cefr_level, unit_number = excluded.unit_number;\n\n")

    # ---- vocabulary
    out.append("-- Vocabulary: the word, its Wiktionary gloss, its corpus rank and its example.\n")
    rows = []
    for slug, w in vocab:
        ex = (w.get("example") or [None])[0]
        rows.append(
            "((select id from public.curriculum_units where slug = " + q(slug) + "), "
            + ", ".join([
                q(w["lemma"]), q(w["pos"]), q(w.get("ipa")), q(w["gloss"]), q("en"),
                str(w["rank"]), str(w["count"]), str(w.get("per_million") or 0),
                q(ex["text"] if ex else None), q(ex["sid"] if ex else None),
                q(_audio(ex, "url")), q(_audio(ex, "license")), q(_audio(ex, "attribution")),
                q(f"Wiktionary entry: {w['lemma']} (via Kaikki)"),
                q(C.KAIKKI_URL.format(lang="")), q(C.WIKTIONARY_LICENSE), q(C.WIKTIONARY_LICENSE_URL),
            ]) + ")")
        if len(rows) == BATCH:
            out.append(_vocab_insert(rows)); rows = []
    if rows:
        out.append(_vocab_insert(rows))

    # ---- exercises
    out.append("-- Exercises: multiple choice, fill in the blank, listening, sentence building.\n")
    rows = []
    for e in exercises:
        rows.append(
            "((select id from public.curriculum_units where slug = " + q(e["unit_slug"]) + "), "
            + ", ".join([
                q(e["kind"]), q(e["instruction"]), q(e["prompt"]), q(e["answer"]),
                qjson(e["options"]), qjson(e["payload"]),
                q(_audio(e, "url")), q(_audio(e, "license")),
                q(e["source_title"]), q(e["source_url"]), q(e["license"]), q(e["license_url"]),
            ]) + ")")
        if len(rows) == BATCH:
            out.append(_exercise_insert(rows)); rows = []
    if rows:
        out.append(_exercise_insert(rows))

    # ---- unit texts as content_items
    out.append("-- Unit reading texts and dialogues, as content_items rows.\n")
    rows = []
    for item in content_items:
        rows.append(
            "(" + ", ".join([
                q(item["slug"]), q(item["language_code"]), q(item["level"]), q(item["category"]),
                q(item["title"]), q(item["summary"]), qjson(item["body"]),
                str(item["word_count"]), str(max(1, round(item["word_count"] / 130))),
                qarr(item["tags"]),
                q("open_license"), q("Tatoeba sentences, assembled per unit"),
                q("Tatoeba contributors"), q("https://tatoeba.org"),
                q(C.TATOEBA_LICENSE), q(C.TATOEBA_LICENSE_URL), q(True),
                q("Assembled from Tatoeba sentences; the sentence ids are listed in "
                  "body.sentence_ids. Sentences are native and unmodified; they were "
                  "selected and ordered, not translated or rewritten."),
                q(True),
            ]) + ")")
        if len(rows) == BATCH:
            out.append(_content_insert(rows)); rows = []
    if rows:
        out.append(_content_insert(rows))

    out.append(SEED_FOOTER)
    seed_path.write_text("".join(out), encoding="utf-8")
    return dict(units=len(units), vocab=len(vocab), exercises=len(exercises),
                content_items=len(content_items), per_language={k: dict(v) for k, v in per.items()})


def _vocab_insert(rows):
    return ("insert into public.curriculum_vocab\n"
            "  (unit_id, lemma, pos, ipa, gloss, gloss_language, frequency_rank, corpus_count,\n"
            "   per_million, example_sentence, example_sentence_id, example_audio_url,\n"
            "   example_audio_license, example_audio_attribution, source_title, source_url,\n"
            "   license, license_url) values\n" + ",\n".join(rows) + ";\n\n")


def _exercise_insert(rows):
    return ("insert into public.curriculum_exercises\n"
            "  (unit_id, kind, instruction, prompt, answer, options, payload, audio_url,\n"
            "   audio_license, source_title, source_url, license, license_url) values\n" + ",\n".join(rows) + ";\n\n")


def _content_insert(rows):
    return ("insert into public.content_items\n"
            "  (slug, language_code, cefr_level, category, title, summary, body, word_count,\n"
            "   est_minutes, tags, source_type, source_title, source_author, source_url,\n"
            "   license, license_url, is_adapted, adaptation_note, is_published) values\n"
            + ",\n".join(rows) +
            "\non conflict (slug) do update set body = excluded.body, title = excluded.title,\n"
            "  summary = excluded.summary, word_count = excluded.word_count,\n"
            "  est_minutes = excluded.est_minutes;\n\n")


if __name__ == "__main__":
    import sys
    path = C.ROOT / "supabase" / "migrations" / "012_curriculum_seed.sql"
    print(json.dumps(emit(path), ensure_ascii=False))
