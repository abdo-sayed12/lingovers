"""Source and licence configuration for the LingoVerse curriculum pipeline.

Every imported fact in the curriculum traces back to one of the sources named
here.  Nothing is imported whose licence is unclear, and no proprietary word
list (Oxford 3000/5000 or any other) is read anywhere in this pipeline.

Sources
-------
Tatoeba sentences            CC BY 2.0 FR   https://tatoeba.org   (attribution)
Wiktionary via Kaikki        CC BY-SA 3.0   https://kaikki.org    (attribution + share-alike)
Corpus frequency             derived from Tatoeba tokens (CC BY 2.0 FR)
Level bands                  LingoVerse frequency banding, computed from the
                             corpus (see docs/CURRICULUM.md).  No CEFR word list
                             from a publisher is used.
"""

from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = Path("/tmp/lingo/data")
BUILD = Path("/tmp/lingo/build")

TATOEBA_LICENSE = "CC BY 2.0 FR"
TATOEBA_LICENSE_URL = "https://creativecommons.org/licenses/by/2.0/fr/"
TATOEBA_URL = "https://tatoeba.org/en/sentences/show/{id}"

WIKTIONARY_LICENSE = "CC BY-SA 3.0"
WIKTIONARY_LICENSE_URL = "https://creativecommons.org/licenses/by-sa/3.0/"
KAIKKI_URL = "https://kaikki.org/dictionary/{lang}/"

# LingoVerse-authored unit scaffolding (titles, can-do lines) is the only
# material here that is not imported; it carries its own licence.
# Tatoeba audio: the recordings are individually licensed and the licences are
# not interchangeable.  A product with paid plans cannot carry NonCommercial or
# NoDerivatives material, and a recording with no stated licence cannot be used
# at all.  Only these values are imported; every row keeps the value it came with.
AUDIO_ACCEPTED = {
    "CC0 1.0": "public domain dedication, no conditions",
    "CC BY 4.0": "attribution only",
    "CC BY-SA 4.0": "attribution + share-alike on the recording",
}
AUDIO_REJECTED = {
    "CC BY-NC-ND 3.0": "NonCommercial + NoDerivatives: the app sells plans",
    "CC BY-NC 4.0": "NonCommercial: the app sells plans",
    "": "no licence stated on the recording",
    "\\N": "no licence stated on the recording",
}
AUDIO_URL = "https://tatoeba.org/audio/download/{audio_id}"

ORIGINAL_LICENSE = "CC BY-NC 4.0"
ORIGINAL_LICENSE_URL = "https://creativecommons.org/licenses/by-nc/4.0/"

# code -> source details.  tatoeba = Tatoeba language code, kaikki = extract dir.
LANGUAGES = {
    "ar": dict(tatoeba="ara", kaikki="Arabic", name="العربية", spaced=False, cjk=False),
    "de": dict(tatoeba="deu", kaikki="German", name="Deutsch", spaced=True, cjk=False),
    "en": dict(tatoeba="eng", kaikki="English", name="English", spaced=True, cjk=False),
    "es": dict(tatoeba="spa", kaikki="Spanish", name="Español", spaced=True, cjk=False),
    "fr": dict(tatoeba="fra", kaikki="French", name="Français", spaced=True, cjk=False),
    "it": dict(tatoeba="ita", kaikki="Italian", name="Italiano", spaced=True, cjk=False),
    "ja": dict(tatoeba="jpn", kaikki="Japanese", name="日本語", spaced=False, cjk=True),
    "ko": dict(tatoeba="kor", kaikki="Korean", name="한국어", spaced=True, cjk=False),
    "pt": dict(tatoeba="por", kaikki="Portuguese", name="Português", spaced=True, cjk=False),
    "ru": dict(tatoeba="rus", kaikki="Russian", name="Русский", spaced=True, cjk=False),
    "tr": dict(tatoeba="tur", kaikki="Turkish", name="Türkçe", spaced=True, cjk=False),
    "zh": dict(tatoeba="cmn", kaikki="Chinese", name="中文", spaced=False, cjk=True),
}

