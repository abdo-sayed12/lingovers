# LingoVerse Feature Inventory (Section D.1)

Every feature listed below is **actually implemented in the repository** (`frontend/src`, `backend/src`, `supabase/migrations`).

## Core Skills & Modules

| Feature | Category | Type | Implementation Files |
|---|---|---|---|
| 12-Language Enrollment & Switching | Core Platform | Multi-language | `frontend/src/pages/Languages.tsx`, `Topbar.tsx`, `supabase: languages, user_languages` |
| CEFR-Aligned Curriculum Roadmap (A0–C1, 18 Units) | Curriculum | Structured Path | `frontend/src/pages/Roadmap.tsx`, `supabase: levels, cefr_units, user_progress` |
| 18-Question CEFR Placement Test + Auto AI Study Plan | Assessment | AI + Adaptive | `frontend/src/pages/PlacementTest.tsx`, `Onboarding.tsx`, `POST /api/ai/study-plan` |
| Graded Story Library (3D Coverflow + Photorealistic WebP Covers) | Reading | Content + UI | `frontend/src/pages/Reading.tsx`, `StoryReader.tsx`, `public/covers/*.webp` |
| Interactive Story Reader (Click-to-Save Word + TTS + Progress) | Reading | Media + SRS | `frontend/src/pages/StoryReader.tsx`, `supabase: vocabulary` |
| Podcast Listening Lab (Synced Transcript + Distinct Male/Female Voices + Quiz) | Listening | Media Engine | `frontend/src/pages/Listening.tsx`, `supabase: podcasts` |
| Speaking Studio (Live Green/Red Word Matching + Retry + Saved History) | Speaking | Speech + AI | `frontend/src/pages/Speaking.tsx`, `POST /api/ai/speaking/analyze` |
| AI Roleplay Scenarios (Café, Airport, Interview, Hotel) | Speaking | AI (Fluent+) | `frontend/src/pages/Speaking.tsx`, `POST /api/ai/roleplay` |
| Writing Lab (Draft Persistence + AI Grammar/Style Scoring + One-Click Apply) | Writing | AI + Rules | `frontend/src/pages/Writing.tsx`, `POST /api/ai/writing/analyze`, `/api/ai/coach` |
| Movie Clips & Shadowing Drills (Dual Subtitles + Phrase Bank) | Listening / Speaking | Media Engine | `frontend/src/pages/MovieClips.tsx`, `supabase: movie_clips` |
| Multilingual Human AI Tutor (3-Provider Streaming Failover: OpenAI → Gemini → Groq) | AI Coaching | Real-time SSE | `frontend/src/pages/AITutor.tsx`, `backend/src/lib/aiFailover.ts`, `POST /api/ai/chat/stream` |
| Spaced Repetition Vocabulary Deck (SM-2 Review) | Retention | SRS | `frontend/src/pages/Dashboard.tsx`, `supabase: vocabulary` |
| Gamification (Streaks, Daily XP Goals, Activity Log) | Engagement | Gamification | `frontend/src/pages/Dashboard.tsx`, `supabase: activity_log, record_learning_activity` |
| 12-Language App Interface + Automatic RTL/LTR | Localization | i18n | `frontend/src/context/I18nContext.tsx`, `LanguagePopover.tsx` |
| Supabase Cloud Auth + Forgot/Reset Password + GDPR Export/Delete | Auth & Privacy | Security | `Auth.tsx`, `ForgotPassword.tsx`, `ResetPassword.tsx`, `Settings.tsx`, `Legal.tsx` |
| Stripe Subscriptions, Lifetime Payment, Webhooks & Customer Portal | Billing | Payments | `Pricing.tsx`, `backend/src/routes/stripe.ts`, `backend/src/middleware/planGuard.ts` |

## Executive Summary
LingoVerse already ships a complete full-stack language platform covering all 4 CEFR skills (Reading, Listening, Speaking, Writing), 12 languages, 3-provider failover AI streaming, spaced repetition, and Stripe billing infrastructure.
