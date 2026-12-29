import { EarlyAccessForm } from '../components/EarlyAccessForm';
import { PageHeader } from '../components/ui';

export function EarlyAccessPage() {
  return (
    <div className="container narrow">
      <PageHeader
        eyebrow="Early access"
        title="Hear about the first approved builds"
        intro="Join the list and we'll email you when there's an approved build to download or a place to reserve. No accounts, no charges, unsubscribe anytime."
      />
      <section className="card" aria-label="Early access signup form">
        <EarlyAccessForm />
      </section>
    </div>
  );
}
