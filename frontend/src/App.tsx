import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { I18nProvider } from '@/context/I18nContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import Landing from '@/pages/Landing';

// Lazy-load every non-landing route so initial JS only ships what the first screen needs
const Auth = lazy(() => import('@/pages/Auth'));
const Onboarding = lazy(() => import('@/pages/Onboarding'));
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const Roadmap = lazy(() => import('@/pages/Roadmap'));
const Languages = lazy(() => import('@/pages/Languages'));
const Reading = lazy(() => import('@/pages/Reading'));
const StoryReader = lazy(() => import('@/pages/StoryReader'));
const Listening = lazy(() => import('@/pages/Listening'));
const Speaking = lazy(() => import('@/pages/Speaking'));
const Writing = lazy(() => import('@/pages/Writing'));
const MovieClips = lazy(() => import('@/pages/MovieClips'));
const PlacementTest = lazy(() => import('@/pages/PlacementTest'));
const AITutor = lazy(() => import('@/pages/AITutor'));
const Pricing = lazy(() => import('@/pages/Pricing'));

function RouteSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-4 p-6 animate-pulse">
      <div className="h-8 w-56 rounded bg-black/10" />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="h-36 rounded bg-black/10" />
        <div className="h-36 rounded bg-black/10" />
        <div className="h-36 rounded bg-black/10" />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <Suspense fallback={<RouteSkeleton />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/login" element={<Navigate to="/auth" replace />} />
            <Route path="/register" element={<Navigate to="/auth" replace />} />
            <Route path="/pricing" element={<Pricing />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/app" element={<Dashboard />} />
                <Route path="/app/onboarding" element={<Onboarding />} />
                <Route path="/app/roadmap" element={<Roadmap />} />
                <Route path="/app/languages" element={<Languages />} />
                <Route path="/app/reading" element={<Reading />} />
                <Route path="/app/reading/:id" element={<StoryReader />} />
                <Route path="/app/listening" element={<Listening />} />
                <Route path="/app/speaking" element={<Speaking />} />
                <Route path="/app/writing" element={<Writing />} />
                <Route path="/app/clips" element={<MovieClips />} />
                <Route path="/app/ai-tutor" element={<AITutor />} />
                <Route path="/app/test" element={<PlacementTest />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </I18nProvider>
  );
}
