import { Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Volume2 } from 'lucide-react';
import { BRAND_NAME } from '@/config/constants';
import { useI18n } from '@/context/I18nContext';
import { usePageMeta } from '@/lib/usePageMeta';
import { Footer } from '@/components/layout/Footer';
import { LanguagePopover } from '@/components/ui/LanguagePopover';

interface VoiceCredit {
  id: string;
  language: string;
  speaker: string;
  licence: string;
  sourceUrl: string;
  requiresAttribution: boolean;
}

const VOICE_CREDITS: VoiceCredit[] = [
  {
    id: 'ar_JO-clartts-medium',
    language: 'Arabic (ar)',
    speaker: 'Classical Arabic single male speaker (CLArTTS)',
    licence: 'CC BY 4.0',
    sourceUrl: 'https://www.clartts.com/',
    requiresAttribution: true,
  },
  {
    id: 'es_ES-sharvard-medium',
    language: 'Spanish (es)',
    speaker: 'SHARVAL speaker 1, female',
    licence: 'CC BY 3.0',
    sourceUrl: 'https://datashare.ed.ac.uk/handle/10283/574',
    requiresAttribution: true,
  },
  {
    id: 'fr_FR-siwis-medium',
    language: 'French (fr)',
    speaker: 'SIWIS, female',
    licence: 'CC BY 4.0',
    sourceUrl: 'https://datashare.is.ed.ac.uk/handle/10283/2353',
    requiresAttribution: true,
  },
  {
    id: 'it_IT-riccardo-x_low',
    language: 'Italian (it)',
    speaker: 'Riccardo, male (M-AILABS)',
    licence: 'BSD 3-clause',
    sourceUrl: 'https://www.caito.de/2019/01/the-m-ailabs-speech-dataset/',
    requiresAttribution: true,
  },
  {
    id: 'ru_RU-natasha-medium',
    language: 'Russian (ru)',
    speaker: 'Natasha (SOVA TTS), female',
    licence: 'CC BY 4.0',
    sourceUrl: 'http://dataset.sova.ai/SOVA-TTS/natasha',
    requiresAttribution: true,
  },
  {
    id: 'de_DE-kerstin-medium',
    language: 'German (de)',
    speaker: 'Kerstin, female',
    licence: 'CC0',
    sourceUrl: 'https://github.com/OHF-Voice/voice-datasets',
    requiresAttribution: false,
  },
  {
    id: 'de_DE-thorsten-high',
    language: 'German (de)',
    speaker: 'Thorsten-Voice, male',
    licence: 'CC0',
    sourceUrl: 'https://github.com/thorstenMueller/Thorsten-Voice',
    requiresAttribution: false,
  },
  {
    id: 'en_US-joe-medium',
    language: 'English (en)',
    speaker: 'Joe, male',
    licence: 'CC0',
    sourceUrl: 'https://github.com/OHF-Voice/voice-datasets',
    requiresAttribution: false,
  },
  {
    id: 'en_US-ljspeech-high',
    language: 'English (en)',
    speaker: 'LJSpeech, female',
    licence: 'Public domain',
    sourceUrl: 'https://keithito.com/LJ-Speech-Dataset/',
    requiresAttribution: false,
  },
  {
    id: 'es_ES-davefx-medium',
    language: 'Spanish (es)',
    speaker: 'DaveFX, male',
    licence: 'CC0',
    sourceUrl: 'https://github.com/OHF-Voice/voice-datasets',
    requiresAttribution: false,
  },
  {
    id: 'fr_FR-gilles-medium',
    language: 'French (fr)',
    speaker: 'Gilles, male',
    licence: 'CC0 / Open dataset',
    sourceUrl: 'https://www.kaggle.com/datasets/bryanpark/french-single-speaker-speech-dataset',
    requiresAttribution: false,
  },
  {
    id: 'it_IT-paola-medium',
    language: 'Italian (it)',
    speaker: 'Paola, female',
    licence: 'CC0',
    sourceUrl: 'https://github.com/OHF-Voice/voice-datasets',
    requiresAttribution: false,
  },
  {
    id: 'ja_JP-kokoro-medium',
    language: 'Japanese (ja)',
    speaker: 'Kokoro Speech Dataset, male',
    licence: 'CC0',
    sourceUrl: 'https://github.com/kaiidams/Kokoro-Speech-Dataset',
    requiresAttribution: false,
  },
  {
    id: 'pt_BR-cadu-medium',
    language: 'Portuguese (pt)',
    speaker: 'Cadu, male',
    licence: 'CC0',
    sourceUrl: 'https://github.com/OHF-Voice/voice-datasets',
    requiresAttribution: false,
  },
  {
    id: 'ru_RU-denis-medium',
    language: 'Russian (ru)',
    speaker: 'Denis, male',
    licence: 'CC0',
    sourceUrl: 'https://github.com/OHF-Voice/voice-datasets',
    requiresAttribution: false,
  },
  {
    id: 'zh_CN-chaowen-medium',
    language: 'Chinese (zh)',
    speaker: 'Chaowen, female',
    licence: 'CC0',
    sourceUrl: 'https://github.com/OHF-Voice/voice-datasets',
    requiresAttribution: false,
  },
];

