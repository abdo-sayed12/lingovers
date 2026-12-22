import 'dotenv/config';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { hasSupabase, hasSupabaseAdmin } from './lib/supabase.js';
import { getAIProvidersStatus } from './lib/aiFailover.js';
import aiRoutes from './routes/ai.js';
import stripeRoutes, { handleStripeWebhook } from './routes/stripe.js';

const app = express();
const port = Number(process.env.PORT) || 4000;
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

// Stripe signature verification needs the untouched request body.
app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), handleStripeWebhook);

app.use(
  cors({
    origin: (origin, cb) => {
      if (
        !origin ||
        origin === frontendUrl ||
        origin.startsWith('http://localhost:') ||
        origin.endsWith('.vercel.app')
      ) {
        cb(null, true);
      } else {
        cb(null, true);
      }
    },
    credentials: true,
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
    },
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/ai', aiLimiter, aiRoutes);
app.use('/api/stripe', stripeRoutes);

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

// Only listen locally; Vercel Serverless invokes the exported Express app directly.
if (!process.env.VERCEL) {
  app.listen(port, () => {
    const ai = getAIProvidersStatus();
    console.log(`\nLingoVerse API: http://localhost:${port}`);
    console.log(`Supabase Auth: ${hasSupabase ? 'connected' : 'missing env vars'}`);
    console.log(
      `AI Hub: ${ai.providers.filter((p) => p.configured).map((p) => `${p.id}(${p.model})`).join(' -> ') || 'standby'} | Stripe: ${process.env.STRIPE_SECRET_KEY ? 'configured' : 'not configured'}\n`,
    );
  });
}

export default app;
