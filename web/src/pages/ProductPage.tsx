import { Link } from 'react-router-dom';
import { PageHeader, StatusChip } from '../components/ui';

const CAPABILITIES: { name: string; status: 'available' | 'experimental' | 'planned'; detail: string }[] = [
  {
    name: 'Local design workspace',
    status: 'available',
    detail: 'Your projects live on your own workstation. The website never uploads or hosts your designs.',
  },
  {
    name: 'Illustrative parameter playground',
    status: 'experimental',
    detail: 'Teaching examples like the bolt-pitch calculation in the help guides. Illustrative arithmetic only — no strength or fatigue predictions.',
  },
  {
    name: 'Parametric part libraries',
    status: 'experimental',
    detail: 'Reusable part definitions are in active development and may change between builds.',
  },
  {
    name: 'Shared team workspaces and review',
    status: 'planned',
    detail: 'Planned, not yet built. We will label it available only when it ships.',
  },
  {
    name: 'Cloud sync',
    status: 'planned',
    detail: 'Not part of the prototype today. SZM Forge is local-first by design.',
  },
];

export function ProductPage() {
  return (
    <div className="container">
      <PageHeader
        eyebrow="Product"
        title="Design locally. Change one part. See what happens."
        intro="SZM Forge is an active engineering prototype. This page separates what works today from what is experimental or planned — no invented benchmarks, audiences or certifications."
      />

      <section className="section" aria-labelledby="capabilities-title">
        <h2 id="capabilities-title">Capability status</h2>
        <div className="table-wrap">
          <table className="data-table">
            <caption className="sr-only">SZM Forge capabilities and their current status</caption>
            <thead>
              <tr>
                <th scope="col">Capability</th>
                <th scope="col">Status</th>
                <th scope="col">What to expect</th>
              </tr>
            </thead>
            <tbody>
              {CAPABILITIES.map((c) => (
                <tr key={c.name}>
                  <th scope="row">{c.name}</th>
                  <td>
                    <StatusChip status={c.status} />
                  </td>
                  <td>{c.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section card" aria-labelledby="channels-title">
        <h2 id="channels-title">Stable and preview channels</h2>
        <p>
          <strong>Stable</strong> builds are approved public releases with published checksums and
          release notes. <strong>Preview</strong> builds are kept separate and clearly labelled —
          they may contain unfinished features and known issues listed with each build.
        </p>
        <p>
          <Link to="/download">See current builds →</Link>
        </p>
      </section>

      <section className="section card" aria-labelledby="local-title">
        <h2 id="local-title">Private by architecture</h2>
        <p>
          The desktop app runs on your workstation. This website provides downloads, your account
          and billing — it never receives your designs, and the solver service is never exposed to
          the internet by this site.
        </p>
        <p>
          <Link to="/help">Read the help guides →</Link>
        </p>
      </section>
    </div>
  );
}
