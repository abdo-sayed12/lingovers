"""Step 1 - vocabulary and corpus frequency for one language.

Inputs   Tatoeba per-language sentences (CC BY 2.0 FR)
         Wiktionary extract via Kaikki for the same language (CC BY-SA 3.0)
Outputs  build/<lang>/sentences.tsv   id <TAB> cleaned sentence
         build/<lang>/vocab.jsonl     one ranked, levelled word per line
         build/<lang>/stats.json

Frequency is measured on the Tatoeba corpus itself, so the ordering is a
corpus fact with a clear licence rather than a borrowed proprietary word list.
Level bands are LingoVerse's own frequency bands (see docs/CURRICULUM.md): no
publisher's CEFR list is read or reproduced anywhere.
"""

import bz2
import json
import os
import re
import sys
from collections import Counter

import config as C
import offensive
import textutil as T

CJK_WINDOW = (2, 5)


def _kaikki_path(code):
    return C.DATA / "kaikki" / f"{code}.jsonl.gz"


def _tatoeba_path(code):
    return C.DATA / "tatoeba" / f"{code}_sentences.tsv.bz2"


def _open_gz(path):
    import gzip
    return gzip.open(path, "rt", encoding="utf-8", errors="replace")


def read_sentences(code):
    """Yield (id, text) for every usable Tatoeba sentence of the language."""
    cfg = C.LANGUAGES[code]
    path = _tatoeba_path(code)
    with bz2.open(path, "rt", encoding="utf-8", errors="replace") as fh:
        for line in fh:
            parts = line.rstrip("\n").split("\t")
            if len(parts) != 3:
                continue
            sid, _lang, text = parts
            if not sid.isdigit():
                continue
            if len(text) > 200:
                continue
            cleaned = T.clean_sentence(text)
            if not cleaned:
                continue
            if not T.script_ok(cleaned, code):
                continue
            yield int(sid), cleaned


# A sense that names a letter, a symbol or a name teaches nothing a learner can
# use.  These are skipped even when they are the entry's first sense, which is
# how "be" came out as "the name of the Cyrillic letter" and "tom" as a cat.
BAD_SENSE_GLOSS = re.compile(
    r"^the name of the (letter|symbol|character)"
    r"|^a letter of the"
    r"|^the (cyrillic|greek|latin|arabic|hebrew) letter"
    r"|\bthe name of a letter\b"
    r"|^a symbol\b|^the symbol\b"
    r"|^alternative (form|spelling) of\b|^misspelling of\b|^eye dialect of\b"
    r"|^initialism of\b|^abbreviation of\b|^acronym of\b"
    # A discourse marker ("used at the end of a sentence to draw attention") is
    # not the word a unit should teach: "know" is the verb, not the filler.
    r"|^used at the end of a (sentence|clause)\b"
    r"|^used to (draw|attract) attention\b"
    r"|^a filler\b|^an interjection\b"
    # Cross-reference senses are not definitions ("Synonym of his").
    r"|^synonym of\b|^synonyms of\b|^short for\b|^ellipsis of\b|^clipping of\b",
    re.IGNORECASE,
)
SENSE_TAGS_BAD = {"obsolete", "archaic", "rare", "nonstandard", "misspelling",
                  "dated", "dialectal", "slang", "vulgar", "offensive"}


def _pick_gloss(senses):
    """Choose the sense that describes the word a learner meets in the corpus.

    Wiktionary orders senses by its own editorial history, not by how common a
    sense is, so the first sense is often a homograph's minor reading.  Senses
    that name letters, symbols or names are skipped, and among what is left the
    shortest gloss wins: the core sense of a frequent word is short ("to move
    through space"), a marginal one is long and qualified.
    """
    form_of_hits = 0
    for s in senses:
        if s.get("form_of") or s.get("alt_of"):
            form_of_hits += 1
            continue
        tags = set(s.get("tags") or [])
        if tags & SENSE_TAGS_BAD:
            continue
        gs = [g for g in (s.get("glosses") or []) if g]
        if not gs:
            continue
        gloss = "; ".join(gs[:2]).strip()
        if BAD_SENSE_GLOSS.search(gloss) or NAME_GLOSS.search(gloss):
            continue
        if _entry_is_name([s]):
            continue
        # Wiktionary's own order decides among the senses that survive: it
        # lists the core sense before the marginal ones.  Only the senses that
        # name letters, symbols or names are skipped.
        return gloss, form_of_hits
    return None, form_of_hits


