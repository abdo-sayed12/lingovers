# LingoVerse curriculum v1

A curriculum for all twelve languages the app supports: `ar de en es fr it ja ko pt ru tr zh`,
levels A0 to C1, built from openly licensed data by the pipeline in `pipeline/`.

Each language has its own curriculum built from that language's own sources. A
German unit is made of German sentences, a Turkish unit of Turkish sentences.
Nothing in this seed is an English curriculum translated twelve ways: there is no
machine translation in the pipeline at all, and no sentence in the seed was
produced by translating another language's sentence.

## What a unit contains

A unit is one row in `curriculum_units`, keyed by language, level and unit number,
and it holds:

* **Vocabulary** (`curriculum_vocab`) - the word, its part of speech, its IPA when
  Wiktionary has one, its English gloss, its corpus frequency rank and count, and
  one example sentence from Tatoeba with the sentence id.
* **A text and a dialogue** (`content_items`, categories `reading` and `dialogue`,
  slug `cv1-<lang>-<level>-u<NN>-reading` / `-dialogue`) - assembled from Tatoeba
  sentences that use the unit's words. The sentence ids are kept in
  `body.sentence_ids`.
* **Exercises** (`curriculum_exercises`) - four kinds: `multiple_choice`,
  `fill_blank`, `listening`, `sentence_build`. Instructions are stored as keys
  (`choose_meaning`, `choose_word`, `fill_blank`, `type_what_you_hear`,
  `build_sentence`) so the app localises the wording, not the curriculum.

Words are ordered by how often they occur in that language's Tatoeba corpus, so
the most useful words of a language come first, and each level's band continues
where the previous one stopped.

## What is in the database

Counted with SQL against the schema built from this repository's own migrations,
not estimated:

| measure | count |
| --- | --- |
| units | 535 |
| vocabulary items | 21847 |
| exercises | 37361 |
| unit texts and dialogues | 1058 |
| distinct Tatoeba sentences used as vocabulary examples | 19565 |
| Tatoeba sentence references inside unit texts | 9502 |
| vocabulary items with IPA | 20313 of 21847 |
| vocabulary items with an example sentence | 20823 of 21847 |

Exercises by kind: multiple choice 21847, fill in the blank
7050, listening 4232, sentence building 4232.

Rows by licence: CC BY-SA 3.0 43694 (Wiktionary material),
CC BY 2.0 FR 17107 (Tatoeba material).

### Per language

| code | language | units | words | exercises | texts + dialogues |
| --- | --- | --- | --- | --- | --- |
| `ar` | Arabic | 46 | 1892 | 3217 | 92 |
| `de` | German | 46 | 1892 | 3116 | 92 |
| `en` | English | 46 | 1835 | 3187 | 92 |
| `es` | Spanish | 46 | 1891 | 3252 | 92 |
| `fr` | French | 46 | 1885 | 3252 | 92 |
| `it` | Italian | 46 | 1890 | 3238 | 92 |
| `ja` | Japanese | 46 | 1892 | 3268 | 92 |
| `ko` | Korean | 29 | 1127 | 1882 | 58 |
| `pt` | Portuguese | 46 | 1888 | 3249 | 92 |
| `ru` | Russian | 46 | 1892 | 3268 | 92 |
| `tr` | Turkish | 46 | 1873 | 3167 | 92 |
| `zh` | Chinese | 46 | 1890 | 3265 | 92 |

### Units per level

Cells read `units / words`.

