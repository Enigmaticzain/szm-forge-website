import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { PricingView } from '@szm-forge/shared';
import { api } from '../lib/api';
import { useAuth } from '../hooks/AuthContext';
import { Mark, SectionHead, Status } from '../components/pg';

const INCLUDED = [
  'Everything currently available in SZM Forge',
  'No payment and no credit card',
  'No trial that expires',
  'No subscription required',
  'Stable and preview builds as they are published',
];

export function PricingPage() {
  const { user } = useAuth();
  const [view, setView] = useState<PricingView | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .pricing()
      .then((d) => !cancelled && setView(d))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const future = view?.plans.filter((p) => p.sampleMonthlyCents > 0) ?? [];

  return (
    <div className="pg">
      <div className="pg-wrap">
        <section className="pg-hero" aria-labelledby="pricing-title" style={{ minHeight: 'auto' }}>
          <div className="pg-hero-copy">
            <Mark no="P">Pricing &amp; plans</Mark>
            <h1 id="pricing-title" className="cx-display">
              Free for the entire public preview.
            </h1>
            <p className="cx-lede">
              Everything available today costs nothing. When paid plans arrive, they will be announced here first — and
              what you can do now stays free during the preview.
            </p>
          </div>
        </section>

        <section className="pg-section" aria-labelledby="pricing-now">
          <div className="pr-now">
            <div>
              <Mark no="NOW">Public preview</Mark>
              <h2 id="pricing-now" className="pg-h2">
                Preview access
              </h2>
              <p className="pr-price">Free</p>
              <p className="pg-body">Create an account to download builds and contact support.</p>
              <div className="cx-actions" style={{ marginTop: '1.6rem' }}>
                <Link to="/download" className="cx-btn cx-btn-amber">
                  Download SZM Forge
                </Link>
                <Link to={user ? '/account' : '/signup'} className="cx-btn cx-btn-line">
                  {user ? 'Your account' : 'Create free account'}
                </Link>
              </div>
            </div>
            <ul className="pr-checks" aria-label="Included in the public preview">
              {INCLUDED.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </div>
        </section>

        {future.length > 0 ? (
          <section className="pg-section" aria-labelledby="pricing-future">
            <SectionHead id="pricing-future" mark="Future plans" no="LATER" title="Where commercial plans may go.">
              These are directions under consideration, not offers. They cannot be bought, prices are not set, and no
              dates are announced.
            </SectionHead>
            <div className="pr-future">
              {future.map((p) => (
                <article key={p.id} className="pr-tier" aria-labelledby={`tier-${p.id}`}>
                  <Status s="planned" />
                  <h3 id={`tier-${p.id}`} className="pg-h3">
                    {p.name}
                  </h3>
                  <p className="pg-body">{p.summary}</p>
                  <p className="pr-tier-price">Price not yet set</p>
                  <ul>
                    {p.features.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        <section className="pg-section" aria-labelledby="pricing-faq">
          <SectionHead id="pricing-faq" mark="Before anything is charged" no="?" title="How paid plans will work." />
          <div className="pg-cols" data-n="3">
            <div className="pg-col">
              <h3 className="pg-h3">Announced first</h3>
              <p className="pg-body">Paid plans open only after seller, tax and terms details are published on this site.</p>
            </div>
            <div className="pg-col">
              <h3 className="pg-h3">Confirmed before charge</h3>
              <p className="pg-body">Price, taxes and refunds are shown and confirmed before any payment. Nothing renews silently.</p>
            </div>
            <div className="pg-col">
              <h3 className="pg-h3">Local work stays yours</h3>
              <p className="pg-body">Your projects live on your workstation regardless of plan.</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
