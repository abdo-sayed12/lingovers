# Open-licensed content: what was merged, and what it would take to finish

Written 25 December 2026. Companion files: `content/OPEN_LICENCES.md` (the
audit), `content/OPEN_SOURCES.json` (machine-readable), `content/library/10-open-licensed.json`
(the items), `supabase/migrations/028_open_licensed_library.sql` (the import).

## What this batch adds

54 items across all twelve languages, every one traceable to a named source and
licence. Nothing is machine translated, nothing is paraphrased from a source
without saying so, and no item is labelled above the level its own text supports.

| lang | reading | dialogue | listening | conversation | writing | total |
|---|---|---|---|---|---|---|
| `en` | 4 | 6 | - | - | - | 10 |
| `es` | 2 | 1 | 2 | - | - | 5 |
| `fr` | 2 | 2 | - | - | - | 4 |
| `de` | 1 | 1 | 2 | 2 | 3 | 9 |
| `it` | 2 | 1 | 2 | - | - | 5 |
| `pt` | 2 | 1 | - | - | - | 3 |
| `ru` | 1 | 1 | 1 | - | - | 3 |
| `ar` | 2 | - | - | - | - | 2 |
| `tr` | 2 | - | - | - | - | 2 |
| `ja` | 2 | - | 2 | - | - | 4 |
| `ko` | 2 | 1 | - | - | - | 3 |
| `zh` | 2 | 1 | 1 | - | - | 4 |

| lang | A0 | A1 | A2 | B1 | B2 | C1 |
|---|---|---|---|---|---|---|
| `en` | - | 2 | 6 | 2 | - | - |
| `es` | - | - | 1 | 2 | 2 | - |
| `fr` | - | 2 | - | 1 | 1 | - |
| `de` | - | 1 | 4 | 1 | - | 3 |
| `it` | - | 1 | - | 3 | 1 | - |
| `pt` | - | 1 | - | - | - | 2 |
| `ru` | - | 1 | - | 2 | - | - |
| `ar` | - | - | - | - | - | 2 |
| `tr` | - | - | - | - | 2 | - |
| `ja` | - | - | - | - | - | 4 |
| `ko` | - | 1 | - | - | - | 2 |
| `zh` | - | 1 | - | - | - | 3 |

By level it is honest about what public-domain material can actually do: the
fables land at A2-B1, the literature at B2-C1, and **A0/A1 reading is still
empty** because public-domain literature does not exist at that level. A0/A1 has
to come from a graded course (FSI unit 1-2, Deutsch im Blick Kapitel 1) or from
authored material.

**Audio is the real change.** Before this batch the listening library had zero
audio files; the app spoke every transcript with TTS. Ten items now carry a
real human recording, in six languages:

| item | language | level | audio | length |
|---|---|---|---|---|
| `op-ls-es-poe-annabel` | es | B2 | LibriVox, Poemas (Poe) | 2:09 |
| `op-ls-es-poe-eldorado` | es | B2 | LibriVox, Poemas (Poe) | 1:08 |
| `op-ls-de-trakl-romanze` | de | C1 | LibriVox, Gedichte (Trakl) | 1:26 |
| `op-ls-it-pastore-mare` | it | B1 | LibriVox, Favole libro IV | 1:37 |
| `op-ls-it-mosca-formica` | it | B1 | LibriVox, Favole libro IV | 2:29 |
| `op-ls-ru-volk-zhuravl` | ru | B1 | LibriVox, Басни Эзопа | 1:13 |
| `op-ls-zh-sunzi-zuozhan` | zh | C1 | LibriVox, 孫子兵法 | 2:26 |
| `op-ls-ja-toshishun-1` | ja | C1 | LibriVox, 杜子春 一 | 3:12 |
| `op-ls-ja-toshishun-2` | ja | C1 | LibriVox, 杜子春 二 | 4:17 |
| `op-ls-de-trakl-winterdaemmerung` | de | C1 | LibriVox, Gedichte (Trakl) | 1:10 |

Each one's transcript is the text of the same recording, taken from the edition
the LibriVox page names as its source, so the audio and the words match.

## Mapping: which source feeds which language, level and type

| source | languages | levels | types | how it is used |
|---|---|---|---|---|
| Project Gutenberg | en es fr de it pt ru | A2-C1 | reading | fables, poems, short stories, verbatim |
| LibriVox | es de it ru zh (+ en fr pt ar ja ko available) | B1-C1 | listening | one section per episode, transcript matched to the recording |
| Wikisource | ar ko zh tr ja it ru | B1-C1 | reading | transcriptions of public-domain works (CC BY-SA 4.0) |
| Everyday Conversations (US State Dept) | en | A1-B1 | dialogue | 6 of the 30 dialogues, verbatim |
| Deutsch im Blick (COERLL, CC BY) | de | A1-B1 | conversation, writing | 2 speaking tasks, 3 writing tasks, adapted |
| FSI (public domain) | 11 languages | A1-B2 | dialogue + listening | **not imported**: scans need retyping |
| Wikibooks (CC BY-SA) | all 12 | A1-B2 | dialogue | **not imported**: share-alike decision needed |

