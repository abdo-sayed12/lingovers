"""Emit migration 021: the regenerated units, vocabulary and exercises.

Same rows as 012, but produced from the corrected vocabulary (020) and carrying
the authored unit titles and Can-Do lines.  Unit ids are left alone - the
curriculum units are matched by slug and only their title and Can-Do change -
because learner progress, episodes and stories hang off them.
"""

import json

import config as C
import emit
import titles

BATCH = 400

HEADER = """-- ============================================================
--  LingoVerse · 021 · Regenerated units, and titles a learner can read
--  GENERATED FILE - do not edit by hand.
--  Regenerate: python3 pipeline/regen021.py
--
--  Two things happen here.
--
--  1. The units are rebuilt from the corrected vocabulary of 020, so the word
--     set matches the senses: English A0 unit 1 no longer teaches "tom" as a
--     cat, it teaches the words that unit actually ranks.  Every exercise is
--     regenerated from those words, which also clears the option buttons that
--     still showed a name, letter or cross-reference gloss.
--
--  2. Every unit gets a title and a Can-Do line written in its own language
--     (pipeline/titles.py).  A unit with a real subject - a seventh of them -
--     is named for it; the rest carry an honest band title ("Everyday words,
--     3") and a Can-Do saying what the learner can do with those words.  The
--     grammar line is emptied on purpose: these units teach vocabulary, and a
--     grammar label over a word band was what read wrong before.
--
--  Unit ids, slugs, levels and unit numbers do not change, so learner progress
--  rows, episodes and stories keep pointing at the same units.
--
--  Source data: Tatoeba sentences (CC BY 2.0 FR), Wiktionary via Kaikki
--  (CC BY-SA 3.0).  Every row states its own source and licence.
-- ============================================================

begin;

-- Rows this migration owns are replaced wholesale, so it can be re-run.
delete from public.curriculum_exercises where unit_id in
  (select id from public.curriculum_units where slug like 'cv1-%');
delete from public.curriculum_vocab where unit_id in
  (select id from public.curriculum_units where slug like 'cv1-%');

"""

FOOTER = """
-- The roadmap reads these three columns from cefr_units.
update public.cefr_units c
set title = u.title,
    can_do = u.can_do,
    vocab_theme = u.title,
    grammar_focus = null
from public.curriculum_units u
where u.slug = c.curriculum_slug
  and u.slug like 'cv1-%';

commit;
"""


def main():
    units = []
    vocab = []
    exercises = []
    per = {}

    for code in C.LANGUAGE_ORDER:
        upath = C.BUILD / code / "units.jsonl"
        if not upath.exists():
            continue
        lang_units = [json.loads(line) for line in open(upath, encoding="utf-8")]
        for u in lang_units:
            u["slug"] = f"cv1-{code}-{u['level'].lower()}-u{u['unit_number']:02d}"
        named = titles.titles_for(code, lang_units)
        for u in lang_units:
            title, can_do = named[(u["level"], u["unit_number"])]
            u["title"] = title
            u["can_do"] = can_do
            u["grammar_focus"] = None
            units.append((code, u))
            for w in u["words"]:
                vocab.append((u["slug"], w))
        epath = C.BUILD / code / "exercises.jsonl"
        if epath.exists():
            for line in open(epath, encoding="utf-8"):
                exercises.append(json.loads(line))

    out = [HEADER]

    out.append("-- Units: title and Can-Do only; the rows themselves stay put.\n")
    for code, u in units:
        out.append(
            "update public.curriculum_units set title = " + emit.q(u["title"])
            + ", can_do = " + emit.q(u["can_do"])
            + ", word_count = " + str(len(u["words"]))
            + " where slug = " + emit.q(u["slug"]) + ";\n")

    out.append("\n-- Vocabulary: the word, its gloss, its corpus rank and its example.\n")
    rows = []
    for slug, w in vocab:
        ex = (w.get("example") or [None])[0]
        rows.append(
            "((select id from public.curriculum_units where slug = " + emit.q(slug) + "), "
            + ", ".join([
                emit.q(w["lemma"]), emit.q(w["pos"]), emit.q(w.get("ipa")), emit.q(w["gloss"]), emit.q("en"),
                str(w["rank"]), str(w["count"]), str(w.get("per_million") or 0),
                emit.q(ex["text"] if ex else None), emit.q(ex["sid"] if ex else None),
                emit.q(emit._audio(ex, "url")), emit.q(emit._audio(ex, "license")), emit.q(emit._audio(ex, "attribution")),
                emit.q(f"Wiktionary entry: {w['lemma']} (via Kaikki)"),
                emit.q(C.KAIKKI_URL.format(lang="")), emit.q(C.WIKTIONARY_LICENSE), emit.q(C.WIKTIONARY_LICENSE_URL),
            ]) + ")")
        if len(rows) == BATCH:
            out.append(emit._vocab_insert(rows)); rows = []
    if rows:
        out.append(emit._vocab_insert(rows))

    out.append("\n-- Exercises: multiple choice, fill in the blank, listening, sentence building.\n")
    rows = []
    for e in exercises:
        rows.append(
            "((select id from public.curriculum_units where slug = " + emit.q(e["unit_slug"]) + "), "
            + ", ".join([
                emit.q(e["kind"]), emit.q(e["instruction"]), emit.q(e["prompt"]), emit.q(e["answer"]),
                emit.qjson(e["options"]), emit.qjson(e["payload"]),
                emit.q(emit._audio(e, "url")), emit.q(emit._audio(e, "license")),
                emit.q(e["source_title"]), emit.q(e["source_url"]), emit.q(e["license"]), emit.q(e["license_url"]),
            ]) + ")")
        if len(rows) == BATCH:
            out.append(emit._exercise_insert(rows)); rows = []
    if rows:
        out.append(emit._exercise_insert(rows))

    out.append(FOOTER)

    path = C.ROOT / "supabase" / "migrations" / "021_regenerated_units.sql"
    path.write_text("".join(out), encoding="utf-8")
    print(json.dumps({
        "units": len(units), "vocab": len(vocab), "exercises": len(exercises),
        "path": str(path), "bytes": path.stat().st_size,
    }))


if __name__ == "__main__":
    main()