# A name entry is one whose definition *is* a name ("a male given name",
# "a city in France").  A sense that merely mentions names is not a name entry:
# the article "the" has a sense "used before a family name to refer to the whole
# family", and rejecting the entry on that phrase lost the article entirely.
NAME_GLOSS = re.compile(
    r"^(a|an)\s+(male|female|unisex)?\s*(given name|surname|patronymic|placename|place name)"
    r"|^(a|an)?\s*(given name|surname|patronymic|family name)\b"
    r"|^a (city|town|village|province|region|river|mountain|country|state) in\b",
    re.IGNORECASE,
)
NAME_CATEGORY = re.compile(r"given names|surnames|placenames|place names", re.IGNORECASE)


def _entry_is_name(senses):
    """Proper names are not vocabulary.  Kaikki marks them in the sense
    categories or in the gloss; if any sense of the entry is a name, the entry
    is a name entry and stays out."""
    for s in senses:
        for cat in s.get("categories") or []:
            if NAME_CATEGORY.search(cat.get("name") or ""):
                return True
        for g in (s.get("glosses") or []):
            if NAME_GLOSS.search(g):
                return True
    return False


def read_candidates(code):
    """Return the Wiktionary candidates for a language, keyed by (word, pos)."""
    cfg = C.LANGUAGES[code]
    out = {}
    skipped_form_of = 0
    with _open_gz(_kaikki_path(code)) as fh:
        for line in fh:
            try:
                e = json.loads(line)
            except json.JSONDecodeError:
                continue
            if e.get("lang_code") != code:
                continue
            pos = e.get("pos") or ""
            if pos not in C.POS_ALLOWED or pos == "name":
                continue
            word = (e.get("word") or "").strip()
            if not word or len(word) > C.MAX_WORD_LEN:
                continue
            if " " in word and pos != "phrase":
                continue
            if word.startswith("Reconstruction:"):
                continue
            senses = e.get("senses") or []
            gloss, form_of_hits = _pick_gloss(senses)
            skipped_form_of += form_of_hits
            if not gloss:
                continue
            # A word whose English definition is profanity is not beginner
            # vocabulary, even when the word itself is ordinary (French "con" is
            # glossed with a slur; "merder" with an English obscenity).
            if offensive.is_offensive(gloss, "en"):
                continue
            if _entry_is_name(senses):
                continue
            # Acronyms and abbreviations ("TO", "USA") teach nothing a beginner
            # can use; the corpus counts them but they are not vocabulary.
            if len(word) > 1 and word.isupper() and not C.LANGUAGES[code]["cjk"]:
                continue
            if any(ch.isdigit() for ch in word):
                continue
            if offensive.is_blocked_word(word, code):
                continue
            if any(ch in word for ch in "()[]{}<>\u2044/"):
                continue
            # In a Latin-script language other than German a capitalised lemma is
            # a proper name or an acronym far more often than a word: Tatoeba is
            # full of "Tom".  German capitalises every noun, so it is exempt.
            if (code != "de" and not C.LANGUAGES[code]["cjk"] and not C.LANGUAGES[code]["tatoeba"] == "ara"
                    and word[:1].isupper() and pos not in ("pron",)):
                continue
            key = (word, pos)
            if key in out:
                continue
            ipa = None
            for snd in e.get("sounds") or []:
                if snd.get("ipa"):
                    ipa = snd["ipa"]
                    break
            forms = []
            for f in e.get("forms") or []:
                form = (f.get("form") or "").strip()
                if not form or " " in form or len(form) > 30:
                    continue
                if form == word:
                    continue
                tags = set(f.get("tags") or [])
                # Kaikki keeps inflection-table furniture in `forms`; those are
                # not words and would poison the frequency count.
                if tags & {"table-tags", "inflection-template", "class"}:
                    continue
                if not tags or tags & {"obsolete", "archaic", "rare"}:
                    continue
                forms.append(form)
                if len(forms) >= 8:
                    break
            out[key] = dict(word=word, pos=pos, ipa=ipa, gloss=T.truncate(gloss, 160), forms=forms)
    return out, skipped_form_of