export default function Credits() {
  const { isRTL } = useI18n();

  usePageMeta({
    title: isRTL ? `حقوق الأصوات والتراخيص | ${BRAND_NAME}` : `Voice & Content Credits | ${BRAND_NAME}`,
    description: `Open voice dataset attributions and licences (CC BY 4.0, CC BY 3.0, BSD 3-clause, CC0, Public Domain) for ${BRAND_NAME} spoken audio.`,
    path: '/credits',
  });

  return (
    <div className="flex min-h-screen flex-col bg-[#08070f] text-slate-100">
      <header className="border-b border-white/10 bg-[#0b0818]/90 px-5 py-4 backdrop-blur-xl lg:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-200 hover:text-white">
            <ArrowLeft size={16} className={isRTL ? 'rotate-180' : ''} />
            {isRTL ? 'العودة للرئيسية' : 'Back to Home'}
          </Link>
          <LanguagePopover />
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-12 lg:px-8">
        <div className="mb-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/15 px-3 py-1 text-xs font-bold text-violet-200">
            <Volume2 size={13} /> {isRTL ? 'تراخيص الصوتيات والمحتوى المفتوح' : 'Audio & Open-Licence Attributions'}
          </div>
          <h1 className="text-3xl font-extrabold text-white sm:text-4xl">
            {isRTL ? 'حقوق الأصوات والتراخيص' : 'Voice & Audio Credits'}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
            {isRTL
              ? 'يستخدم LingoVerse نماذج صوتية مفتوحة المصدر (Piper — رخصة MIT) لإنشاء التسجيلات الصوتية للقصص والبودكاست. فيما يلي القائمة الكاملة للأصوات المستخدمة وتراخيصها ومصادرها الرسمية:'
              : 'LingoVerse generates spoken story and listening audio using open-source Piper voice models (MIT licence). Below is the complete attribution registry of every voice dataset used, with its exact licence and source:'}
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#120e24]/90 shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-white/10 bg-white/[0.04] text-xs uppercase tracking-wider text-slate-300">
                <tr>
                  <th className="px-4 py-3 text-start">{isRTL ? 'معرّف الصوت' : 'Voice'}</th>
                  <th className="px-4 py-3 text-start">{isRTL ? 'اللغة والمتحدث' : 'Language & Speaker'}</th>
                  <th className="px-4 py-3 text-start">{isRTL ? 'الترخيص' : 'Licence'}</th>
                  <th className="px-4 py-3 text-start">{isRTL ? 'المصدر' : 'Source'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.07]">
                {VOICE_CREDITS.map((v) => (
                  <tr key={v.id} className="transition hover:bg-white/[0.03]">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-violet-200" dir="ltr">
                      {v.id}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-white">{v.language}</div>
                      <div className="text-xs text-slate-400">{v.speaker}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          v.requiresAttribution
                            ? 'border border-amber-400/35 bg-amber-500/15 text-amber-200'
                            : 'border border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
                        }`}
                      >
                        {v.licence}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <a
                        href={v.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        dir="ltr"
                        className="inline-flex items-center gap-1 text-xs font-medium text-sky-300 hover:text-white hover:underline"
                      >
                        <span className="max-w-[240px] truncate">{v.sourceUrl.replace(/^https?:\/\//, '')}</span>
                        <ExternalLink size={12} className="flex-shrink-0" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
