# pipeline/open - the open-licensed batch

Builds `content/library/10-open-licensed.json` and
`supabase/migrations/028_open_licensed_library.sql` from public-domain and
openly licensed sources.

    ./fetch.sh              # downloads the sources into .cache/ (needs pdftotext)
    python3 build_items.py  # writes .cache/items.json and prints the coverage table
    python3 emit.py         # writes the library file and the migration

Every item in `build_items.py` names its source file, its anchor text, its
licence and - where a text was adapted - what changed. The `SOURCES` list at the
top is the machine-readable half of `content/OPEN_LICENCES.md`.

Rules this pipeline keeps:

* No machine translation. A German item is German source text.
* No item is published without a source, a licence and (if adapted) an
  adaptation note; `content_items` enforces this with CHECK constraints.
* Levels come from the text, not from ambition: fables are A2-B1, literature is
  B2-C1, and nothing is labelled A2 because A2 would be convenient.
* Share-alike sources (Wikisource, Wikibooks) are marked in the item's licence
  field so the obligation travels with the row.

`.cache/` is disposable; `fetch.sh` rebuilds it.
