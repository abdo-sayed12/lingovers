"""A conservative profanity filter for teaching material.

A beginner language course must not teach a learner to swear by accident. The
Tatoeba corpus is ordinary internet writing and contains profanity, slurs and
crude slang, so sentences are filtered before they can become an example, a
reading text, a dialogue turn or an exercise.

Matching is token-based, not substring: each word of a sentence is compared
against the list, so ordinary words that merely contain the letters of a rude one
survive. Two real examples that a substring filter got wrong and this one does
not:

  Arabic  الدخول ("entering") contains خول, a slur. Combining marks are not word
          characters, so a regex boundary matched inside the word. Diacritics are
          stripped and the whole token is compared instead.
  Turkish sık ("dense", as in "the forest is dense") is one letter away from a
          rude word. Whole-token comparison keeps it.

Chinese, Japanese and Korean have no word separators worth trusting - Korean attaches
particles and endings to the stem, so 씨발 appears as 씨발놈아 - and those three are
substring matches. Arabic attaches the article and conjunctions to the front of a
word, so a token is also checked with those prefixes stripped, which catches
والشرموط while leaving الدخول alone.

The list is deliberately small and blunt: only clear profanity and slurs. Mild
words a course may legitimately teach are left alone, because over-filtering
silently deletes useful sentences, which is worse than a coarse list a human can
extend.
"""

import re
import unicodedata

import config as C
import textutil as T

BLOCKED = {
    "en": [
        "fuck", "fucks", "fucking", "fucked", "fucker", "motherfucker",
        "shit", "shits", "shite", "shites", "shitting", "shitty", "bullshit",
        "shit-faced", "bitch", "bitches", "bastard", "bastards", "asshole",
        "assholes", "arsehole", "cunt", "cunts", "dick", "dicks", "cock",
        "cocks", "prick", "pricks", "whore", "whores", "slut", "sluts", "piss",
        "pisses", "pissed", "pissing", "crap", "craps", "crapper", "wanker",
        "twat", "bollocks", "nigger", "nigga", "faggot", "retard", "retarded",
        "rape", "raped", "raping",
    ],
    "de": [
        "scheiße", "scheisse", "scheiss", "scheiß", "scheißt", "scheißen",
        "arsch", "arschloch", "ärsche",
        "fick", "ficken", "gefickt", "ficker", "hurensohn", "hure", "fotze",
        "schwanz", "wichser", "miststück", "verpiss", "schwuchtel",
        "missgeburt",
    ],
    "es": [
        "mierda", "mierdas", "joder", "jodido", "joda", "puta", "puto", "putada", "zorra",
        "coño", "polla", "pendejo", "cabrón", "cabron", "verga", "culo",
        "gilipollas", "maricón", "maricon", "follar", "follando", "hostia",
    ],
    "fr": [
        "merde", "merdes", "putain", "salope", "salopes", "connard", "connards",
        "conne", "enculé", "encule",
        "foutre", "foutu", "bite", "couilles", "nique", "niquer", "pute",
        "pédé", "pete",
    ],
    "it": [
        "cazzo", "merda", "stronzo", "stronza", "puttana", "troia",
        "vaffanculo", "culo", "figa", "minchia", "frocio", "scopare",
        "coglione",
    ],
    "pt": [
        "merda", "porra", "caralho", "foder", "fodase", "foda", "foda-se",
        "fodam-se", "foder-se", "puta", "puto",
        "buceta", "viado", "cu", "cacete", "desgraçado", "desgracado",
    ],
    "ru": [
        "блядь", "бля", "хуй", "хуя", "хуё", "пизда", "пизд", "ебать", "ебал",
        "ёб", "сука", "мудак", "говно", "залупа", "пидор", "пидар", "жопа",
    ],
    "tr": [
        "sik", "sikeyim", "sikik", "orospu", "amcık", "amcik", "amk", "taşak",
        "göt", "bok", "yarrak", "piç", "siktir",
    ],
    "ar": [
        "شرموط", "شرموطة", "كس", "كسمك", "طيز", "زب", "زبر", "عرص", "خرية",
        "خرة", "نيك", "ينيك", "منيك", "قحب", "قحبة", "عاهر", "خول",
    ],
    "ja": ["ちんこ", "まんこ", "セックス", "ファック", "おっぱい", "レイプ"],
    "ko": ["씨발", "시발", "씹", "좆", "병신", "개새끼", "섹스", "강간"],
    "zh": ["鸡巴", "屄", "操你", "性交", "他妈的", "强奸", "阴部"],
}

# Arabic and other vocalised scripts write short vowels as combining marks, which
# are not word characters; stripping them makes the token comparison honest.
_DIACRITICS = re.compile(r"[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]")


def _normalise(word):
    word = unicodedata.normalize("NFC", word or "")
    word = _DIACRITICS.sub("", word)
    return word.casefold().strip(".,!?;:«»\"'()[]…؟،؛")


def _blocked_set(code):
    return {_normalise(w) for w in BLOCKED.get(code, [])}


def _cjk_pattern(code):
    words = BLOCKED.get(code, [])
    if not words:
        return None
    return re.compile("|".join(re.escape(w) for w in words))


SUBSTRING_LANGS = {"zh", "ja", "ko"}

ARABIC_PREFIXES = ("وال", "بال", "كال", "فال", "ال", "و", "ف", "ب", "ل", "ك")


def _arabic_variants(token):
    yield token
    for prefix in ARABIC_PREFIXES:
        if token.startswith(prefix) and len(token) > len(prefix) + 1:
            yield token[len(prefix):]


def is_offensive(text, code):
    """True when the sentence contains profanity a course must not teach."""
    if not text:
        return False
    if code in SUBSTRING_LANGS:
        pattern = _cjk_pattern(code)
        return bool(pattern and pattern.search(text))
    blocked = _blocked_set(code)
    if not blocked:
        return False
    # Strip diacritics before tokenising: a combining mark is not a word
    # character, so "الدّخول" would otherwise be split into "الد" and "خول".
    for token in T.tokens(_DIACRITICS.sub("", text)):
        normalised = _normalise(token)
        if code == "ar":
            if any(variant in blocked for variant in _arabic_variants(normalised)):
                return True
        elif normalised in blocked:
            return True
    return False


def is_blocked_word(word, code):
    """True when the word itself is profanity, so it is never taught."""
    if not word:
        return False
    if code in SUBSTRING_LANGS:
        pattern = _cjk_pattern(code)
        return bool(pattern and pattern.search(word))
    if code == "ar":
        return any(v in _blocked_set(code) for v in _arabic_variants(_normalise(word)))
    return _normalise(word) in _blocked_set(code)
