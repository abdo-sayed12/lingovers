"""Human recordings from Tatoeba, filtered to licences a paid product can carry.

Tatoeba's recordings are licensed one by one by the volunteer who made them.
The export `sentences_with_audio.csv` states the licence per recording:
columns are sentence id, audio id, user name, licence, attribution url.

Only the licences in config.AUDIO_ACCEPTED are loaded.  Everything else -
NonCommercial, NoDerivatives, and the 75k recordings with no stated licence -
is dropped here, before any sentence is chosen, so a rejected recording can
never end up referenced by a curriculum row.
"""

import config as C

_INDEX = None


def load():
    """sentence id -> {audio_id, license, attribution, url} for usable audio."""
    global _INDEX
    if _INDEX is not None:
        return _INDEX
    index = {}
    path = C.DATA / "sentences_with_audio.csv"
    if not path.exists():
        _INDEX = index
        return index
    with open(path, encoding="utf-8", errors="replace") as fh:
        for line in fh:
            parts = line.rstrip("\n").split("\t")
            if len(parts) < 5:
                continue
            sid, audio_id, user, licence, attribution = parts[0], parts[1], parts[2], parts[3], parts[4]
            if not sid.isdigit() or not audio_id.isdigit():
                continue
            if licence not in C.AUDIO_ACCEPTED:
                continue
            index[int(sid)] = dict(
                audio_id=int(audio_id),
                license=licence,
                attribution=attribution or (f"Tatoeba audio by {user}" if user else "Tatoeba audio"),
                url=C.AUDIO_URL.format(audio_id=audio_id),
            )
    _INDEX = index
    return index


def for_sentence(sid):
    return load().get(int(sid))


def licence_census():
    """How many recordings exist under each licence, accepted or not."""
    counts = {}
    path = C.DATA / "sentences_with_audio.csv"
    if not path.exists():
        return counts
    with open(path, encoding="utf-8", errors="replace") as fh:
        for line in fh:
            parts = line.rstrip("\n").split("\t")
            if len(parts) < 4:
                continue
            counts[parts[3]] = counts.get(parts[3], 0) + 1
    return counts
