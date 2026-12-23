# Certificate fonts

The certificate PDF is drawn on a canvas, so the fonts have to travel with the
API. These four files are subsets of Google's Noto fonts, used under the SIL Open
Font License 1.1 (https://scripts.sil.org/OFL). Subsetting is what keeps them
small: they contain only the character ranges a certificate can need.

| File | Source | Covers | Size |
| --- | --- | --- | --- |
| `latin-sub.ttf` | Noto Sans Regular (system package `fonts-noto-core`) | Latin, Latin-1, Latin Extended-A, Cyrillic | ~88 KB |
| `arabic-sub.ttf` | Noto Sans Arabic Regular (same package) | Arabic, Persian, Urdu | ~112 KB |
| `jp-sub.ttf` | Noto Sans JP variable, instanced at wght 400 | kana, common Han, fullwidth forms | ~4.8 MB |
| `kr-sub.ttf` | Noto Sans KR variable, instanced at wght 400 | Hangul syllables, jamo, compatibility jamo | ~2.8 MB |

Chinese uses `jp-sub.ttf`: it carries the Han characters Chinese needs, so one
file serves both. Korean needs its own because Hangul is not in the Japanese
subset.

## Regenerating

The variable fonts come from the `google/fonts` repository:

```sh
curl -sSL -o jp.ttf "https://raw.githubusercontent.com/google/fonts/main/ofl/notosansjp/NotoSansJP%5Bwght%5D.ttf"
curl -sSL -o kr.ttf "https://raw.githubusercontent.com/google/fonts/main/ofl/notosanskr/NotoSansKR%5Bwght%5D.ttf"

# Pin the variable font to a single weight first, then subset.
fonttools varLib.instancer jp.ttf wght=400 -o jp-400.ttf
fonttools varLib.instancer kr.ttf wght=400 -o kr-400.ttf

fonttools subset jp-400.ttf --unicodes=U+0020-007E,U+00A0-00FF,U+2000-206F,U+20AC,U+2122,U+3000-303F,U+3040-30FF,U+4E00-9FFF,U+FF00-FFEF \
  --layout-features='*' --no-hinting --desubroutinize --output-file=jp-sub.ttf

fonttools subset kr-400.ttf --unicodes=U+0020-007E,U+00A0-00FF,U+1100-11FF,U+3130-318F,U+AC00-D7A3,U+2000-206F \
  --layout-features='*' --no-hinting --desubroutinize --output-file=kr-sub.ttf

fonttools subset /usr/share/fonts/truetype/noto/NotoSans-Regular.ttf \
  --unicodes=U+0020-007E,U+00A0-00FF,U+0100-017F,U+0400-04FF,U+2000-206F,U+20AC,U+2122 \
  --layout-features='*' --no-hinting --desubroutinize --output-file=latin-sub.ttf

fonttools subset /usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf \
  --unicodes=U+0020-007E,U+00A0-00FF,U+0600-06FF,U+2000-206F,U+FB50-FDFF,U+FE70-FEFF \
  --layout-features='*' --no-hinting --desubroutinize --output-file=arabic-sub.ttf
```

`npm --workspace backend run build` copies this directory to `dist/assets/fonts`,
which is the first place `certificatePdf.ts` looks. Keep the filenames: they are
referenced by `FONT_FILES` in that file.
