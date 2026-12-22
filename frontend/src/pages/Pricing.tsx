import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Sparkles, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { startCheckout } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PRICING_TIERS } from '@/data/mock';

export default function Pricing() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleCheckout = async (tierName: string) => {
    const plan = tierName.toLowerCase();
    if (plan === 'spark') {
      navigate(user ? '/app' : '/auth');
      return;
    }
    if (!user) {
      navigate('/auth');
      return;
    }

    setLoading(tierName);
    setNotice(null);
    try {
      const result = await startCheckout(plan, 'monthly');
      if (result.mode === 'demo' || result.url.startsWith('#')) {
        setNotice(`Stripe keys are not added yet in backend/.env. Once you add STRIPE_SECRET_KEY & Price IDs, "${tierName}" will open real Stripe Checkout.`);
      } else {
        window.location.href = result.url;
      }
    } catch (e: any) {
      setNotice(e?.message || 'Checkout failed.');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-brand-surface py-10 px-4 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="flex items-center justify-between">
          <Link to={user ? '/app' : '/'} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-brand-primary">
            <ArrowLeft size={16} /> {user ? 'Back to Dashboard' : 'Back to Home'}
          </Link>
          {profile && (
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold capitalize text-brand-primary">
              Current Plan: {profile.plan}
            </span>
          )}
        </div>

        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
            <Sparkles size={12} /> ONE SUBSCRIPTION · 10 LANGUAGES
          </div>
          <h1 className="mb-3 text-4xl font-bold lg:text-5xl">Simple, transparent pricing.</h1>
          <p className="text-lg text-slate-500">Start free on Spark. Upgrade anytime when you're ready for unlimited AI & certificates.</p>
        </div>

        {notice && (
          <div className="mx-auto max-w-2xl rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm text-amber-900">
            {notice}
          </div>
        )}

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {PRICING_TIERS.map((tier) => {
            const isCurrent = profile?.plan === tier.name.toLowerCase();
            return (
              <Card key={tier.name} className={`relative p-6 ${tier.highlight ? 'shadow-xl ring-2 ring-brand-primary' : 'border-slate-100'}`}>
                {tier.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-primary px-3 py-1 text-[10px] font-bold text-white">
                    {tier.badge}
                  </div>
                )}
                <div className="mb-2 text-xs font-bold uppercase tracking-wide text-brand-primary">{tier.name}</div>
                <div className="mb-1 flex items-baseline gap-1">
                  <span className="text-4xl font-bold">{tier.price}</span>
                  <span className="text-sm text-slate-500">/{tier.period.includes('one-time') ? 'once' : 'mo'}</span>
                </div>
                <div className="mb-5 text-xs text-slate-500">{tier.period}</div>
                <Button
                  variant={tier.highlight ? 'primary' : 'outline'}
                  className="mb-5 w-full"
                  onClick={() => void handleCheckout(tier.name)}
                  disabled={loading === tier.name || isCurrent}
                >
                  {isCurrent ? 'Current Plan' : loading === tier.name ? 'Loading...' : tier.cta}
                </Button>
                <div className="space-y-2">
                  {tier.features.map((f, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs">
                      <Check size={14} className="mt-0.5 flex-shrink-0 text-emerald-500" />
                      <span>{f}</span>
                    </div>
                  ))}
                  {tier.missing?.map((f, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-slate-400">
                      <X size={14} className="mt-0.5 flex-shrink-0" />
                      <span className="line-through">{f}</span>
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