def count_frequency(code, candidates, sentences_path):
    """Count how often each candidate lemma (or one of its forms) occurs."""
    # Lemma surfaces first: a form that is itself a lemma in this language
    # ("ich", "du", "er" appear in pronoun tables) must not be counted as an
    # inflection of its neighbours.  Matching is case-sensitive so that the
    # name "Tom" does not inflate the noun "tom"; a token may only match a
    # differently-cased lemma when it opens the sentence, which is the one
    # place a language capitalises an ordinary word.
    lemma_surfaces = {T.normalise_token(w) for (w, _p) in candidates}
    surface = {}
    surface_folded = {}
    for (word, pos), rec in candidates.items():
        surface.setdefault(word, set()).add((word, pos))
        surface_folded.setdefault(T.normalise_token(word), set()).add((word, pos))
        if pos in C.POS_FUNCTION:
            continue
        for f in rec["forms"]:
            if T.normalise_token(f) in lemma_surfaces:
                continue
            surface.setdefault(f, set()).add((word, pos))
            surface_folded.setdefault(T.normalise_token(f), set()).add((word, pos))

    counts = Counter()
    token_total = 0
    sentence_total = 0

    if C.LANGUAGES[code]["cjk"]:
        with open(sentences_path, encoding="utf-8") as fh:
            blob = fh.read()
        blob = "\n".join(line.split("\t", 1)[1] for line in blob.splitlines() if "\t" in line)
        candidate_strings = {w for (w, _p) in candidates}
        candidate_keys = {}
        for key in candidates:
            candidate_keys.setdefault(key[0], set()).add(key)
        lo, hi = CJK_WINDOW
        for i in range(len(blob)):
            for L in range(lo, hi + 1):
                frag = blob[i:i + L]
                for key in candidate_keys.get(frag, ()):
                    counts[key] += 1
        token_total = len(blob.replace("\n", ""))
        sentence_total = blob.count("\n") + 1
    else:
        with open(sentences_path, encoding="utf-8") as fh:
            for line in fh:
                if "\t" not in line:
                    continue
                sentence_total += 1
                toks = T.tokens(line.split("\t", 1)[1])
                for i, tok in enumerate(toks):
                    token_total += 1
                    keys = surface.get(tok)
                    if not keys and i == 0:
                        folded = surface_folded.get(T.normalise_token(tok)) or set()
                        # A capitalised first token is only allowed to match a
                        # function word: "Tom is here" must not feed the noun
                        # "tom", while "Der Mann" must still feed "der".
                        keys = {k for k in folded if k[1] in C.POS_FUNCTION}
                    if keys:
                        # Counted per reading, not per spelling: the verb "do"
                        # is supported by did/does/done while the noun "do"
                        # (a party) is not, and that evidence is what tells two
                        # homographs apart.
                        for key in keys:
                            counts[key] += 1

    return counts, token_total, sentence_total


def assign_levels(ranked):
    """Slice the ranked list into the level plan, capping function words."""
    levels = {}
    idx = 0
    for level, units, words in C.LEVEL_PLAN:
        need = units * words
        cap = max(3, int(need * 0.25))
        picked = []
        function_used = 0
        while idx < len(ranked) and len(picked) < need:
            word = ranked[idx]
            if word["pos"] in C.POS_FUNCTION:
                if function_used >= cap:
                    idx += 1
                    continue
                function_used += 1
            picked.append(word)
            idx += 1
        levels[level] = picked
    return levels


