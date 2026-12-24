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
  | 'nav.aiTutor' | 'nav.openSidebar' | 'nav.closeSidebar'
  | 'footer.platform' | 'footer.home' | 'footer.contact' | 'footer.legal'
  | 'footer.privacy' | 'footer.terms' | 'footer.refund' | 'footer.createdBy' | 'footer.rights'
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
  | 'dash.planSummaryDefault' | 'dash.certProgressPrefix' | 'dash.certProgressSuffix'
  | 'dash.certReady' | 'dash.certView'
  | 'dash.deckHint' | 'dash.closeReview' | 'dash.noMeaning' | 'dash.showMeaning'
  | 'dash.again' | 'dash.good' | 'dash.easy'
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
  'nav.aiTutor': 'AI Tutor',
  'nav.openSidebar': 'Open sidebar',
  'nav.closeSidebar': 'Close sidebar',
  'footer.platform': 'Platform',
  'footer.home': 'Home',
  'footer.contact': 'Contact',
  'footer.legal': 'Legal',
  'footer.privacy': 'Privacy Policy',
  'footer.terms': 'Terms of Service',
  'footer.refund': 'Refund Policy',
  'footer.createdBy': 'Created by',
  'footer.rights': 'All rights reserved.',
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
  'dash.planSummaryDefault': 'Personalized CEFR roadmap tailored to your daily goal.',
  'dash.certProgressPrefix': '',
  'dash.certProgressSuffix': 'completed in {lang}',
  'dash.certReady': 'Your certificate of completion is ready (PDF)',
  'dash.certView': 'View & Download Certificate',
  'dash.deckHint': 'Click words in Reading or Listening to build your deck',
  'dash.closeReview': 'Close review',
  'dash.noMeaning': 'No definition saved.',
  'dash.showMeaning': 'Show Meaning',
  'dash.again': 'Again',
  'dash.good': 'Good',
  'dash.easy': 'Easy',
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
    'nav.aiTutor': 'المعلّم الذكي AI',
    'nav.openSidebar': 'فتح القائمة الجانبية',
    'nav.closeSidebar': 'إغلاق القائمة الجانبية',
    'footer.platform': 'المنصة',
    'footer.home': 'الرئيسية',
    'footer.contact': 'تواصل معنا',
    'footer.legal': 'السياسات والقانونية',
    'footer.privacy': 'سياسة الخصوصية',
    'footer.terms': 'شروط الاستخدام',
    'footer.refund': 'سياسة الاسترجاع',
    'footer.createdBy': 'تطوير وتصميم',
    'footer.rights': 'جميع الحقوق محفوظة.',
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
    'dash.planSummaryDefault': 'خطة ذكية مخصصة لمستواك وأهدافك اليومية.',
    'dash.certProgressPrefix': 'إنجاز ',
    'dash.certProgressSuffix': 'في {lang}',
    'dash.certReady': 'شهادة إتمامك جاهزة للعرض والتحميل (PDF)',
    'dash.certView': 'عرض وتحميل الشهادة',
    'dash.deckHint': 'اضغط على أي كلمة في القراءة أو الاستماع لحفظها هنا',
    'dash.closeReview': 'إغلاق المراجعة',
    'dash.noMeaning': 'لا يوجد معنى محفوظ.',
    'dash.showMeaning': 'إظهار المعنى',
    'dash.again': 'مرة أخرى',
    'dash.good': 'جيد',
    'dash.easy': 'سهل',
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
    'nav.aiTutor': 'Tutor con IA', 'nav.openSidebar': 'Abrir el menú lateral', 'nav.closeSidebar': 'Cerrar el menú lateral', 'footer.platform': 'Plataforma',
    'footer.home': 'Inicio', 'footer.contact': 'Contacto', 'footer.legal': 'Legal', 'footer.privacy': 'Política de privacidad',
    'footer.terms': 'Términos del servicio', 'footer.refund': 'Política de reembolsos', 'footer.createdBy': 'Creado por', 'footer.rights': 'Todos los derechos reservados.',
  },
  fr: {
    'nav.aiTutor': 'Tuteur IA', 'nav.openSidebar': 'Ouvrir le menu latéral', 'nav.closeSidebar': 'Fermer le menu latéral', 'footer.platform': 'Plateforme',
    'footer.home': 'Accueil', 'footer.contact': 'Contact', 'footer.legal': 'Mentions légales', 'footer.privacy': 'Politique de confidentialité',
    'footer.terms': "Conditions d'utilisation", 'footer.refund': 'Politique de remboursement', 'footer.createdBy': 'Créé par', 'footer.rights': 'Tous droits réservés.',
  },
  de: {
    'nav.aiTutor': 'KI-Tutor', 'nav.openSidebar': 'Seitenmenü öffnen', 'nav.closeSidebar': 'Seitenmenü schließen', 'footer.platform': 'Plattform',
    'footer.home': 'Startseite', 'footer.contact': 'Kontakt', 'footer.legal': 'Rechtliches', 'footer.privacy': 'Datenschutzerklärung',
    'footer.terms': 'Nutzungsbedingungen', 'footer.refund': 'Rückerstattungsrichtlinie', 'footer.createdBy': 'Entwickelt von', 'footer.rights': 'Alle Rechte vorbehalten.',
  },
  it: {
    'nav.aiTutor': 'Tutor IA', 'nav.openSidebar': 'Apri il menu laterale', 'nav.closeSidebar': 'Chiudi il menu laterale', 'footer.platform': 'Piattaforma',
    'footer.home': 'Home', 'footer.contact': 'Contatti', 'footer.legal': 'Note legali', 'footer.privacy': 'Informativa sulla privacy',
    'footer.terms': 'Termini di servizio', 'footer.refund': 'Politica di rimborso', 'footer.createdBy': 'Creato da', 'footer.rights': 'Tutti i diritti riservati.',
  },
  tr: {
    'nav.aiTutor': 'Yapay zekâ öğretmeni', 'nav.openSidebar': 'Yan menüyü aç', 'nav.closeSidebar': 'Yan menüyü kapat', 'footer.platform': 'Platform',
    'footer.home': 'Ana sayfa', 'footer.contact': 'İletişim', 'footer.legal': 'Yasal', 'footer.privacy': 'Gizlilik politikası',
    'footer.terms': 'Kullanım koşulları', 'footer.refund': 'İade politikası', 'footer.createdBy': 'Geliştiren', 'footer.rights': 'Tüm hakları saklıdır.',
  },
  ru: {
    'nav.aiTutor': 'ИИ-репетитор', 'nav.openSidebar': 'Открыть боковое меню', 'nav.closeSidebar': 'Закрыть боковое меню', 'footer.platform': 'Платформа',
    'footer.home': 'Главная', 'footer.contact': 'Связаться с нами', 'footer.legal': 'Документы', 'footer.privacy': 'Политика конфиденциальности',
    'footer.terms': 'Условия использования', 'footer.refund': 'Политика возврата', 'footer.createdBy': 'Разработано', 'footer.rights': 'Все права защищены.',
  },
  zh: {
    'nav.aiTutor': 'AI 辅导', 'nav.openSidebar': '打开侧边菜单', 'nav.closeSidebar': '关闭侧边菜单', 'footer.platform': '平台',
    'footer.home': '首页', 'footer.contact': '联系我们', 'footer.legal': '法律条款', 'footer.privacy': '隐私政策',
    'footer.terms': '服务条款', 'footer.refund': '退款政策', 'footer.createdBy': '开发者', 'footer.rights': '版权所有。',
  },
  ja: {
    'nav.aiTutor': 'AIチューター', 'nav.openSidebar': 'サイドメニューを開く', 'nav.closeSidebar': 'サイドメニューを閉じる', 'footer.platform': 'プラットフォーム',
    'footer.home': 'ホーム', 'footer.contact': 'お問い合わせ', 'footer.legal': '法的事項', 'footer.privacy': 'プライバシーポリシー',
    'footer.terms': '利用規約', 'footer.refund': '返金ポリシー', 'footer.createdBy': '制作', 'footer.rights': 'All rights reserved.',
  },
  pt: {
    'nav.aiTutor': 'Tutor com IA', 'nav.openSidebar': 'Abrir o menu lateral', 'nav.closeSidebar': 'Fechar o menu lateral', 'footer.platform': 'Plataforma',
    'footer.home': 'Início', 'footer.contact': 'Contato', 'footer.legal': 'Jurídico', 'footer.privacy': 'Política de privacidade',
    'footer.terms': 'Termos de uso', 'footer.refund': 'Política de reembolso', 'footer.createdBy': 'Criado por', 'footer.rights': 'Todos os direitos reservados.',
  },
  ko: {
    'nav.aiTutor': 'AI 튜터', 'nav.openSidebar': '사이드 메뉴 열기', 'nav.closeSidebar': '사이드 메뉴 닫기', 'footer.platform': '플랫폼',
    'footer.home': '홈', 'footer.contact': '문의하기', 'footer.legal': '법적 고지', 'footer.privacy': '개인정보 처리방침',
    'footer.terms': '이용약관', 'footer.refund': '환불 정책', 'footer.createdBy': '제작', 'footer.rights': '모든 권리 보유.',
  },
};

interface I18nContextValue {
  lang: UILanguage;
  setLangCode: (code: string) => void;
  /** Translate a key, filling {placeholders} from vars. */
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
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

  const t = (key: TranslationKey, vars?: Record<string, string | number>): string => {
    const raw = TRANSLATIONS[lang.code]?.[key] || EN[key] || '';
    if (!vars) return raw;
    return raw.replace(/\{(\w+)\}/g, (_match, name: string) =>
      vars[name] === undefined ? `{${name}}` : String(vars[name]),
    );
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
