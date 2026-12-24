/**
 * Wording for the certificate of completion, in the language it is written in.
 *
 * Rules this copy follows:
 *  - It states what happened: a course was completed. Nothing more.
 *  - It makes no claim of outside recognition and names no other
 *    organisation alongside LingoVerse.
 *  - The course is described as CEFR-aligned, which is exactly what it is.
 *
 * Templates use {language}, {level} and {date}. The holder's name is drawn
 * separately above the body, so it is not part of the template.
 */
export interface CertificateCopy {
  dir: 'ltr' | 'rtl';
  /** The language of the certificate, written in itself. */
  languageName: string;
  title: string;
  subtitle: string;
  bodyTemplate: string;
  labels: {
    learner: string;
    language: string;
    level: string;
    issued: string;
    id: string;
    verify: string;
  };
  issuerLine: string;
  sealLine: string;
}

export const CERTIFICATE_COPY: Record<string, CertificateCopy> = {
  en: {
    dir: 'ltr',
    languageName: 'English',
    title: 'Certificate of Completion',
    subtitle: 'CEFR-aligned course',
    bodyTemplate: 'completed the CEFR-aligned {language} course at level {level} on {date}.',
    labels: { learner: 'Learner', language: 'Language', level: 'Level', issued: 'Issued', id: 'Certificate ID', verify: 'Verify at' },
    issuerLine: 'Issued by LingoVerse',
    sealLine: 'CEFR-ALIGNED',
  },
  ar: {
    dir: 'rtl',
    languageName: 'العربية',
    title: 'شهادة إتمام',
    subtitle: 'دورة متوافقة مع الإطار الأوروبي المرجعي (CEFR)',
    bodyTemplate: 'أكمل دورة {language} المتوافقة مع الإطار الأوروبي المرجعي (CEFR) عند المستوى {level} بتاريخ {date}.',
    labels: { learner: 'المتعلم', language: 'اللغة', level: 'المستوى', issued: 'تاريخ الإصدار', id: 'معرّف الشهادة', verify: 'للتحقق' },
    issuerLine: 'صادرة عن لينغو فيرس',
    sealLine: 'متوافق مع CEFR',
  },
  es: {
    dir: 'ltr',
    languageName: 'Español',
    title: 'Certificado de finalización',
    subtitle: 'Curso alineado con el MCER',
    bodyTemplate: 'ha completado el curso de {language} alineado con el MCER en el nivel {level}, el {date}.',
    labels: { learner: 'Estudiante', language: 'Idioma', level: 'Nivel', issued: 'Emitido', id: 'ID del certificado', verify: 'Verificar en' },
    issuerLine: 'Emitido por LingoVerse',
    sealLine: 'ALINEADO CON EL MCER',
  },
  fr: {
    dir: 'ltr',
    languageName: 'Français',
    title: 'Certificat de fin de parcours',
    subtitle: 'Cours aligné sur le CECRL',
    bodyTemplate: 'a terminé le cours de {language} aligné sur le CECRL au niveau {level}, le {date}.',
    labels: { learner: 'Apprenant', language: 'Langue', level: 'Niveau', issued: 'Délivré le', id: 'Identifiant', verify: 'Vérifier sur' },
    issuerLine: 'Délivré par LingoVerse',
    sealLine: 'ALIGNÉ SUR LE CECRL',
  },
  de: {
    dir: 'ltr',
    languageName: 'Deutsch',
    title: 'Abschlusszertifikat',
    subtitle: 'GER-orientierter Kurs',
    bodyTemplate: 'hat den GER-orientierten Kurs {language} auf Niveau {level} am {date} abgeschlossen.',
    labels: { learner: 'Lernende Person', language: 'Sprache', level: 'Niveau', issued: 'Ausgestellt am', id: 'Zertifikats-ID', verify: 'Prüfen unter' },
    issuerLine: 'Ausgestellt von LingoVerse',
    sealLine: 'GER-ORIENTIERT',
  },
  it: {
    dir: 'ltr',
    languageName: 'Italiano',
    title: 'Attestato di completamento',
    subtitle: 'Corso allineato al QCER',
    bodyTemplate: 'ha completato il corso di {language} allineato al QCER al livello {level} in data {date}.',
    labels: { learner: 'Studente', language: 'Lingua', level: 'Livello', issued: 'Emesso il', id: 'ID attestato', verify: 'Verifica su' },
    issuerLine: 'Emesso da LingoVerse',
    sealLine: 'ALLINEATO AL QCER',
  },
  pt: {
    dir: 'ltr',
    languageName: 'Português',
    title: 'Certificado de conclusão',
    subtitle: 'Curso alinhado ao QECR',
    bodyTemplate: 'concluiu o curso de {language} alinhado ao QECR no nível {level}, em {date}.',
    labels: { learner: 'Estudante', language: 'Idioma', level: 'Nível', issued: 'Emitido em', id: 'ID do certificado', verify: 'Verificar em' },
    issuerLine: 'Emitido pela LingoVerse',
    sealLine: 'ALINHADO AO QECR',
  },
  ru: {
    dir: 'ltr',
    languageName: 'Русский',
    title: 'Сертификат о завершении',
    subtitle: 'Курс по CEFR',
    bodyTemplate: 'завершил(а) курс «{language}», соответствующий CEFR, на уровне {level} {date}.',
    labels: { learner: 'Учащийся', language: 'Язык', level: 'Уровень', issued: 'Выдан', id: 'Номер сертификата', verify: 'Проверить на' },
    issuerLine: 'Выдан LingoVerse',
    sealLine: 'СООТВЕТСТВУЕТ CEFR',
  },
  tr: {
    dir: 'ltr',
    languageName: 'Türkçe',
    title: 'Tamamlama Sertifikası',
    subtitle: 'CEFR ile uyumlu kurs',
    bodyTemplate: '{language} dilinde CEFR ile uyumlu kursu {level} seviyesinde {date} tarihinde tamamladı.',
    labels: { learner: 'Öğrenci', language: 'Dil', level: 'Seviye', issued: 'Düzenlenme', id: 'Sertifika No', verify: 'Doğrulama' },
    issuerLine: 'LingoVerse tarafından düzenlenmiştir',
    sealLine: 'CEFR İLE UYUMLU',
  },
  zh: {
    dir: 'ltr',
    languageName: '中文',
    title: '结业证书',
    subtitle: '与 CEFR 对齐的课程',
    bodyTemplate: '已完成与 CEFR 对齐的{language}课程，达到 {level} 级别，完成日期 {date}。',
    labels: { learner: '学员', language: '语言', level: '级别', issued: '签发日期', id: '证书编号', verify: '验证地址' },
    issuerLine: '由 LingoVerse 签发',
    sealLine: '与 CEFR 对齐',
  },
  ja: {
    dir: 'ltr',
    languageName: '日本語',
    title: '修了証明書',
    subtitle: 'CEFR に準拠したコース',
    bodyTemplate: 'CEFR に準拠した{language}コースをレベル {level} で {date} に修了しました。',
    labels: { learner: '受講者', language: '言語', level: 'レベル', issued: '発行日', id: '証明書番号', verify: '確認先' },
    issuerLine: 'LingoVerse 発行',
    sealLine: 'CEFR 準拠',
  },
  ko: {
    dir: 'ltr',
    languageName: '한국어',
    title: '수료 증서',
    subtitle: 'CEFR에 맞춘 과정',
    bodyTemplate: 'CEFR에 맞춘 {language} 과정을 {level} 수준으로 {date}에 수료했습니다.',
    labels: { learner: '학습자', language: '언어', level: '수준', issued: '발급일', id: '증서 번호', verify: '확인 주소' },
    issuerLine: 'LingoVerse 발급',
    sealLine: 'CEFR 준수',
  },
};

export function certificateCopy(languageCode: string): CertificateCopy {
  return CERTIFICATE_COPY[String(languageCode || '').toLowerCase().split(/[-_]/)[0]] || CERTIFICATE_COPY.en;
}

/** Format an issue date for display, independent of the viewer's locale. */
export function formatIssueDate(iso: string, dir: 'ltr' | 'rtl'): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${date.getUTCFullYear()}-${month}-${day}`;
}