| code | A0 | A1 | A2 | B1 | B2 | C1 |
| --- | --- | --- | --- | --- | --- | --- |
| `ar` | 6u / 132w | 8u / 320w | 8u / 360w | 8u / 360w | 8u / 360w | 8u / 360w |
| `de` | 6u / 132w | 8u / 320w | 8u / 360w | 8u / 360w | 8u / 360w | 8u / 360w |
| `en` | 6u / 127w | 8u / 315w | 8u / 349w | 8u / 346w | 8u / 351w | 8u / 347w |
| `es` | 6u / 132w | 8u / 320w | 8u / 360w | 8u / 360w | 8u / 359w | 8u / 360w |
| `fr` | 6u / 132w | 8u / 319w | 8u / 360w | 8u / 358w | 8u / 360w | 8u / 356w |
| `it` | 6u / 132w | 8u / 320w | 8u / 358w | 8u / 360w | 8u / 360w | 8u / 360w |
| `ja` | 6u / 132w | 8u / 320w | 8u / 360w | 8u / 360w | 8u / 360w | 8u / 360w |
| `ko` | 6u / 132w | 8u / 320w | 8u / 360w | 7u / 315w | — | — |
| `pt` | 6u / 132w | 8u / 318w | 8u / 360w | 8u / 360w | 8u / 359w | 8u / 359w |
| `ru` | 6u / 132w | 8u / 320w | 8u / 360w | 8u / 360w | 8u / 360w | 8u / 360w |
| `tr` | 6u / 131w | 8u / 318w | 8u / 358w | 8u / 353w | 8u / 356w | 8u / 357w |
| `zh` | 6u / 132w | 8u / 320w | 8u / 360w | 8u / 360w | 8u / 360w | 8u / 358w |

## Human audio

Tatoeba volunteers have recorded sentences, and where a recording is licensed so
that a product with paid plans can carry it, the curriculum uses it: the pipeline
chooses audio-bearing sentences first when it picks a vocabulary example and when
it assembles a unit's text and dialogue, and stores the recording on the row.
`curriculum_vocab.example_audio_url` and `curriculum_exercises.audio_url` are
`https://tatoeba.org/audio/download/<audio id>`, next to the licence of that
recording. NULL means there is no usable recording and the app falls back to its
neural voice.

### Licences: what was accepted and what was refused

The recordings are licensed one by one. The export holds 1,241,049 of them:

| licence | recordings | used? |
| --- | --- | --- |
| CC BY-NC-ND 3.0 | 949,818 | no - NonCommercial and NoDerivatives |
| CC BY-NC 4.0 | 167,360 | no - NonCommercial |
| no licence stated | 75,408 | no - nothing to rely on |
| CC BY 4.0 | 41,407 | yes - attribution |
| CC BY-SA 4.0 | 6,424 | yes - attribution + share-alike on the recording |
| CC0 1.0 | 632 | yes - public domain dedication |

That leaves **48,329 usable recordings, 3.9% of Tatoeba's audio**. The rejected
NonCommercial and NoDerivatives recordings are dropped in `pipeline/audio.py`
before any sentence is chosen, so a refused recording cannot reach a row.

### Coverage, measured per language

Vocabulary example sentences and the sentences inside unit texts and dialogues:

| code | language | vocabulary examples with audio | unit-text sentences with audio |
| --- | --- | --- | --- |
| `ar` | Arabic | 0 / 1892 (0%) | 0 / 804 (0%) |
| `de` | German | 953 / 1892 (50%) | 649 / 768 (85%) |
| `en` | English | 1703 / 1835 (93%) | 796 / 828 (96%) |
| `es` | Spanish | 37 / 1891 (2%) | 42 / 828 (5%) |
| `fr` | French | 446 / 1885 (24%) | 491 / 828 (59%) |
| `it` | Italian | 609 / 1890 (32%) | 548 / 826 (66%) |
| `ja` | Japanese | 3 / 1892 (0%) | 4 / 828 (0%) |
| `ko` | Korean | 0 / 1127 (0%) | 0 / 518 (0%) |
| `pt` | Portuguese | 12 / 1888 (1%) | 8 / 828 (1%) |
| `ru` | Russian | 453 / 1892 (24%) | 416 / 828 (50%) |
| `tr` | Turkish | 0 / 1873 (0%) | 0 / 790 (0%) |
| `zh` | Chinese | 0 / 1890 (0%) | 0 / 828 (0%) |

Overall 4,216 of 21,847 vocabulary examples (19%) and 4,682 of 37,361 exercises
(13%) carry a human recording; 1,619 of the 4,232 listening exercises do.

