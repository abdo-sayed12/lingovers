"""Run the whole curriculum pipeline.

    python3 pipeline/run.py vocab      # Tatoeba + Kaikki  -> build/<lang>/vocab.jsonl
    python3 pipeline/run.py units      # vocab + corpus    -> build/<lang>/units.jsonl
    python3 pipeline/run.py exercises  # units             -> build/<lang>/exercises.jsonl
    python3 pipeline/run.py emit       # everything        -> supabase/migrations/012_curriculum_seed.sql
    python3 pipeline/run.py all

`build/` is scratch space (see config.py); the only artefacts that belong in the
repository are the generated migration and the documents under content/curriculum/.
"""

import json
import sys
import time

import config as C


def main(argv):
    steps = argv[1:] or ["all"]
    if "all" in steps:
        steps = ["vocab", "units", "exercises", "emit"]
    for step in steps:
        t0 = time.time()
        if step == "vocab":
            import vocab
            for code in C.LANGUAGE_ORDER:
                print(code, json.dumps(vocab.build(code), ensure_ascii=False), flush=True)
        elif step == "units":
            import units
            for code in C.LANGUAGE_ORDER:
                print(code, units.build(code), flush=True)
        elif step == "exercises":
            import exercises
            for code in C.LANGUAGE_ORDER:
                print(code, exercises.build(code), flush=True)
        elif step == "emit":
            import emit
            path = C.ROOT / "supabase" / "migrations" / "012_curriculum_seed.sql"
            print(json.dumps(emit.emit(path), ensure_ascii=False), flush=True)
        else:
            raise SystemExit(f"unknown step: {step}")
        print(f"[{step}] {time.time() - t0:.0f}s", flush=True)


if __name__ == "__main__":
    main(sys.argv)
