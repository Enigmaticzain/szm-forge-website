import { Link } from 'react-router-dom';
import { Mark, SectionHead } from '../components/pg';

const PRINCIPLES = [
  { name: 'Show the consequence', body: 'Good tools answer the question engineers actually ask: what happens if I change this one part?' },
  { name: 'Say what is real', body: 'Every feature carries its status. We do not publish benchmarks, customers or certifications we do not have.' },
  { name: 'Keep work local', body: 'Designs belong on the engineer’s machine. The website handles downloads, accounts and support — never your files.' },
];

export function AboutPage() {
  return (
    <div className="pg">
      <div className="pg-wrap">
        <section className="pg-hero" aria-labelledby="about-title">
          <div className="pg-hero-copy">
            <Mark no="SZM">About</Mark>
            <h1 id="about-title" className="cx-display">
              Imagine further. Build the future.
            </h1>
            <p className="cx-lede">
              SZM builds engineering software for people designing machines, mechanisms and products. Our work is two
              connected things: <strong>SZM Forge</strong>, the design and simulation application, and{' '}
              <strong>ZERO</strong>, the operating system built to run it.
            </p>
          </div>
          <figure className="pg-hero-art pg-figure">
            <img src="/images/precision-macro.png" alt="Close technical drawing of precision-machined mechanical detail" width={1200} height={900} />
          </figure>
        </section>

        <section className="pg-section" aria-labelledby="about-principles">
          <SectionHead id="about-principles" mark="Principles" no="01" title="How we decide what to build." />
          <div className="pg-cols" data-n="3">
            {PRINCIPLES.map((p) => (
              <div key={p.name} className="pg-col">
                <h3 className="pg-h3">{p.name}</h3>
                <p className="pg-body">{p.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="pg-section" aria-labelledby="about-ecosystem">
          <SectionHead id="about-ecosystem" mark="Ecosystem" no="02" title="Two products, one environment." />
          <div className="pg-cols">
            <div className="pg-col">
              <p className="pg-mono">Application</p>
              <h3 className="pg-h3">SZM Forge</h3>
              <p className="pg-body">Design, assembly, simulation and assistance in one local workspace. Free during public preview.</p>
              <Link to="/product" className="cx-link">Explore SZM Forge</Link>
            </div>
            <div className="pg-col">
              <p className="pg-mono">Operating system</p>
              <h3 className="pg-h3">ZERO — An OS by SZM</h3>
              <p className="pg-body">A dedicated engineering environment that runs the latest verified SZM Forge. In development.</p>
              <Link to="/zero" className="cx-link">Meet ZERO</Link>
            </div>
          </div>
        </section>

        <section className="pg-section" aria-labelledby="about-contact">
          <div className="pg-band">
            <SectionHead id="about-contact" mark="Contact" no="03" title="Questions, bugs or ideas?">
              Seller identity, terms and privacy details will be published here before any paid sales open.
            </SectionHead>
            <Link to="/support" className="cx-btn cx-btn-amber">
              Contact support
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