English, German, Italian, French and Russian are usable: the recorded sentences
there are exactly the short common ones the curriculum wants. Spanish, Portuguese
and Japanese are near zero. **Arabic, Korean, Turkish and Chinese have no usable
recording at all** - not because they were skipped, but because every recording in
those languages is NonCommercial, NoDerivatives or unlicensed. Those four
languages run entirely on the neural voice until someone records them or a
licensed audio library is bought.

## How the app reads it: the roadmap, per language

`cefr_units` is what the Roadmap page reads, and since migration 013 it is a
per-language table, the same way stories, podcasts and progress already were:
`language_code` is part of its key, and every curriculum unit has exactly one row
there, linked back through `curriculum_slug`. One row per unit per language, 535 in
total, matching `curriculum_units` language by language (ar 46, de 46, en 46,
es 46, fr 46, it 46, ja 46, ko 29, pt 46, ru 46, tr 46, zh 46).

`xp_reward` follows the levels 010 set: A0 40, A1 45, A2 50, B1 60, B2 65, C1 75.

Progress had to change with it. The old formula counted every unit in the
database, which with twelve languages would have made each learner's percentage
about twelve times too small - a learner who finished two of six English A0 units
would have read 3% instead of 33%. Migration 013 replaces it with
`public.language_progress_percent(user, language)` and
`public.recalculate_language_progress(user, language)`, which count only the
learner's language and keep the weights and scope `lib/progress.ts` already used
(unit 20, story 20, podcast 15; one level, capped at the level stored on the row).
The app calls the function to write the stored number, so the database and the UI
cannot drift apart on the formula.

Checked on an empty database with a simulated learner: two of six English A0 units
reads 33%, three of six German A0 units reads 50% in German at the same time, and
one of six Arabic A0 units reads 17% for a second learner. Re-running 013 changes
no count and no percentage.

## The reading and listening libraries

The app's Reading and Listening screens read `stories` and `podcasts`, while the
content library shipped in 007 wrote `content_items`. Nothing copied one into the
other, so both libraries were empty on a fresh database and the progress formula
had nothing to count outside the units. Migration 014 copies the 007 library
across, keeping the shapes the app already reads:

| content_items | becomes | rows |
| --- | --- | --- |
| `reading` (body.chapters) | a story, chapters copied as chapters | 12 |
| `dialogue` (body.turns) | a story, turns joined into one chapter, genre `dialogue` | 12 |
| `listening` (body.turns + body.quiz) | a podcast episode, turns as transcript, quiz as the episode quiz | 2 |

Two per language of reading and dialogue material, so every language has a
reading library. `writing_topic` and `conversation_topic` are prompts, not library
items, and stay in `content_items`.

014 also adds two columns the Reading screen already selects and the schema never
had (`stories.slug`, `stories.audio_minutes`), and makes `podcasts.quiz` default to
an object, because Listening.tsx reads `episode.quiz.correct` rather than an array.

With the libraries populated, the certificate arithmetic works the way
`lib/progress.ts` describes. In English at A0: six units at 20, two stories at 20
and one podcast at 15 is 175 weight; finishing the six units alone reads 69%, below
the 80% threshold, and finishing the units plus the two stories reads 91%. In a
language with no episode it is 160 weight, so units alone read 75% and units plus
stories 100%.

### The listening library is genuinely thin, and this is a content gap

007 wrote two listening items in total: one Arabic, one English. So the Listening
screen has an episode in Arabic and English and nothing in the other ten languages.
That is not a mapping failure - there is no other listening material in
`content_items` to copy.

The obvious candidate to fill it, the curriculum's 529 unit dialogues, must not go
in without a decision: progress counts *every* podcast of a language (weight 15)
against *one level's* units (weight 20 each), so adding 46 episodes per language
would put 690 weight against a level's 120 and drop a learner who finished every
A0 unit from 69% to 14%. Making those episodes count would mean changing the
progress model, which is exactly what 014 was told not to touch. The honest fix is
to write real listening content, or to decide separately that the progress formula
should be level-scoped for stories and podcasts too.

