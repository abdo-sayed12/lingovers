# Curriculum attribution and licence terms

The curriculum in migration `012_curriculum_seed.sql` is built from two open
sources. This file states what each one requires, how the requirement is met in
the database, and what was deliberately left out.

## Tatoeba - CC BY 2.0 FR

Every example sentence in `curriculum_vocab.example_sentence`, every sentence
inside a unit's reading text or dialogue, and every `fill_blank`, `listening` and
`sentence_build` prompt comes from the Tatoeba sentence corpus.

* Licence: Creative Commons Attribution 2.0 France -
  https://creativecommons.org/licenses/by/2.0/fr/
* Requirement: attribution to Tatoeba and its contributors, and a link to the
  licence. No warranty is given by the licensor.
* How it is met: each row stores `license = 'CC BY 2.0 FR'` and
  `license_url`, and the Tatoeba sentence id in `example_sentence_id` or in
  `payload.sentence_id`, which resolves to
  `https://tatoeba.org/en/sentences/show/<id>`. Unit texts keep the full id list in
  `content_items.body.sentence_ids`.
* The app must show that attribution wherever it shows the sentence. A page
  footer or an "about this sentence" link that names Tatoeba and points at the
  sentence id satisfies it.
* Frequency ranks in this curriculum are derived from Tatoeba sentences, so they
  are a derivative of the same corpus and carry the same attribution.

## Wiktionary, through the Kaikki extracts - CC BY-SA 3.0

Lemmas, parts of speech, IPA transcriptions and glosses in `curriculum_vocab`,
and the word side of every `multiple_choice` exercise, come from Wiktionary
entries extracted by Kaikki.

* Licence: Creative Commons Attribution-ShareAlike 3.0 Unported -
  https://creativecommons.org/licenses/by-sa/3.0/
* Requirements: attribution, a link to the licence, an indication of changes, and
  share-alike: a derivative database distributed publicly must be offered under
  the same licence.
* How it is met: each row stores `license = 'CC BY-SA 3.0'` and `license_url`,
  `source_title` names the Wiktionary entry, and `source_url` points at the Kaikki
  extract. The pipeline reduces each entry to a lemma, part of speech, IPA and at
  most two gloss lines, which is a change and is recorded as such here.
* **Share-alike applies to the vocabulary table.** If the curriculum vocabulary is
  published as an open data set, that table must be published under CC BY-SA 3.0
  (or a compatible licence) with the attribution above. Shipping it inside the app
  as course content is distribution: keep the attribution visible and keep this
  file in the repository.

## Tatoeba audio - CC BY 4.0, CC BY-SA 4.0 and CC0 1.0 only

Some sentences in the curriculum also carry a human recording, referenced by URL
in `curriculum_vocab.example_audio_url` and `curriculum_exercises.audio_url`, with
the recording's own licence in `example_audio_license` / `audio_license`.

Only three licence values are imported:

* `CC BY 4.0` - attribution. 3,153 vocabulary examples carry it.
* `CC BY-SA 4.0` - attribution plus share-alike **on the recording**: if the audio
  is redistributed, the recording stays under CC BY-SA. 1,033 examples carry it.
* `CC0 1.0` - public domain dedication, no conditions. 30 examples carry it.

Refused, and why:

* `CC BY-NC-ND 3.0` (949,818 recordings) - NonCommercial and NoDerivatives; the
  app sells plans.
* `CC BY-NC 4.0` (167,360) - NonCommercial.
* no licence stated (75,408) - nothing to rely on.

The filter lives in `pipeline/audio.py` and runs before sentence selection, so a
refused recording cannot appear in a row. Attribution for a recording is stored
next to it (`example_audio_attribution`), which is the Tatoeba user's profile URL
from the export; the app should show it with the player.

## LingoVerse-authored scaffolding - CC BY-NC 4.0

Unit titles, the one-line "can do" sentence per unit (`CAN_DO` in
`pipeline/config.py`), the level bands and the pipeline code are LingoVerse's own
work, under the licence the existing content library already uses:
CC BY-NC 4.0, https://creativecommons.org/licenses/by-nc/4.0/

## What was not used, and why

* **No proprietary word list.** Oxford 3000/5000, publisher CEFR lists, and any
  other closed vocabulary list are never read by this pipeline. The level bands are
  computed from the Tatoeba corpus instead.
* **No paid course content.** Nothing from a commercial course, textbook or
  subscription service is imported, quoted or paraphrased.
* **No machine translation.** There is no translation step in the pipeline. A
  German sentence in a German unit is a German sentence someone wrote; it was not
  produced by translating English, and no English curriculum was translated into
  the other eleven languages.
* **No non-commercial conversational corpus.** DailyDialog and similar dialogue
  corpora are CC BY-NC-SA 4.0. The app has paid plans, so they are out. That is
  why unit dialogues are assembled from Tatoeba sentences rather than taken from a
  real dialogue corpus.
* **No unclear licences.** If the licence of a source was not clear, the source was
  not used. A row without a licence cannot exist: `license` is `NOT NULL` on
  `curriculum_units`, `curriculum_vocab` and `curriculum_exercises`, and the
  `content_items` constraints reject an unpublished provenance.

## Reproducing the data

    cd pipeline
    python3 run.py vocab units exercises emit

`pipeline/config.py` records the download URLs and the licence strings used for
each source. Re-running the pipeline regenerates
`supabase/migrations/012_curriculum_seed.sql` from the same public sources.
