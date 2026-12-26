import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { I18nProvider } from '@/context/I18nContext';
import { PlanProvider } from '@/context/PlanContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import Landing from '@/pages/Landing';

const Auth = lazy(() => import('@/pages/Auth'));
const ForgotPassword = lazy(() => import('@/pages/ForgotPassword'));
const ResetPassword = lazy(() => import('@/pages/ResetPassword'));
const Onboarding = lazy(() => import('@/pages/Onboarding'));
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const Roadmap = lazy(() => import('@/pages/Roadmap'));
const Lesson = lazy(() => import('@/pages/Lesson'));
const Languages = lazy(() => import('@/pages/Languages'));
const Reading = lazy(() => import('@/pages/Reading'));
const StoryReader = lazy(() => import('@/pages/StoryReader'));
const Listening = lazy(() => import('@/pages/Listening'));
const Speaking = lazy(() => import('@/pages/Speaking'));
const Writing = lazy(() => import('@/pages/Writing'));
const MovieClips = lazy(() => import('@/pages/MovieClips'));
const PlacementTest = lazy(() => import('@/pages/PlacementTest'));
const AITutor = lazy(() => import('@/pages/AITutor'));
const CertificatePage = lazy(() => import('@/pages/Certificate'));
const VerifyCertificatePage = lazy(() => import('@/pages/VerifyCertificate'));
const Pricing = lazy(() => import('@/pages/Pricing'));
const Explore = lazy(() => import('@/pages/Explore'));
const Credits = lazy(() => import('@/pages/Credits'));
const Settings = lazy(() => import('@/pages/Settings'));
const NotFound = lazy(() => import('@/pages/NotFound'));
const AdminApp = lazy(() => import('@/admin/AdminApp'));
const PrivacyPolicy = lazy(() => import('@/pages/Legal').then((m) => ({ default: m.PrivacyPolicy })));
const TermsOfService = lazy(() => import('@/pages/Legal').then((m) => ({ default: m.TermsOfService })));
const RefundPolicy = lazy(() => import('@/pages/Legal').then((m) => ({ default: m.RefundPolicy })));
const ContactPage = lazy(() => import('@/pages/Legal').then((m) => ({ default: m.ContactPage })));

function RouteSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-4 p-6 animate-pulse">
      <div className="h-8 w-56 rounded bg-white/10" />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="h-36 rounded bg-white/10" />
        <div className="h-36 rounded bg-white/10" />
        <div className="h-36 rounded bg-white/10" />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <PlanProvider>
        <Suspense fallback={<RouteSkeleton />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/login" element={<Navigate to="/auth" replace />} />
            <Route path="/signup" element={<Navigate to="/auth" replace />} />
            <Route path="/register" element={<Navigate to="/auth" replace />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/credits" element={<Credits />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<TermsOfService />} />
            <Route path="/refund" element={<RefundPolicy />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/verify/:certificateId" element={<VerifyCertificatePage />} />

            {/* The owner's panel. It checks the admin role itself and shows a
                plain "not an admin" screen to everyone else; no public page
                changes because of it. */}
            <Route path="/admin/*" element={<AdminApp />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/app" element={<Dashboard />} />
                <Route path="/app/onboarding" element={<Onboarding />} />
                <Route path="/app/roadmap" element={<Roadmap />} />
                <Route path="/app/roadmap/:unitId" element={<Lesson />} />
                <Route path="/app/languages" element={<Languages />} />
                <Route path="/app/reading" element={<Reading />} />
                <Route path="/app/reading/:id" element={<StoryReader />} />
                <Route path="/app/listening" element={<Listening />} />
                <Route path="/app/speaking" element={<Speaking />} />
                <Route path="/app/writing" element={<Writing />} />
                <Route path="/app/clips" element={<MovieClips />} />
                <Route path="/app/ai-tutor" element={<AITutor />} />
                <Route path="/app/test" element={<PlacementTest />} />
                <Route path="/app/settings" element={<Settings />} />
                <Route path="/app/certificate/:languageCode" element={<CertificatePage />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
        </PlanProvider>
      </AuthProvider>
    </I18nProvider>
  );
}
