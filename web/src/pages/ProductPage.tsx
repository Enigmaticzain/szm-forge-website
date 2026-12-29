import { Link } from 'react-router-dom';
import { Mark, SectionHead } from '../components/pg';

const LOOP = [
  { name: 'Design', body: 'Define a part by its parameters — pitch, diameter, length.' },
  { name: 'Assemble', body: 'Place it against the parts it must meet.' },
  { name: 'Change one value', body: 'Adjust a single parameter and watch it carry through.' },
  { name: 'See the consequence', body: 'Mismatches surface where parts meet, before anything is made.' },
];

export function ProductPage() {
  return (
    <div className="pg">
      <div className="pg-wrap">
        <section className="pg-hero" aria-labelledby="product-title">
          <div className="pg-hero-copy">
            <Mark no="01">SZM Forge</Mark>
            <h1 id="product-title" className="cx-display">
              Change one part. See what happens.
            </h1>
            <p className="cx-lede">
              SZM Forge brings design, assembly, simulation and intelligent assistance into one local workspace. It is an
              active engineering prototype that runs on ZERO, free during the public preview.
            </p>
            <div className="cx-actions">
              <Link to="/download" className="cx-btn cx-btn-amber">
                Get ZERO
              </Link>
              <Link to="/features" className="cx-btn cx-btn-line">
                See every feature
              </Link>
            </div>
          </div>
          <figure className="pg-hero-art pg-figure">
            <img src="/images/machine-wide.png" alt="Technical line drawing of an assembled machine" width={1400} height={900} />
          </figure>
        </section>

        <section className="pg-section" aria-labelledby="product-loop">
          <SectionHead id="product-loop" mark="The working loop" no="02" title="One question, asked continuously.">
            Every tool in SZM Forge serves the same loop.
          </SectionHead>
          <ol className="pg-rows">
            {LOOP.map((s, i) => (
              <li key={s.name} className="pg-row">
                <div className="pg-row-key">
                  <span className="pg-row-no">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="pg-h3">{s.name}</h3>
                </div>
                <p className="pg-body">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="pg-section" aria-labelledby="product-facts">
          <SectionHead id="product-facts" mark="How it is built" no="03" title="Local by architecture." />
          <div className="pg-cols" data-n="3">
            <div className="pg-col">
              <h3 className="pg-h3">Private</h3>
              <p className="pg-body">The desktop app runs on your workstation. This website never receives your designs.</p>
            </div>
            <div className="pg-col">
              <h3 className="pg-h3">Two channels</h3>
              <p className="pg-body">
                Stable builds are approved releases with checksums. Preview builds are labelled and list known issues.
              </p>
              <Link to="/releases" className="cx-link">Release history</Link>
            </div>
            <div className="pg-col">
              <h3 className="pg-h3">Runs on ZERO</h3>
              <p className="pg-body">ZERO, the SZM operating system in development, will run the latest verified build.</p>
              <Link to="/zero" className="cx-link">Meet ZERO</Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
