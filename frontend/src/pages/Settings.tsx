import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Globe, ShieldAlert, Trash2 } from 'lucide-react';
import { BRAND_NAME } from '@/config/constants';
import { useAuth } from '@/context/AuthContext';
import { UI_LANGUAGES, useI18n } from '@/context/I18nContext';
import { supabase } from '@/lib/supabase';
import { usePageMeta } from '@/lib/usePageMeta';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export default function Settings() {
  const { profile, signOut } = useAuth();
  const { lang, setLangCode, isRTL } = useI18n();
  const navigate = useNavigate();
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  usePageMeta({
    title: isRTL ? `الإعدادات | ${BRAND_NAME}` : `Settings | ${BRAND_NAME}`,
    description: 'Manage your interface language, GDPR data export, and account settings.',
    path: '/app/settings',
  });

  const handleExportData = async () => {
    if (!profile) return;
    setExporting(true);
    setNotice(null);
    try {
      const [vocabRes, activityRes, draftsRes] = await Promise.all([
        supabase.from('vocabulary').select('word, meaning, language_code, created_at').eq('user_id', profile.id),
        // The column is `xp`; `xp_earned` never existed in any migration, so this
        // query failed and the export produced nothing.
        supabase.from('activity_log').select('action, xp, detail, created_at').eq('user_id', profile.id).limit(200),
        // writing_drafts carries updated_at; it has no created_at, and the export
        // used to fail on exactly that column.
        supabase.from('writing_drafts').select('title, content, updated_at').eq('user_id', profile.id),
      ]);

      // supabase-js reports failures in `error` instead of throwing, so the old
      // try/catch could never see them and the learner got silence.
      const failure = vocabRes.error || activityRes.error || draftsRes.error;
      if (failure) throw new Error(failure.message);

      const payload = {
        exportedAt: new Date().toISOString(),
        profile: { id: profile.id, name: profile.name, email: profile.email, plan: profile.plan },
        vocabulary: vocabRes.data || [],
        activity: activityRes.data || [],
        writingDrafts: draftsRes.data || [],
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lingoverse-data-${profile.id.slice(0, 8)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setNotice(isRTL ? 'تم تصدير بياناتك بصيغة JSON بنجاح.' : 'Your personal data has been exported as JSON.');
    } catch (err: any) {
      // The learner gets a plain sentence; the database's own words go to the
      // console for us, never onto the screen.
      console.error('Data export failed:', err);
      setNotice(
        isRTL
          ? 'تعذر تصدير بياناتك دلوقتي. جرّب تاني، ولو المشكلة كمّلت كلّمنا وهنبعتلك نسخة من بياناتك. (حصل خطأ)'
          : 'Could not export your data right now. Try again, and if it keeps failing contact us and we will send you a copy. (Something went wrong)',
      );
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!profile) return;
    const confirmed = window.confirm(
      isRTL
        ? 'هل أنت متأكد من حذف بياناتك وتسجيل الخروج؟ لا يمكن التراجع عن هذا الإجراء.'
        : 'Are you sure you want to delete your learning data and sign out? This cannot be undone.',
    );
    if (!confirmed) return;
    setDeleting(true);
    try {
      await Promise.all([
        supabase.from('vocabulary').delete().eq('user_id', profile.id),
        supabase.from('writing_drafts').delete().eq('user_id', profile.id),
        supabase.from('speaking_attempts').delete().eq('user_id', profile.id),
        supabase.from('activity_log').delete().eq('user_id', profile.id),
      ]);
      await signOut();
      navigate('/', { replace: true });
    } catch {
      setNotice(isRTL ? 'حدث خطأ أثناء حذف البيانات.' : 'Could not delete data. Contact support@lingoverse.app.');
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-extrabold text-white">{isRTL ? 'إعدادات الحساب والخصوصية' : 'Account & Privacy Settings'}</h1>

      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200">
          {notice}
        </div>
      )}

      <Card className="p-6 space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          <Globe size={18} className="text-violet-400" />
          {isRTL ? 'لغة واجهة التطبيق (12 لغة)' : 'App Interface Language (12 Languages)'}
        </h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {UI_LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => setLangCode(l.code)}
              className={`rounded-xl border px-3 py-2 text-start text-xs font-semibold transition-all ${
                lang.code === l.code
                  ? 'border-violet-400 bg-violet-500/20 text-white'
                  : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/10'
              }`}
            >
              {l.nativeName} ({l.name})
            </button>
          ))}
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          <ShieldAlert size={18} className="text-amber-400" />
          {isRTL ? 'خصوصية البيانات (GDPR)' : 'Data Privacy (GDPR)'}
        </h2>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => void handleExportData()} disabled={exporting}>
            <Download size={15} /> {exporting ? '...' : isRTL ? 'تصدير بياناتي (JSON)' : 'Export My Data (JSON)'}
          </Button>
          <Button
            variant="outline"
            onClick={() => void handleDeleteAccount()}
            disabled={deleting}
            className="!border-rose-500/50 !text-rose-300 hover:!bg-rose-500/15"
          >
            <Trash2 size={15} /> {deleting ? '...' : isRTL ? 'حذف حسابي وبياناتي' : 'Delete Account & Data'}
          </Button>
        </div>
      </Card>
    </div>
  );
}
