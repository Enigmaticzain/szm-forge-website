import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { OS_LABELS } from '@szm-forge/shared';
import { segment, useScrollProgress } from '../../hooks/useScrollProgress';
import { detectPlatform } from '../../lib/platform';
import { IMG, Mark, Tag } from './parts';

const CAPABILITIES = [
  { name: 'Local workspace', status: 'available', line: 'Your projects stay on your machine. Nothing is uploaded.' },
  { name: 'Parametric parts', status: 'experimental', line: 'Reusable part definitions that update when one value changes.' },
  { name: 'Assemblies', status: 'planned', line: 'Mates, motion and exploded views across many components.' },
  { name: 'Simulation', status: 'planned', line: 'Motion, deformation and flow studies beside the model.' },
  { name: 'Design assistance', status: 'experimental', line: 'Alternatives and clash checks, offered — never imposed.' },
] as const;

const STATUS_LABEL = { available: 'Available', experimental: 'Experimental', planned: 'Planned' } as const;

export function ExploreCapabilities() {
  return (
    <section className="jx-sec jx-caps" aria-labelledby="caps-title">
      <div className="jx-caps-head">
        <Mark index={7} title="Explore SZM Forge" />
        <h2 id="caps-title" className="jx-display jx-display-md">
          One workspace.
          <br />
          Every discipline.
        </h2>
        <p className="jx-lede">What exists today and what is coming, labelled plainly.</p>
      </div>
      <div className="jx-caps-body">
        <ul className="jx-caps-list">
          {CAPABILITIES.map((c) => (
            <li key={c.name}>
              <span className="jx-caps-name">{c.name}</span>
              <span className="jx-caps-line">{c.line}</span>
              <Tag kind={c.status}>{STATUS_LABEL[c.status]}</Tag>
            </li>
          ))}
        </ul>
        <figure className="jx-caps-fig">
          <img src={IMG('gearbox-exploded')} alt="An exploded planetary gearbox, every component spaced along its axis." loading="lazy" decoding="async" />
        </figure>
      </div>
      <Link to="/product" className="jx-link">
        Full product overview <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}

const FIELDS = [
  { img: 'blade-material', name: 'Aerospace', line: 'Blades, brackets, ducts.' },
  { img: 'design-upright', name: 'Automotive', line: 'Uprights, housings, drivetrains.' },
  { img: 'create-robot', name: 'Robotics', line: 'Joints, wrists, end effectors.' },
  { img: 'create-machine', name: 'Industrial machinery', line: 'Fixtures, frames, whole machines.' },
  { img: 'create-carbon', name: 'Composites', line: 'Layups, inserts, bonded assemblies.' },
  { img: 'design-housing', name: 'Product design', line: 'Enclosures and the parts inside them.' },
] as const;

export function ExploreApplications() {
  const { ref, progress } = useScrollProgress<HTMLElement>();
  const t = segment(progress, 0.08, 0.92);
  return (
    <section ref={ref} className="jx-apps" aria-labelledby="apps-title">
      <div className="jx-apps-stage">
        <div className="jx-apps-head">
          <h2 id="apps-title" className="jx-display jx-display-md">
            Built for the things
            <br />
            people actually make.
          </h2>
        </div>
        <ul className="jx-apps-track" style={{ '--t': t } as React.CSSProperties}>
          {FIELDS.map((f) => (
            <li key={f.name} className="jx-apps-card">
              <img src={IMG(f.img)} alt="" loading="lazy" decoding="async" />
              <div>
                <h3>{f.name}</h3>
                <p>{f.line}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function ExploreDownload({ releaseAvailable }: { releaseAvailable: boolean }) {
  const os = useMemo(() => (typeof navigator === 'undefined' ? 'windows' : detectPlatform().os), []);
  return (
    <section className="jx-sec jx-dl" aria-labelledby="dl-title">
      <div className="jx-dl-copy">
        <p className="jx-kicker">Downloads</p>
        <h2 id="dl-title" className="jx-display jx-display-md">
          Runs where you work.
        </h2>
        <p className="jx-lede">
          A native desktop application for Windows, macOS and Linux. Your designs never leave your workstation.
        </p>
        <div className="jx-actions">
          {releaseAvailable ? (
            <Link to="/download" className="jx-btn jx-btn-amber">
              Download for {OS_LABELS[os]}
            </Link>
          ) : (
            <Link to="/early-access" className="jx-btn jx-btn-amber">
              Join early access
            </Link>
          )}
          <Link to="/download" className="jx-btn jx-btn-line">
            All platforms
          </Link>
        </div>
      </div>
      <ul className="jx-dl-os" aria-label="Supported platforms">
        {(['windows', 'macos', 'linux'] as const).map((k) => (
          <li key={k} data-here={k === os}>
            <span>{OS_LABELS[k]}</span>
            {k === os ? <small>Detected</small> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ExplorePlans() {
  return (
    <section className="jx-sec jx-plans" aria-labelledby="plans-title">
      <figure className="jx-plans-fig">
        <img src={IMG('create-aluminium')} alt="A machined aluminium component under studio light." loading="lazy" decoding="async" />
      </figure>
      <div className="jx-plans-copy">
        <p className="jx-kicker">Subscriptions</p>
        <h2 id="plans-title" className="jx-display jx-display-md">
          Start free.
          <br />
          Grow when you need to.
        </h2>
        <p className="jx-lede">
          Every plan works offline with your local workspace. Paid subscriptions open after the prototype phase — no charges
          are made today.
        </p>
        <Link to="/pricing" className="jx-link">
          Compare plans <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}

export function ExploreHelp() {
  return (
    <section className="jx-help" aria-label="Documentation and support">
      <Link to="/help" className="jx-help-half">
        <img src={IMG('blade-wire')} alt="" loading="lazy" decoding="async" />
        <span className="jx-kicker">Documentation</span>
        <span className="jx-help-title">Learn by building.</span>
        <span className="jx-help-line">Guides, walkthroughs and worked examples.</span>
      </Link>
      <Link to="/support" className="jx-help-half">
        <img src={IMG('design-housing')} alt="" loading="lazy" decoding="async" />
        <span className="jx-kicker">Support</span>
        <span className="jx-help-title">Talk to an engineer.</span>
        <span className="jx-help-line">Questions, bugs, licence help — answered by people.</span>
      </Link>
    </section>
  );
}

export function Closing({ releaseAvailable }: { releaseAvailable: boolean }) {
  const { ref, progress } = useScrollProgress<HTMLElement>();
  const t = segment(progress, 0, 0.8);
  return (
    <section ref={ref} className="jx-close" aria-labelledby="close-title">
      <img
        className="jx-fill"
        src={IMG('imagine-lines')}
        alt=""
        loading="lazy"
        decoding="async"
        style={{ opacity: 0.35 + t * 0.25, transform: `scale(${1.1 - t * 0.1})` }}
      />
      <div className="jx-close-copy" style={{ opacity: t, transform: `translateY(${(1 - t) * 3}rem)` }}>
        <h2 id="close-title" className="jx-close-title">
          What will
          <br />
          you build?
        </h2>
        <div className="jx-actions">
          <Link to={releaseAvailable ? '/download' : '/early-access'} className="jx-btn jx-btn-amber">
            {releaseAvailable ? 'Download SZM Forge' : 'Request early access'}
          </Link>
          <Link to="/signup" className="jx-btn jx-btn-line">
            Create an account
          </Link>
        </div>
      </div>
    </section>
  );
}