## Progress is measured inside one level

Migration 015 scopes all three tracks - units, stories and podcasts - to the level
the learner is working through: the highest level in which they completed a unit,
never above the level stored on their row. Before it, stories and podcasts were
counted across the whole language, so adding library content would have lowered
everyone's percentage. That is the bug 015 removes; the 80% certificate threshold
is unchanged.

`public.language_progress(user, language)` returns the whole answer as jsonb -
scope level, percentage, weights, and per-track done/total - and the percentage and
recalculation functions are thin wrappers over it, so the number the app shows, the
number the database stores and the explanation next to the bar cannot disagree.
`lib/progress.ts` filters the same three tracks the same way.

Checked on an empty database with simulated learners:

| learner | completed | reads |
| --- | --- | --- |
| A, English A0 | all 6 A0 units | 100% |
| B, English A0 | 3 of 6 A0 units | 50% |
| C, German A1 | all 8 A1 units + the A1 story | 100% |

Then five stories and five podcasts were added at B2, a level none of them had
reached: A stayed at 100%, B at 50%, C at 100%. A bigger library no longer moves
anyone's number.

## The listening library

016 turns the curriculum's own unit dialogues into podcast episodes: 529 of them,
one per unit whose dialogue has at least four turns, with the dialogue as the
transcript, the opening line as the title, a duration at 150 words per minute, and
a quiz generated from the transcript - "which line appears in this dialogue?", with
three distractor lines from other dialogues at the same language and level and the
correct answer placed by a stable hash. The one piece of copy the migration adds is
that question, written once per language.

| language | episodes | per level |
| --- | --- | --- |
| ar | 45 | A0 6, A1 8, A2 7, B1 8, B2 8, C1 8 |
| de | 43 | 3 units had a dialogue shorter than four turns |
| en | 46 | 6 8 8 8 8 8 |
| es | 46 | 6 8 8 8 8 8 |
| fr | 46 | 6 8 8 8 8 8 |
| it | 46 | 6 8 8 8 8 8 |
| ja | 46 | 6 8 8 8 8 8 |
| ko | 29 | 6 8 8 7 (the language stops at B1) |
| pt | 46 | 6 8 8 8 8 8 |
| ru | 46 | 6 8 8 8 8 8 |
| tr | 44 | 2 units had a dialogue shorter than four turns |
| zh | 46 | 6 8 8 8 8 8 |

Every episode carries four distinct options, a correct index inside the array, and
a correct answer that really is a line of its transcript - checked with SQL over all
529. Nothing is padded: a unit whose dialogue is too short simply has no episode,
and the table above names the languages where that happens.

With the libraries in place the certificate arithmetic works as designed. English
A0 is six units at 20 plus six episodes at 15 (no A0 stories yet): finishing the
units alone reads 57%, finishing units and episodes reads 100%.

### Known quality limit of the episodes

The transcripts are the assembled corpus dialogues from 012, so they read as
selected sentences rather than scripted conversations. That is a content problem,
not a data problem: it needs authored dialogues, which is the same open question
the dialogue section above describes. The speakers themselves are named, with a
gender and a timestamp per turn (see "The two people in every dialogue").

## Language a beginner course must not teach

The corpus is ordinary internet writing, so sentences were filtered before they
could become material. `pipeline/offensive.py` holds a short, blunt list of clear
profanity and slurs per language, and it is applied to vocabulary lemmas, English
glosses and every candidate sentence - so a word, its definition, an example, a
reading text, a dialogue turn and an exercise are all covered.

Matching is by whole token, not substring, because the two obvious substring
failures are real ones:

* Arabic الدخول ("entering") contains خول, a slur. Combining marks are not word
  characters, so a regex boundary matched inside the word; the filter strips
  diacritics and compares the whole token, and also checks the token with Arabic
  article and conjunction prefixes stripped, so والشرموط is caught while الدخول is
  left alone.
* Turkish sık ("dense") is one letter from a rude word, and Portuguese "Foda-se"
  is one hyphen away from "foda". Turkish stays whole-token; Portuguese clitics are
  listed explicitly.

