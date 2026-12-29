import { Link, useParams } from 'react-router-dom';
import { findGuide } from '@szm-forge/shared';
import { formatDate } from '../lib/format';
import { Alert, PageHeader } from '../components/ui';

export function GuidePage() {
  const { slug } = useParams<{ slug: string }>();
  const guide = slug ? findGuide(slug) : undefined;

  if (!guide) {
    return (
      <div className="container narrow">
        <PageHeader eyebrow="Help" title="Guide not found" />
        <Alert tone="warning">
          We couldn&apos;t find that guide. Browse <Link to="/help">all help guides</Link> or{' '}
          <Link to="/support">contact support</Link>.
        </Alert>
      </div>
    );
  }

  return (
    <div className="container narrow">
      <PageHeader eyebrow="Help guide" title={guide.title} intro={guide.summary} />
      <article className="card guide-body">
        <p>{guide.body}</p>
        <p className="fine-print">Last updated {formatDate(guide.updatedAt)}.</p>
      </article>
      <div className="inline-actions">
        <Link to="/help" className="btn btn-secondary">
          ← All guides
        </Link>
        <Link to="/support" className="btn btn-primary">
          Still need help? Contact support
        </Link>
      </div>
    </div>
  );
}