LANGUAGE_ORDER = ["ar", "de", "en", "es", "fr", "it", "ja", "ko", "pt", "ru", "tr", "zh"]

# Level plan.  `units` units of `words` vocabulary items each, filled in
# frequency order, so the most useful words of a language come first.
LEVEL_PLAN = [
    ("A0", 6, 22),
    ("A1", 8, 40),
    ("A2", 8, 45),
    ("B1", 8, 45),
    ("B2", 8, 45),
    ("C1", 8, 45),
]
LEVELS = [p[0] for p in LEVEL_PLAN]

# Parts of speech that carry meaning worth teaching as vocabulary.  Function
# words (prepositions, conjunctions) are admitted too because a beginner needs
# them early, but they are capped so they cannot crowd out content words.
POS_ALLOWED = {
    "noun", "verb", "adj", "adv", "pron", "prep", "conj", "det", "num",
    "particle", "interj", "phrase", "postp", "article", "name",
}
POS_FUNCTION = {"prep", "conj", "det", "article", "particle", "postp", "pron"}

# A lemma needs at least this many occurrences in the corpus to be trusted as a
# real, current word.  Thin languages simply produce fewer words.
MIN_OCCURRENCES = 3
MIN_WORD_LEN = 1
MAX_WORD_LEN = 24

# Sentence filters for example sentences, dialogues and exercises.
SENT_MIN_TOKENS = 3
SENT_MAX_TOKENS = 16
SENT_MIN_CHARS = 8
SENT_MAX_CHARS = 140

# One "can do" line per language, used as unit scaffolding.  LingoVerse-authored
# (CC BY-NC 4.0), not imported; it names the unit's own target-language words.
# The two people in every unit dialogue. One female and one male voice per
# language, with names that read naturally in that language, so the listening
# screen sounds like two people talking instead of two labels. The gender is
# carried in the transcript because a name alone cannot tell the voice engine
# what to do in Japanese, Korean, Chinese, Russian or Arabic.
SPEAKERS = {
    "ar": [("سلمى", "female"), ("كريم", "male")],
    "de": [("Lena", "female"), ("Jonas", "male")],
    "en": [("Nora", "female"), ("Sam", "male")],
    "es": [("Lucía", "female"), ("Diego", "male")],
    "fr": [("Camille", "female"), ("Hugo", "male")],
    "it": [("Giulia", "female"), ("Marco", "male")],
    "ja": [("さくら", "female"), ("はると", "male")],
    "ko": [("지은", "female"), ("민준", "male")],
    "pt": [("Beatriz", "female"), ("Tiago", "male")],
    "ru": [("Анна", "female"), ("Игорь", "male")],
    "tr": [("Elif", "female"), ("Mert", "male")],
    "zh": [("小雨", "female"), ("志强", "male")],
}

CAN_DO = {
    "ar": "في هذه الوحدة تتعلّم كلمات وجملاً عن: {words}",
    "de": "In dieser Einheit lernst du Wörter und Sätze zu: {words}",
    "en": "In this unit you learn words and sentences about: {words}",
    "es": "En esta unidad aprendes palabras y frases sobre: {words}",
    "fr": "Dans cette unité, tu apprends des mots et des phrases sur : {words}",
    "it": "In questa unità impari parole e frasi su: {words}",
    "ja": "この単元では「{words}」についての単語と文を学びます。",
    "ko": "이 단원에서는 '{words}'에 관한 단어와 문장을 배웁니다.",
    "pt": "Nesta unidade você aprende palavras e frases sobre: {words}",
    "ru": "В этом уроке вы учите слова и предложения на тему: {words}",
    "tr": "Bu ünitede şunlarla ilgili kelimeler ve cümleler öğreniyorsun: {words}",
    "zh": "本单元学习与「{words}」有关的词语和句子。",
}
