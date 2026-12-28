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
import { formatCurriculumExercise, stripExamSecrets } from '../dist/routes/aiExam.js';
import {
  examAudioObjectPath,
  extractSpeakableText,
  prepareExamAudio,
  prepareExamListeningAudio,
} from '../dist/lib/examAudio.js';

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
  // Nothing was invented: the questions keep no fake audioUrl.
  assert.equal(questions[0].audioUrl, undefined);
});

test('extractSpeakableText handles both listening scripts and vocabulary prompts', () => {
  assert.equal(
    extractSpeakableText({ section: 'listening', audioScript: '  The train leaves at nine. ' }),
    'The train leaves at nine.',
  );
  assert.equal(
    extractSpeakableText({ section: 'vocabulary', prompt: 'What does "ephemeral" mean in context?' }),
    'ephemeral',
  );
  assert.equal(
    extractSpeakableText({ section: 'vocabulary', prompt: 'Choose the best synonym for resilient' }),
    'Choose the best synonym for resilient',
  );
  assert.equal(extractSpeakableText({ section: 'grammar', prompt: 'She ___ to school.' }), null);
});

test('prepareExamAudio marks pre-existing stored clips as ready without re-synthesising', async () => {
  const questions = [
    { section: 'listening', audioUrl: 'https://example.supabase.co/storage/v1/object/public/audio/en/clip.mp3', audioScript: 'Hello' },
    { section: 'vocabulary', prompt: 'What does "lucid" mean?' },
  ];
  const summary = await prepareExamAudio(questions, 'en');
  assert.equal(questions[0].audioStatus, 'ready');
  assert.equal(summary.generated, 0);
});

test('stripExamSecrets removes correctIndex, sampleAnswer, and explanation before client delivery', () => {
  const safe = stripExamSecrets([
    {
      id: 'q1',
      section: 'grammar',
      level: 'B1',
      prompt: 'She ___ here yesterday.',
      options: ['was', 'is', 'be', 'were'],
      correctIndex: 0,
      explanation: 'Past simple takes was.',
      sampleAnswer: 'She was here yesterday.',
    },
  ]);
  assert.equal('correctIndex' in safe[0], false);
  assert.equal('sampleAnswer' in safe[0], false);
  assert.equal(safe[0].explanation, '');
  assert.equal(safe[0].prompt, 'She ___ here yesterday.');
});

test('formatCurriculumExercise turns bare choose_meaning words into clear vocabulary questions', () => {
  const q = formatCurriculumExercise(
    {
      id: '1',
      kind: 'multiple_choice',
      instruction: 'choose_meaning',
      prompt: 'time',
      answer: 'To measure or record duration.',
      options: ['Did not.', 'To measure or record duration.', 'To go back.', 'To run fast.'],
    },
    { level: 'B1', title: 'Time & Schedule' },
    'ar',
  );
  assert.ok(q);
  assert.equal(q.section, 'vocabulary');
  assert.equal(q.audioScript, 'time');
  assert.ok(q.prompt.includes('اختر المعنى الصحيح للكلمة') && q.prompt.includes('"time"'));
  assert.equal(q.correctIndex, 1);
});
