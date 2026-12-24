export type CEFRLevel = 'A0' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export interface Language {
  code: string;
  name: string;
  flag: string;
  level: CEFRLevel;
  progress: number;
  lessons: string;
  hours: number;
  streak: number;
  next: string;
  active: boolean;
}

export interface RoadmapLevel {
  level: CEFRLevel;
  title: string;
  desc: string;
  progress: number;
  units: string;
  status: 'done' | 'active' | 'locked';
  skills: { reading: number; writing: number; speaking: number; listening: number };
  content: { stories: string | number; podcasts: string | number; movies: string | number; tests: string | number };
}

export interface Story {
  id: number;
  title: string;
  author: string;
  level: CEFRLevel;
  genre: string;
  audio: string;
  words: number;
  chapters: number;
  progress: number;
  cover: string;
  lang: string;
}

export interface TranscriptLine {
  time: string;
  speaker: string;
  /** Set by the content: a name alone cannot pick a voice in every language. */
  gender?: 'male' | 'female';
  text: string;
}

export interface WordDef {
  word: string;
  pos: string;
  meaning: string;
  ipa: string;
  level: CEFRLevel;
}

export interface PricingTier {
  name: string;
  price: string;
  period: string;
  highlight: boolean;
  badge?: string;
  cta: string;
  features: string[];
  missing?: string[];
  priceIds?: Partial<Record<'monthly' | 'yearly' | 'once', string>>;
}

export interface PlacementQuestion {
  id: number;
  level: CEFRLevel;
  section: string;
  q: string;
  options: string[];
  answer: number;
}

export interface WritingSuggestion {
  type: string;
  label: string;
  issue: string;
  before: string;
  after: string;
  color: 'amber' | 'teal' | 'indigo';
}
