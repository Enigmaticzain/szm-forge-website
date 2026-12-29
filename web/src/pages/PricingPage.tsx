import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { BillingPeriod, PricingView } from '@szm-forge/shared';
import { api, ApiClientError } from '../lib/api';
import { useAuth } from '../hooks/AuthContext';
import { formatMoney } from '../lib/format';
import { Alert, PageHeader, Spinner, StatusChip } from '../components/ui';

export function PricingPage() {
  const [view, setView] = useState<PricingView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<BillingPeriod>('monthly');
  const [busyPlan, setBusyPlan] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const checkoutCancelled = params.get('checkout') === 'cancelled';

  useEffect(() => {
    let cancelled = false;
    api
      .pricing()
      .then((data) => {
        if (!cancelled) setView(data);
      })
      .catch(() => {
        if (!cancelled) setError('We could not load pricing just now. Please try again shortly.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const subscribe = async (planId: string) => {
    setActionError(null);
    if (!user) {
      navigate(`/signin?next=${encodeURIComponent('/pricing')}`);
      return;
    }
    setBusyPlan(planId);
    try {
      const { url } = await api.checkout(planId, period);
      window.location.href = url;
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Could not start checkout. Please try again.');
      setBusyPlan(null);
    }
  };

  return (
    <div className="container">
      <PageHeader
        eyebrow="Pricing"
        title="Plans that grow with your machines"
        intro="Every plan — including the free one — works offline with your local workspace. Paid subscriptions are not open yet; sample figures below are illustrative only."
      />

      {checkoutCancelled ? (
        <Alert tone="info" title="Checkout cancelled">
          No charge was made. You can pick a plan below whenever you&apos;re ready.
        </Alert>
      ) : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      {actionError ? <Alert tone="error">{actionError}</Alert> : null}
      {!view && !error ? <Spinner label="Loading plans…" /> : null}

      {view?.comingSoon ? (
        <Alert tone="info" title="Subscriptions coming soon">
          Paid plans aren&apos;t on sale yet — seller and tax arrangements are being confirmed
          first. Downloads and the free tier are unaffected. Join early access below to hear when
          sales open.
        </Alert>
      ) : null}

      {view ? (
        <>
          <div className="period-toggle" role="radiogroup" aria-label="Billing period">
            {(['monthly', 'annual'] as const).map((p) => (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={period === p}
                className={`period-option${period === p ? ' is-selected' : ''}`}
                onClick={() => setPeriod(p)}
              >
                {p === 'monthly' ? 'Monthly' : 'Annual'}
              </button>
            ))}
          </div>
          {period === 'annual' ? (
            <p className="fine-print center-note">Annual prices are the total for 12 months.</p>
          ) : null}

          <div className="card-grid pricing-grid">
            {view.plans.map((plan) => {
              const cents = period === 'monthly' ? plan.sampleMonthlyCents : plan.sampleAnnualCents;
              const priceLabel = cents === 0 ? 'Free' : formatMoney(cents, plan.sampleCurrency);
              return (
                <article key={plan.id} className="card plan-card">
                  <div className="card-top">
                    <h2 className="plan-name">{plan.name}</h2>
                    <StatusChip status={plan.status} />
                  </div>
                  <p>{plan.summary}</p>
                  <p className="plan-price">
                    <strong>{priceLabel}</strong>
                    {cents > 0 ? <span> / {period === 'monthly' ? 'month' : 'year'}</span> : null}
                  </p>
                  {plan.sample ? (
                    <p className="sample-note">
                      Sample pricing for design purposes — not a real price. Final price is
                      confirmed at checkout when sales open.
                    </p>
                  ) : null}

                  <h3 className="list-title">Included</h3>
                  <ul className="feature-list">
                    {plan.features.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                  {plan.limits.length > 0 ? (
                    <>
                      <h3 className="list-title">Not included</h3>
                      <ul className="feature-list limits-list">
                        {plan.limits.map((f) => (
                          <li key={f}>{f}</li>
                        ))}
                      </ul>
                    </>
                  ) : null}

                  <div className="plan-actions">
                    {view.comingSoon ? (
                      <Link to="/early-access" className="btn btn-secondary">
                        Join early access
                      </Link>
                    ) : plan.status === 'planned' ? (
                      <button type="button" className="btn btn-secondary" disabled>
                        Planned — not yet available
                      </button>
                    ) : cents === 0 ? (
                      <Link to={user ? '/account' : '/signup'} className="btn btn-primary">
                        {user ? 'Included in your plan' : 'Create free account'}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={busyPlan === plan.id}
                        onClick={() => void subscribe(plan.id)}
                      >
                        {busyPlan === plan.id ? 'Starting checkout…' : `Subscribe to ${plan.name}`}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <p className="fine-print center-note">
            Customer-paid price, taxes, refunds and invoice details are confirmed before any
            charge. Cancellation keeps access until the end of the paid period; we never charge
            without a confirmed subscription.
          </p>
        </>
      ) : null}
    </div>
  );
}
