import type { ReactNode } from 'react';

export const IMG = (name: string) => `/images/journey/${name}.webp`;

/** "02 — Design" chapter marker. */
export function Mark({ index, title, tone = 'dark' }: { index: number; title: string; tone?: 'dark' | 'light' }) {
  return (
    <p className="jx-mark" data-tone={tone}>
      <span className="jx-mark-no">{String(index).padStart(2, '0')}</span>
      <span className="jx-mark-rule" aria-hidden="true" />
      <span>{title}</span>
    </p>
  );
}

/**
 * Honesty label: what the visitor is looking at, and how close it is to
 * shipping. Every concept visual on the homepage carries one.
 */
export function Tag({ kind, children }: { kind: 'concept' | 'experimental' | 'planned' | 'available' | 'live'; children: ReactNode }) {
  return (
    <span className="jx-tag" data-kind={kind}>
      <span className="jx-tag-dot" aria-hidden="true" />
      {children}
    </span>
  );
}

/** Words that rise into place as `t` goes 0 → 1, staggered. */
export function Rise({ text, t, as: As = 'span' }: { text: string; t: number; as?: 'span' | 'strong' }) {
  const words = text.split(' ');
  return (
    <As className="jx-rise" aria-label={text}>
      {words.map((w, i) => {
        const local = Math.min(1, Math.max(0, t * (words.length + 2) - i));
        return (
          <span key={`${w}-${i}`} className="jx-rise-w" aria-hidden="true">
            <span style={{ transform: `translateY(${(1 - local) * 105}%)`, opacity: local }}>{w}</span>
          </span>
        );
      })}
    </As>
  );
}
