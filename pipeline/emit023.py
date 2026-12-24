"""Emit migration 023: the listening episodes as written dialogues."""

import json

import config as C
import dialogues

HEADER = """-- ============================================================
--  LingoVerse · 023 · Listening episodes that are actually dialogues
--  GENERATED FILE - do not edit by hand.
--  Regenerate: python3 pipeline/emit023.py
--
--  016 built the listening library out of the curriculum's unit dialogues,
--  which the pipeline had assembled from unrelated Tatoeba sentences: Arabic
--  episode 1 ran "مع كل احترامي." / "ما اسمُك؟" / "تعال إلى منزلي." /
--  "قابلتها في الشارع." with two names over the top, and the quiz asked which
--  line appeared in the dialogue - a memory test, not comprehension.
--
--  These episodes are written for this product instead: four situations, the
--  same four in every language, four turns each, two named speakers, and a
--  quiz that asks what happened in the situation (why the person came, what
--  they ordered, where to turn, what the pharmacist told them to do).
--
--  The library gets smaller on purpose: 48 real episodes instead of 532
--  stitched ones.  The stitched rows are removed, and the per-language count
--  falls to four.
--
--  Text: written for LingoVerse, no third-party source.  No machine
--  translation: every line is written in the language it is shown in.
-- ============================================================

begin;

delete from public.podcasts;

"""

FOOTER = "\ncommit;\n"


def q(value):
    if value is None:
        return "null"
    return "'" + str(value).replace("'", "''") + "'"


def qjson(value):
    return "'" + json.dumps(value, ensure_ascii=False).replace("'", "''") + "'::jsonb"


def main():
    rows = []
    for lang in C.LANGUAGE_ORDER:
        episodes = dialogues.DIALOGUES.get(lang)
        if not episodes:
            continue
        for number, situation in enumerate(dialogues.SITUATIONS, start=1):
            episode = episodes[situation['key']]
            title = situation[lang]
            turns = []
            for index, (speaker, gender, text) in enumerate(episode['turns']):
                turns.append(dict(speaker=speaker, gender=gender,
                                  time=f"0:{index * 2:02d}", text=text))
            quiz = dict(question=episode['quiz']['question'],
                        options=episode['quiz']['options'],
                        correct=episode['quiz']['correct'],
                        explanation=episode['quiz']['explanation'])
            rows.append(dict(
                slug=f"dlg-{lang}-{situation['key']}",
                title=title,
                language_code=lang,
                level=situation['level'],
                episode_number=number,
                duration_seconds=situation['minutes'] * 60,
                hosts=', '.join(episode['names']),
                transcript=turns,
                quiz=quiz,
            ))

    out = [HEADER]
    for i in range(0, len(rows), 200):
        chunk = rows[i:i + 200]
        values = []
        for r in chunk:
            values.append("(" + ", ".join([
                q(r['slug']), q(r['title']), q(r['hosts']), q(r['language_code']),
                q(r['level']), str(r['episode_number']), str(r['duration_seconds']),
                qjson(r['transcript']), qjson(r['quiz']),
                q("original"), q("Written for LingoVerse"), q("LingoVerse"),
                q("LingoVerse original"), "true",
            ]) + ")")
        out.append(
            "insert into public.podcasts\n"
            "  (slug, title, hosts, language_code, level, episode_number, duration_seconds,\n"
            "   transcript, quiz, source_type, source_title, source_author, license, is_published) values\n  "
            + ",\n  ".join(values) + ";\n\n")
    out.append(FOOTER)

    path = C.ROOT / "supabase" / "migrations" / "023_dialogues.sql"
    path.write_text("".join(out), encoding="utf-8")
    print(json.dumps({"episodes": len(rows), "path": str(path), "bytes": path.stat().st_size}))


if __name__ == "__main__":
    main()
