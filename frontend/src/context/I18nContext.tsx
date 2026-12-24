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
  | 'landing.weeklyStreak' | 'landing.aiConversation' | 'landing.speakNow';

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
    'nav.dashboard': 'Panel', 'nav.roadmap': 'Ruta CEFR', 'nav.languages': 'Idiomas (12)', 'nav.reading': 'Lectura',
    'nav.listening': 'Comprensión auditiva', 'nav.speaking': 'Expresión oral', 'nav.writing': 'Escritura', 'nav.clips': 'Clips de películas',
    'nav.test': 'Test de nivel', 'nav.pricing': 'Precios', 'nav.settings': 'Ajustes', 'nav.signOut': 'Cerrar sesión',
    'nav.upgradeTitle': 'Pásate a Fluent', 'nav.upgradeSub': 'Desbloquea los 12 idiomas y la IA sin límites', 'nav.seePlans': 'Ver planes →', 'topbar.search': 'Busca historias, pódcasts, lecciones...',
    'topbar.manageLanguages': 'Gestionar los 12 idiomas', 'auth.signIn': 'Iniciar sesión', 'auth.createAccount': 'Crear cuenta', 'auth.welcomeBack': '¡Bienvenido de nuevo!',
    'auth.startJourney': 'Empieza tu viaje por 12 idiomas', 'auth.email': 'Correo electrónico', 'auth.password': 'Contraseña', 'auth.fullName': 'Nombre completo',
    'auth.wrongPassword': 'Correo o contraseña incorrectos. Revísalos e inténtalo otra vez.', 'dash.hi': 'Hola,', 'dash.plan': 'Plan', 'dash.changeLevel': 'Cambiar nivel / plan de IA',
    'dash.dayStreak': 'días seguidos', 'dash.dailyProgress': 'Progreso diario', 'dash.activitiesToday': 'actividades completadas hoy', 'dash.goalReached': '¡Objetivo diario cumplido! 🎉',
    'dash.keepGoing': '¡Sigue así hasta tu objetivo diario!', 'dash.xpToday': 'XP ganados hoy', 'dash.aiStudyPlan': 'Plan de estudio con IA', 'dash.openRoadmap': 'Abrir la ruta CEFR',
    'dash.weeklyPlanTitle': 'Tu plan de estudio de 4 semanas con IA', 'dash.week': 'Semana', 'dash.storiesCompleted': 'Historias completadas', 'dash.listeningTime': 'Tiempo de escucha',
    'dash.totalXp': 'XP total', 'dash.savedWords': 'Palabras guardadas', 'dash.dueReview': 'pendientes de repaso', 'dash.allTime': 'Ganado en total',
    'dash.synced': 'Sincronizado en la nube', 'dash.continueReading': 'Seguir leyendo', 'dash.readStory': 'Leer historia', 'dash.dailyPractice': 'Práctica diaria',
    'dash.doneToday': 'Hecho hoy', 'dash.start': 'Empezar', 'dash.vocabDeck': 'Mazo de vocabulario', 'roadmap.title': 'Ruta de aprendizaje alineada al CEFR',
    'roadmap.subtitle': 'Alineada con el MCER del Consejo de Europa (A0 → C1): todos los niveles están abiertos', 'roadmap.updatePlan': 'Actualizar nivel / plan de IA', 'roadmap.currentLevel': 'Nivel actual', 'roadmap.cefrUnits': 'Unidades CEFR',
    'roadmap.completedLevels': 'Niveles completados', 'roadmap.allUnlocked': 'Todos los niveles desbloqueados', 'roadmap.levelProgress': 'Progreso del nivel', 'roadmap.stories': 'Historias',
    'roadmap.podcasts': 'Pódcasts', 'roadmap.completeUnit': 'Completar unidad', 'roadmap.completed': 'Completado', 'roadmap.done': '✓ HECHO',
    'roadmap.current': '⚡ ACTUAL', 'roadmap.open': 'ABIERTO', 'roadmap.unit': 'UNIDAD', 'speaking.checkPronunciation': 'Comprobar pronunciación',
    'speaking.tryAgain': 'Intentar de nuevo', 'speaking.listenCorrect': 'Escuchar la pronunciación correcta', 'speaking.history': 'Historial de práctica oral', 'settings.title': 'Ajustes de la app',
    'settings.appLanguage': 'Idioma de la interfaz (12 idiomas)', 'settings.direction': 'Dirección', 'landing.badge': '12 IDIOMAS · UNA PLATAFORMA', 'landing.titleLine1': 'Aprende 12 idiomas.',
    'landing.titleLine2': 'Un solo mundo.', 'landing.subtitle': 'Domina el español, el italiano, el alemán, el ruso, el francés, el inglés, el árabe, el japonés, el chino, el turco, el portugués y el coreano con lecciones interactivas, conversaciones con IA y fluidez real.', 'landing.startFree': 'Empezar gratis', 'landing.viewPricing': 'Ver precios',
    'landing.signIn': 'Iniciar sesión', 'landing.pill1': 'Alineado con el MCER (A0–C1)', 'landing.pill2': 'Test de nivel de 18 preguntas', 'landing.pill3': 'Sin tarjeta de crédito',
    'landing.weeklyStreak': 'Racha semanal', 'landing.aiConversation': 'Conversación con IA', 'landing.speakNow': 'Habla ahora',
  },
  fr: {
    'nav.dashboard': 'Tableau de bord', 'nav.roadmap': 'Parcours CECRL', 'nav.languages': 'Langues (12)', 'nav.reading': 'Lecture',
    'nav.listening': 'Compréhension orale', 'nav.speaking': 'Expression orale', 'nav.writing': 'Expression écrite', 'nav.clips': 'Extraits de films',
    'nav.test': 'Test de niveau', 'nav.pricing': 'Tarifs', 'nav.settings': 'Réglages', 'nav.signOut': 'Se déconnecter',
    'nav.upgradeTitle': 'Passer à Fluent', 'nav.upgradeSub': "Débloquez les 12 langues et l'IA sans limite", 'nav.seePlans': 'Voir les offres →', 'topbar.search': 'Rechercher des histoires, des podcasts, des leçons...',
    'topbar.manageLanguages': 'Gérer les 12 langues', 'auth.signIn': 'Se connecter', 'auth.createAccount': 'Créer un compte', 'auth.welcomeBack': 'Bon retour parmi nous !',
    'auth.startJourney': 'Commencez votre parcours en 12 langues', 'auth.email': 'Adresse e-mail', 'auth.password': 'Mot de passe', 'auth.fullName': 'Nom complet',
    'auth.wrongPassword': 'E-mail ou mot de passe incorrect. Vérifiez vos informations et réessayez.', 'dash.hi': 'Bonjour,', 'dash.plan': 'Offre', 'dash.changeLevel': 'Changer de niveau / plan IA',
    'dash.dayStreak': "jours d'affilée", 'dash.dailyProgress': 'Progression du jour', 'dash.activitiesToday': "activités terminées aujourd'hui", 'dash.goalReached': 'Objectif du jour atteint ! 🎉',
    'dash.keepGoing': 'Continuez vers votre objectif du jour !', 'dash.xpToday': "XP gagnés aujourd'hui", 'dash.aiStudyPlan': "Plan d'étude IA", 'dash.openRoadmap': 'Ouvrir le parcours CECRL',
    'dash.weeklyPlanTitle': "Votre plan d'étude IA sur 4 semaines", 'dash.week': 'Semaine', 'dash.storiesCompleted': 'Histoires terminées', 'dash.listeningTime': "Temps d'écoute",
    'dash.totalXp': 'XP au total', 'dash.savedWords': 'Mots enregistrés', 'dash.dueReview': 'à réviser', 'dash.allTime': 'Gagné depuis le début',
    'dash.synced': 'Synchronisé dans le cloud', 'dash.continueReading': 'Continuer la lecture', 'dash.readStory': "Lire l'histoire", 'dash.dailyPractice': 'Pratique du jour',
    'dash.doneToday': "Fait aujourd'hui", 'dash.start': 'Commencer', 'dash.vocabDeck': 'Paquet de vocabulaire', 'roadmap.title': 'Parcours aligné sur le CECRL',
    'roadmap.subtitle': "Aligné sur le CECRL du Conseil de l'Europe (A0 → C1) — tous les niveaux sont accessibles", 'roadmap.updatePlan': 'Mettre à jour le niveau / plan IA', 'roadmap.currentLevel': 'Niveau actuel', 'roadmap.cefrUnits': 'Unités CECRL',
    'roadmap.completedLevels': 'Niveaux terminés', 'roadmap.allUnlocked': 'Tous les niveaux débloqués', 'roadmap.levelProgress': 'Progression du niveau', 'roadmap.stories': 'Histoires',
    'roadmap.podcasts': 'Podcasts', 'roadmap.completeUnit': "Terminer l'unité", 'roadmap.completed': 'Terminé', 'roadmap.done': '✓ FAIT',
    'roadmap.current': '⚡ EN COURS', 'roadmap.open': 'OUVERT', 'roadmap.unit': 'UNITÉ', 'speaking.checkPronunciation': 'Vérifier la prononciation',
    'speaking.tryAgain': 'Réessayer', 'speaking.listenCorrect': 'Écouter la prononciation correcte', 'speaking.history': "Historique de l'oral", 'settings.title': "Réglages de l'application",
    'settings.appLanguage': "Langue de l'interface (12 langues)", 'settings.direction': "Sens d'écriture", 'landing.badge': '12 LANGUES · UNE PLATEFORME', 'landing.titleLine1': 'Apprenez 12 langues.',
    'landing.titleLine2': 'Un seul monde.', 'landing.subtitle': "Maîtrisez l'espagnol, l'italien, l'allemand, le russe, le français, l'anglais, l'arabe, le japonais, le chinois, le turc, le portugais et le coréen grâce à des leçons interactives, des conversations IA et une vraie aisance.", 'landing.startFree': 'Commencer gratuitement', 'landing.viewPricing': 'Voir les tarifs',
    'landing.signIn': 'Se connecter', 'landing.pill1': 'Aligné sur le CECRL (A0–C1)', 'landing.pill2': 'Test de niveau en 18 questions', 'landing.pill3': 'Sans carte bancaire',
    'landing.weeklyStreak': 'Série de la semaine', 'landing.aiConversation': 'Conversation IA', 'landing.speakNow': 'Parlez maintenant',
  },
  de: {
    'nav.dashboard': 'Übersicht', 'nav.roadmap': 'GER-Lernpfad', 'nav.languages': 'Sprachen (12)', 'nav.reading': 'Lesen',
    'nav.listening': 'Hörverstehen', 'nav.speaking': 'Sprechen', 'nav.writing': 'Schreiben', 'nav.clips': 'Filmausschnitte',
    'nav.test': 'Einstufungstest', 'nav.pricing': 'Preise', 'nav.settings': 'Einstellungen', 'nav.signOut': 'Abmelden',
    'nav.upgradeTitle': 'Auf Fluent upgraden', 'nav.upgradeSub': 'Alle 12 Sprachen und unbegrenzte KI freischalten', 'nav.seePlans': 'Tarife ansehen →', 'topbar.search': 'Geschichten, Podcasts, Lektionen suchen ...',
    'topbar.manageLanguages': 'Alle 12 Sprachen verwalten', 'auth.signIn': 'Anmelden', 'auth.createAccount': 'Konto erstellen', 'auth.welcomeBack': 'Willkommen zurück!',
    'auth.startJourney': 'Starte deine Reise durch 12 Sprachen', 'auth.email': 'E-Mail-Adresse', 'auth.password': 'Passwort', 'auth.fullName': 'Vollständiger Name',
    'auth.wrongPassword': 'E-Mail oder Passwort ist falsch. Bitte prüfe deine Angaben und versuche es erneut.', 'dash.hi': 'Hallo,', 'dash.plan': 'Tarif', 'dash.changeLevel': 'Niveau / KI-Plan ändern',
    'dash.dayStreak': 'Tage in Folge', 'dash.dailyProgress': 'Tagesfortschritt', 'dash.activitiesToday': 'Aktivitäten heute abgeschlossen', 'dash.goalReached': 'Tagesziel erreicht! 🎉',
    'dash.keepGoing': 'Bleib dran bis zu deinem Tagesziel!', 'dash.xpToday': 'Heute verdiente XP', 'dash.aiStudyPlan': 'KI-Lernplan', 'dash.openRoadmap': 'GER-Lernpfad öffnen',
    'dash.weeklyPlanTitle': 'Dein 4-Wochen-Lernplan von der KI', 'dash.week': 'Woche', 'dash.storiesCompleted': 'Abgeschlossene Geschichten', 'dash.listeningTime': 'Hörzeit',
    'dash.totalXp': 'XP insgesamt', 'dash.savedWords': 'Gespeicherte Wörter', 'dash.dueReview': 'zur Wiederholung fällig', 'dash.allTime': 'Insgesamt verdient',
    'dash.synced': 'In der Cloud gespeichert', 'dash.continueReading': 'Weiterlesen', 'dash.readStory': 'Geschichte lesen', 'dash.dailyPractice': 'Tägliche Übung',
    'dash.doneToday': 'Heute erledigt', 'dash.start': 'Starten', 'dash.vocabDeck': 'Vokabelstapel', 'roadmap.title': 'Lernpfad nach dem GER',
    'roadmap.subtitle': 'Am GER des Europarats ausgerichtet (A0 → C1) – alle Niveaus sind offen', 'roadmap.updatePlan': 'Niveau / KI-Plan aktualisieren', 'roadmap.currentLevel': 'Aktuelles Niveau', 'roadmap.cefrUnits': 'GER-Einheiten',
    'roadmap.completedLevels': 'Abgeschlossene Niveaus', 'roadmap.allUnlocked': 'Alle Niveaus freigeschaltet', 'roadmap.levelProgress': 'Fortschritt im Niveau', 'roadmap.stories': 'Geschichten',
    'roadmap.podcasts': 'Podcasts', 'roadmap.completeUnit': 'Einheit abschließen', 'roadmap.completed': 'Abgeschlossen', 'roadmap.done': '✓ FERTIG',
    'roadmap.current': '⚡ AKTUELL', 'roadmap.open': 'OFFEN', 'roadmap.unit': 'EINHEIT', 'speaking.checkPronunciation': 'Aussprache prüfen',
    'speaking.tryAgain': 'Noch einmal versuchen', 'speaking.listenCorrect': 'Korrekte Aussprache anhören', 'speaking.history': 'Gespeicherter Sprechverlauf', 'settings.title': 'App-Einstellungen',
    'settings.appLanguage': 'Sprache der Oberfläche (12 Sprachen)', 'settings.direction': 'Schreibrichtung', 'landing.badge': '12 SPRACHEN · EINE PLATTFORM', 'landing.titleLine1': 'Lerne 12 Sprachen.',
    'landing.titleLine2': 'Eine Welt.', 'landing.subtitle': 'Meistere Spanisch, Italienisch, Deutsch, Russisch, Französisch, Englisch, Arabisch, Japanisch, Chinesisch, Türkisch, Portugiesisch und Koreanisch mit interaktiven Lektionen, KI-Gesprächen und echter Sprachsicherheit.', 'landing.startFree': 'Kostenlos starten', 'landing.viewPricing': 'Preise ansehen',
    'landing.signIn': 'Anmelden', 'landing.pill1': 'Am GER ausgerichtet (A0–C1)', 'landing.pill2': 'Einstufungstest mit 18 Fragen', 'landing.pill3': 'Keine Kreditkarte nötig',
    'landing.weeklyStreak': 'Wochenserie', 'landing.aiConversation': 'KI-Gespräch', 'landing.speakNow': 'Jetzt sprechen',
  },
  it: {
    'nav.dashboard': 'Panoramica', 'nav.roadmap': 'Percorso QCER', 'nav.languages': 'Lingue (12)', 'nav.reading': 'Lettura',
    'nav.listening': 'Ascolto', 'nav.speaking': 'Parlato', 'nav.writing': 'Scrittura', 'nav.clips': 'Clip di film',
    'nav.test': 'Test di livello', 'nav.pricing': 'Prezzi', 'nav.settings': 'Impostazioni', 'nav.signOut': 'Esci',
    'nav.upgradeTitle': 'Passa a Fluent', 'nav.upgradeSub': "Sblocca tutte le 12 lingue e l'IA senza limiti", 'nav.seePlans': 'Vedi i piani →', 'topbar.search': 'Cerca storie, podcast, lezioni...',
    'topbar.manageLanguages': 'Gestisci tutte le 12 lingue', 'auth.signIn': 'Accedi', 'auth.createAccount': 'Crea un account', 'auth.welcomeBack': 'Bentornato!',
    'auth.startJourney': 'Inizia il tuo percorso in 12 lingue', 'auth.email': 'Indirizzo e-mail', 'auth.password': 'Password', 'auth.fullName': 'Nome e cognome',
    'auth.wrongPassword': 'E-mail o password non corretti. Controlla i dati e riprova.', 'dash.hi': 'Ciao,', 'dash.plan': 'Piano', 'dash.changeLevel': 'Cambia livello / piano IA',
    'dash.dayStreak': 'giorni di fila', 'dash.dailyProgress': 'Progresso di oggi', 'dash.activitiesToday': 'attività completate oggi', 'dash.goalReached': 'Obiettivo giornaliero raggiunto! 🎉',
    'dash.keepGoing': 'Continua così verso il tuo obiettivo di oggi!', 'dash.xpToday': 'XP guadagnati oggi', 'dash.aiStudyPlan': 'Piano di studio IA', 'dash.openRoadmap': 'Apri il percorso QCER',
    'dash.weeklyPlanTitle': 'Il tuo piano di studio IA di 4 settimane', 'dash.week': 'Settimana', 'dash.storiesCompleted': 'Storie completate', 'dash.listeningTime': 'Tempo di ascolto',
    'dash.totalXp': 'XP totali', 'dash.savedWords': 'Parole salvate', 'dash.dueReview': 'da ripassare', 'dash.allTime': 'Guadagnati in totale',
    'dash.synced': 'Sincronizzato nel cloud', 'dash.continueReading': 'Continua a leggere', 'dash.readStory': 'Leggi la storia', 'dash.dailyPractice': 'Pratica di oggi',
    'dash.doneToday': 'Fatto oggi', 'dash.start': 'Inizia', 'dash.vocabDeck': 'Mazzo di vocaboli', 'roadmap.title': 'Percorso allineato al QCER',
    'roadmap.subtitle': "Allineato al QCER del Consiglio d'Europa (A0 → C1): tutti i livelli sono aperti", 'roadmap.updatePlan': 'Aggiorna livello / piano IA', 'roadmap.currentLevel': 'Livello attuale', 'roadmap.cefrUnits': 'Unità QCER',
    'roadmap.completedLevels': 'Livelli completati', 'roadmap.allUnlocked': 'Tutti i livelli sbloccati', 'roadmap.levelProgress': 'Progresso del livello', 'roadmap.stories': 'Storie',
    'roadmap.podcasts': 'Podcast', 'roadmap.completeUnit': "Completa l'unità", 'roadmap.completed': 'Completato', 'roadmap.done': '✓ FATTO',
    'roadmap.current': '⚡ IN CORSO', 'roadmap.open': 'APERTO', 'roadmap.unit': 'UNITÀ', 'speaking.checkPronunciation': 'Controlla la pronuncia',
    'speaking.tryAgain': 'Riprova', 'speaking.listenCorrect': 'Ascolta la pronuncia corretta', 'speaking.history': 'Cronologia del parlato', 'settings.title': "Impostazioni dell'app",
    'settings.appLanguage': "Lingua dell'interfaccia (12 lingue)", 'settings.direction': 'Direzione', 'landing.badge': '12 LINGUE · UNA PIATTAFORMA', 'landing.titleLine1': 'Impara 12 lingue.',
    'landing.titleLine2': 'Un solo mondo.', 'landing.subtitle': "Padroneggia spagnolo, italiano, tedesco, russo, francese, inglese, arabo, giapponese, cinese, turco, portoghese e coreano con lezioni interattive, conversazioni con l'IA e vera scioltezza.", 'landing.startFree': 'Inizia gratis', 'landing.viewPricing': 'Vedi i prezzi',
    'landing.signIn': 'Accedi', 'landing.pill1': 'Allineato al QCER (A0–C1)', 'landing.pill2': 'Test di livello da 18 domande', 'landing.pill3': 'Nessuna carta di credito',
    'landing.weeklyStreak': 'Serie settimanale', 'landing.aiConversation': 'Conversazione IA', 'landing.speakNow': 'Parla ora',
  },
  tr: {
    'nav.dashboard': 'Panel', 'nav.roadmap': 'CEFR Yol Haritası', 'nav.languages': 'Diller (12)', 'nav.reading': 'Okuma',
    'nav.listening': 'Dinleme', 'nav.speaking': 'Konuşma', 'nav.writing': 'Yazma', 'nav.clips': 'Film Sahneleri',
    'nav.test': 'Seviye Testi', 'nav.pricing': 'Fiyatlar', 'nav.settings': 'Ayarlar', 'nav.signOut': 'Çıkış yap',
    'nav.upgradeTitle': "Fluent'e geç", 'nav.upgradeSub': '12 dilin tamamını ve sınırsız yapay zekâyı aç', 'nav.seePlans': 'Planları gör →', 'topbar.search': 'Hikâye, podcast ve ders ara...',
    'topbar.manageLanguages': '12 dilin tümünü yönet', 'auth.signIn': 'Giriş yap', 'auth.createAccount': 'Hesap oluştur', 'auth.welcomeBack': 'Tekrar hoş geldin!',
    'auth.startJourney': '12 dilli yolculuğuna başla', 'auth.email': 'E-posta adresi', 'auth.password': 'Şifre', 'auth.fullName': 'Ad soyad',
    'auth.wrongPassword': 'E-posta veya şifre hatalı. Bilgilerini kontrol edip yeniden dene.', 'dash.hi': 'Merhaba,', 'dash.plan': 'Paket', 'dash.changeLevel': 'Seviyeyi / yapay zekâ planını değiştir',
    'dash.dayStreak': 'gün üst üste', 'dash.dailyProgress': 'Günlük ilerleme', 'dash.activitiesToday': 'etkinlik bugün tamamlandı', 'dash.goalReached': 'Günlük hedef tamam! 🎉',
    'dash.keepGoing': 'Günlük hedefine doğru devam et!', 'dash.xpToday': 'Bugün kazanılan XP', 'dash.aiStudyPlan': 'Yapay zekâ çalışma planı', 'dash.openRoadmap': 'CEFR yol haritasını aç',
    'dash.weeklyPlanTitle': '4 haftalık yapay zekâ çalışma planın', 'dash.week': 'Hafta', 'dash.storiesCompleted': 'Tamamlanan hikâyeler', 'dash.listeningTime': 'Dinleme süresi',
    'dash.totalXp': 'Toplam XP', 'dash.savedWords': 'Kaydedilen kelimeler', 'dash.dueReview': 'tekrar zamanı', 'dash.allTime': 'Toplam kazanç',
    'dash.synced': 'Buluta kaydedildi', 'dash.continueReading': 'Okumaya devam et', 'dash.readStory': 'Hikâyeyi oku', 'dash.dailyPractice': 'Günlük alıştırma',
    'dash.doneToday': 'Bugün yapıldı', 'dash.start': 'Başla', 'dash.vocabDeck': 'Kelime destesi', 'roadmap.title': 'CEFR uyumlu müfredat haritası',
    'roadmap.subtitle': 'Avrupa Konseyi CEFR ile uyumlu (A0 → C1) — tüm seviyeler açık', 'roadmap.updatePlan': 'Seviyeyi / yapay zekâ planını güncelle', 'roadmap.currentLevel': 'Mevcut seviye', 'roadmap.cefrUnits': 'CEFR üniteleri',
    'roadmap.completedLevels': 'Tamamlanan seviyeler', 'roadmap.allUnlocked': 'Tüm seviyeler açık', 'roadmap.levelProgress': 'Seviye ilerlemesi', 'roadmap.stories': 'Hikâyeler',
    'roadmap.podcasts': 'Podcastler', 'roadmap.completeUnit': 'Üniteyi tamamla', 'roadmap.completed': 'Tamamlandı', 'roadmap.done': '✓ BİTTİ',
    'roadmap.current': '⚡ ŞU AN', 'roadmap.open': 'AÇIK', 'roadmap.unit': 'ÜNİTE', 'speaking.checkPronunciation': 'Telaffuzu kontrol et',
    'speaking.tryAgain': 'Yeniden dene', 'speaking.listenCorrect': 'Doğru telaffuzu dinle', 'speaking.history': 'Konuşma geçmişi', 'settings.title': 'Uygulama ayarları',
    'settings.appLanguage': 'Arayüz dili (12 dil)', 'settings.direction': 'Yön', 'landing.badge': '12 DİL · TEK PLATFORM', 'landing.titleLine1': '12 dil öğren.',
    'landing.titleLine2': 'Tek dünya.', 'landing.subtitle': 'İspanyolca, İtalyanca, Almanca, Rusça, Fransızca, İngilizce, Arapça, Japonca, Çince, Türkçe, Portekizce ve Koreceyi etkileşimli dersler, yapay zekâ sohbetleri ve gerçek akıcılıkla öğren.', 'landing.startFree': 'Ücretsiz başla', 'landing.viewPricing': 'Fiyatları gör',
    'landing.signIn': 'Giriş yap', 'landing.pill1': 'CEFR ile uyumlu (A0–C1)', 'landing.pill2': '18 soruluk seviye testi', 'landing.pill3': 'Kredi kartı gerekmez',
    'landing.weeklyStreak': 'Haftalık seri', 'landing.aiConversation': 'Yapay zekâ sohbeti', 'landing.speakNow': 'Şimdi konuş',
  },
  ru: {
    'nav.dashboard': 'Главная', 'nav.roadmap': 'Маршрут CEFR', 'nav.languages': 'Языки (12)', 'nav.reading': 'Чтение',
    'nav.listening': 'Аудирование', 'nav.speaking': 'Говорение', 'nav.writing': 'Письмо', 'nav.clips': 'Отрывки из фильмов',
    'nav.test': 'Тест уровня', 'nav.pricing': 'Тарифы', 'nav.settings': 'Настройки', 'nav.signOut': 'Выйти',
    'nav.upgradeTitle': 'Перейти на Fluent', 'nav.upgradeSub': 'Откройте все 12 языков и ИИ без ограничений', 'nav.seePlans': 'Смотреть тарифы →', 'topbar.search': 'Поиск рассказов, подкастов, уроков...',
    'topbar.manageLanguages': 'Управление всеми 12 языками', 'auth.signIn': 'Войти', 'auth.createAccount': 'Создать аккаунт', 'auth.welcomeBack': 'С возвращением!',
    'auth.startJourney': 'Начните путь по 12 языкам', 'auth.email': 'Электронная почта', 'auth.password': 'Пароль', 'auth.fullName': 'Полное имя',
    'auth.wrongPassword': 'Неверная почта или пароль. Проверьте данные и попробуйте снова.', 'dash.hi': 'Привет,', 'dash.plan': 'Тариф', 'dash.changeLevel': 'Изменить уровень / план ИИ',
    'dash.dayStreak': 'дней подряд', 'dash.dailyProgress': 'Прогресс за день', 'dash.activitiesToday': 'заданий выполнено сегодня', 'dash.goalReached': 'Дневная цель достигнута! 🎉',
    'dash.keepGoing': 'Не останавливайтесь на пути к дневной цели!', 'dash.xpToday': 'XP за сегодня', 'dash.aiStudyPlan': 'План обучения с ИИ', 'dash.openRoadmap': 'Открыть маршрут CEFR',
    'dash.weeklyPlanTitle': 'Ваш план обучения с ИИ на 4 недели', 'dash.week': 'Неделя', 'dash.storiesCompleted': 'Пройдено рассказов', 'dash.listeningTime': 'Время аудирования',
    'dash.totalXp': 'Всего XP', 'dash.savedWords': 'Сохранённые слова', 'dash.dueReview': 'пора повторить', 'dash.allTime': 'Заработано за всё время',
    'dash.synced': 'Синхронизировано с облаком', 'dash.continueReading': 'Продолжить чтение', 'dash.readStory': 'Читать рассказ', 'dash.dailyPractice': 'Практика дня',
    'dash.doneToday': 'Сделано сегодня', 'dash.start': 'Начать', 'dash.vocabDeck': 'Колода слов', 'roadmap.title': 'Маршрут по системе CEFR',
    'roadmap.subtitle': 'Соответствует CEFR Совета Европы (A0 → C1) — все уровни открыты', 'roadmap.updatePlan': 'Обновить уровень / план ИИ', 'roadmap.currentLevel': 'Текущий уровень', 'roadmap.cefrUnits': 'Модули CEFR',
    'roadmap.completedLevels': 'Пройденные уровни', 'roadmap.allUnlocked': 'Все уровни открыты', 'roadmap.levelProgress': 'Прогресс уровня', 'roadmap.stories': 'Рассказы',
    'roadmap.podcasts': 'Подкасты', 'roadmap.completeUnit': 'Завершить модуль', 'roadmap.completed': 'Пройдено', 'roadmap.done': '✓ ГОТОВО',
    'roadmap.current': '⚡ ТЕКУЩИЙ', 'roadmap.open': 'ОТКРЫТ', 'roadmap.unit': 'МОДУЛЬ', 'speaking.checkPronunciation': 'Проверить произношение',
    'speaking.tryAgain': 'Ещё раз', 'speaking.listenCorrect': 'Слушать правильное произношение', 'speaking.history': 'История речи', 'settings.title': 'Настройки приложения',
    'settings.appLanguage': 'Язык интерфейса (12 языков)', 'settings.direction': 'Направление', 'landing.badge': '12 ЯЗЫКОВ · ОДНА ПЛАТФОРМА', 'landing.titleLine1': 'Учите 12 языков.',
    'landing.titleLine2': 'Один мир.', 'landing.subtitle': 'Освойте испанский, итальянский, немецкий, русский, французский, английский, арабский, японский, китайский, турецкий, португальский и корейский с интерактивными уроками, разговорами с ИИ и настоящей беглостью.', 'landing.startFree': 'Начать бесплатно', 'landing.viewPricing': 'Смотреть тарифы',
    'landing.signIn': 'Войти', 'landing.pill1': 'Соответствует CEFR (A0–C1)', 'landing.pill2': 'Тест уровня из 18 вопросов', 'landing.pill3': 'Без банковской карты',
    'landing.weeklyStreak': 'Серия за неделю', 'landing.aiConversation': 'Разговор с ИИ', 'landing.speakNow': 'Говорите сейчас',
  },
  zh: {
    'nav.dashboard': '主页', 'nav.roadmap': 'CEFR 学习路线', 'nav.languages': '语言（12 种）', 'nav.reading': '阅读',
    'nav.listening': '听力', 'nav.speaking': '口语', 'nav.writing': '写作', 'nav.clips': '电影片段',
    'nav.test': '水平测试', 'nav.pricing': '价格', 'nav.settings': '设置', 'nav.signOut': '退出登录',
    'nav.upgradeTitle': '升级到 Fluent', 'nav.upgradeSub': '解锁全部 12 种语言和无限次 AI', 'nav.seePlans': '查看套餐 →', 'topbar.search': '搜索故事、播客、课程……',
    'topbar.manageLanguages': '管理全部 12 种语言', 'auth.signIn': '登录', 'auth.createAccount': '注册账号', 'auth.welcomeBack': '欢迎回来！',
    'auth.startJourney': '开始你的 12 语言之旅', 'auth.email': '电子邮箱', 'auth.password': '密码', 'auth.fullName': '姓名',
    'auth.wrongPassword': '邮箱或密码不正确，请检查后重试。', 'dash.hi': '你好，', 'dash.plan': '套餐', 'dash.changeLevel': '更改等级 / AI 计划',
    'dash.dayStreak': '天连续学习', 'dash.dailyProgress': '今日进度', 'dash.activitiesToday': '个活动今天已完成', 'dash.goalReached': '今日目标已达成！🎉',
    'dash.keepGoing': '继续朝今天的目标前进！', 'dash.xpToday': '今日获得的 XP', 'dash.aiStudyPlan': 'AI 学习计划', 'dash.openRoadmap': '打开 CEFR 学习路线',
    'dash.weeklyPlanTitle': '你的 4 周 AI 学习计划', 'dash.week': '第几周', 'dash.storiesCompleted': '已完成故事', 'dash.listeningTime': '听力时长',
    'dash.totalXp': '总 XP', 'dash.savedWords': '已收藏单词', 'dash.dueReview': '待复习', 'dash.allTime': '累计获得',
    'dash.synced': '已同步到云端', 'dash.continueReading': '继续阅读', 'dash.readStory': '阅读故事', 'dash.dailyPractice': '今日练习',
    'dash.doneToday': '今日已完成', 'dash.start': '开始', 'dash.vocabDeck': '词汇卡组', 'roadmap.title': '对齐 CEFR 的课程路线',
    'roadmap.subtitle': '对齐欧洲委员会 CEFR 标准（A0 → C1）——所有等级都可自由查看', 'roadmap.updatePlan': '更新等级 / AI 计划', 'roadmap.currentLevel': '当前等级', 'roadmap.cefrUnits': 'CEFR 单元',
    'roadmap.completedLevels': '已完成等级', 'roadmap.allUnlocked': '所有等级已解锁', 'roadmap.levelProgress': '等级进度', 'roadmap.stories': '故事',
    'roadmap.podcasts': '播客', 'roadmap.completeUnit': '完成单元', 'roadmap.completed': '已完成', 'roadmap.done': '✓ 已完成',
    'roadmap.current': '⚡ 当前', 'roadmap.open': '可开始', 'roadmap.unit': '单元', 'speaking.checkPronunciation': '检查发音',
    'speaking.tryAgain': '再试一次', 'speaking.listenCorrect': '听正确发音', 'speaking.history': '口语记录', 'settings.title': '应用设置',
    'settings.appLanguage': '界面语言（12 种）', 'settings.direction': '文字方向', 'landing.badge': '12 种语言 · 一个平台', 'landing.titleLine1': '学 12 种语言。',
    'landing.titleLine2': '同一个世界。', 'landing.subtitle': '用互动课程、AI 对话和真实场景的流利训练，掌握西班牙语、意大利语、德语、俄语、法语、英语、阿拉伯语、日语、中文、土耳其语、葡萄牙语和韩语。', 'landing.startFree': '免费开始学习', 'landing.viewPricing': '查看价格',
    'landing.signIn': '登录', 'landing.pill1': '对齐 CEFR（A0–C1）', 'landing.pill2': '18 题水平测试', 'landing.pill3': '无需信用卡',
    'landing.weeklyStreak': '本周连续学习', 'landing.aiConversation': 'AI 对话', 'landing.speakNow': '现在开口说',
  },
  ja: {
    'nav.dashboard': 'ダッシュボード', 'nav.roadmap': 'CEFR ロードマップ', 'nav.languages': '言語（12言語）', 'nav.reading': 'リーディング',
    'nav.listening': 'リスニング', 'nav.speaking': 'スピーキング', 'nav.writing': 'ライティング', 'nav.clips': '映画クリップ',
    'nav.test': 'レベル判定テスト', 'nav.pricing': '料金プラン', 'nav.settings': '設定', 'nav.signOut': 'ログアウト',
    'nav.upgradeTitle': 'Fluent にアップグレード', 'nav.upgradeSub': '12言語すべてと無制限のAIを利用できます', 'nav.seePlans': 'プランを見る →', 'topbar.search': 'ストーリー、ポッドキャスト、レッスンを検索…',
    'topbar.manageLanguages': '12言語をまとめて管理', 'auth.signIn': 'ログイン', 'auth.createAccount': 'アカウントを作成', 'auth.welcomeBack': 'おかえりなさい！',
    'auth.startJourney': '12言語の学びを始めましょう', 'auth.email': 'メールアドレス', 'auth.password': 'パスワード', 'auth.fullName': '氏名',
    'auth.wrongPassword': 'メールアドレスまたはパスワードが違います。確認してもう一度お試しください。', 'dash.hi': 'こんにちは、', 'dash.plan': 'プラン', 'dash.changeLevel': 'レベル／AIプランを変更',
    'dash.dayStreak': '日連続', 'dash.dailyProgress': '今日の進み具合', 'dash.activitiesToday': '件のアクティビティを今日完了', 'dash.goalReached': '今日の目標を達成しました！🎉',
    'dash.keepGoing': '今日の目標に向けてこの調子で続けましょう！', 'dash.xpToday': '今日獲得したXP', 'dash.aiStudyPlan': 'AI学習プラン', 'dash.openRoadmap': 'CEFRロードマップを開く',
    'dash.weeklyPlanTitle': '4週間のAI学習プラン', 'dash.week': '週', 'dash.storiesCompleted': '読了したストーリー', 'dash.listeningTime': 'リスニング時間',
    'dash.totalXp': '合計XP', 'dash.savedWords': '保存した単語', 'dash.dueReview': '復習の時期', 'dash.allTime': 'これまでの合計',
    'dash.synced': 'クラウドに同期済み', 'dash.continueReading': '続きを読む', 'dash.readStory': 'ストーリーを読む', 'dash.dailyPractice': '今日の練習',
    'dash.doneToday': '今日の分は完了', 'dash.start': 'はじめる', 'dash.vocabDeck': '単語カード', 'roadmap.title': 'CEFR準拠のカリキュラム',
    'roadmap.subtitle': '欧州評議会のCEFR（A0 → C1）に準拠 — すべてのレベルを自由に見られます', 'roadmap.updatePlan': 'レベル／AIプランを更新', 'roadmap.currentLevel': '現在のレベル', 'roadmap.cefrUnits': 'CEFRユニット',
    'roadmap.completedLevels': '完了したレベル', 'roadmap.allUnlocked': 'すべてのレベルが解放済み', 'roadmap.levelProgress': 'レベルの進捗', 'roadmap.stories': 'ストーリー',
    'roadmap.podcasts': 'ポッドキャスト', 'roadmap.completeUnit': 'ユニットを完了', 'roadmap.completed': '完了', 'roadmap.done': '✓ 完了',
    'roadmap.current': '⚡ 学習中', 'roadmap.open': '未着手', 'roadmap.unit': 'ユニット', 'speaking.checkPronunciation': '発音をチェック',
    'speaking.tryAgain': 'もう一度', 'speaking.listenCorrect': '正しい発音を聞く', 'speaking.history': 'スピーキング履歴', 'settings.title': 'アプリの設定',
    'settings.appLanguage': '表示言語（12言語）', 'settings.direction': '文字の方向', 'landing.badge': '12言語 · ひとつのプラットフォーム', 'landing.titleLine1': '12言語を学ぶ。',
    'landing.titleLine2': 'ひとつの世界。', 'landing.subtitle': 'スペイン語・イタリア語・ドイツ語・ロシア語・フランス語・英語・アラビア語・日本語・中国語・トルコ語・ポルトガル語・韓国語を、対話型レッスンとAI会話、実践的な練習で身につけましょう。', 'landing.startFree': '無料で始める', 'landing.viewPricing': '料金を見る',
    'landing.signIn': 'ログイン', 'landing.pill1': 'CEFR（A0–C1）準拠', 'landing.pill2': '18問のレベル判定テスト', 'landing.pill3': 'クレジットカード不要',
    'landing.weeklyStreak': '今週の連続学習', 'landing.aiConversation': 'AI会話', 'landing.speakNow': '今すぐ話す',
  },
  pt: {
    'nav.dashboard': 'Painel', 'nav.roadmap': 'Percurso QECR', 'nav.languages': 'Idiomas (12)', 'nav.reading': 'Leitura',
    'nav.listening': 'Compreensão auditiva', 'nav.speaking': 'Expressão oral', 'nav.writing': 'Escrita', 'nav.clips': 'Cenas de filmes',
    'nav.test': 'Teste de nível', 'nav.pricing': 'Preços', 'nav.settings': 'Configurações', 'nav.signOut': 'Sair',
    'nav.upgradeTitle': 'Passar para o Fluent', 'nav.upgradeSub': 'Desbloqueie os 12 idiomas e a IA sem limites', 'nav.seePlans': 'Ver planos →', 'topbar.search': 'Pesquise histórias, podcasts, lições...',
    'topbar.manageLanguages': 'Gerenciar os 12 idiomas', 'auth.signIn': 'Entrar', 'auth.createAccount': 'Criar conta', 'auth.welcomeBack': 'Que bom te ver de novo!',
    'auth.startJourney': 'Comece sua jornada em 12 idiomas', 'auth.email': 'E-mail', 'auth.password': 'Senha', 'auth.fullName': 'Nome completo',
    'auth.wrongPassword': 'E-mail ou senha incorretos. Confira seus dados e tente de novo.', 'dash.hi': 'Olá,', 'dash.plan': 'Plano', 'dash.changeLevel': 'Mudar nível / plano de IA',
    'dash.dayStreak': 'dias seguidos', 'dash.dailyProgress': 'Progresso de hoje', 'dash.activitiesToday': 'atividades concluídas hoje', 'dash.goalReached': 'Meta do dia batida! 🎉',
    'dash.keepGoing': 'Continue firme até a sua meta do dia!', 'dash.xpToday': 'XP ganhos hoje', 'dash.aiStudyPlan': 'Plano de estudos com IA', 'dash.openRoadmap': 'Abrir o percurso QECR',
    'dash.weeklyPlanTitle': 'Seu plano de estudos de 4 semanas com IA', 'dash.week': 'Semana', 'dash.storiesCompleted': 'Histórias concluídas', 'dash.listeningTime': 'Tempo de escuta',
    'dash.totalXp': 'XP total', 'dash.savedWords': 'Palavras salvas', 'dash.dueReview': 'para revisar', 'dash.allTime': 'Ganho total',
    'dash.synced': 'Sincronizado na nuvem', 'dash.continueReading': 'Continuar lendo', 'dash.readStory': 'Ler história', 'dash.dailyPractice': 'Prática do dia',
    'dash.doneToday': 'Feito hoje', 'dash.start': 'Começar', 'dash.vocabDeck': 'Baralho de vocabulário', 'roadmap.title': 'Percurso alinhado ao QECR',
    'roadmap.subtitle': 'Alinhado ao QECR do Conselho da Europa (A0 → C1) — todos os níveis estão abertos', 'roadmap.updatePlan': 'Atualizar nível / plano de IA', 'roadmap.currentLevel': 'Nível atual', 'roadmap.cefrUnits': 'Unidades QECR',
    'roadmap.completedLevels': 'Níveis concluídos', 'roadmap.allUnlocked': 'Todos os níveis liberados', 'roadmap.levelProgress': 'Progresso do nível', 'roadmap.stories': 'Histórias',
    'roadmap.podcasts': 'Podcasts', 'roadmap.completeUnit': 'Concluir unidade', 'roadmap.completed': 'Concluído', 'roadmap.done': '✓ FEITO',
    'roadmap.current': '⚡ ATUAL', 'roadmap.open': 'ABERTO', 'roadmap.unit': 'UNIDADE', 'speaking.checkPronunciation': 'Conferir pronúncia',
    'speaking.tryAgain': 'Tentar de novo', 'speaking.listenCorrect': 'Ouvir a pronúncia correta', 'speaking.history': 'Histórico de fala', 'settings.title': 'Configurações do app',
    'settings.appLanguage': 'Idioma da interface (12 idiomas)', 'settings.direction': 'Direção', 'landing.badge': '12 IDIOMAS · UMA PLATAFORMA', 'landing.titleLine1': 'Aprenda 12 idiomas.',
    'landing.titleLine2': 'Um só mundo.', 'landing.subtitle': 'Domine espanhol, italiano, alemão, russo, francês, inglês, árabe, japonês, chinês, turco, português e coreano com lições interativas, conversas com IA e fluência de verdade.', 'landing.startFree': 'Começar grátis', 'landing.viewPricing': 'Ver preços',
    'landing.signIn': 'Entrar', 'landing.pill1': 'Alinhado ao QECR (A0–C1)', 'landing.pill2': 'Teste de nível com 18 perguntas', 'landing.pill3': 'Sem cartão de crédito',
    'landing.weeklyStreak': 'Sequência da semana', 'landing.aiConversation': 'Conversa com IA', 'landing.speakNow': 'Fale agora',
  },
  ko: {
    'nav.dashboard': '대시보드', 'nav.roadmap': 'CEFR 로드맵', 'nav.languages': '언어(12개)', 'nav.reading': '읽기',
    'nav.listening': '듣기', 'nav.speaking': '말하기', 'nav.writing': '쓰기', 'nav.clips': '영화 클립',
    'nav.test': '레벨 테스트', 'nav.pricing': '요금제', 'nav.settings': '설정', 'nav.signOut': '로그아웃',
    'nav.upgradeTitle': 'Fluent로 업그레이드', 'nav.upgradeSub': '12개 언어 전체와 무제한 AI를 이용하세요', 'nav.seePlans': '요금제 보기 →', 'topbar.search': '스토리, 팟캐스트, 레슨 검색...',
    'topbar.manageLanguages': '12개 언어 전체 관리', 'auth.signIn': '로그인', 'auth.createAccount': '계정 만들기', 'auth.welcomeBack': '다시 오신 것을 환영합니다!',
    'auth.startJourney': '12개 언어 여정을 시작하세요', 'auth.email': '이메일 주소', 'auth.password': '비밀번호', 'auth.fullName': '이름',
    'auth.wrongPassword': '이메일 또는 비밀번호가 올바르지 않습니다. 확인 후 다시 시도해 주세요.', 'dash.hi': '안녕하세요,', 'dash.plan': '요금제', 'dash.changeLevel': '레벨 / AI 플랜 변경',
    'dash.dayStreak': '일 연속', 'dash.dailyProgress': '오늘의 진행 상황', 'dash.activitiesToday': '개 활동을 오늘 완료', 'dash.goalReached': '오늘 목표를 달성했어요! 🎉',
    'dash.keepGoing': '오늘의 목표를 향해 계속 나아가세요!', 'dash.xpToday': '오늘 획득한 XP', 'dash.aiStudyPlan': 'AI 학습 플랜', 'dash.openRoadmap': 'CEFR 로드맵 열기',
    'dash.weeklyPlanTitle': '4주 AI 학습 플랜', 'dash.week': '주차', 'dash.storiesCompleted': '완료한 스토리', 'dash.listeningTime': '듣기 시간',
    'dash.totalXp': '총 XP', 'dash.savedWords': '저장한 단어', 'dash.dueReview': '복습 예정', 'dash.allTime': '누적 획득',
    'dash.synced': '클라우드에 동기화됨', 'dash.continueReading': '이어 읽기', 'dash.readStory': '스토리 읽기', 'dash.dailyPractice': '오늘의 연습',
    'dash.doneToday': '오늘 완료', 'dash.start': '시작', 'dash.vocabDeck': '단어 카드', 'roadmap.title': 'CEFR 기준 커리큘럼 로드맵',
    'roadmap.subtitle': '유럽평의회 CEFR(A0 → C1) 기준 — 모든 레벨을 자유롭게 볼 수 있어요', 'roadmap.updatePlan': '레벨 / AI 플랜 업데이트', 'roadmap.currentLevel': '현재 레벨', 'roadmap.cefrUnits': 'CEFR 단원',
    'roadmap.completedLevels': '완료한 레벨', 'roadmap.allUnlocked': '모든 레벨이 열려 있어요', 'roadmap.levelProgress': '레벨 진행률', 'roadmap.stories': '스토리',
    'roadmap.podcasts': '팟캐스트', 'roadmap.completeUnit': '단원 완료하기', 'roadmap.completed': '완료', 'roadmap.done': '✓ 완료',
    'roadmap.current': '⚡ 진행 중', 'roadmap.open': '시작 가능', 'roadmap.unit': '단원', 'speaking.checkPronunciation': '발음 확인',
    'speaking.tryAgain': '다시 하기', 'speaking.listenCorrect': '정확한 발음 듣기', 'speaking.history': '말하기 기록', 'settings.title': '앱 설정',
    'settings.appLanguage': '인터페이스 언어(12개)', 'settings.direction': '글자 방향', 'landing.badge': '12개 언어 · 하나의 플랫폼', 'landing.titleLine1': '12개 언어를 배우세요.',
    'landing.titleLine2': '하나의 세상.', 'landing.subtitle': '스페인어, 이탈리아어, 독일어, 러시아어, 프랑스어, 영어, 아랍어, 일본어, 중국어, 터키어, 포르투갈어, 한국어를 인터랙티브 레슨과 AI 대화, 실전 연습으로 익혀 보세요.', 'landing.startFree': '무료로 시작하기', 'landing.viewPricing': '요금 보기',
    'landing.signIn': '로그인', 'landing.pill1': 'CEFR(A0–C1) 기준', 'landing.pill2': '18문항 레벨 테스트', 'landing.pill3': '신용카드 필요 없음',
    'landing.weeklyStreak': '이번 주 연속 학습', 'landing.aiConversation': 'AI 대화', 'landing.speakNow': '지금 말해 보세요',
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
