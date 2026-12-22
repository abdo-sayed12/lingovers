import type {
  Language, RoadmapLevel, Story, TranscriptLine, WordDef,
  PricingTier, PlacementQuestion, WritingSuggestion
} from '@/types';

export const LANGUAGES: Language[] = [
  { code:'en', name:'English', flag:'🇬🇧', level:'C1', progress:84, lessons:'128/150', hours:46, streak:12, next:'Unit 24', active:true },
  { code:'es', name:'Spanish', flag:'🇪🇸', level:'B2', progress:72, lessons:'94/130', hours:34, streak:8, next:'Chapter 14', active:true },
  { code:'fr', name:'French', flag:'🇫🇷', level:'B1', progress:58, lessons:'68/115', hours:22, streak:4, next:'Unit 14', active:true },
  { code:'de', name:'German', flag:'🇩🇪', level:'A2', progress:45, lessons:'48/105', hours:16, streak:0, next:'Chapter 5', active:true },
  { code:'ar', name:'Arabic', flag:'🇸🇦', level:'A1', progress:28, lessons:'26/90', hours:9, streak:0, next:'Script Basics', active:false },
  { code:'zh', name:'Chinese', flag:'🇨🇳', level:'B1', progress:50, lessons:'58/120', hours:21, streak:3, next:'Unit 8', active:true },
  { code:'ja', name:'Japanese', flag:'🇯🇵', level:'A2', progress:42, lessons:'44/110', hours:15, streak:0, next:'Hiragana Review', active:false },
  { code:'it', name:'Italian', flag:'🇮🇹', level:'B1', progress:64, lessons:'76/115', hours:25, streak:5, next:'Unit 10', active:true },
  { code:'tr', name:'Turkish', flag:'🇹🇷', level:'A2', progress:36, lessons:'32/90', hours:11, streak:0, next:'Suffix Practice', active:false },
  { code:'ru', name:'Russian', flag:'🇷🇺', level:'A0', progress:18, lessons:'12/80', hours:5, streak:0, next:'Cyrillic Alphabet', active:false },
];

export const ROADMAP_LEVELS: RoadmapLevel[] = [
  { level:'A0', title:'Pre-A1 Beginner', desc:'Foundations & Essential Basics', progress:100, units:'15/15', status:'done', skills:{reading:100,writing:100,speaking:100,listening:100}, content:{stories:10,podcasts:6,movies:4,tests:3} },
  { level:'A1', title:'Elementary', desc:'Everyday Interactions', progress:100, units:'24/24', status:'done', skills:{reading:100,writing:100,speaking:100,listening:100}, content:{stories:16,podcasts:12,movies:8,tests:4} },
  { level:'A2', title:'Pre-Intermediate', desc:'Routine Life & Travel', progress:100, units:'30/30', status:'done', skills:{reading:100,writing:100,speaking:100,listening:100}, content:{stories:22,podcasts:16,movies:12,tests:5} },
  { level:'B1', title:'Intermediate', desc:'Work, Culture & Personal Interests', progress:64, units:'23/36', status:'active', skills:{reading:78,writing:52,speaking:58,listening:68}, content:{stories:'18/28',podcasts:'14/20',movies:'9/16',tests:'3/6'} },
  { level:'B2', title:'Upper-Intermediate', desc:'Complex Ideas & Fluency', progress:0, units:'0/40', status:'locked', skills:{reading:0,writing:0,speaking:0,listening:0}, content:{stories:34,podcasts:24,movies:18,tests:6} },
  { level:'C1', title:'Advanced', desc:'Professional & Spontaneous Mastery', progress:0, units:'0/45', status:'locked', skills:{reading:0,writing:0,speaking:0,listening:0}, content:{stories:40,podcasts:30,movies:22,tests:8} },
];

