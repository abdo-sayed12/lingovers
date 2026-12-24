/**
 * The plans as the learner experiences them.
 *
 * These tests drive the real middleware — the same functions the API mounts —
 * with a deterministic quota backend standing in for the database. The
 * database side (atomic charging, triggers, role separation) is proven
 * separately in supabase/tests/.
 *
 *   cd backend && npm run build && npm test
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  enforceQuota,
  requirePlan,
  setQuotaBackend,
  tryConsumeQuota,
} from '../dist/middleware/planGuard.js';
import { refusalCopy, estimateAudioSeconds } from '../dist/lib/plans.js';

/** A learner on `plan`, with a monthly AI allowance taken from the plan. */
function fakeBackend(plan, limits = { ai_request: plan === 'spark' ? 0 : plan === 'flow' ? 20 : null }) {
  const used = { ai_request: 0, audio_seconds: 0 };
  const state = { plan, used, limits };

  const backend = {
    async plan() {
      return state.plan;
    },
    async consume(_req, feature, amount) {
      const limit = state.limits[feature];
      const current = state.used[feature] || 0;

      if (limit === 0) {
        return {
          allowed: false,
          reason: 'not_in_plan',
          plan: state.plan,
          feature,
          period: 'month',
          used: 0,
          limit: 0,
          remaining: 0,
          resets_at: null,
        };
      }

      if (limit === null || limit === undefined) {
        state.used[feature] = current + amount;
        return { allowed: true, plan: state.plan, feature, period: 'month', used: state.used[feature], limit: null, remaining: null };
      }

      if (current + amount > limit) {
        return {
          allowed: false,
          reason: 'limit_reached',
          plan: state.plan,
          feature,
          period: 'month',
          used: current,
          limit,
          remaining: 0,
          resets_at: '2027-01-01T00:00:00Z',
        };
      }

      state.used[feature] = current + amount;
      return {
        allowed: true,
        plan: state.plan,
        feature,
        period: 'month',
        used: state.used[feature],
        limit,
        remaining: limit - state.used[feature],
        resets_at: '2027-01-01T00:00:00Z',
      };
    },
    async status(_req, feature) {
      const limit = state.limits[feature];
      return {
        allowed: true,
        plan: state.plan,
        feature,
        period: 'month',
        used: state.used[feature] || 0,
        limit: limit === undefined ? null : limit,
        remaining: limit === null || limit === undefined ? null : Math.max(0, limit - (state.used[feature] || 0)),
        resets_at: '2027-01-01T00:00:00Z',
      };
    },
  };

  return { backend, state };
}

function makeReq({ language = 'ar-EG,ar;q=0.9', body = {}, userId = '11111111-1111-1111-1111-111111111111' } = {}) {
  return { headers: { 'accept-language': language }, body, supabaseUser: { id: userId } };
}

