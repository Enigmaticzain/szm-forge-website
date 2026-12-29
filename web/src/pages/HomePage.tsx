import { Link } from 'react-router-dom';
import { PRODUCT, SAMPLE_PLANS } from '@szm-forge/shared';
import { BoltExample } from '../components/BoltExample';
import { EarlyAccessForm } from '../components/EarlyAccessForm';
import { StatusChip } from '../components/ui';

export function HomePage() {
  return (
    <div className="container">
      <section className="hero">
        <p className="eyebrow">{PRODUCT.tagline}</p>
        <h1 className="hero-question">{PRODUCT.heroQuestion}</h1>
        <p className="hero-sub">
          SZM Forge is an active engineering prototype for people designing machines. Change a
          single parameter, see the effect, and keep everything local to your workstation.
        </p>
        <div className="hero-actions">
          <Link to="/download" className="btn btn-primary btn-lg">
            Get the build
          </Link>
          <Link to="/pricing" className="btn btn-secondary btn-lg">
            See plans
          </Link>
          <Link to="/help" className="btn btn-ghost btn-lg">
            Read the guides
          </Link>
        </div>
        <p className="fine-print">
          No account needed to browse, download approved builds (when available) or read help.
          Paid subscriptions are not open yet.
        </p>
      </section>

      <BoltExample />

      <section aria-labelledby="status-title" className="section">
        <h2 id="status-title">Honest status, in plain sight</h2>
        <p className="lede">
          We label every capability <em>available</em>, <em>experimental</em> or <em>planned</em>{' '}
          so you never mistake a prototype feature for a finished one.
        </p>
        <div className="card-grid">
          {SAMPLE_PLANS.map((plan) => (
            <article key={plan.id} className="card plan-mini">
              <div className="card-top">
                <h3>{plan.name}</h3>
                <StatusChip status={plan.status} />
              </div>
              <p>{plan.summary}</p>
              <ul className="feature-list">
                {plan.features.slice(0, 3).map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
        <p>
          <Link to="/product">How the prototype works →</Link>
        </p>
      </section>

      <section aria-labelledby="early-title" className="section card early-card">
        <h2 id="early-title">Be first to know</h2>
        <p>
          When an approved build is published, early-access members hear about it first. No
          release dates promised — just a message when there is something real to download.
        </p>
        <EarlyAccessForm />
      </section>
    </div>
  );
}
