import { Link } from 'react-router-dom';
import { Mark, SectionHead, Status, type Availability } from '../components/pg';

type Feature = { name: string; s: Availability; body: string };

const GROUPS: { id: string; mark: string; title: string; intro: string; items: Feature[] }[] = [
  {
    id: 'f-design',
    mark: 'Design',
    title: 'Define a part by what it must do.',
    intro: 'Parameters, not just shapes — so changing one value carries through the part.',
    items: [
      { name: 'Local design workspace', s: 'available', body: 'Projects live on your workstation. The website never uploads or hosts your designs.' },
      { name: 'Parametric part libraries', s: 'experimental', body: 'Reusable part definitions with named parameters. Formats may change between builds.' },
      { name: 'Drawing output', s: 'planned', body: 'Dimensioned drawings generated from the same model. Not built yet.' },
    ],
  },
  {
    id: 'f-assembly',
    mark: 'Assembly',
    title: 'Bring parts together and see what no longer fits.',
    intro: 'Relationships between parts are explicit, so a change in one shows up where it meets another.',
    items: [
      { name: 'Exploded assembly view', s: 'experimental', body: 'Pull an assembly apart along its axes to inspect order and fit.' },
      { name: 'Mating checks', s: 'experimental', body: 'Flags simple mismatches — like a bolt pitch that no longer matches its nut.' },
      { name: 'Shared team workspaces and review', s: 'planned', body: 'Planned, not yet built. Labelled available only when it ships.' },
    ],
  },
  {
    id: 'f-sim',
    mark: 'Simulation & assistance',
    title: 'Ask what happens before you build it.',
    intro: 'Illustrative tools today; anything predictive will be labelled with its method and limits.',
    items: [
      { name: 'Parameter playground', s: 'experimental', body: 'Teaching examples such as thread travel. Illustrative arithmetic only — no strength or fatigue predictions.' },
      { name: 'Intelligent assistance', s: 'planned', body: 'Help that explains consequences of a change in plain language. In research.' },
      { name: 'Cloud sync', s: 'planned', body: 'Not part of the prototype. SZM Forge is local-first by design.' },
    ],
  },
];

export function FeaturesPage() {
  return (
    <div className="pg">
      <div className="pg-wrap">
        <section className="pg-hero" aria-labelledby="features-title">
          <div className="pg-hero-copy">
            <Mark no="F">Features</Mark>
            <h1 id="features-title" className="cx-display">
              Every capability, with its honest status.
            </h1>
            <p className="cx-lede">
              SZM Forge is an active prototype. Each feature below is marked as available now, experimental, or
              planned — nothing is shown as finished before it is.
            </p>
            <div className="cx-actions">
              <Link to="/download" className="cx-btn cx-btn-amber">
                Download free
              </Link>
              <Link to="/releases" className="cx-btn cx-btn-line">
                Release history
              </Link>
            </div>
          </div>
          <figure className="pg-hero-art pg-figure">
            <img src="/images/cutaway.png" alt="Line drawing of a gearbox cut open to show its internal gear train" width={1200} height={900} />
          </figure>
        </section>

        {GROUPS.map((g, gi) => (
          <section key={g.id} className="pg-section" aria-labelledby={g.id}>
            <SectionHead id={g.id} mark={g.mark} no={String(gi + 1).padStart(2, '0')} title={g.title}>
              {g.intro}
            </SectionHead>
            <ul className="pg-rows">
              {g.items.map((f) => (
                <li key={f.name} className="pg-row">
                  <h3 className="pg-h3">{f.name}</h3>
                  <p className="pg-body">{f.body}</p>
                  <Status s={f.s} />
                </li>
              ))}
            </ul>
          </section>
        ))}

        <section className="pg-section" aria-labelledby="f-zero">
          <div className="pg-band">
            <SectionHead id="f-zero" mark="ZERO — An OS by SZM" title="The same tools, in a dedicated environment.">
              ZERO is the engineering operating system being built to run verified SZM Forge builds.
            </SectionHead>
            <Link to="/zero" className="cx-btn cx-btn-line">
              Meet ZERO
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
