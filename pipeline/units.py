"""Step 2 - turn the levelled vocabulary into units, dialogues and short texts.

Units are not invented: the vocabulary of a level is clustered by how often the
words actually appear together in Tatoeba sentences, so a unit is a group of
words the corpus uses in the same breath.  A unit's reading text and dialogue
are then assembled from real Tatoeba sentences that use those words.  Every
sentence keeps its Tatoeba id, which is what the attribution in the app links
to.  Nothing here is translated: the sentences are native sentences of the
language, selected, not generated.

Where a sentence has a human recording whose licence a paid product can carry
(see audio.py), it is chosen ahead of an identical sentence without one, so the
app can play a real voice instead of the neural one.
"""

import json
from collections import Counter, defaultdict

import audio
import config as C
import offensive
import textutil as T
import titles

MAX_SENTENCES_PER_WORD = 14
MAX_PAIRS_PER_SENTENCE = 8
READING_SENTENCES = 8
DIALOGUE_TURNS = 10


def load_vocab(code):
    rows = []
    path = C.BUILD / code / "vocab.jsonl"
    with open(path, encoding="utf-8") as fh:
        for line in fh:
            rows.append(json.loads(line))
    return rows


def _cjk_fragments(text, lo=2, hi=5):
    frags = set()
    for i in range(len(text)):
        for L in range(lo, hi + 1):
            frag = text[i:i + L]
            if len(frag) == L:
                frags.add(frag)
    return frags


def _words_in(text, code, word_surfaces):
    """Which level words appear in this sentence."""
    if C.LANGUAGES[code]["cjk"]:
        return _cjk_fragments(text) & set(word_surfaces)
    found = set()
    for tok in T.tokens(text):
        norm = T.normalise_token(tok)
        if norm in word_surfaces:
            found.add(norm)
    return found


def _usable(text, code):
    # A beginner course must not teach a learner to swear by accident.
    if offensive.is_offensive(text, code):
        return False
    n = T.token_count(text, code)
    if n < C.SENT_MIN_TOKENS or n > C.SENT_MAX_TOKENS:
        return False
    if len(text) < C.SENT_MIN_CHARS or len(text) > C.SENT_MAX_CHARS:
        return False
    return T.is_sentence_like(text)


def _rank(rec):
    """Human audio first, then the shortest sentence, then the oldest id."""
    return (0 if rec["audio"] else 1, rec["length"], rec["sid"])


def collect(code, words):
    """Scan the corpus once and keep, per word, its best short sentences."""
    surfaces = {}
    for w in words:
        surfaces.setdefault(T.normalise_token(w["lemma"]), w["lemma"])
    recordings = audio.load()
    best = defaultdict(list)
    pairs = Counter()
    path = C.BUILD / code / "sentences.tsv"
    with open(path, encoding="utf-8") as fh:
        for line in fh:
            if "\t" not in line:
                continue
            sid, text = line.rstrip("\n").split("\t", 1)
            if not _usable(text, code):
                continue
            hits = _words_in(text, code, surfaces)
            if not hits:
                continue
            sid = int(sid)
            rec = dict(sid=sid, text=text, length=T.token_count(text, code),
                       question=T.is_question(text), audio=recordings.get(sid))
            for lemma in hits:
                bucket = best[lemma]
                if len(bucket) < MAX_SENTENCES_PER_WORD:
                    bucket.append(rec)
                else:
                    bucket.sort(key=_rank)
                    if _rank(rec) < _rank(bucket[-1]):
                        bucket[-1] = rec
            if 2 <= len(hits) <= MAX_PAIRS_PER_SENTENCE:
                keys = sorted(hits)
                for i in range(len(keys)):
                    for j in range(i + 1, len(keys)):
                        pairs[(keys[i], keys[j])] += 1
    for lemma in best:
        best[lemma].sort(key=_rank)
    return best, pairs


def cluster(words, pairs, unit_size):
    """Greedy co-occurrence clustering, falling back to rank order to fill."""
    neighbours = defaultdict(Counter)
    for (a, b), n in pairs.items():
        neighbours[a][b] += n
        neighbours[b][a] += n
    rank = {w["lemma"]: w["rank"] for w in words}
    remaining = sorted(rank, key=lambda l: rank[l])
    units = []
    while remaining:
        seed = remaining.pop(0)
        group = [seed]
        while len(group) < unit_size and remaining:
            scored = []
            for cand in remaining:
                score = sum(neighbours[cand][g] for g in group)
                scored.append((score, -rank[cand], cand))
            scored.sort(reverse=True)
            pick = scored[0][2] if scored and scored[0][0] > 0 else remaining[0]
            remaining.remove(pick)
            group.append(pick)
        units.append(group)
    return units


