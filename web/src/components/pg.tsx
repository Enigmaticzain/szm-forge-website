import type { ReactNode } from 'react';
import '../styles/pages.css';

export type Availability = 'available' | 'experimental' | 'planned';

const STATUS_LABEL: Record<Availability, string> = {
  available: 'Available now',
  experimental: 'Experimental',
  planned: 'Planned',
};

export function Mark({ no, children }: { no?: string; children: ReactNode }) {
  return (
    <p className="cx-mark">
      {no ? <span className="cx-mark-no">{no}</span> : null}
      <span className="cx-mark-rule" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export function Status({ s }: { s: Availability }) {
  return (
    <span className="pg-status" data-s={s}>
      {STATUS_LABEL[s]}
    </span>
  );
}

export function SectionHead({
  id,
  mark,
  no,
  title,
  children,
}: {
  id?: string;
  mark: string;
  no?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="pg-section-head">
      <Mark no={no}>{mark}</Mark>
      <h2 id={id} className="pg-h2">
        {title}
      </h2>
      {children ? <p className="pg-body">{children}</p> : null}
    </header>
  );
}
