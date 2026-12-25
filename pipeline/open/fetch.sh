#!/usr/bin/env bash
# Downloads the exact source files the open-licensed batch is built from.
# Public domain or CC BY-SA sources only; see content/OPEN_LICENCES.md.
# The LibriVox recordings are referenced by URL in build_items.py, not downloaded.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p .cache
cd .cache

UA='LingoVerse-content-pipeline/1.0'

# --- Project Gutenberg (public domain) ---
for id in 11339 56327 55206 25807 40221 31347; do
  curl -sL --max-time 120 -o "pg${id}.txt" "https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt"
done

# --- Everyday Conversations (U.S. Department of State, public domain) ---
# The PDF's own text layer is far cleaner than the OCR text on archive.org.
curl -sL --max-time 180 -A "$UA" \
  -o ec.pdf "https://archive.org/download/EverydayConversationsInEnglish/Everyday%20Conversations%20in%20English.pdf"
pdftotext -layout ec.pdf ecp.txt

# --- Wikisource (transcription CC BY-SA 4.0, underlying work public domain) ---
wiki () { curl -sL --max-time 90 -A "$UA" -o "$1.txt" "https://$2.wikisource.org/w/index.php?title=$3&action=raw"; }
wiki it_l4_1  it 'Favole_(La_Fontaine)/Libro_quarto/I_-_Il_Leone_innamorato'
wiki it_l4_2  it 'Favole_(La_Fontaine)/Libro_quarto/II_-_Il_Pastore_e_il_Mare'
wiki it_l4_3  it 'Favole_(La_Fontaine)/Libro_quarto/III_-_La_Mosca_e_la_Formica'
wiki it_l4_5  it "Favole_(La_Fontaine)/Libro_quarto/V_-_L%27Asino_e_il_Cagnolino"
wiki ru_voron  ru 'Ворон_и_лисица_(Эзоп;_Лев_Толстой)'
wiki ru_volk_zhur ru 'Волк_и_журавль_(Эзоп;_Лев_Толстой)'
wiki zh_sunzi  zh '孫子兵法'
wiki ko_unsu   ko '운수_좋은_날'
wiki ar_asad   ar 'كليلة_ودمنة/باب_الأسد_والثور_وهو_أول_الكتاب'
wiki tr_kasagi tr 'Kaşağı'
wiki ja_wagahai ja '吾輩は猫である'

echo "sources in $(pwd)"
ls -la
