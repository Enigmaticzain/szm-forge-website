/**
 * Workshop illustrations of the LM-01 carriage plate.
 *
 * Truthful labelled drawings created for this site — never presented as
 * screenshots of SZM Forge. The line version carries the plate's live
 * dimensions (84.00 × 48.00, 8.00 thick, slot and counterbored holes);
 * the solid version is the same geometry shaded. Both are pure SVG so
 * they stay crisp at any size and crossfade smoothly.
 */

const INK = '#2a2620';
const FAINT = '#7a6f57';
const GUIDE = '#a85b06';
const MONO = "'IBM Plex Mono', ui-monospace, monospace";

/** Isometric corner points of the plate top face. */
const A = [80, 150];
const B = [330, 78];
const C = [482, 168];
const D = [232, 242];
const T = 26; // thickness, projected

function holeLines(cx: number, cy: number): React.ReactNode {
  return (
    <g stroke={INK} fill="none">
      <ellipse cx={cx} cy={cy} rx="30" ry="13" strokeWidth="1.8" />
      <ellipse cx={cx} cy={cy} rx="14" ry="6.5" strokeWidth="1.4" />
      <line x1={cx - 38} y1={cy} x2={cx - 30} y2={cy} strokeWidth="1" stroke={FAINT} />
      <line x1={cx + 30} y1={cy} x2={cx + 38} y2={cy} strokeWidth="1" stroke={FAINT} />
    </g>
  );
}

const HOLES: Array<[number, number]> = [
  [150, 157],
  [320, 108],
  [412, 164],
  [242, 212],
];

const SLOT_PATH =
  'M232,140 L314,116 A12,12 0 0 1 326,134 L244,158 A12,12 0 0 1 232,140 Z';

export function PlateLineDrawing() {
  return (
    <svg viewBox="0 0 560 380" role="img" aria-label="Workshop drawing of the LM-01 carriage plate, 84 by 48 millimetres, with slot and counterbored holes">
      {/* construction geometry */}
      <circle cx="280" cy="170" r="205" fill="none" stroke={FAINT} strokeWidth="1" strokeDasharray="3 7" opacity="0.6" />
      {/* front faces */}
      <polygon points={`${A[0]},${A[1]} ${D[0]},${D[1]} ${D[0]},${D[1] + T} ${A[0]},${A[1] + T}`} fill="none" stroke={INK} strokeWidth="1.6" />
      <polygon points={`${D[0]},${D[1]} ${C[0]},${C[1]} ${C[0]},${C[1] + T} ${D[0]},${D[1] + T}`} fill="none" stroke={INK} strokeWidth="1.6" />
      {/* top face */}
      <polygon
        points={`${A[0]},${A[1]} ${B[0]},${B[1]} ${C[0]},${C[1]} ${D[0]},${D[1]}`}
        fill="none"
        stroke={INK}
        strokeWidth="2.2"
      />
      {/* slot */}
      <path d={SLOT_PATH} fill="none" stroke={INK} strokeWidth="1.8" />
      <line x1="238" y1="149" x2="318" y2="125" stroke={FAINT} strokeWidth="1.2" strokeDasharray="7 5" />
      {/* holes */}
      {HOLES.map(([x, y]) => (
        <g key={`${x}-${y}`}>{holeLines(x, y)}</g>
      ))}
      {/* guide edge (the measured 5.00 mm edge of the story) */}
      <line x1={D[0]} y1={D[1] + T} x2={C[0]} y2={C[1] + T} stroke={GUIDE} strokeWidth="3.5" />
      {/* length dimension, parallel to A-B */}
      <g stroke={FAINT} strokeWidth="1.3">
        <line x1="70" y1="112" x2="320" y2="40" />
        <line x1="70" y1="104" x2="70" y2="120" />
        <line x1="320" y1="32" x2="320" y2="48" />
      </g>
      <text x="195" y="66" fill={FAINT} fontSize="15" fontFamily={MONO} transform="rotate(-16 195 66)">
        84.00
      </text>
      {/* depth dimension, parallel to B-C */}
      <g stroke={FAINT} strokeWidth="1.3">
        <line x1="364" y1="62" x2="516" y2="152" />
        <line x1="356" y1="58" x2="372" y2="66" />
        <line x1="508" y1="148" x2="524" y2="156" />
      </g>
      <text x="452" y="104" fill={FAINT} fontSize="15" fontFamily={MONO} transform="rotate(31 452 104)">
        48.00
      </text>
      {/* thickness dimension */}
      <g stroke={FAINT} strokeWidth="1.3">
        <line x1="52" y1="150" x2="52" y2="176" />
        <line x1="46" y1="150" x2="58" y2="150" />
        <line x1="46" y1="176" x2="58" y2="176" />
      </g>
      <text x="44" y="166" fill={FAINT} fontSize="13" fontFamily={MONO} transform="rotate(-90 44 166)" textAnchor="middle">
        8.00
      </text>
      {/* slot leader */}
      <line x1="322" y1="122" x2="398" y2="94" stroke={FAINT} strokeWidth="1.2" />
      <text x="402" y="92" fill={INK} fontSize="14" fontFamily={MONO}>
        R6.00 SLOT
      </text>
      {/* hole leader */}
      <line x1="430" y1="176" x2="486" y2="238" stroke={FAINT} strokeWidth="1.2" />
      <text x="490" y="252" fill={INK} fontSize="14" fontFamily={MONO} textAnchor="end">
        Ø10.00 ⌵ Ø18.00
      </text>
    </svg>
  );
}

