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
    'dash.planSummaryDefault': 'Ruta CEFR personalizada según tu objetivo diario.', 'dash.certProgressPrefix': '', 'dash.certProgressSuffix': 'completado en {lang}', 'dash.certReady': 'Tu certificado de finalización está listo (PDF)',
    'dash.certView': 'Ver y descargar el certificado', 'dash.deckHint': 'Pulsa las palabras en Lectura o Escucha para guardarlas aquí', 'dash.closeReview': 'Cerrar el repaso', 'dash.noMeaning': 'No hay definición guardada.',
    'dash.showMeaning': 'Ver el significado', 'dash.again': 'Otra vez', 'dash.good': 'Bien', 'dash.easy': 'Fácil',
  },
  fr: {
    'dash.planSummaryDefault': 'Parcours CECRL personnalisé selon votre objectif quotidien.', 'dash.certProgressPrefix': '', 'dash.certProgressSuffix': 'terminé en {lang}', 'dash.certReady': 'Votre certificat de fin de parcours est prêt (PDF)',
    'dash.certView': 'Voir et télécharger le certificat', 'dash.deckHint': 'Touchez les mots dans Lecture ou Écoute pour les garder ici', 'dash.closeReview': 'Fermer la révision', 'dash.noMeaning': 'Aucune définition enregistrée.',
    'dash.showMeaning': 'Voir le sens', 'dash.again': 'Encore', 'dash.good': 'Bien', 'dash.easy': 'Facile',
  },
  de: {
    'dash.planSummaryDefault': 'Persönlicher GER-Lernpfad, passend zu deinem Tagesziel.', 'dash.certProgressPrefix': '', 'dash.certProgressSuffix': 'abgeschlossen in {lang}', 'dash.certReady': 'Dein Abschlusszertifikat ist fertig (PDF)',
    'dash.certView': 'Zertifikat ansehen und herunterladen', 'dash.deckHint': 'Tippe Wörter beim Lesen oder Hören an, um sie hier zu speichern', 'dash.closeReview': 'Wiederholung schließen', 'dash.noMeaning': 'Keine Bedeutung gespeichert.',
    'dash.showMeaning': 'Bedeutung zeigen', 'dash.again': 'Nochmal', 'dash.good': 'Gut', 'dash.easy': 'Leicht',
  },
  it: {
    'dash.planSummaryDefault': 'Percorso QCER personalizzato sul tuo obiettivo giornaliero.', 'dash.certProgressPrefix': '', 'dash.certProgressSuffix': 'completato in {lang}', 'dash.certReady': 'Il tuo certificato di completamento è pronto (PDF)',
    'dash.certView': 'Vedi e scarica il certificato', 'dash.deckHint': 'Tocca le parole in Lettura o Ascolto per salvarle qui', 'dash.closeReview': 'Chiudi il ripasso', 'dash.noMeaning': 'Nessuna definizione salvata.',
    'dash.showMeaning': 'Mostra il significato', 'dash.again': 'Di nuovo', 'dash.good': 'Bene', 'dash.easy': 'Facile',
  },
  tr: {
    'dash.planSummaryDefault': 'Günlük hedefine göre kişiselleştirilmiş CEFR yol haritası.', 'dash.certProgressPrefix': '', 'dash.certProgressSuffix': '{lang} dilinde tamamlandı', 'dash.certReady': 'Tamamlama sertifikan hazır (PDF)',
    'dash.certView': 'Sertifikayı görüntüle ve indir', 'dash.deckHint': 'Okuma veya Dinleme bölümünde kelimelere dokun, burada biriksin', 'dash.closeReview': 'Tekrarı kapat', 'dash.noMeaning': 'Kayıtlı anlam yok.',
    'dash.showMeaning': 'Anlamı göster', 'dash.again': 'Tekrar', 'dash.good': 'İyi', 'dash.easy': 'Kolay',
  },
  ru: {
    'dash.planSummaryDefault': 'Персональный маршрут CEFR под вашу дневную цель.', 'dash.certProgressPrefix': '', 'dash.certProgressSuffix': 'пройдено в языке {lang}', 'dash.certReady': 'Ваш сертификат о прохождении готов (PDF)',
    'dash.certView': 'Открыть и скачать сертификат', 'dash.deckHint': 'Нажимайте на слова в чтении или аудировании, чтобы сохранить их здесь', 'dash.closeReview': 'Закрыть повторение', 'dash.noMeaning': 'Определение не сохранено.',
    'dash.showMeaning': 'Показать значение', 'dash.again': 'Ещё раз', 'dash.good': 'Хорошо', 'dash.easy': 'Легко',
  },
  zh: {
    'dash.planSummaryDefault': '根据你的每日目标定制的 CEFR 学习路线。', 'dash.certProgressPrefix': '', 'dash.certProgressSuffix': '已在{lang}完成', 'dash.certReady': '你的结业证书已就绪（PDF）',
    'dash.certView': '查看并下载证书', 'dash.deckHint': '在阅读或听力里点单词，就能收进这里', 'dash.closeReview': '关闭复习', 'dash.noMeaning': '没有保存释义。',
    'dash.showMeaning': '显示释义', 'dash.again': '再来一次', 'dash.good': '不错', 'dash.easy': '简单',
  },
  ja: {
    'dash.planSummaryDefault': '1日の目標に合わせたCEFR学習ルートです。', 'dash.certProgressPrefix': '', 'dash.certProgressSuffix': '{lang}で達成', 'dash.certReady': '修了証の準備ができました（PDF）',
    'dash.certView': '修了証を見る・ダウンロード', 'dash.deckHint': 'リーディングやリスニングで単語をタップすると、ここに保存されます', 'dash.closeReview': '復習を閉じる', 'dash.noMeaning': '保存された意味はありません。',
    'dash.showMeaning': '意味を見る', 'dash.again': 'もう一度', 'dash.good': 'よい', 'dash.easy': 'かんたん',
  },
  pt: {
    'dash.planSummaryDefault': 'Percurso QECR personalizado para a sua meta diária.', 'dash.certProgressPrefix': '', 'dash.certProgressSuffix': 'concluído em {lang}', 'dash.certReady': 'Seu certificado de conclusão está pronto (PDF)',
    'dash.certView': 'Ver e baixar o certificado', 'dash.deckHint': 'Toque nas palavras em Leitura ou Escuta para salvá-las aqui', 'dash.closeReview': 'Fechar a revisão', 'dash.noMeaning': 'Nenhuma definição salva.',
    'dash.showMeaning': 'Ver o significado', 'dash.again': 'De novo', 'dash.good': 'Bom', 'dash.easy': 'Fácil',
  },
  ko: {
    'dash.planSummaryDefault': '하루 목표에 맞춘 CEFR 학습 경로입니다.', 'dash.certProgressPrefix': '', 'dash.certProgressSuffix': '{lang} 완료', 'dash.certReady': '수료증이 준비되었습니다(PDF)',
    'dash.certView': '수료증 보기 및 내려받기', 'dash.deckHint': '읽기나 듣기에서 단어를 눌러 여기에 저장하세요', 'dash.closeReview': '복습 닫기', 'dash.noMeaning': '저장된 뜻이 없습니다.',
    'dash.showMeaning': '뜻 보기', 'dash.again': '다시', 'dash.good': '좋아요', 'dash.easy': '쉬움',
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