Chinese, Japanese and Korean are substring matches because those languages do not
separate words the way the others do - Korean attaches endings, so 씨발 appears as
씨발놈아.

Measured on the shipped seed with a deliberately loose substring scan, so a hit
means "worth a human look" rather than "profanity":

| where | hits | verdict |
| --- | --- | --- |
| unit texts and dialogues | 0 | - |
| listening episodes | 0 | - |
| vocabulary examples | 1 | Italian "bastardino", a mongrel dog, not profanity |
| exercises | 4 | glosses containing "trafficking", "skyscraper", "scrap", "fickleness" |

The 57 vocabulary examples and 15 episodes that a first pass found were removed by
regenerating the curriculum: the blocked words and sentences never reached the seed.

## The two people in every dialogue

Each language has a fixed pair of speakers - one female, one male - with names that
read naturally in that language: Nora and Sam in English, Lena and Jonas in German,
سلمى and كريم in Arabic, さくら and はると in Japanese, 지은 and 민준 in Korean, and
so on. Every dialogue turn carries the speaker's name, an explicit `gender`, and a
spoken timestamp, so the listening screen reads like two people talking and the two
voices are actually different. The gender is in the data because a name alone
cannot tell the voice engine what to do in Japanese, Korean, Chinese, Russian or
Arabic, where the app's name-based guess would have given every episode two male
voices.

## Where the open data runs thin

* **Korean.** Tatoeba holds only 15,953 Korean sentences, and only 1,127 words
  clear the three-occurrence threshold. The language therefore stops at B1 with
  29 units instead of 46, and B2 and C1 are empty. They are empty on purpose: the
  alternative is padding with words nobody uses.
* **Arabic.** 68,887 Tatoeba sentences and a smaller Wiktionary extract give
  enough words for every level, but Arabic morphology is the hardest to measure
  by surface form, and a handful of personal names (سامي, ليلى) survive the name
  filter because their Wiktionary sense is an ordinary noun. Treat the Arabic
  word list as the roughest of the twelve.
* **A few units have no text.** 6 of 535 units had fewer than
  four usable Tatoeba sentences once the unit's words were applied, so they carry
  vocabulary and exercises but no reading text and no dialogue.
* **Dialogues are assembled, not written.** See "Known limits" below.

## Sources and licences

| source | what it provides | licence |
| --- | --- | --- |
| Tatoeba sentence corpus | every example sentence, every sentence in a unit text or dialogue, the frequency counts | CC BY 2.0 FR |
| Wiktionary, via the Kaikki extracts | lemmas, parts of speech, IPA, glosses, inflected forms | CC BY-SA 3.0 |
| LingoVerse | unit titles, the one-line "can do" sentence per unit, level banding | CC BY-NC 4.0 |

Attribution, share-alike terms and the list of what was deliberately excluded are
in `content/curriculum/ATTRIBUTION.md`. Every row in every table carries
`source_title`, `source_url`, `license` and `license_url`; the `license` column is
`NOT NULL` on all three curriculum tables, so an item without a licence cannot be
inserted.

## Level bands

No publisher's word list is used. Levels are LingoVerse frequency bands computed
from the corpus: words are ranked by corpus count, and the ranked list is cut into
the plan below. A0 is the top 132 words, A1 continues to 452, A2 to
812, and so on.

| level | units | words per unit | words in band |
| --- | --- | --- | --- |
| A0 | 6 | 22 | 132 |
| A1 | 8 | 40 | 320 |
| A2 | 8 | 45 | 360 |
| B1 | 8 | 45 | 360 |
| B2 | 8 | 45 | 360 |
| C1 | 8 | 45 | 360 |

This is a defensible ordering, not a validated CEFR alignment: no open CEFR word
list with a clear licence exists, and the proprietary ones (Oxford 3000/5000 and
similar) are exactly what this pipeline must not touch. If a licensed CEFR list
is bought later, the banding in `pipeline/config.py` is the single place to change.