export const STORIES: Story[] = [
  { id:1, title:'El Secreto del Faro', author:'Elena Cruz', level:'B1', genre:'Mystery', audio:'18 min', words:132, chapters:6, progress:64, cover:'🌊', lang:'es' },
  { id:2, title:'Un Viaje Inesperado', author:'Mateo Silva', level:'A2', genre:'Adventure', audio:'14 min', words:85, chapters:4, progress:100, cover:'🚂', lang:'es' },
  { id:3, title:'La Sombra de la Alhambra', author:'Sofía Méndez', level:'B1', genre:'Historical', audio:'25 min', words:174, chapters:8, progress:15, cover:'🏰', lang:'es' },
  { id:4, title:'El Café de los Recuerdos', author:'Lucas Romero', level:'B1', genre:'Drama', audio:'16 min', words:112, chapters:5, progress:0, cover:'☕', lang:'es' },
  { id:5, title:'La Leyenda del Dorado', author:'Andrés Vargas', level:'A1', genre:'Folklore', audio:'10 min', words:58, chapters:3, progress:100, cover:'🏔️', lang:'es' },
  { id:6, title:'Misterio en Madrid', author:'Javier Moreno', level:'B1', genre:'Mystery', audio:'22 min', words:145, chapters:7, progress:40, cover:'🌃', lang:'es' },
  { id:7, title:'Ecos del Futuro', author:'Valeria Rojas', level:'B2', genre:'Sci-Fi', audio:'32 min', words:210, chapters:10, progress:0, cover:'🚄', lang:'es' },
  { id:8, title:'El Chef de Barcelona', author:'Clara Martí', level:'A2', genre:'Slice of Life', audio:'15 min', words:96, chapters:5, progress:0, cover:'🍳', lang:'es' },
  { id:9, title:'First Words: The Red Balloon', author:'LingoVerse Studio', level:'A0', genre:'Starter', audio:'4 min', words:24, chapters:2, progress:0, cover:'🎈', lang:'en' },
  { id:10, title:'The Cartographer of Quiet Cities', author:'Nadia Wells', level:'C1', genre:'Literary', audio:'38 min', words:240, chapters:11, progress:0, cover:'🗺️', lang:'en' },
];

export const TRANSCRIPT: TranscriptLine[] = [
  { time:'03:04', speaker:'Mark', text:'Visiting a local market gives you an authentic experience of the culture.' },
  { time:'03:12', speaker:'Mark', text:'People love coming here because the produce is harvested locally, straight from nearby farms.' },
  { time:'03:20', speaker:'Sofia', text:'Exactly, Mark! Many vendors have been selling organic crops here for generations.' },
  { time:'03:24', speaker:'Sofia', text:'It creates a real sense of community, where buyers and farmers connect directly.' },
  { time:'03:32', speaker:'Mark', text:'That direct connection really changes how we think about what we eat.' },
];

// Keyed by lowercase word. The interface uses this for clickable transcript vocabulary.
export const WORDS: Record<string, Omit<WordDef, 'word'>> = {
  harvested: { pos:'verb', meaning:'Collected or gathered as a crop', ipa:'/ˈhɑːrvɪstɪd/', level:'B1' },
  produce: { pos:'noun', meaning:'Fresh fruits and vegetables', ipa:'/ˈprɒdjuːs/', level:'B1' },
  vendors: { pos:'noun', meaning:'People who sell goods', ipa:'/ˈvendərz/', level:'B1' },
  organic: { pos:'adj', meaning:'Grown without chemicals', ipa:'/ɔːrˈɡænɪk/', level:'B1' },
  community: { pos:'noun', meaning:'Group of people living together', ipa:'/kəˈmjuːnəti/', level:'B1' },
  authentic: { pos:'adj', meaning:'Real, genuine and not copied', ipa:'/ɔːˈθentɪk/', level:'B1' },
  generations: { pos:'noun', meaning:'Groups of people born around the same time', ipa:'/ˌdʒenəˈreɪʃənz/', level:'B1' },
};

export const PHRASE_BANK = [
  { phrase:'recalculate the entire trajectory', translation:'recalcular toda la trayectoria', tag:'B2' },
  { phrase:'out of the blue', translation:'de la nada / de repente', tag:'B2 · Idiom' },
  { phrase:'call the shots', translation:'tomar las decisiones', tag:'B2 · Idiom' },
  { phrase:'for the time being', translation:'por el momento', tag:'B2 · Expression' },
  { phrase:'at stake', translation:'en juego / en riesgo', tag:'B2 · Expression' },
];

