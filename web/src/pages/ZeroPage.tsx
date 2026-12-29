import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mark, SectionHead, Status } from '../components/pg';
import { EarlyAccessForm } from '../components/EarlyAccessForm';

const LAYERS = [
  { name: 'Your workstation', note: 'Hardware you own' },
  { name: 'ZERO', note: 'Dedicated engineering environment', core: true },
  { name: 'Verified SZM Forge', note: 'Latest approved build' },
  { name: 'Your projects', note: 'Kept on your machine' },
];

const BENEFITS = [
  {
    name: 'Security',
    body: 'A purpose-built environment with a smaller, known set of software around your engineering work, instead of a general desktop full of unrelated tools.',
  },
  {
    name: 'Privacy',
    body: 'Designed local-first. Your designs stay on your workstation; the website never receives or hosts them.',
  },
  {
    name: 'Performance',
    body: 'The environment is shaped around one job — design, assembly and simulation — so resources are directed at that work.',
  },
  {
    name: 'Integration',
    body: 'SZM Forge and the operating system are developed together, so the application arrives configured for the environment it runs in.',
  },
  {
    name: 'Controlled execution',
    body: 'ZERO is intended to run verified SZM Forge builds delivered through official channels, rather than arbitrary copies.',
  },
];

function LayerStack() {
  const [open, setOpen] = useState(true);
  return (
    <figure className="zr-stack" data-state={open ? 'open' : 'closed'} aria-label="ZERO sits between your workstation and SZM Forge">
      <div className="zr-layers" aria-hidden="true">
        {LAYERS.map((l, i) => (
          <div key={l.name} className="zr-layer" data-core={l.core ? 'true' : undefined} style={{ ['--i' as string]: i }}>
            <span>{l.name}</span>
          </div>
        ))}
      </div>
      <ol className="zr-legend">
        {[...LAYERS].reverse().map((l) => (
          <li key={l.name} data-core={l.core ? 'true' : undefined}>
            <span className="pg-mono">{l.name}</span>
            <span className="pg-body">{l.note}</span>
          </li>
        ))}
      </ol>
      <button type="button" className="cx-btn cx-btn-line zr-toggle" aria-pressed={!open} onClick={() => setOpen((v) => !v)}>
        {open ? 'Assemble the stack' : 'Explode the stack'}
      </button>
    </figure>
  );
}

export function ZeroPage() {
  return (
    <div className="pg">
      <div className="pg-wrap">
        <section className="pg-hero" aria-labelledby="zero-title">
          <div className="pg-hero-copy">
            <Mark no="OS">ZERO — An OS by SZM</Mark>
            <h1 id="zero-title" className="cx-display">
              An operating system built for engineering.
            </h1>
            <p className="cx-lede">
              ZERO is a dedicated engineering operating system being developed for the SZM ecosystem.
              Download it, start it, and work in the latest verified SZM Forge — nothing else in the way.
            </p>
            <div className="cx-actions">
              <a href="#zero-access" className="cx-btn cx-btn-amber">
                Get notified
              </a>
              <Link to="/product" className="cx-btn cx-btn-line">
                About SZM Forge
              </Link>
            </div>
            <p className="cx-note">In development · not yet available to download</p>
          </div>
          <div className="pg-hero-art">
            <LayerStack />
          </div>
        </section>

        <section className="pg-section" aria-labelledby="zero-why">
          <SectionHead id="zero-why" mark="Why a dedicated OS" no="01" title="One environment, shaped around one job.">
            These are the design goals ZERO is being built toward. They describe intent, not certified guarantees.
          </SectionHead>
          <ul className="pg-rows">
            {BENEFITS.map((b, i) => (
              <li key={b.name} className="pg-row">
                <div className="pg-row-key">
                  <span className="pg-row-no">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="pg-h3">{b.name}</h3>
                </div>
                <p className="pg-body">{b.body}</p>
                <Status s="planned" />
              </li>
            ))}
          </ul>
        </section>

        <section className="pg-section" aria-labelledby="zero-dl">
          <SectionHead id="zero-dl" mark="Download" no="02" title="ZERO downloads open when a build is verified.">
            There is no ZERO image to download yet, and we will not post a placeholder link. When the first
            build passes verification it will appear here with checksums and install notes. SZM Forge is
            not distributed separately — ZERO installs it and keeps it on the latest verified build.
          </SectionHead>
          <div className="pg-band">
            <div className="cx-actions">
              <button type="button" className="cx-btn cx-btn-line" disabled aria-describedby="zero-dl-note">
                ZERO image — not yet available
              </button>
              <a href="#zero-access" className="cx-btn cx-btn-amber">
                Get notified
              </a>
            </div>
            <p id="zero-dl-note" className="pg-mono">No release date announced</p>
          </div>
        </section>

        <section className="pg-section" id="zero-access" aria-labelledby="zero-notify">
          <SectionHead id="zero-notify" mark="Early access" no="03" title="Hear first when ZERO is ready.">
            Leave an email and we will write once — when a verified ZERO build is available. Free, no card.
          </SectionHead>
          <div className="cx-form">
            <EarlyAccessForm />
          </div>
        </section>
      </div>
    </div>
  );
}