## The pipeline

    pipeline/config.py      languages, sources, licences, level plan
    pipeline/vocab.py       Kaikki + Tatoeba  ->  build/<lang>/vocab.jsonl
    pipeline/units.py       vocab + corpus    ->  build/<lang>/units.jsonl
    pipeline/exercises.py   units             ->  build/<lang>/exercises.jsonl
    pipeline/emit.py        everything        ->  supabase/migrations/012_curriculum_seed.sql
    pipeline/run.py         the four steps above in order

Run it:

    cd pipeline
    python3 run.py vocab units exercises emit

`pipeline/config.py` points `DATA` at the downloaded sources and `BUILD` at
scratch space; neither belongs in the repository. Downloads (all public):

    https://downloads.tatoeba.org/exports/per_language/<code>/<code>_sentences.tsv.bz2
    https://kaikki.org/dictionary/<Language>/kaikki.org-dictionary-<Language>.jsonl.gz

### How the steps work

1. **Vocabulary.** Read the Kaikki extract, keep entries with a real gloss, drop
   inflected-form entries, proper names, acronyms and entries with digits. Count
   how often each lemma (or one of its inflected forms) occurs in the Tatoeba
   corpus. Matching is case-sensitive, so the name "Tom" does not count as the
   noun "tom". Rank by count and cut into level bands.
2. **Units.** Take one level's words, count which of them appear in the same
   Tatoeba sentences, and cluster greedily on that co-occurrence: a unit is a
   group of words the corpus uses together. The unit title names the unit with its
   own most frequent content words.
3. **Texts.** For each unit, pick the shortest usable Tatoeba sentences that
   contain its words. The reading text is those sentences in length order; the
   dialogue alternates a question sentence with the answer sentence that shares
   the most words with it.
4. **Exercises.** Multiple choice from the word and its gloss with distractors
   from the same level and part of speech; fill in the blank by replacing the word
   in its example sentence; listening is a Tatoeba sentence the app speaks through
   its existing TTS; sentence building shuffles the words (or the two-character
   chunks for Chinese and Japanese) of a Tatoeba sentence.

### Extending it

* **A new language**: add one entry to `LANGUAGES` in `config.py` (Tatoeba code,
  Kaikki directory, script flags) and one "can do" line in `CAN_DO`, then run the
  four steps. Nothing else is language-specific.
* **More words per level**: change `LEVEL_PLAN`; every downstream step follows.
* **More exercise kinds**: add a branch in `exercises.py`. The table's `kind`
  check constraint is the only other place to touch, in migration 011.
* **A better conversational source**: unit dialogues are the weakest part. A
  corpus of real dialogues with a licence that allows commercial use would replace
  `units.build_unit_texts` without touching anything else.

## Known limits

* **Unit dialogues are assembled from corpus sentences, not scripted.** They are
  native sentences, never machine-translated, every turn carries its Tatoeba id,
  and each answer is chosen for the words it shares with the question - but a
  reader can tell they are selected rather than written. The open conversational
  corpora that would fix this (DailyDialog and similar) are CC BY-NC-SA, which the
  app's paid plans rule out.
* **Glosses are English.** The material a learner studies is in the target
  language; the bridge gloss is Wiktionary's English definition. A second gloss
  language needs another licensed source, not a translation of this one.
* **Surface-form frequency undercounts inflected languages.** German, Russian,
  Turkish and Arabic lemmas are counted through their Wiktionary forms, so a word
  with many irregular forms can rank lower than its real usefulness.
* **A gloss can be the wrong sense.** The gloss is the Wiktionary entry's first
  non-obsolete sense. For a homograph the corpus count and the gloss can disagree:
  Japanese 現れ is glossed "sign" from its first sense while the sentences use it as
  "appearance". Fixing this properly means sense-disambiguated corpus data, which
  is not openly available.
* **Audio is a reference, not a file.** Listening exercises carry the sentence
  text and, when one exists, the URL of a human recording; the app's TTS route
  speaks the rest at play time. Nothing is downloaded into the repository.
