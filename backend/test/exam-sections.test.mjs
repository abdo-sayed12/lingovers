/**
 * Exam section labels and pre-generated listening audio.
 *
 *   npm --workspace backend run build
 *   npm --workspace backend test
 *
 * Covers: every section the generator can emit is in the registry, every alias
 * the model writes lands on a known section, an unknown section never becomes
 * an unlabelled question (it takes the caller's fallback), the audio object path
 * is stable and language-scoped, and audio preparation degrades to a no-op
 * instead of throwing when storage is not configured.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { EXAM_SECTIONS, SECTION_ALIASES, normalizeExamSection } from '../dist/routes/ai.js';
import { examAudioObjectPath, prepareExamListeningAudio } from '../dist/lib/examAudio.js';

test('every section the exam generator can emit is in the registry', () => {
  assert.deepEqual([...EXAM_SECTIONS], [
    'reading',
    'listening',
    'vocabulary',
    'grammar',
    'true_false',
    'writing',
  ]);
});

test('every alias points at a real section', () => {
  for (const [alias, section] of Object.entries(SECTION_ALIASES)) {
    assert.ok(EXAM_SECTIONS.includes(section), `${alias} -> ${section}`);
  }
});

test('what the model writes is normalised onto a labelled section', () => {
  assert.equal(normalizeExamSection('Vocabulary', 'grammar'), 'vocabulary');
  assert.equal(normalizeExamSection('vocab', 'grammar'), 'vocabulary');
  assert.equal(normalizeExamSection('True/False', 'grammar'), 'true_false');
  assert.equal(normalizeExamSection('true false', 'grammar'), 'true_false');
  assert.equal(normalizeExamSection('TRUE_FALSE', 'grammar'), 'true_false');
  assert.equal(normalizeExamSection('Grammar and Vocabulary', 'grammar'), 'grammar');
  assert.equal(normalizeExamSection('Reading', 'grammar'), 'reading');
  assert.equal(normalizeExamSection('Listening', 'grammar'), 'listening');
  assert.equal(normalizeExamSection('Writing', 'grammar'), 'writing');
});

test('an unknown section falls back instead of arriving unlabelled', () => {
  assert.equal(normalizeExamSection('pronunciation', 'listening'), 'listening');
  assert.equal(normalizeExamSection(undefined, 'reading'), 'reading');
  assert.equal(normalizeExamSection(null, 'grammar'), 'grammar');
  assert.equal(normalizeExamSection('', 'writing'), 'writing');
});

test('the audio object path is stable and scoped to the language', () => {
  const key = 'a'.repeat(64);
  assert.equal(examAudioObjectPath('en', key), `exam-audio/en/${key}.mp3`);
  assert.equal(examAudioObjectPath('ar-EG', key), `exam-audio/ar/${key}.mp3`);
  assert.equal(examAudioObjectPath('', key), `exam-audio/en/${key}.mp3`);
});

test('audio preparation is a no-op, not a failure, without storage', async () => {
  const questions = [
    { section: 'listening', audioScript: 'Good morning. The train is delayed.' },
    { section: 'listening', audioScript: 'Good morning. The train is delayed.' },
    { section: 'reading', prompt: 'unrelated' },
  ];
  const summary = await prepareExamListeningAudio(questions, 'en');
  assert.equal(summary.generated, 0);
  assert.equal(summary.reused, 0);
  assert.equal(summary.failed, 0);
  // Nothing was invented: the questions keep the client fallback path.
  assert.equal(questions[0].audioUrl, undefined);
});