export const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  { id:1, level:'A1', section:'Grammar', q:'She ___ to school every day.', options:['go','goes','going','gone'], answer:1 },
  { id:2, level:'A2', section:'Vocabulary', q:"I'm really looking ___ to the weekend.", options:['after','for','forward','up'], answer:2 },
  { id:3, level:'B1', section:'Grammar', q:'By the time we arrived, the film ___.', options:['started','has started','had started','was starting'], answer:2 },
  { id:4, level:'B1', section:'Reading', q:'"The project is under the weather." This means:', options:["It's rainy","It's delayed/ill","It's outdoor","It's finished"], answer:1 },
  { id:5, level:'B2', section:'Grammar', q:'If I had known about the traffic, I ___ the train.', options:['would take','would have taken','will have taken','had taken'], answer:1 },
  { id:6, level:'B2', section:'Vocabulary', q:'The evidence was so ___ that nobody doubted the conclusion.', options:['compelling','compulsory','complimentary','competent'], answer:0 },
  { id:7, level:'C1', section:'Grammar', q:'Not until the report was published ___ the full extent of the problem.', options:['we understood','did we understand','we did understand','understood we'], answer:1 },
  { id:8, level:'C1', section:'Vocabulary', q:'Her argument was ___; it relied on assumptions nobody had verified.', options:['tenuous','meticulous','untenable','ostensible'], answer:2 },
];

export const PRICING_TIERS: PricingTier[] = [
  { name:'Spark', price:'$0', period:'forever', highlight:false, cta:'Start Free', features:['A0–A1 content','2 languages','5 min audio/day','Basic quizzes','Community access'], missing:['Full media library','AI Coach','Certificate'] },
  { name:'Flow', price:'$2.99', period:'per month · billed yearly', highlight:false, cta:'Choose Flow', features:['A0–B1, all languages','Triple-Sync Media Engine','20 AI Write/Speak checks/mo','Unlimited reading & listening','Progress analytics'], missing:['Certificate','AI Roleplay'], priceIds:{ monthly:'flow-monthly', yearly:'flow-yearly' } },
  { name:'Fluent', price:'$6.99', period:'per month · billed yearly', highlight:true, badge:'MOST POPULAR', cta:'Go Fluent', features:['A0–C1, all 10 languages','Unlimited AI: Writing, Speaking, Roleplay','CEFR Passport + verified certificate','Offline micro-learning','Priority support + early access'], priceIds:{ monthly:'fluent-monthly', yearly:'fluent-yearly' } },
  { name:'Guardian', price:'$99', period:'one-time · lifetime', highlight:false, cta:'Buy Lifetime', features:['Everything in Fluent','Pay once, own forever','Free upgrades forever','Founder badge'], priceIds:{ once:'guardian' } },
];

export const WRITING_SUGGESTIONS: WritingSuggestion[] = [
  { type:'Grammar', label:'Redundant Preposition', issue:"Remove 'about' after 'discussing'", before:'...discussing about the benefits...', after:'...discussing the benefits...', color:'amber' },
  { type:'Vocabulary', label:'Word Choice', issue:"Replace 'very big impact' with a stronger B2-level adjective.", before:'...has a very big impact on...', after:'...has a profound impact on...', color:'teal' },
  { type:'Clarity', label:'Sentence Flow', issue:'Simplify the sentence', before:"Many people can work from anywhere, which means they don't lose time in traffic.", after:'Working from anywhere allows employees to eliminate daily commuting times entirely.', color:'indigo' },
];

export const MOVIE_CLIPS = [
  { id:1, title:'Knives Out (2019) — Scene 14', scene:'A Peculiar Case', level:'B2' as const, duration:'3:15', mastery:74, phrases:5 },
  { id:2, title:'The Crown — Season 2', scene:'The Queen Speaks', level:'B2' as const, duration:'2:40', mastery:60, phrases:4 },
  { id:3, title:'Friends — Season 1', scene:'The Coffee Shop', level:'B1' as const, duration:'2:20', mastery:82, phrases:6 },
];
