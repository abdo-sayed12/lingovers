"""Step 3 - generate practice exercises from the licensed material.

Four kinds, all derived from data that already carries a licence:

  multiple_choice  the word and its Wiktionary gloss, with distractors drawn
                   from the same level and part of speech
  fill_blank       a Tatoeba sentence with the target word blanked out
  listening        a Tatoeba sentence the app speaks through its TTS voice;
                   the learner types what they hear
  sentence_build   the words of a Tatoeba sentence in shuffled order

No exercise invents a sentence: every prompt is either a Wiktionary gloss, a
Tatoeba sentence, or a word from the corpus.  The instructions the learner
reads are UI strings keyed by `instruction`, so the app can localise them
without the curriculum carrying English prose.
"""

import json
import random

import config as C
import textutil as T

LISTENING_PER_UNIT = 8
BUILD_PER_UNIT = 8
FILL_BLANK_RATIO = 3  # one fill-in-the-blank for every N words with an example
MAX_DISTRACTOR_TRIES = 40


def _distractors(word, pool, key, rng, n=3):
    same_pos = [w[key] for w in pool if w["pos"] == word["pos"] and w[key] != word[key]]
    other = [w[key] for w in pool if w["pos"] != word["pos"] and w[key] != word[key]]
    rng.shuffle(same_pos)
    rng.shuffle(other)
    picked = []
    for cand in same_pos + other:
        if cand not in picked:
            picked.append(cand)
        if len(picked) == n:
            break
    return picked


def _blank(sentence, word, code):
    """Replace the first occurrence of the word with a blank marker."""
    if C.LANGUAGES[code]["cjk"]:
        idx = sentence.find(word)
        if idx < 0:
            return None
        return sentence[:idx] + "＿＿" + sentence[idx + len(word):]
    lowered = sentence.casefold()
    idx = lowered.find(word.casefold())
    if idx < 0:
        return None
    return sentence[:idx] + "＿＿＿" + sentence[idx + len(word):]


def _chunks(sentence, code):
    """Split a sentence into the pieces a learner drags into order."""
    if C.LANGUAGES[code]["cjk"]:
        pieces, i = [], 0
        while i < len(sentence):
            step = 2 if len(sentence) - i > 2 else 1
            pieces.append(sentence[i:i + step])
            i += step
        return pieces
    return T.tokens(sentence)


def build(code, rng_seed=17):
    units_path = C.BUILD / code / "units.jsonl"
    rng = random.Random(rng_seed)
    rows = []
    with open(units_path, encoding="utf-8") as fh:
        for line in fh:
            unit = json.loads(line)
            words = unit["words"]
            pool = words
            slug = f"cv1-{code}-{unit['level'].lower()}-u{unit['unit_number']:02d}"
            for i, w in enumerate(words):
                # alternate direction so the learner meets both recall and recognition
                if i % 2 == 0:
                    options = [w["gloss"]] + _distractors(w, pool, "gloss", rng)
                    prompt = w["lemma"]
                    answer = w["gloss"]
                    instruction = "choose_meaning"
                else:
                    options = [w["lemma"]] + _distractors(w, pool, "lemma", rng)
                    prompt = w["gloss"]
                    answer = w["lemma"]
                    instruction = "choose_word"
                rng.shuffle(options)
                rows.append(dict(
                    unit_slug=slug, kind="multiple_choice", instruction=instruction,
                    prompt=prompt, answer=answer, options=options,
                    payload=dict(ipa=w["ipa"], pos=w["pos"], level=unit["level"]),
                    audio=None,
                    source_type="open_license",
                    source_title=f"Wiktionary entry: {w['lemma']} (via Kaikki)",
                    source_url=C.KAIKKI_URL.format(lang=C.LANGUAGES[code]["kaikki"]),
                    license=C.WIKTIONARY_LICENSE, license_url=C.WIKTIONARY_LICENSE_URL,
                ))
                if w["example"] and i % FILL_BLANK_RATIO == 0:
                    ex = w["example"][0]
                    gapped = _blank(ex["text"], w["lemma"], code)
                    if gapped:
                        rows.append(dict(
                            unit_slug=slug, kind="fill_blank", instruction="fill_blank",
                            prompt=gapped, answer=w["lemma"], options=[],
                            payload=dict(hint=w["gloss"], sentence_id=ex["sid"]),
                            audio=ex.get("audio"),
                            source_type="open_license",
                            source_title=f"Tatoeba sentence #{ex['sid']}",
                            source_url=C.TATOEBA_URL.format(id=ex["sid"]),
                            license=C.TATOEBA_LICENSE, license_url=C.TATOEBA_LICENSE_URL,
                        ))
            sentences = unit.get("reading", [])
            for rec in sentences[:LISTENING_PER_UNIT]:
                rows.append(dict(
                    unit_slug=slug, kind="listening", instruction="type_what_you_hear",
                    prompt="", answer=rec["text"], options=[],
                    payload=dict(audio_text=rec["text"], sentence_id=rec["sentence_id"]),
                    audio=rec.get("audio"),
                    source_type="open_license",
                    source_title=f"Tatoeba sentence #{rec['sentence_id']}",
                    source_url=C.TATOEBA_URL.format(id=rec["sentence_id"]),
                    license=C.TATOEBA_LICENSE, license_url=C.TATOEBA_LICENSE_URL,
                ))
            for rec in sentences[:BUILD_PER_UNIT]:
                pieces = _chunks(rec["text"], code)
                if len(pieces) < 3:
                    continue
                shuffled = pieces[:]
                rng.shuffle(shuffled)
                if shuffled == pieces:
                    shuffled = pieces[::-1]
                rows.append(dict(
                    unit_slug=slug, kind="sentence_build", instruction="build_sentence",
                    prompt=" ".join(shuffled), answer=rec["text"], options=pieces,
                    payload=dict(sentence_id=rec["sentence_id"]),
                    audio=rec.get("audio"),
                    source_type="open_license",
                    source_title=f"Tatoeba sentence #{rec['sentence_id']}",
                    source_url=C.TATOEBA_URL.format(id=rec["sentence_id"]),
                    license=C.TATOEBA_LICENSE, license_url=C.TATOEBA_LICENSE_URL,
                ))
    out = C.BUILD / code / "exercises.jsonl"
    with open(out, "w", encoding="utf-8") as fh:
        for row in rows:
            fh.write(json.dumps(row, ensure_ascii=False) + "\n")
    return len(rows)


if __name__ == "__main__":
    import sys
    for code in sys.argv[1:] or C.LANGUAGE_ORDER:
        print(code, build(code))
