import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { cachedQuery } from '@/lib/cache';
import { supabase } from '@/lib/supabase';
import type { StudyPlan } from '@/lib/api';
import type { CEFRLevel } from '@/types';
import { XP, DEFAULT_DAILY_GOAL_XP } from '@/lib/xp';

export interface ActiveLanguageInfo {
  code: string;
  name: string;
  flag: string;
  level: CEFRLevel;
  progress: number;
  /** All-time XP earned in this language only. */
  xpTotal: number;
  /** XP earned in this language today. */
  xpToday: number;
  /** Consecutive practice days in this language only. */
  streakDays: number;
  /** Completed stories, podcasts, units and lessons in this language only. */
  lessonsCompleted: number;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  native_language: string;
  active_language: string;
  daily_goal_xp: number;
  streak_days: number;
  plan: 'spark' | 'flow' | 'fluent' | 'guardian';
  onboarding_completed: boolean;
  learning_goal: string;
  study_plan: StudyPlan | null;
  totalXp: number;
  activeLanguage: ActiveLanguageInfo;
  enrolledLanguages: ActiveLanguageInfo[];
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string, activeLanguage: string) => Promise<{ needsEmailConfirm: boolean }>;
  signOut: () => Promise<void>;
  switchLanguage: (languageCode: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const lastLoadedUidRef = useRef<string | null>(null);

  const loadProfile = useCallback(async (user: User | null, force = false) => {
    if (!user) {
      lastLoadedUidRef.current = null;
      setProfile(null);
      return;
    }
    if (!force && lastLoadedUidRef.current === user.id) return;
    lastLoadedUidRef.current = user.id;

    const [{ data: prof }, { data: userLangs }, langs, activityResult] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, email, name, native_language, active_language, daily_goal_xp, streak_days, plan, onboarding_completed, learning_goal, study_plan')
        .eq('id', user.id)
        .maybeSingle(),
      supabase.from('user_languages').select('*').eq('user_id', user.id),
      cachedQuery('public:languages', 15 * 60 * 1000, async () => {
        const { data } = await supabase.from('languages').select('code, name, flag').order('name');
        return data || [];
      }),
      // Per-language XP needs activity_log.language_code (migration 005).
      // Without it we still load the rows and fall back to the per-language
      // counters stored on user_languages.
      supabase
        .from('activity_log')
        .select('action, xp, created_at, language_code')
        .eq('user_id', user.id)
        .then((res) =>
          res.error
            ? supabase
                .from('activity_log')
                .select('action, xp, created_at')
                .eq('user_id', user.id)
                .then((fallback) => ({ rows: fallback.data || [], hasLanguage: false }))
            : { rows: res.data || [], hasLanguage: true },
        ),
    ]);

    const langMap = new Map((langs || []).map((l: any) => [l.code, l]));
    const activeCode = prof?.active_language || 'en';
    const xpRows: any[] = activityResult.rows;
    const todayIso = new Date().toISOString().slice(0, 10);

    const enrolledLanguages: ActiveLanguageInfo[] = (userLangs || []).map((ul: any) => {
      const meta = langMap.get(ul.language_code);
      const rowsForLanguage = activityResult.hasLanguage
        ? xpRows.filter((r: any) => r.language_code === ul.language_code)
        : [];
      const xpFromLog = rowsForLanguage.reduce((sum: number, r: any) => sum + (Number(r.xp) || 0), 0);
      return {
        code: ul.language_code,
        name: meta?.name || ul.language_code.toUpperCase(),
        flag: meta?.flag || '🌐',
        level: (ul.level || 'A0') as CEFRLevel,
        progress: ul.progress || 0,
        xpTotal: Math.max(xpFromLog, Number(ul.xp_total) || 0),
        xpToday: rowsForLanguage
          .filter((r: any) => String(r.created_at || '').slice(0, 10) === todayIso)
          .reduce((sum: number, r: any) => sum + (Number(r.xp) || 0), 0),
        streakDays: Number(ul.streak_days) || 0,
        lessonsCompleted: Number(ul.lessons_completed) || 0,
      };
    });

    const activeLanguage =
      enrolledLanguages.find((l) => l.code === activeCode) || {
        code: activeCode,
        name: langMap.get(activeCode)?.name || 'English',
        flag: langMap.get(activeCode)?.flag || '🇬🇧',
        level: 'A0' as CEFRLevel,
        progress: 0,
        xpTotal: 0,
        xpToday: 0,
        streakDays: 0,
        lessonsCompleted: 0,
      };

    const totalXp = xpRows.reduce((sum: number, r: any) => sum + (Number(r.xp) || 0), 0);

    setProfile({
      id: user.id,
      email: prof?.email || user.email || '',
      name: prof?.name || (user.user_metadata?.name as string) || user.email?.split('@')[0] || 'Learner',
      native_language: prof?.native_language || 'ar',
      active_language: activeCode,
      daily_goal_xp: prof?.daily_goal_xp || DEFAULT_DAILY_GOAL_XP,
      streak_days: prof?.streak_days || 0,
      plan: prof?.plan || 'spark',
      onboarding_completed: Boolean(prof?.onboarding_completed),
      learning_goal: prof?.learning_goal || 'General Fluency',
      study_plan: (prof?.study_plan as StudyPlan) || null,
      totalXp,
      activeLanguage,
      enrolledLanguages: enrolledLanguages.length ? enrolledLanguages : [activeLanguage],
    });
  }, []);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      setSession(data.session);
      await loadProfile(data.session?.user ?? null);
      if (active) setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      void loadProfile(nextSession?.user ?? null);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const refreshProfile = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    await loadProfile(data.user ?? null, true);
  }, [loadProfile]);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
  };

  const signUp = async (name: string, email: string, password: string, activeLanguage: string) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/app`,
        data: {
          name: name.trim(),
          active_language: activeLanguage,
        },
      },
    });
    if (error) throw error;
    return { needsEmailConfirm: !data.session };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
  };

  const switchLanguage = async (languageCode: string) => {
    if (!session?.user) return;
    await supabase
      .from('user_languages')
      .upsert(
        { user_id: session.user.id, language_code: languageCode, is_active: true, last_active_at: new Date().toISOString() },
        { onConflict: 'user_id,language_code' },
      );
    await supabase.from('profiles').update({ active_language: languageCode }).eq('id', session.user.id);
    await refreshProfile();
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        loading,
        refreshProfile,
        signIn,
        signUp,
        signOut,
        switchLanguage,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
