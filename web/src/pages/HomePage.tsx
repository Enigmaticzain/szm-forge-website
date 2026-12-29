import { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { BoltExample } from '../components/BoltExample';
import { EarlyAccessForm } from '../components/EarlyAccessForm';
import '../styles/forge.css';

/**
 * The homepage opens with the cinematic 3D experience (lazy-loaded so the
 * Three.js chunk only downloads when the film mounts). Everything functional
 * — downloads, pricing, docs, account, support, early access — is linked
 * from the closing section below and remains exactly as it was.
 */
const ForgeExperience = lazy(() =>
  import('../components/ForgeExperience').then((m) => ({ default: m.ForgeExperience })),
);

const PORTAL_ROUTES = [
  {
    label: 'Download',
    href: '/download',
    route: '/download',
    detail: 'Approved builds with checksums, requirements and release notes.',
  },
  {
    label: 'Pricing',
    href: '/pricing',
    route: '/pricing',
    detail: 'Plans, shown honestly — paid subscriptions open only when the seller and tax arrangements are confirmed.',
  },
  {
    label: 'Documentation',
    href: '/help',
    route: '/help',
    detail: 'Guides for installing, your first project, updates, activation and billing.',
  },
  {
    label: 'Account',
    href: '/account',
    route: '/account',
    detail: 'Your plan, invoices, payment method, profile and tickets.',
  },
  {
    label: 'Support',
    href: '/support',
    route: '/support',
    detail: 'Ask us a question — signed in or as a guest — and follow the ticket by email.',
  },
] as const;

const STATUS_ROWS = [
  {
    label: 'Available',
    code: 'TODAY',
    detail: 'Local design workspace, approved downloads and written guides.',
  },
  {
    label: 'Experimental',
    code: 'IN DEVELOPMENT',
    detail: 'The parameter playground and parametric part libraries — changing as we learn.',
  },
  {
    label: 'Planned',
    code: 'NOT YET',
    detail: 'Team workspaces and cloud sync are planned, not built — labelled as such until they ship.',
  },
] as const;

export function HomePage() {
  return (
    <>
      <Suspense
        fallback={
          <div className="fe-fallback" role="status">
            <p className="k">SZM Forge</p>
            <h1>What happens if you change one part?</h1>
            <p>Preparing the machine…</p>
          </div>
        }
      >
        <ForgeExperience />
      </Suspense>

      <div className="container">
        <section className="fe-final" aria-labelledby="creation-h">
          <p className="k">06 — Creation · after the film</p>
          <h2 id="creation-h">
            What happens if you
            <br />
            change one part?
          </h2>
          <p>
            SZM Forge is an <b>active engineering prototype</b> for people designing machines. It
            runs on your own workstation — your designs stay local, and this site never receives
            them. What you scrolled through above is the whole argument: change a single pitch and
            the travel, the fit and the consequences all change with it, drawn and measured before
            anything is cut.
          </p>

          <div className="fe-routes">
            <ul>
              {PORTAL_ROUTES.map((r) => (
                <li key={r.href}>
                  <Link className="r" to={r.href}>
                    {r.label}
                  </Link>
                  <code>{r.route}</code>
                  <span className="d">{r.detail}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="fe-paper">
            <h3>The same arithmetic, on paper</h3>
            <BoltExample />
          </div>

          <div className="fe-routes" aria-label="Capability status">
            <ul>
              {STATUS_ROWS.map((r) => (
                <li key={r.label}>
                  <Link className="r" to="/product">
                    {r.label}
                  </Link>
                  <code>{r.code}</code>
                  <span className="d">{r.detail}</span>
                </li>
              ))}
            </ul>
          </div>

          <section className="section card early-card" aria-labelledby="early-title">
            <h2 id="early-title">Be first to know</h2>
            <p>
              When an approved build is published, early-access members hear about it first. No
              release dates promised — just a message when there is something real to download.
            </p>
            <EarlyAccessForm />
          </section>
        </section>
      </div>
    </>
  );
}