export function PlateSolidDrawing() {
  return (
    <svg viewBox="0 0 560 380" role="img" aria-label="Shaded illustration of the LM-01 carriage plate">
      <defs>
        <linearGradient id="plate-top" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#dde1e6" />
          <stop offset="0.45" stopColor="#b4b9c0" />
          <stop offset="0.8" stopColor="#cfd3d9" />
          <stop offset="1" stopColor="#a9aeb6" />
        </linearGradient>
        <linearGradient id="plate-front-l" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8b9097" />
          <stop offset="1" stopColor="#6b7076" />
        </linearGradient>
        <linearGradient id="plate-front-r" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a6abb3" />
          <stop offset="1" stopColor="#7d838b" />
        </linearGradient>
        <radialGradient id="plate-bore" cx="0.5" cy="0.42" r="0.65">
          <stop offset="0" stopColor="#3c4046" />
          <stop offset="0.55" stopColor="#7c828a" />
          <stop offset="1" stopColor="#c6cad0" />
        </radialGradient>
      </defs>
      {/* contact shadow */}
      <ellipse cx="282" cy="292" rx="215" ry="26" fill="#2a2620" opacity="0.16" />
      {/* front faces */}
      <polygon points={`${A[0]},${A[1]} ${D[0]},${D[1]} ${D[0]},${D[1] + T} ${A[0]},${A[1] + T}`} fill="url(#plate-front-l)" stroke="#454a51" strokeWidth="1.2" />
      <polygon points={`${D[0]},${D[1]} ${C[0]},${C[1]} ${C[0]},${C[1] + T} ${D[0]},${D[1] + T}`} fill="url(#plate-front-r)" stroke="#454a51" strokeWidth="1.2" />
      {/* top face */}
      <polygon
        points={`${A[0]},${A[1]} ${B[0]},${B[1]} ${C[0]},${C[1]} ${D[0]},${D[1]}`}
        fill="url(#plate-top)"
        stroke="#5a6067"
        strokeWidth="1.4"
      />
      {/* slot */}
      <path d={SLOT_PATH} fill="#4c5157" stroke="#33373d" strokeWidth="1.2" />
      <path d={SLOT_PATH} fill="none" stroke="#e8ebee" strokeWidth="1" opacity="0.5" transform="translate(0,2)" />
      {/* counterbored holes */}
      {HOLES.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <ellipse cx={x} cy={y} rx="30" ry="13" fill="url(#plate-bore)" stroke="#454a51" strokeWidth="1.2" />
          <ellipse cx={x} cy={y} rx="14" ry="6.5" fill="#2c3036" />
          <polygon
            points={`${x},${y - 3.4} ${x + 3.2},${y - 1.2} ${x + 2.2},${y + 2.6} ${x - 2.2},${y + 2.6} ${x - 3.2},${y - 1.2}`}
            fill="#14161a"
          />
        </g>
      ))}
      {/* guide edge */}
      <line x1={D[0]} y1={D[1] + T} x2={C[0]} y2={C[1] + T} stroke={GUIDE} strokeWidth="3.5" />
    </svg>
  );
}
