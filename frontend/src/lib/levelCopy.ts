import type { CEFRLevel } from '@/types';

interface LevelCopy {
  title: { en: string; ar: string };
  description: { en: string; ar: string };
}

/**
 * Interface copy for the six CEFR levels.
 *
 * The levels table stores English titles and blurbs, which used to render inside
 * the Arabic roadmap as English ("Foundations & essential basics"). The level is
 * interface chrome, not learner content, so its words come from here and the
 * database text is only a fallback for a level code we do not know.
 */
const LEVEL_COPY: Record<CEFRLevel, LevelCopy> = {
  A0: {
    title: { en: 'Starter', ar: 'من الصفر' },
    description: { en: 'First words, sounds and simple sentences.', ar: 'أول الكلمات والأصوات والجمل البسيطة.' },
  },
  A1: {
    title: { en: 'Beginner', ar: 'مبتدئ' },
    description: { en: 'Daily routines, family and simple questions.', ar: 'الروتين اليومي والعائلة والأسئلة البسيطة.' },
  },
  A2: {
    title: { en: 'Elementary', ar: 'فوق المبتدئ' },
    description: { en: 'Travel, shopping and everyday conversations.', ar: 'السفر والتسوق والمواقف اليومية.' },
  },
  B1: {
    title: { en: 'Intermediate', ar: 'متوسط' },
    description: { en: 'Opinions, stories and work situations.', ar: 'الرأي والحكايات ومواقف الشغل.' },
  },
  B2: {
    title: { en: 'Upper Intermediate', ar: 'فوق المتوسط' },
    description: { en: 'Debate, media and longer texts.', ar: 'المناقشة والإعلام والنصوص الأطول.' },
  },
  C1: {
    title: { en: 'Advanced', ar: 'متقدم' },
    description: { en: 'Nuance, rhetoric and exam-level control.', ar: 'دقة اللغة والبلاغة ومستوى الامتحانات.' },
  },
};

export function levelTitle(level: string | undefined, isRTL: boolean, fallback = ''): string {
  const copy = LEVEL_COPY[String(level || '').toUpperCase() as CEFRLevel];
  return copy ? copy.title[isRTL ? 'ar' : 'en'] : fallback;
}

export function levelDescription(level: string | undefined, isRTL: boolean, fallback = ''): string {
  const copy = LEVEL_COPY[String(level || '').toUpperCase() as CEFRLevel];
  return copy ? copy.description[isRTL ? 'ar' : 'en'] : fallback;
}