def build(code, force=False):
    outdir = C.BUILD / code
    outdir.mkdir(parents=True, exist_ok=True)
    vocab_path = outdir / "vocab.jsonl"
    stats_path = outdir / "stats.json"
    if vocab_path.exists() and stats_path.exists() and not force:
        return json.loads(stats_path.read_text())

    sentences_path = outdir / "sentences.tsv"
    if force or not sentences_path.exists():
        with open(sentences_path, "w", encoding="utf-8") as out:
            for sid, text in read_sentences(code):
                out.write(f"{sid}\t{text}\n")

    candidates, skipped = read_candidates(code)
    counts, token_total, sentence_total = count_frequency(code, candidates, sentences_path)

    # One curriculum entry per lemma: a learner wants "der", not four rows of
    # "der" under different parts of speech.  The content part of speech wins.
    # When one spelling is two words (Arabic "أن" particle vs "أن" verb, German
    # "zu" preposition vs "zu" adjective) the corpus count cannot tell them
    # apart.  Function readings win: in inflected languages the grammatical
    # reading is the one a beginner meets first, and the content reading of a
    # homograph is usually a rare sense.
    # The verb reading wins over the noun reading of the same spelling: "do",
    # "be", "have" and "was" are verbs in a corpus of sentences, and their noun
    # homographs ("a do", "the letter be") are marginal.  Function readings
    # still win over both, which is what inflected languages need.
    # Which reading of a homograph the unit teaches depends on the language.
    # In a European language the dictionary form is the infinitive, so the verb
    # reading is the one a learner meets ("do", "comer", "помочь"); its noun
    # homograph is a marginal word.  In Arabic the script drops the short vowels
    # that tell two words apart, and in Japanese and Chinese the corpus supplies
    # bound and inflected forms (行き, して) that are not headwords, so there the
    # noun or particle reading is the safe one and the verb reading is the odd
    # one ("أين" is "where", not "to ionize"; "仕事" is "work", not "to work").
    if code in ("ar", "ja", "zh", "ko"):
        pos_priority = {"particle": 0, "prep": 1, "conj": 2, "pron": 3, "det": 4,
                        "article": 5, "postp": 6, "noun": 7, "adj": 8, "adv": 9,
                        "verb": 10, "num": 11, "interj": 12, "phrase": 13}
    else:
        pos_priority = {"article": 0, "pron": 1, "det": 2, "prep": 3, "conj": 4,
                        "postp": 5, "particle": 6, "verb": 7, "noun": 8, "adv": 9,
                        "adj": 10, "num": 11, "interj": 12, "phrase": 13}
    function_forms = {w.casefold() for (w, p) in candidates if p in C.POS_FUNCTION}
    by_lemma = {}
    for (word, pos), rec in candidates.items():
        # German "Ich" (the ego) is not the pronoun "ich"; a capitalised noun
        # that collides with a function word is noise, not vocabulary.
        if pos == "noun" and word.casefold() in function_forms:
            continue
        n = counts.get((word, pos), 0)
        if n < C.MIN_OCCURRENCES:
            continue
        prev = by_lemma.get(word)
        # The corpus decides between readings of one spelling; the part-of-speech
        # order only breaks a tie between readings the corpus uses equally.
        rank_key = (-n, pos_priority.get(pos, 20))
        if prev is None or rank_key < prev[0]:
            by_lemma[word] = (rank_key, dict(lemma=word, pos=pos, ipa=rec["ipa"],
                                             gloss=rec["gloss"], count=n,
                                             forms=rec["forms"]))
    ranked = [rec for _k, rec in by_lemma.values()]
    ranked.sort(key=lambda r: (-r["count"], len(r["lemma"]), r["lemma"]))

    for i, rec in enumerate(ranked, start=1):
        rec["rank"] = i
        rec["per_million"] = round(rec["count"] / max(1, token_total) * 1_000_000, 1)

    levels = assign_levels(ranked)
    rows = []
    for level, items in levels.items():
        for rec in items:
            rows.append(dict(rec, level=level))
    with open(vocab_path, "w", encoding="utf-8") as fh:
        for rec in rows:
            fh.write(json.dumps(rec, ensure_ascii=False) + "\n")

    stats = dict(
        language=code,
        candidates=len(candidates),
        form_of_skipped=skipped,
        ranked=len(ranked),
        vocab_rows=len(rows),
        sentences=sentence_total,
        tokens=token_total,
        per_level={lv: len(items) for lv, items in levels.items()},
    )
    stats_path.write_text(json.dumps(stats, indent=2))
    return stats


if __name__ == "__main__":
    codes = sys.argv[1:] or C.LANGUAGE_ORDER
    for code in codes:
        print(code, json.dumps(build(code, force="--force" in codes), ensure_ascii=False))