def build_unit_texts(code, group_words, best):
    """A reading text and a dialogue built only from sentences of this unit."""
    pool = []
    seen = set()
    for w in group_words:
        for rec in best.get(T.normalise_token(w["lemma"]), []):
            if rec["sid"] in seen:
                continue
            seen.add(rec["sid"])
            pool.append(rec)
    pool.sort(key=_rank)
    if len(pool) < 4:
        return None, None

    reading = pool[:READING_SENTENCES]
    questions = [r for r in pool if r["question"]]
    answers = [r for r in pool if not r["question"]]

    def content(text):
        return {w.casefold() for w in T.tokens(text) if len(w) > 2}

    # A dialogue turn should answer the turn before it, so each answer is
    # chosen for the words it shares with the question.  Nothing is written
    # here: the pair is selected from the corpus, which is the honest limit of
    # openly licensed conversational material.
    people = C.SPEAKERS[code]
    turns = []
    used = set()
    for q in questions:
        if len(turns) >= DIALOGUE_TURNS:
            break
        if q["sid"] in used:
            continue
        qwords = content(q["text"])
        best_ans, best_overlap = None, -1
        for a in answers:
            if a["sid"] in used:
                continue
            overlap = len(qwords & content(a["text"]))
            if overlap > best_overlap:
                best_ans, best_overlap = a, overlap
        turns.append({"speaker": people[0][0], "gender": people[0][1],
                      "text": q["text"], "sentence_id": q["sid"], "audio": q["audio"]})
        used.add(q["sid"])
        if best_ans is not None:
            turns.append({"speaker": people[1][0], "gender": people[1][1],
                          "text": best_ans["text"], "sentence_id": best_ans["sid"],
                          "audio": best_ans["audio"]})
            used.add(best_ans["sid"])
    if len(turns) < 4:
        turns = [{"speaker": people[i % 2][0], "gender": people[i % 2][1],
                  "text": r["text"], "sentence_id": r["sid"], "audio": r["audio"]}
                 for i, r in enumerate(pool[:DIALOGUE_TURNS])]
    # A spoken timestamp per turn, so the transcript reads like a player and not
    # like a wall of text. Reading speed is the same 150 wpm used for duration.
    clock = 0.0
    for turn in turns:
        minutes, seconds = divmod(int(clock), 60)
        turn["time"] = f"{minutes}:{seconds:02d}"
        clock += max(2.0, len(T.tokens(turn["text"])) * 60.0 / 150.0)
    return reading, turns


def build(code, force=False):
    out = C.BUILD / code / "units.jsonl"
    if out.exists() and not force:
        return sum(1 for _ in open(out, encoding="utf-8"))
    vocab = load_vocab(code)
    by_level = defaultdict(list)
    for rec in vocab:
        by_level[rec["level"]].append(rec)
    for level in by_level:
        by_level[level].sort(key=lambda r: r["rank"])

    # One corpus pass for the whole language: six passes would be six times
    # the work for the same answer.
    best, pairs = collect(code, vocab)

    rows = []
    unit_no = 0
    for level, units_n, words_n in C.LEVEL_PLAN:
        words = by_level.get(level, [])
        if not words:
            continue
        level_words = {T.normalise_token(w["lemma"]) for w in words}
        level_best = {l: r for l, r in best.items() if l in level_words}
        level_pairs = Counter({k: v for k, v in pairs.items()
                               if k[0] in level_words and k[1] in level_words})
        groups = cluster(words, level_pairs, words_n)
        index = {w["lemma"]: w for w in words}
        for group in groups:
            if len(group) < max(6, words_n // 2):
                continue
            group_words = [index[l] for l in group]
            reading, turns = build_unit_texts(code, group_words, level_best)
            unit_no += 1

            def usable(w):
                if w["pos"] not in ("noun", "verb", "adj", "adv", "num", "phrase", "interj"):
                    return False
                if C.LANGUAGES[code]["cjk"]:
                    return len(w["lemma"]) >= 2
                return len(w["lemma"]) >= 3 and not w["lemma"].isupper()

            # The title and Can-Do are authored per language in pipeline/titles.py
            # and filled in below, once this language's units are known: a word
            # triplet is not a title ("tom · was · have" was the old front door).
            rows.append(dict(
                language=code,
                level=level,
                unit_number=unit_no,
                title="",
                can_do="",
                words=[dict(lemma=w["lemma"], pos=w["pos"], ipa=w["ipa"], gloss=w["gloss"],
                            rank=w["rank"], count=w["count"], per_million=w["per_million"],
                            example=([dict(sid=level_best[T.normalise_token(w["lemma"])][0]["sid"],
                                           text=level_best[T.normalise_token(w["lemma"])][0]["text"],
                                           audio=level_best[T.normalise_token(w["lemma"])][0]["audio"])]
                                     if level_best.get(T.normalise_token(w["lemma"])) else []))
                       for w in group_words],
                reading=[dict(sentence_id=r["sid"], text=r["text"], audio=r["audio"])
                         for r in reading] if reading else [],
                dialogue=turns or [],
            ))
    # Authored titles and Can-Do lines, so a rebuild produces what the
    # migration carries rather than the old word lists.
    named = titles.titles_for(code, rows)
    for row in rows:
        title, can_do = named[(row["level"], row["unit_number"])]
        row["title"] = title
        row["can_do"] = can_do
        row["grammar_focus"] = None

    with open(out, "w", encoding="utf-8") as fh:
        for row in rows:
            fh.write(json.dumps(row, ensure_ascii=False) + "\n")
    return len(rows)


if __name__ == "__main__":
    import sys
    for code in sys.argv[1:] or C.LANGUAGE_ORDER:
        print(code, build(code, force=True))
