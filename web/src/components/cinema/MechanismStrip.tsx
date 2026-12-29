/**
 * Side-elevation schematic of screw, nut and pen, driven by numbers rather
 * than keyframes: thread crests shift by one pitch per turn, the nut and pen
 * sit exactly at their travel in millimetres. Accurate enough to swap for a
 * real-time 3D view later without changing the story it tells.
 */
export function MechanismStrip({
  pitch,
  screwTurns,
  nutMm,
  penMm,
  active,
  maxMm,
  targetMm,
  className,
  label,
}: {
  pitch: number;
  screwTurns: number;
  nutMm: number;
  penMm: number;
  /** 0 screw, 1 nut, 2 pen; -1 none. */
  active: number;
  maxMm: number;
  targetMm: number;
  className?: string;
  label?: string;
}) {
  const x0 = 120;
  const span = 760;
  const scale = span / maxMm;
  const crestGap = pitch * scale * 0.5; // crests drawn every half pitch for legibility
  const phase = ((screwTurns % 1) + 1) % 1;
  const offset = phase * pitch * scale;
  const crests: number[] = [];
  for (let x = x0 - pitch * scale + offset; x < x0 + span + 40; x += crestGap) {
    if (x > x0 - 20) crests.push(x);
  }
  const nutX = x0 + nutMm * scale;
  const penX = x0 + penMm * scale;
  const targetX = x0 + targetMm * scale;
  const dial = screwTurns * 360;

  return (
    <figure className={`cx-strip${className ? ` ${className}` : ''}`} style={{ margin: 0 }}>
      <svg viewBox="0 0 1000 230" role="img" aria-label={label ?? `Screw at ${screwTurns.toFixed(2)} turns, nut and pen at ${penMm.toFixed(2)} millimetres`}>
        <defs>
          <clipPath id="cx-screw-clip">
            <rect x={x0 - 20} y="56" width={span + 60} height="36" />
          </clipPath>
        </defs>

        {/* drive dial */}
        <g transform="translate(58 74)" className={active === 0 ? 'is-hot' : undefined}>
          <circle r="34" className="cx-s-dial" />
          <g transform={`rotate(${dial})`}>
            <line x1="0" y1="0" x2="0" y2="-28" className="cx-s-index" />
            <circle cx="0" cy="-24" r="4" className="cx-s-index-dot" />
          </g>
          <circle r="5" className="cx-s-hub" />
        </g>

        {/* screw */}
        <g className={active === 0 ? 'is-hot' : undefined}>
          <rect x={x0 - 20} y="62" width={span + 60} height="24" className="cx-s-shaft" />
          <g clipPath="url(#cx-screw-clip)">
            {crests.map((x) => (
              <line key={x.toFixed(2)} x1={x} y1="58" x2={x + crestGap * 0.6} y2="90" className="cx-s-crest" />
            ))}
          </g>
        </g>

        {/* nut */}
        <g transform={`translate(${nutX} 0)`} className={active === 1 ? 'is-hot' : undefined}>
          <rect x="-34" y="44" width="68" height="60" className="cx-s-nut" />
          <line x1="0" y1="104" x2="0" y2="128" className="cx-s-link" />
        </g>

        {/* paper, ink and pen */}
        <rect x={x0 - 20} y="166" width={span + 60} height="22" className="cx-s-paper" />
        <line x1={targetX} y1="150" x2={targetX} y2="204" className="cx-s-target" />
        <line x1={x0} y1="177" x2={penX} y2="177" className="cx-s-ink" />
        <g transform={`translate(${penX} 0)`} className={active === 2 ? 'is-hot' : undefined}>
          <rect x="-8" y="128" width="16" height="34" className="cx-s-pen" />
          <polygon points="-6,162 6,162 0,176" className="cx-s-nib" />
        </g>

        {/* scale */}
        {Array.from({ length: maxMm + 1 }, (_, i) => (
          <g key={i}>
            <line x1={x0 + i * scale} y1="206" x2={x0 + i * scale} y2="214" className="cx-s-tick" />
            <text x={x0 + i * scale} y="228" className="cx-s-num" textAnchor="middle">
              {i}
            </text>
          </g>
        ))}
        <text x={x0 + span + 46} y="228" className="cx-s-num" textAnchor="end">
          mm
        </text>
      </svg>
      <figcaption className="cx-strip-readout" aria-live="off">
        <span data-on={active === 0}>
          <b>{screwTurns.toFixed(2)}</b> turns
        </span>
        <span data-on={active === 1}>
          nut <b>{nutMm.toFixed(2)}</b> mm
        </span>
        <span data-on={active === 2}>
          pen <b>{penMm.toFixed(2)}</b> mm
        </span>
      </figcaption>
    </figure>
  );
}
