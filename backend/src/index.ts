import 'dotenv/config';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { hasSupabase, hasSupabaseAdmin } from './lib/supabase.js';
import { getAIProvidersStatus } from './lib/aiFailover.js';
import aiRoutes from './routes/ai.js';
import contactRoutes from './routes/contact.js';
import geoRoutes from './routes/geo.js';
import lemonSqueezyRoutes, { handleLemonSqueezyWebhook, hasLemonSqueezy } from './routes/lemonsqueezy.js';
import paddleRoutes, { handlePaddleWebhook, hasPaddle } from './routes/paddle.js';
import plansRoutes from './routes/plans.js';
import stripeRoutes, { handleStripeWebhook } from './routes/stripe.js';
import ttsRoutes from './routes/tts.js';
import { createCertificateRouter } from './routes/certificates.js';
import { createSupabaseCertificateStore } from './lib/certificateStore.js';
import { requireSupabaseAuth } from './middleware/supabaseAuth.js';

const app = express();
app.set('trust proxy', 1);
const port = Number(process.env.PORT) || 4000;
const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');

app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), camera=()');
  next();
});

// Stripe signature verification needs the untouched raw request body.
app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), handleStripeWebhook);
app.post('/api/lemonsqueezy/webhook', express.raw({ type: 'application/json' }), handleLemonSqueezyWebhook);
app.post('/api/paddle/webhook', express.raw({ type: 'application/json' }), handlePaddleWebhook);

const ALLOWED_ORIGINS = new Set([
  frontendUrl,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://lingovers.vercel.app',
  'https://lingovers-codex-team2.vercel.app',
  'https://lingovers-git-main-codex-team2.vercel.app',
]);
const VERCEL_PROJECT_ORIGIN = /^https:\/\/lingovers-[a-z0-9-]+-codex-team2\.vercel\.app$/;

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || ALLOWED_ORIGINS.has(origin) || VERCEL_PROJECT_ORIGIN.test(origin)) {
        cb(null, true);
      } else {
        cb(null, false);
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);
app.use(express.json({ limit: '1mb' }));

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many AI requests. Please wait a minute and try again.' },
});

const ttsLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 90,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many voice requests. Please wait a minute and try again.' },
});

const certificateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many certificate requests. Please wait a minute and try again.' },
});

const billingLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many billing requests. Please wait a minute and try again.' },
});

app.get('/api/health', (_req, res) => {
  const ai = getAIProvidersStatus();
  res.json({
    ok: true,
    database: 'supabase',
    services: {
      supabase: hasSupabase,
      supabaseAdmin: hasSupabaseAdmin,
      openai: !!process.env.OPENAI_API_KEY,
      gemini: !!process.env.GEMINI_API_KEY,
      groq: !!process.env.GROQ_API_KEY,
      aiActiveProvider: ai.provider,
      stripe: !!process.env.STRIPE_SECRET_KEY,
      lemonSqueezy: hasLemonSqueezy(),
      paddle: hasPaddle(),
    },
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/ai', aiLimiter, aiRoutes);
app.use('/api/tts', ttsLimiter, ttsRoutes);
app.use(
  '/api/certificates',
  certificateLimiter,
  createCertificateRouter({
    store: createSupabaseCertificateStore(),
    authenticate: requireSupabaseAuth,
    secret: process.env.CERTIFICATE_SIGNING_SECRET || '',
    siteUrl: (process.env.PUBLIC_SITE_URL || 'https://lingovers.vercel.app').replace(/\/+$/, ''),
  }),
);
app.use('/api/plans', plansRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/geo', geoRoutes);
app.use('/api/stripe', billingLimiter, stripeRoutes);
app.use('/api/lemonsqueezy', billingLimiter, lemonSqueezyRoutes);
app.use('/api/paddle', billingLimiter, paddleRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use((error: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled API error:', error);
  if (error?.code === 'LIMIT_FILE_SIZE') {
    res.status(413).json({ error: 'Audio file is too large. Maximum size is 20 MB.' });
    return;
  }
  res.status(error?.status || 500).json({ error: error?.message || 'Internal server error.' });
});

if (!process.env.VERCEL) {
  app.listen(port, () => {
    const ai = getAIProvidersStatus();
    console.log(`\nLingoVerse API: http://localhost:${port}`);
    console.log(`Supabase Auth: ${hasSupabase ? 'connected' : 'missing env vars'}`);
    if (!hasSupabaseAdmin) {
      console.warn(
        '[startup] SUPABASE_SERVICE_ROLE_KEY is missing — exam persistence, exam audio uploads, and billing webhooks are disabled in local dev.',
      );
    }
    console.log(
      `AI Hub: ${ai.providers.filter((p) => p.configured).map((p) => `${p.id}(${p.model})`).join(' -> ') || 'standby'} | Stripe: ${process.env.STRIPE_SECRET_KEY ? 'configured' : 'not configured'}\n`,
    );
  });
}

export default app;