function makeRes() {
  return {
    statusCode: 200,
    body: null,
    locals: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

function run(middleware, req, res) {
  return new Promise((resolve) => {
    middleware(req, res, () => resolve('next'));
    // A refused request never calls next; give the promise a beat to settle.
    setTimeout(() => resolve('stopped'), 30);
  });
}

test('a brand-new free account is told the tutor is a paid feature, with no invented usage', async (t) => {
  const { backend } = fakeBackend('spark');
  const previous = setQuotaBackend(backend);
  t.after(() => setQuotaBackend(previous));

  const req = makeReq();
  const res = makeRes();
  const outcome = await run(enforceQuota('ai_request'), req, res);

  assert.equal(outcome, 'stopped', 'the request must not reach the handler');
  assert.equal(res.statusCode, 403);
  assert.equal(res.body.code, 'PLAN_REQUIRED');
  assert.equal(res.body.used, 0, 'usage must be zero, because nothing was sent');
  assert.equal(res.body.limit, 0);
  assert.match(res.body.error, /مش جزء من الباقة المجانية/);
  assert.doesNotMatch(res.body.error, /5\s*\/\s*5/);
  assert.doesNotMatch(res.body.error, /خلصت/);
  assert.equal(res.body.upgradeUrl, '/pricing');
});

test('a free account is never charged for an AI request it did not get', async (t) => {
  const { backend, state } = fakeBackend('spark');
  const previous = setQuotaBackend(backend);
  t.after(() => setQuotaBackend(previous));

  for (let i = 0; i < 3; i += 1) {
    await run(enforceQuota('ai_request'), makeReq(), makeRes());
  }

  assert.equal(state.used.ai_request, 0, 'refusals must not consume allowance');
});

test('Flow gets exactly 20 AI requests a month, and the 21st is refused in Arabic', async (t) => {
  const { backend, state } = fakeBackend('flow');
  const previous = setQuotaBackend(backend);
  t.after(() => setQuotaBackend(previous));

  for (let i = 1; i <= 20; i += 1) {
    const res = makeRes();
    const outcome = await run(enforceQuota('ai_request'), makeReq(), res);
    assert.equal(outcome, 'next', `request ${i} of 20 must be allowed`);
  }

  const res = makeRes();
  const outcome = await run(enforceQuota('ai_request'), makeReq(), res);

  assert.equal(outcome, 'stopped');
  assert.equal(res.statusCode, 429);
  assert.equal(res.body.code, 'QUOTA_EXCEEDED');
  assert.equal(res.body.used, 20);
  assert.equal(res.body.limit, 20);
  assert.match(res.body.error, /20/);
  assert.match(res.body.error, /ترقّي|Fluent/);
  assert.equal(state.used.ai_request, 20, 'the 21st request must not be counted');
});

test('Fluent is unlimited', async (t) => {
  const { backend, state } = fakeBackend('fluent', { ai_request: null });
  const previous = setQuotaBackend(backend);
  t.after(() => setQuotaBackend(previous));

  for (let i = 0; i < 60; i += 1) {
    const res = makeRes();
    assert.equal(await run(enforceQuota('ai_request'), makeReq(), res), 'next');
  }
  assert.equal(state.used.ai_request, 60);
});

test('a feature that needs a higher plan is refused in Arabic, naming the plan', async (t) => {
  const { backend } = fakeBackend('flow');
  const previous = setQuotaBackend(backend);
  t.after(() => setQuotaBackend(previous));

  const res = makeRes();
  const outcome = await run(requirePlan('fluent'), makeReq(), res);

  assert.equal(outcome, 'stopped');
  assert.equal(res.statusCode, 403);
  assert.equal(res.body.code, 'PLAN_REQUIRED');
  assert.equal(res.body.requiredPlan, 'fluent');
  assert.equal(res.body.currentPlan, 'flow');
  assert.match(res.body.error, /Fluent/);
  assert.match(res.body.error, /رقّي|ترقّي/);
});

test('the English visitor gets the English sentence, the Arabic one gets Arabic', async () => {
  const decision = {
    allowed: false,
    reason: 'limit_reached',
    plan: 'flow',
    feature: 'ai_request',
    period: 'month',
    used: 20,
    limit: 20,
    remaining: 0,
  };

  assert.match(refusalCopy(decision, 'ar').message, /20/);
  assert.match(refusalCopy(decision, 'ar').message, /Fluent/);
  assert.match(refusalCopy(decision, 'en').message, /20 AI requests/);

  const free = { ...decision, reason: 'not_in_plan', limit: 0, used: 0 };
  assert.match(refusalCopy(free, 'ar').message, /الباقة المجانية/);
  assert.match(refusalCopy(free, 'en').message, /free plan/);
});

test('the study plan still reaches a free learner: no allowance means no charge, not an error', async (t) => {
  const { backend, state } = fakeBackend('spark');
  const previous = setQuotaBackend(backend);
  t.after(() => setQuotaBackend(previous));

  const allowed = await tryConsumeQuota(makeReq(), 'ai_request', 1);
  assert.equal(allowed, false, 'a free learner has no AI allowance');
  assert.equal(state.used.ai_request, 0, 'and nothing is charged for the refusal');
});

test('audio seconds are estimated from the text, never zero for real text', () => {
  assert.equal(estimateAudioSeconds(''), 0);
  assert.ok(estimateAudioSeconds('Hello there, how are you today?') >= 2);
  assert.ok(estimateAudioSeconds('x'.repeat(1400)) >= 100);
});