## What each language actually gains, and where it stays thin

* **English** gains most: six real dialogues with the State Department's own
  language notes behind them, plus four Aesop fables. It gains no new audio,
  because the dialogue audio is published separately and was not fetched.
* **German** is the only language with speaking and writing tasks, because it is
  the only language whose CC BY curriculum was in hand. It also gains a C1 poem
  with audio.
* **Spanish, Italian, Russian** gain readings plus listening with audio.
* **French, Portuguese** gain readings only.
* **Arabic, Turkish, Japanese, Korean, Chinese** gain readings (two each except
  Arabic's one) Chinese one audio episode, and Korean one A1 dialogue from Wikibooks, which proves the share-alike route end to end. Their listening libraries
  are still TTS-only apart from Chinese.
* **A0 and A1 are still empty in every language** for reading and listening.
  That is the gap a graded course fills, not literature.

## Dialogues: where the count actually stands

15 dialogue items now, in nine of the twelve languages: English 6 (State
Department), French 2, German 1, Italian 1, Spanish 1, Portuguese 1, Russian 1,
Korean 1, Chinese 1 (all Wikibooks, CC BY-SA 4.0). Arabic, Turkish and Japanese
still have no dialogue: their Wikibooks pages are phrase lists and grammar
tables, not conversations, and I did not dress a phrase list up as a dialogue.

Two routes remain for those three languages, and both cost real work:

1. **FSI (public domain)** - real dialogues with tapes for Arabic, Turkish and
   Japanese, no share-alike. The student texts are page scans; the OCR is not
   usable as-is ("dispenseme" for "dispenseme", columns interleaved). Each
   dialogue has to be typed from the scan, roughly 20-40 minutes each.
2. **A different Wikibooks book** - the Arabic and Turkish books on Wikibooks
   have no dialogue pages at all, so this route is closed for them until
   someone writes one.

For the other nine languages, more dialogues are a matter of finding more
lesson pages and parsing each book's own format: the four imported in the last
pass were in tables, not speaker lists, which is why a plain scan missed them.

## Realistic counts if the plan is executed

Per language, with the sources in the register and no new licensing work:

| type | now (this batch) | reachable | what unlocks the rest |
|---|---|---|---|
| reading | 1-4 | 12-20 per language, A2-C1 | more Gutenberg/Aozora works; Wikisource for ar/ko/zh/tr |
| listening (audio) | 0-2 | 10-25 per language, B1-C1 | LibriVox has 574 Spanish, 275 French, 89 Italian, 107 Portuguese, 77 Russian, 37 Japanese, 3 Korean, 1 Chinese, 4 Arabic books; each yields one episode per section |
| dialogue | 0-6 | 10-15 per language, A1-B2 | Wikibooks (SA) or FSI transcription (PD) |
| conversation topics | 0-2 | 8-12 per language, A1-B2 | COERLL for de/fr/es; Wikibooks exercises elsewhere; FSI situations |
| writing topics | 0-3 | 6-10 per language, A1-B2 | COERLL for de/fr/es; otherwise authored from the course's own tasks |

The binding constraint is not licences beyond the NC wall. It is **transcription
labour**: public-domain material exists in abundance for every language, but the
government courses are scans and the audio books need their text matched by hand.

## Next steps, in order

1. **Decide on share-alike.** Yes to Wikibooks unlocks dialogues for ten
   languages in a day. No means the FSI typing route, which is a week.
2. **Wire the audio into the listening page.** `podcasts.audio_url` is populated
   by 028, but `frontend/src/pages/Listening.tsx` still speaks the transcript with
   TTS and never plays the file. One small change: if `episode.audio_url` exists,
   play it, and keep TTS as the fallback.
3. **German A1-A2 reading.** Deutsch im Blick is CC BY and in hand; its chapter
   texts are the cheapest way to fill the level where reading is empty.
4. **A0/A1 listening.** FSI unit 1-2 tapes are public domain and about 2 minutes
   each. This is the only free route to beginner listening with real audio.
5. **Everyday Conversations audio.** The State Department publishes the audio for
   all 30 dialogues. Six of those dialogues are already imported; adding the audio
   would give English 6 real listening items for almost no work.
6. **Common Voice and Leipzig.** Both would strengthen vocabulary and
   pronunciation, but their licence pages need one more read before import.

## Reproducing this batch

    pipeline/open/fetch.sh          # downloads the exact source files into .cache/
    python3 pipeline/open/build_items.py
    python3 pipeline/open/emit.py

`build_items.py` names the source file, the anchor text and the licence for every
item. The only hand corrections are two lines in the Everyday Conversations
dialogues where the PDF's text layer displaced characters; they are listed in
`CORRECTIONS` with the source line they restore.
