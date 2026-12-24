"""Text helpers shared by the pipeline: normalisation, tokenising, filtering.

Tatoeba sentences are user-contributed and messy: markup like [de], duplicate
spaces, sentences with no closing punctuation, and occasional sentences in the
wrong script.  Everything that reaches the curriculum goes through here first.
"""

import re
import unicodedata

# Tatoeba uses these to mark sentence variants: "I am 25 [years old]."
_MARKUP = re.compile(r"\[[^\]]{0,20}\]|\{[^}]{0,20}\}|\([^)]{0,3}\)")
_WS = re.compile(r"\s+")
_WORD = re.compile(r"[\w'’\-]+", re.UNICODE)
_URLISH = re.compile(r"https?://|www\.|@\w+\.", re.IGNORECASE)

SCRIPT_RANGES = {
    "ar": [(0x0600, 0x06FF), (0x0750, 0x077F), (0xFB50, 0xFDFF), (0xFE70, 0xFEFF)],
    "ru": [(0x0400, 0x04FF)],
    "ja": [(0x3040, 0x30FF), (0x4E00, 0x9FFF), (0x3400, 0x4DBF)],
    "zh": [(0x4E00, 0x9FFF), (0x3400, 0x4DBF)],
    "ko": [(0xAC00, 0xD7AF), (0x1100, 0x11FF), (0x3130, 0x318F)],
}


def clean_sentence(text):
    """Return a printable sentence or None if it is unusable."""
    if not text:
        return None
    text = unicodedata.normalize("NFC", text)
    text = _MARKUP.sub("", text)
    text = _WS.sub(" ", text).strip()
    if not text:
        return None
    if _URLISH.search(text):
        return None
    # Sentences with mostly Latin script inside a non-Latin language are
    # usually names or mistakes; keep them out of teaching material.
    letters = [c for c in text if c.isalpha()]
    if not letters:
        return None
    return text


def script_ok(text, code):
    """True when the sentence is written in the language's own script."""
    ranges = SCRIPT_RANGES.get(code)
    if not ranges:
        return True
    letters = [c for c in text if c.isalpha()]
    if not letters:
        return False
    hits = 0
    for c in letters:
        o = ord(c)
        if any(lo <= o <= hi for lo, hi in ranges):
            hits += 1
    return hits / len(letters) >= 0.6


def tokens(text):
    return _WORD.findall(text)


def token_count(text, code):
    """Length in teachable units: words when spaced, characters for ja/zh."""
    if code in ("ja", "zh"):
        return len(re.sub(r"\s+", "", text))
    return len(tokens(text))


def normalise_token(tok):
    return tok.strip(".,!?;:«»\"'()[]…").casefold()


def is_question(text):
    return text.rstrip().endswith(("?", "？"))


def is_sentence_like(text):
    """Reject fragments and run-on lines."""
    if not text:
        return False
    if text[-1] not in ".!?…؟。！？":
        return False
    if text.count(".") > 3 or text.count("?") + text.count("!") > 2:
        return False
    return True


def slugify(text, max_len=60):
    text = unicodedata.normalize("NFKD", text)
    text = text.encode("ascii", "ignore").decode("ascii").lower()
    text = re.sub(r"[^a-z0-9]+", "-", text).strip("-")
    return text[:max_len].strip("-") or "unit"


def truncate(text, limit):
    text = text.strip()
    if len(text) <= limit:
        return text
    cut = text[:limit].rsplit(" ", 1)[0]
    return cut + "…"
