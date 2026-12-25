import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export interface UILanguage {
  code: string;
  country: string; // ISO-2 for crisp real SVG/PNG flag images on Windows
  name: string;
  nativeName: string;
  flag: string;
  greeting: string;
  dir: 'ltr' | 'rtl';
}

export const UI_LANGUAGES: UILanguage[] = [
  { code: 'ar', country: 'sa', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦', greeting: 'مرحباً', dir: 'rtl' },
  { code: 'en', country: 'gb', name: 'English', nativeName: 'English', flag: '🇬🇧', greeting: 'Hello', dir: 'ltr' },
  { code: 'es', country: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸', greeting: 'Hola', dir: 'ltr' },
  { code: 'fr', country: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷', greeting: 'Bonjour', dir: 'ltr' },
  { code: 'de', country: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪', greeting: 'Hallo', dir: 'ltr' },
  { code: 'it', country: 'it', name: 'Italian', nativeName: 'Italiano', flag: '🇮🇹', greeting: 'Ciao', dir: 'ltr' },
  { code: 'tr', country: 'tr', name: 'Turkish', nativeName: 'Türkçe', flag: '🇹🇷', greeting: 'Merhaba', dir: 'ltr' },
  { code: 'ru', country: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺', greeting: 'Привет', dir: 'ltr' },
  { code: 'zh', country: 'cn', name: 'Chinese', nativeName: '中文', flag: '🇨🇳', greeting: '你好', dir: 'ltr' },
  { code: 'ja', country: 'jp', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵', greeting: 'こんにちは', dir: 'ltr' },
  { code: 'pt', country: 'br', name: 'Portuguese', nativeName: 'Português', flag: '🇧🇷', greeting: 'Olá', dir: 'ltr' },
  { code: 'ko', country: 'kr', name: 'Korean', nativeName: '한국어', flag: '🇰🇷', greeting: '안녕하세요', dir: 'ltr' },
];

export function flagUrl(countryOrLangCode: string): string {
  const byLang = UI_LANGUAGES.find((l) => l.code === countryOrLangCode.toLowerCase());
  const iso = byLang ? byLang.country : countryOrLangCode.toLowerCase();
  return `https://flagcdn.com/w40/${iso}.png`;
}

export type TranslationKey =
  | 'nav.dashboard' | 'nav.roadmap' | 'nav.languages' | 'nav.reading' | 'nav.listening'
  | 'nav.speaking' | 'nav.writing' | 'nav.clips' | 'nav.test' | 'nav.pricing'
  | 'nav.settings' | 'nav.signOut' | 'nav.upgradeTitle' | 'nav.upgradeSub' | 'nav.seePlans'
  | 'topbar.search' | 'topbar.manageLanguages'
  | 'auth.signIn' | 'auth.createAccount' | 'auth.welcomeBack' | 'auth.startJourney'
  | 'auth.email' | 'auth.password' | 'auth.fullName' | 'auth.wrongPassword'
  | 'dash.hi' | 'dash.plan' | 'dash.changeLevel' | 'dash.dayStreak' | 'dash.dailyProgress'
  | 'dash.activitiesToday' | 'dash.goalReached' | 'dash.keepGoing' | 'dash.xpToday'
  | 'dash.aiStudyPlan' | 'dash.openRoadmap' | 'dash.weeklyPlanTitle' | 'dash.week'
  | 'dash.storiesCompleted' | 'dash.listeningTime' | 'dash.totalXp' | 'dash.savedWords'
  | 'dash.dueReview' | 'dash.allTime' | 'dash.synced' | 'dash.continueReading' | 'dash.readStory'
  | 'dash.dailyPractice' | 'dash.doneToday' | 'dash.start' | 'dash.vocabDeck'
  | 'roadmap.title' | 'roadmap.subtitle' | 'roadmap.updatePlan' | 'roadmap.currentLevel'
  | 'roadmap.cefrUnits' | 'roadmap.completedLevels' | 'roadmap.allUnlocked' | 'roadmap.levelProgress'
  | 'roadmap.stories' | 'roadmap.podcasts' | 'roadmap.completeUnit' | 'roadmap.completed'
  | 'roadmap.done' | 'roadmap.current' | 'roadmap.open' | 'roadmap.unit'
  | 'speaking.checkPronunciation' | 'speaking.tryAgain' | 'speaking.listenCorrect' | 'speaking.history'
  | 'settings.title' | 'settings.appLanguage' | 'settings.direction'
  | 'landing.badge' | 'landing.titleLine1' | 'landing.titleLine2' | 'landing.subtitle'
  | 'landing.startFree' | 'landing.viewPricing' | 'landing.signIn'
  | 'landing.pill1' | 'landing.pill2' | 'landing.pill3'
  | 'landing.weeklyStreak' | 'landing.aiConversation' | 'landing.speakNow'
  | 'lesson.loading' | 'lesson.loadError' | 'lesson.empty' | 'lesson.unit'
  | 'lesson.instrChooseMeaning' | 'lesson.instrChooseWord' | 'lesson.instrFillBlank'
  | 'lesson.instrListen' | 'lesson.instrBuild'
  | 'lesson.typeAnswer' | 'lesson.typeWhatYouHear' | 'lesson.tapWords' | 'lesson.playAudio'
  | 'lesson.check' | 'lesson.next' | 'lesson.finish'
  | 'lesson.correct' | 'lesson.incorrect' | 'lesson.answerWas'
  | 'lesson.finished' | 'lesson.notPassed' | 'lesson.passMarkNote'
  | 'lesson.score' | 'lesson.accuracy' | 'lesson.xpEarned'
  | 'lesson.saving' | 'lesson.saveError' | 'lesson.alreadyCompleted'
  | 'lesson.practiceAgain' | 'lesson.backToRoadmap'
  | 'roadmap.startUnit' | 'roadmap.reviewUnit';

const EN: Record<TranslationKey, string> = {
  'nav.dashboard': 'Dashboard',
  'nav.roadmap': 'CEFR Roadmap',
  'nav.languages': 'Languages (12)',
  'nav.reading': 'Reading',
  'nav.listening': 'Listening',
  'nav.speaking': 'Speaking',
  'nav.writing': 'Writing',
  'nav.clips': 'Movie Clips',
  'nav.test': 'Placement Test',
  'nav.pricing': 'Pricing',
  'nav.settings': 'Settings',
  'nav.signOut': 'Sign Out',
  'nav.upgradeTitle': 'Upgrade to Fluent',
  'nav.upgradeSub': 'Unlock all 12 languages + unlimited AI',
  'nav.seePlans': 'See plans →',
  'topbar.search': 'Search stories, podcasts, lessons...',
  'topbar.manageLanguages': 'Manage all 12 languages',
  'auth.signIn': 'Sign In',
  'auth.createAccount': 'Create Account',
  'auth.welcomeBack': 'Welcome back!',
  'auth.startJourney': 'Start your 12-language journey',
  'auth.email': 'Email Address',
  'auth.password': 'Password',
  'auth.fullName': 'Full Name',
  'auth.wrongPassword': 'Invalid email or password. Please check your credentials and try again.',
  'dash.hi': 'Hi,',
  'dash.plan': 'Plan',
  'dash.changeLevel': 'Change Level / AI Plan',
  'dash.dayStreak': 'day streak',
  'dash.dailyProgress': 'Daily Progress',
  'dash.activitiesToday': 'activities completed today',
  'dash.goalReached': 'Daily goal reached! 🎉',
  'dash.keepGoing': 'Keep going toward your daily goal!',
  'dash.xpToday': 'XP earned today',
  'dash.aiStudyPlan': 'AI Study Plan',
  'dash.openRoadmap': 'Open CEFR Roadmap',
  'dash.weeklyPlanTitle': 'Your 4-Week AI Study Plan',
  'dash.week': 'Week',
  'dash.storiesCompleted': 'Stories Completed',
  'dash.listeningTime': 'Listening Time',
  'dash.totalXp': 'Total XP',
  'dash.savedWords': 'Saved Words',
  'dash.dueReview': 'due for review',
  'dash.allTime': 'All-time earned',
  'dash.synced': 'Cloud synced',
  'dash.continueReading': 'Continue Reading',
  'dash.readStory': 'Read Story',
  'dash.dailyPractice': 'Daily Practice',
  'dash.doneToday': 'Done today',
  'dash.start': 'Start',
  'dash.vocabDeck': 'Vocabulary Deck',
  'roadmap.title': 'CEFR-Aligned Curriculum Roadmap',
  'roadmap.subtitle': 'Aligned with Council of Europe CEFR (A0 → C1) — every level is open to explore',
  'roadmap.updatePlan': 'Update Level / AI Plan',
  'roadmap.currentLevel': 'Current Level',
  'roadmap.cefrUnits': 'CEFR Units',
  'roadmap.completedLevels': 'Completed Levels',
  'roadmap.allUnlocked': 'All levels unlocked',
  'roadmap.levelProgress': 'Level Progress',
  'roadmap.stories': 'Stories',
  'roadmap.podcasts': 'Podcasts',
  'roadmap.completeUnit': 'Complete Unit',
  'roadmap.completed': 'Completed',
  'roadmap.done': '✓ DONE',
  'roadmap.current': '⚡ CURRENT',
  'roadmap.open': 'OPEN',
  'roadmap.unit': 'UNIT',
  'roadmap.startUnit': 'Start unit',
  'roadmap.reviewUnit': 'Review unit',
  'lesson.loading': 'Loading the unit…',
  'lesson.loadError': "This unit couldn't be loaded.",
  'lesson.empty': 'This unit has no exercises yet.',
  'lesson.unit': 'Unit',
  'lesson.instrChooseMeaning': 'What does this mean?',
  'lesson.instrChooseWord': 'Which word means this?',
  'lesson.instrFillBlank': 'Fill in the blank',
  'lesson.instrListen': 'Type what you hear',
  'lesson.instrBuild': 'Build the sentence',
  'lesson.typeAnswer': 'Type your answer',
  'lesson.typeWhatYouHear': 'Type the sentence you hear',
  'lesson.tapWords': 'Tap the words in order',
  'lesson.playAudio': 'Play again',
  'lesson.check': 'Check',
  'lesson.next': 'Continue',
  'lesson.finish': 'Finish unit',
  'lesson.correct': 'Correct',
  'lesson.incorrect': 'Not quite',
  'lesson.answerWas': 'The answer was',
  'lesson.finished': 'Unit complete',
  'lesson.notPassed': 'Not passed yet',
  'lesson.passMarkNote': 'You need 70% to complete this unit. Nothing is saved until you pass, so practise once more when you are ready.',
  'lesson.score': 'Right answers',
  'lesson.accuracy': 'Accuracy',
  'lesson.xpEarned': 'XP earned',
  'lesson.saving': 'Saving your progress…',
  'lesson.saveError': "Your progress didn't save. Try the unit again.",
  'lesson.alreadyCompleted': 'You already completed this unit, so no new XP this time.',
  'lesson.practiceAgain': 'Practice again',
  'lesson.backToRoadmap': 'Back to the roadmap',
  'speaking.checkPronunciation': 'Check Pronunciation',
  'speaking.tryAgain': 'Try Again',
  'speaking.listenCorrect': 'Listen to Correct Pronunciation',
  'speaking.history': 'Saved Speaking History',
  'settings.title': 'App Settings',
  'settings.appLanguage': 'App Interface Language (12 Languages)',
  'settings.direction': 'Direction',
  'landing.badge': '12 LANGUAGES · ONE PLATFORM',
  'landing.titleLine1': 'Learn 12 Languages.',
  'landing.titleLine2': 'One World.',
  'landing.subtitle': 'Master Spanish, Italian, German, Russian, French, English, Arabic, Japanese, Chinese, Turkish, Portuguese & Korean with interactive lessons, AI conversations and real-world fluency.',
  'landing.startFree': 'Start Learning Free',
  'landing.viewPricing': 'View Pricing',
  'landing.signIn': 'Sign in',
  'landing.pill1': 'Aligned with CEFR (A0–C1)',
  'landing.pill2': '18-Q Placement Test',
  'landing.pill3': 'No credit card required',
  'landing.weeklyStreak': 'Weekly Streak',
  'landing.aiConversation': 'AI Conversation',
  'landing.speakNow': 'Speak now',
};

const TRANSLATIONS: Record<string, Partial<Record<TranslationKey, string>>> = {
  en: EN,
  ar: {
    'nav.dashboard': 'لوحة التحكم',
    'nav.roadmap': 'خريطة CEFR',
    'nav.languages': 'اللغات (12)',
    'nav.reading': 'مكتبة القراءة',
    'nav.listening': 'الاستماع والبودكاست',
    'nav.speaking': 'استوديو التحدث',
    'nav.writing': 'مختبر الكتابة',
    'nav.clips': 'مقاطع الأفلام',
    'nav.test': 'اختبار المستوى',
    'nav.pricing': 'الباقات والأسعار',
    'nav.settings': 'الإعدادات',
    'nav.signOut': 'تسجيل الخروج',
    'nav.upgradeTitle': 'ترقية إلى Fluent',
    'nav.upgradeSub': 'افتح الـ 12 لغة + ذكاء اصطناعي غير محدود',
    'nav.seePlans': 'عرض الباقات ←',
    'topbar.search': 'ابحث في القصص، البودكاست، الدروس...',
    'topbar.manageLanguages': 'إدارة كل اللغات (12)',
    'auth.signIn': 'تسجيل الدخول',
    'auth.createAccount': 'إنشاء حساب جديد',
    'auth.welcomeBack': 'أهلاً بعودتك!',
    'auth.startJourney': 'ابدأ رحلتك في 12 لغة عالمية',
    'auth.email': 'البريد الإلكتروني',
    'auth.password': 'كلمة المرور',
    'auth.fullName': 'الاسم بالكامل',
    'auth.wrongPassword': 'البريد الإلكتروني أو كلمة المرور غير صحيحة. يرجى التحقق والمحاولة مرة أخرى.',
    'dash.hi': 'أهلاً،',
    'dash.plan': 'الباقة',
    'dash.changeLevel': 'تغيير المستوى / خطة AI',
    'dash.dayStreak': 'أيام متتالية',
    'dash.dailyProgress': 'التقدم اليومي',
    'dash.activitiesToday': 'أنشطة مكتملة اليوم',
    'dash.goalReached': 'حققت هدفك اليومي! 🎉',
    'dash.keepGoing': 'كمّل طريقك نحو هدفك اليومي!',
    'dash.xpToday': 'نقطة خبرة اليوم',
    'dash.aiStudyPlan': 'خطة الدراسة بالذكاء الاصطناعي',
    'dash.openRoadmap': 'افتح خريطة CEFR',
    'dash.weeklyPlanTitle': 'خطتك الدراسية الذكية لمدة 4 أسابيع',
    'dash.week': 'الأسبوع',
    'dash.storiesCompleted': 'القصص المكتملة',
    'dash.listeningTime': 'وقت الاستماع',
    'dash.totalXp': 'إجمالي النقاط XP',
    'dash.savedWords': 'الكلمات المحفوظة',
    'dash.dueReview': 'للمراجعة الآن',
    'dash.allTime': 'إجمالي مكتسب',
    'dash.synced': 'محفوظ سحابياً',
    'dash.continueReading': 'أكمل القراءة',
    'dash.readStory': 'اقرأ القصة',
    'dash.dailyPractice': 'التدريب اليومي',
    'dash.doneToday': 'تم اليوم',
    'dash.start': 'ابدأ الآن',
    'dash.vocabDeck': 'بنك الكلمات المحفوظة',
    'roadmap.title': 'خريطة المنهج المتوافق مع CEFR',
    'roadmap.subtitle': 'متوافقة مع الإطار الأوروبي المرجعي للغات (A0 → C1) — كل المستويات مفتوحة للاستكشاف',
    'roadmap.updatePlan': 'تحديث المستوى / خطة AI',
    'roadmap.currentLevel': 'المستوى الحالي',
    'roadmap.cefrUnits': 'وحدات CEFR',
    'roadmap.completedLevels': 'المستويات المكتملة',
    'roadmap.allUnlocked': 'كل المستويات مفتوحة',
    'roadmap.levelProgress': 'تقدم المستوى',
    'roadmap.stories': 'قصص',
    'roadmap.podcasts': 'بودكاست',
    'roadmap.completeUnit': 'إتمام الوحدة',
    'roadmap.completed': 'مكتمل',
    'roadmap.done': '✓ مكتمل',
    'roadmap.current': '⚡ الحالي',
    'roadmap.open': 'مفتوح',
    'roadmap.unit': 'الوحدة',
    'roadmap.startUnit': 'ابدأ الوحدة',
    'roadmap.reviewUnit': 'راجع الوحدة',
    'lesson.loading': 'جارٍ تحميل الوحدة…',
    'lesson.loadError': 'تعذّر تحميل هذه الوحدة.',
    'lesson.empty': 'لا تحتوي هذه الوحدة على تمارين بعد.',
    'lesson.unit': 'الوحدة',
    'lesson.instrChooseMeaning': 'ما معنى هذه الكلمة؟',
    'lesson.instrChooseWord': 'أي كلمة تعني هذا؟',
    'lesson.instrFillBlank': 'أكمل الفراغ',
    'lesson.instrListen': 'اكتب ما تسمعه',
    'lesson.instrBuild': 'رتّب الجملة',
    'lesson.typeAnswer': 'اكتب إجابتك',
    'lesson.typeWhatYouHear': 'اكتب الجملة التي تسمعها',
    'lesson.tapWords': 'اضغط الكلمات بالترتيب',
    'lesson.playAudio': 'أعد التشغيل',
    'lesson.check': 'تحقّق',
    'lesson.next': 'متابعة',
    'lesson.finish': 'إنهاء الوحدة',
    'lesson.correct': 'إجابة صحيحة',
    'lesson.incorrect': 'ليست صحيحة',
    'lesson.answerWas': 'الإجابة الصحيحة',
    'lesson.finished': 'أكملت الوحدة',
    'lesson.notPassed': 'لم تنجح بعد',
    'lesson.passMarkNote': 'تحتاج ٧٠٪ لإكمال هذه الوحدة. لا يُحفظ أي تقدم قبل النجاح، فأعد المحاولة عندما تكون مستعدًا.',
    'lesson.score': 'الإجابات الصحيحة',
    'lesson.accuracy': 'الدقة',
    'lesson.xpEarned': 'نقاط الخبرة المكتسبة',
    'lesson.saving': 'جارٍ حفظ تقدّمك…',
    'lesson.saveError': 'لم يُحفظ تقدّمك. أعد المحاولة.',
    'lesson.alreadyCompleted': 'أكملت هذه الوحدة من قبل، لذلك لا نقاط خبرة جديدة هذه المرة.',
    'lesson.practiceAgain': 'تدرّب مرة أخرى',
    'lesson.backToRoadmap': 'العودة إلى الخريطة',
    'speaking.checkPronunciation': 'تحقق من النطق',
    'speaking.tryAgain': 'حاول مرة ثانية',
    'speaking.listenCorrect': 'اسمع النطق الصحيح',
    'speaking.history': 'سجل محاولاتك المحفوظة',
    'settings.title': 'إعدادات التطبيق',
    'settings.appLanguage': 'لغة واجهة التطبيق (12 لغة)',
    'settings.direction': 'الاتجاه',
    'landing.badge': '12 لغة عالمية في منصة واحدة',
    'landing.titleLine1': 'تعلّم 12 لغة.',
    'landing.titleLine2': 'عالم واحد.',
    'landing.subtitle': 'أتقن الإسبانية والإيطالية والألمانية والروسية والفرنسية والإنجليزية والعربية واليابانية والصينية والتركية والبرتغالية والكورية بدروس تفاعلية ومحادثات ذكاء اصطناعي.',
    'landing.startFree': 'ابدأ التعلم مجاناً',
    'landing.viewPricing': 'الباقات والأسعار',
    'landing.signIn': 'تسجيل الدخول',
    'landing.pill1': 'متوافقة مع الإطار الأوروبي CEFR (A0–C1)',
    'landing.pill2': 'اختبار مستوى شامل 18 سؤال',
    'landing.pill3': 'بدون بطاقة بنكية',
    'landing.weeklyStreak': 'سلسلة الأسبوع',
    'landing.aiConversation': 'محادثة الذكاء الاصطناعي',
    'landing.speakNow': 'تحدث الآن',
  },
  es: {
    'nav.dashboard': 'Panel', 'nav.roadmap': 'Ruta CEFR', 'nav.languages': 'Idiomas (12)',
    'nav.reading': 'Lectura', 'nav.listening': 'Escucha', 'nav.speaking': 'Habla',
    'nav.writing': 'Escritura', 'nav.clips': 'Películas', 'nav.test': 'Prueba de Nivel',
    'nav.pricing': 'Precios', 'nav.settings': 'Ajustes', 'nav.signOut': 'Cerrar sesión',
    'topbar.search': 'Buscar historias, podcasts...', 'dash.hi': 'Hola,',
    'dash.dailyProgress': 'Progreso diario', 'dash.dailyPractice': 'Práctica diaria',
    'dash.storiesCompleted': 'Historias completadas', 'dash.listeningTime': 'Tiempo de escucha',
    'dash.totalXp': 'XP total', 'dash.savedWords': 'Palabras guardadas',
    'roadmap.title': 'Ruta oficial CEFR', 'landing.titleLine1': 'Aprende 12 idiomas..',
    'landing.titleLine2': 'Un solo mundo.', 'landing.startFree': 'Empieza gratis',
    'landing.signIn': 'Iniciar sesión', 'auth.signIn': 'Iniciar sesión', 'auth.createAccount': 'Crear cuenta',
  },
  fr: {
    'nav.dashboard': 'Tableau de bord', 'nav.roadmap': 'Parcours CEFR', 'nav.languages': 'Langues (12)',
    'nav.reading': 'Lecture', 'nav.listening': 'Écoute', 'nav.speaking': 'Expression orale',
    'nav.writing': 'Écriture', 'nav.clips': 'Extraits', 'nav.test': 'Test de niveau',
    'nav.pricing': 'Tarifs', 'nav.settings': 'Paramètres', 'nav.signOut': 'Déconnexion',
    'topbar.search': 'Rechercher histoires, podcasts...', 'dash.hi': 'Bonjour,',
    'dash.dailyProgress': 'Progrès du jour', 'dash.dailyPractice': 'Pratique quotidienne',
    'dash.storiesCompleted': 'Histoires terminées', 'dash.listeningTime': 'Temps d’écoute',
    'dash.totalXp': 'XP total', 'dash.savedWords': 'Mots enregistrés',
    'roadmap.title': 'Parcours officiel CEFR', 'landing.titleLine1': 'Apprenez 12 langues..',
    'landing.titleLine2': 'Un seul monde.', 'landing.startFree': 'Commencer gratuitement',
    'landing.signIn': 'Connexion', 'auth.signIn': 'Connexion', 'auth.createAccount': 'Créer un compte',
  },
  de: {
    'nav.dashboard': 'Dashboard', 'nav.roadmap': 'GER-Lernpfad', 'nav.languages': 'Sprachen (12)',
    'nav.reading': 'Lesen', 'nav.listening': 'Hören', 'nav.speaking': 'Sprechen',
    'nav.writing': 'Schreiben', 'nav.clips': 'Filmclips', 'nav.test': 'Einstufungstest',
    'nav.pricing': 'Preise', 'nav.settings': 'Einstellungen', 'dash.hi': 'Hallo,',
    'dash.dailyProgress': 'Tagesfortschritt', 'dash.dailyPractice': 'Tägliche Übung',
    'roadmap.title': 'Offizieller GER-Lehrplan', 'landing.titleLine1': 'Lerne 12 Sprachen..',
    'landing.titleLine2': 'Eine Welt.', 'landing.startFree': 'Kostenlos starten',
  },
  it: {
    'nav.dashboard': 'Dashboard', 'nav.roadmap': 'Percorso CEFR', 'nav.languages': 'Lingue (12)',
    'nav.reading': 'Lettura', 'nav.listening': 'Ascolto', 'nav.speaking': 'Parlato',
    'nav.writing': 'Scrittura', 'nav.clips': 'Film', 'nav.test': 'Test di livello',
    'nav.pricing': 'Prezzi', 'nav.settings': 'Impostazioni', 'dash.hi': 'Ciao,',
    'dash.dailyProgress': 'Progresso giornaliero', 'roadmap.title': 'Percorso ufficiale CEFR',
    'landing.titleLine1': 'Impara 12 lingue..', 'landing.titleLine2': 'Un solo mondo.',
    'landing.startFree': 'Inizia gratis',
  },
  tr: {
    'nav.dashboard': 'Panel', 'nav.roadmap': 'CEFR Yol Haritası', 'nav.languages': 'Diller (12)',
    'nav.reading': 'Okuma', 'nav.listening': 'Dinleme', 'nav.speaking': 'Konuşma',
    'nav.writing': 'Yazma', 'nav.clips': 'Film Klipleri', 'nav.test': 'Seviye Testi',
    'nav.pricing': 'Fiyatlar', 'nav.settings': 'Ayarlar', 'dash.hi': 'Merhaba,',
    'dash.dailyProgress': 'Günlük İlerleme', 'roadmap.title': 'Resmi CEFR Müfredatı',
    'landing.titleLine1': '12 dil öğren..', 'landing.titleLine2': 'Tek dünya.',
    'landing.startFree': 'Ücretsiz Başla',
  },
  ru: {
    'nav.dashboard': 'Главная', 'nav.roadmap': 'План CEFR', 'nav.languages': 'Языки (12)',
    'nav.reading': 'Чтение', 'nav.listening': 'Аудирование', 'nav.speaking': 'Говорение',
    'nav.writing': 'Письмо', 'nav.clips': 'Клипы', 'nav.test': 'Тест уровня',
    'nav.pricing': 'Тарифы', 'nav.settings': 'Настройки', 'dash.hi': 'Привет,',
    'dash.dailyProgress': 'Прогресс за день', 'roadmap.title': 'Официальная программа CEFR',
    'landing.titleLine1': 'Учи 12 языков..', 'landing.titleLine2': 'Один мир.',
    'landing.startFree': 'Начать бесплатно',
  },
  zh: {
    'nav.dashboard': '仪表盘', 'nav.roadmap': 'CEFR 路线图', 'nav.languages': '语言 (12)',
    'nav.reading': '分级阅读', 'nav.listening': '听力实验室', 'nav.speaking': '口语练习',
    'nav.writing': '写作教练', 'nav.clips': '电影片段', 'nav.test': '水平测试',
    'nav.pricing': '套餐价格', 'nav.settings': '设置', 'dash.hi': '你好，',
    'dash.dailyProgress': '每日进度', 'roadmap.title': '官方 CEFR 课程路线图',
    'landing.titleLine1': '学习 12 种语言..', 'landing.titleLine2': '同一个世界。',
    'landing.startFree': '免费开始学习',
  },
  ja: {
    'nav.dashboard': 'ダッシュボード', 'nav.roadmap': 'CEFR ロードマップ', 'nav.languages': '言語 (12)',
    'nav.reading': 'リーディング', 'nav.listening': 'リスニング', 'nav.speaking': 'スピーキング',
    'nav.writing': 'ライティング', 'nav.clips': '映画クリップ', 'nav.test': 'レベル診断',
    'nav.pricing': '料金プラン', 'nav.settings': '設定', 'dash.hi': 'こんにちは、',
    'dash.dailyProgress': '今日の進捗', 'roadmap.title': '公式 CEFR カリキュラム',
    'landing.titleLine1': '12言語を学ぼう..', 'landing.titleLine2': 'ひとつの世界。',
    'landing.startFree': '無料で始める',
  },
  pt: {
    'nav.dashboard': 'Painel', 'nav.roadmap': 'Rota CEFR', 'nav.languages': 'Idiomas (12)',
    'nav.reading': 'Leitura', 'nav.listening': 'Escuta', 'nav.speaking': 'Fala',
    'nav.writing': 'Escrita', 'nav.clips': 'Clipes', 'nav.test': 'Teste de Nível',
    'nav.pricing': 'Preços', 'nav.settings': 'Configurações', 'dash.hi': 'Olá,',
    'dash.dailyProgress': 'Progresso Diário', 'roadmap.title': 'Currículo Oficial CEFR',
    'landing.titleLine1': 'Aprenda 12 idiomas..', 'landing.titleLine2': 'Um só mundo.',
    'landing.startFree': 'Começar Grátis',
  },
  ko: {
    'nav.dashboard': '대시보드', 'nav.roadmap': 'CEFR 로드맵', 'nav.languages': '언어 (12)',
    'nav.reading': '읽기', 'nav.listening': '듣기', 'nav.speaking': '말하기',
    'nav.writing': '쓰기', 'nav.clips': '영화 클립', 'nav.test': '레벨 테스트',
    'nav.pricing': '요금제', 'nav.settings': '설정', 'dash.hi': '안녕하세요,',
    'dash.dailyProgress': '오늘의 학습', 'roadmap.title': '공식 CEFR 커리큘럼',
    'landing.titleLine1': '12개 언어를 배우다..', 'landing.titleLine2': '하나의 세계.',
    'landing.startFree': '무료로 시작하기',
  },
};

interface I18nContextValue {
  lang: UILanguage;
  setLangCode: (code: string) => void;
  t: (key: TranslationKey) => string;
  isRTL: boolean;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [langCode, setLangCodeState] = useState<string>(() => {
    return localStorage.getItem('lingoverse_ui_lang') || 'ar';
  });

  const lang = UI_LANGUAGES.find((l) => l.code === langCode) || UI_LANGUAGES[0];

  useEffect(() => {
    document.documentElement.lang = lang.code;
    document.documentElement.dir = lang.dir;
    localStorage.setItem('lingoverse_ui_lang', lang.code);
  }, [lang]);

  const setLangCode = (code: string) => {
    if (UI_LANGUAGES.some((l) => l.code === code)) {
      setLangCodeState(code);
    }
  };

  const t = (key: TranslationKey): string => {
    return TRANSLATIONS[lang.code]?.[key] || EN[key];
  };

  return (
    <I18nContext.Provider value={{ lang, setLangCode, t, isRTL: lang.dir === 'rtl' }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
