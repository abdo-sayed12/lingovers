/**
 * Script-aware text measuring.
 *
 * Japanese, Chinese, Thai, Lao, Khmer and Burmese do not separate words with
 * spaces, so counting space-separated words reports "1" for a whole sentence.
 * Anything that needs the length of a line has to ask the script, not the
 * whitespace.
 *
 * Korean is deliberately absent: it writes with spaces between words, so word
 * counting is right there and its lines keep behaving exactly as before.
 */

/** Ranges of scripts written without spaces between words. */
const UNSPACED_SCRIPTS =
  /[\u0E00-\u0E7F\u0E80-\u0EFF\u1000-\u109F\u1780-\u17FF\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF66-\uFF9F]/;

/** True when the text is written without spaces between words. */
export function usesNoSpaces(text: string): boolean {
  return UNSPACED_SCRIPTS.test(text);
}

/**
 * Length of a line in the unit that makes sense for its script: characters for
 * unspaced scripts, words for spaced ones.
 */
export function lineLength(text: string): number {
  const trimmed = String(text || '').trim();
  if (!trimmed) return 0;
  if (usesNoSpaces(trimmed)) return trimmed.replace(/\s+/g, '').length;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

/** Minimum usable line, in characters for unspaced scripts and words otherwise. */
export const MIN_LINE_LENGTH = { unspaced: 5, spaced: 4 } as const;

/**
 * A line worth practising: long enough to say, in the unit its script uses.
 * Used by the Speaking page to decide which dialogue turns to offer.
 */
export function isUsablePracticeLine(text: string): boolean {
  const trimmed = String(text || '').trim();
  if (!trimmed) return false;
  const minimum = usesNoSpaces(trimmed) ? MIN_LINE_LENGTH.unspaced : MIN_LINE_LENGTH.spaced;
  return lineLength(trimmed) >= minimum;
}

/**
 * Languages written right to left.
 */
const RTL_LANGUAGES = new Set(['ar', 'fa', 'ur', 'he', 'ps', 'sd', 'ug', 'yi', 'ckb', 'dv']);

/**
 * Direction for learner content.
 *
 * Content follows its own language, never the interface: an English story body
 * reads left to right inside the Arabic UI, and an Arabic body reads right to
 * left inside the English one. Interface chrome keeps the interface direction.
 */
export function contentDirection(languageCode?: string | null): 'rtl' | 'ltr' {
  const key = String(languageCode || '').toLowerCase().split(/[-_]/)[0];
  return RTL_LANGUAGES.has(key) ? 'rtl' : 'ltr';
}
