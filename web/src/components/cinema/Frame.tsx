import type { CSSProperties, ReactNode } from 'react';

/**
 * A photograph and its technical overlay locked to the same coordinate box.
 * The box covers its stage (like object-fit: cover) while keeping the image's
 * aspect ratio, so annotation coordinates given in percent stay on the part
 * they describe at every viewport size and through every scroll transform.
 */
export function Frame({
  src,
  alt,
  ratio,
  focusX = 50,
  focusY = 50,
  style,
  className,
  priority,
  children,
}: {
  src: string;
  alt: string;
  ratio: number;
  focusX?: number;
  focusY?: number;
  style?: CSSProperties;
  className?: string;
  priority?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className={`cx-frame${className ? ` ${className}` : ''}`}
      style={
        {
          '--ratio': ratio,
          '--fx': `${focusX}%`,
          '--fy': `${focusY}%`,
          ...style,
        } as CSSProperties
      }
    >
      <img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
      />
      {children ? <div className="cx-overlay">{children}</div> : null}
    </div>
  );
}

/**
 * One leader-line annotation. `at` is the point on the part (percent of the
 * frame); `label` sits at `to`. Lines are drawn in a 100×100 SVG space.
 */
export function Callout({
  at,
  to,
  label,
  detail,
  visible = true,
  align = 'start',
}: {
  at: [number, number];
  to: [number, number];
  label: string;
  detail?: string;
  visible?: boolean;
  align?: 'start' | 'end';
}) {
  const elbowX = align === 'start' ? to[0] - 3 : to[0] + 3;
  return (
    <div className={`cx-callout${visible ? ' is-on' : ''}`} data-align={align}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <polyline
          points={`${at[0]},${at[1]} ${elbowX},${to[1]} ${to[0]},${to[1]}`}
          fill="none"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span className="cx-callout-dot" style={{ left: `${at[0]}%`, top: `${at[1]}%` }} aria-hidden="true" />
      <span className="cx-callout-label" style={{ left: `${to[0]}%`, top: `${to[1]}%` }}>
        <span className="cx-callout-name">{label}</span>
        {detail ? <span className="cx-callout-detail">{detail}</span> : null}
      </span>
    </div>
  );
}

/** Chapter marker shown on every stage: "03 / 06 — The mechanism". */
export function ChapterMark({ index, title, tone = 'dark' }: { index: number; title: string; tone?: 'dark' | 'light' }) {
  return (
    <p className="cx-mark" data-tone={tone}>
      <span className="cx-mark-no">{String(index).padStart(2, '0')} / 06</span>
      <span className="cx-mark-rule" aria-hidden="true" />
      <span>{title}</span>
    </p>
  );
}
