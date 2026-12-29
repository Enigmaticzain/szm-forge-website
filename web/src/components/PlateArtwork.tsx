/**
 * Workshop illustrations of the LM-01 carriage plate.
 *
 * Truthful labelled drawings created for this site — never presented as
 * screenshots of SZM Forge. The line version is a dimensioned workshop sheet
 * (plan, front and isometric views) computed from the plate's real geometry:
 * 84.00 × 48.00 × 8.00 mm, four Ø10 through holes counterbored Ø18 × 4 deep,
 * and an R6 slot on 24 mm centres. The solid version is the same plate shaded.
 */

const INK = '#2a2620';
const FAINT = '#7a6f57';
const GUIDE = '#a85b06';
const MONO = "'IBM Plex Mono', ui-monospace, monospace";

/* ---------- part geometry (millimetres) ---------- */
const L = 84;
const W = 48;
const H = 8;
const HOLE_CENTRES: Array<[number, number]> = [
  [12, 12],
  [72, 12],
  [12, 36],
  [72, 36],
];
const R_THRU = 5;
const R_CBORE = 9;
const CBORE_DEPTH = 4;
const SLOT_A: [number, number] = [30, 24];
const SLOT_B: [number, number] = [54, 24];
const SLOT_R = 6;

/* ---------- sheet layout ---------- */
const S = 4; // px per mm in the orthographic views
const PX = 60;
const PY = 70;
const FY = 300; // top of the front view
const px = (x: number) => PX + x * S;
const py = (y: number) => PY + y * S;
const fz = (depth: number) => FY + depth * S;

/* isometric projection for the pictorial view */
const IS = 1.25;
const OX = 486;
const OY = 102;
const COS30 = Math.cos(Math.PI / 6);
const iso = (x: number, y: number, z: number): [number, number] => [
  OX + (x - y) * COS30 * IS,
  OY + (x + y) * 0.5 * IS - z * IS,
];
const toPoints = (pts: Array<[number, number]>) =>
  pts.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' ');
const circlePts = (cx: number, cy: number, r: number, n = 48) =>
  Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return [cx + r * Math.cos(t), cy + r * Math.sin(t)] as [number, number];
  });
const slotPts = (n = 24) => {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= n; i++) {
    const t = -Math.PI / 2 + (i / n) * Math.PI;
    pts.push([SLOT_B[0] + SLOT_R * Math.cos(t), SLOT_B[1] + SLOT_R * Math.sin(t)]);
  }
  for (let i = 0; i <= n; i++) {
    const t = Math.PI / 2 + (i / n) * Math.PI;
    pts.push([SLOT_A[0] + SLOT_R * Math.cos(t), SLOT_A[1] + SLOT_R * Math.sin(t)]);
  }
  return pts;
};
const isoAt = (pts: Array<[number, number]>, z: number) => toPoints(pts.map(([x, y]) => iso(x, y, z)));

/* ---------- drafting primitives ---------- */
const LINE = { stroke: INK, strokeWidth: 1.8, fill: 'none' } as const;
const HIDDEN = { stroke: FAINT, strokeWidth: 1, strokeDasharray: '5 3', fill: 'none' } as const;
const CENTRE = { stroke: FAINT, strokeWidth: 0.8, strokeDasharray: '14 3 2 3', fill: 'none' } as const;
const THIN = { stroke: FAINT, strokeWidth: 0.9, fill: 'none' } as const;
const TEXT = { fill: INK, fontFamily: MONO, fontSize: 12 } as const;

function Arrow({ x, y, dir }: { x: number; y: number; dir: 'l' | 'r' | 'u' | 'd' }) {
  const p =
    dir === 'l'
      ? `${x},${y} ${x + 7},${y - 2.4} ${x + 7},${y + 2.4}`
      : dir === 'r'
        ? `${x},${y} ${x - 7},${y - 2.4} ${x - 7},${y + 2.4}`
        : dir === 'u'
          ? `${x},${y} ${x - 2.4},${y + 7} ${x + 2.4},${y + 7}`
          : `${x},${y} ${x - 2.4},${y - 7} ${x + 2.4},${y - 7}`;
  return <polygon points={p} fill={FAINT} />;
}

function HDim({ x1, x2, y, label }: { x1: number; x2: number; y: number; label: string }) {
  return (
    <g>
      <line x1={x1} y1={y} x2={x2} y2={y} {...THIN} />
      <Arrow x={x1} y={y} dir="l" />
      <Arrow x={x2} y={y} dir="r" />
      <text x={(x1 + x2) / 2} y={y - 5} textAnchor="middle" {...TEXT}>
        {label}
      </text>
    </g>
  );
}

function VDim({ y1, y2, x, label }: { y1: number; y2: number; x: number; label: string }) {
  const mid = (y1 + y2) / 2;
  return (
    <g>
      <line x1={x} y1={y1} x2={x} y2={y2} {...THIN} />
      <Arrow x={x} y={y1} dir="u" />
      <Arrow x={x} y={y2} dir="d" />
      <text x={x - 5} y={mid} textAnchor="middle" transform={`rotate(-90 ${x - 5} ${mid})`} {...TEXT}>
        {label}
      </text>
    </g>
  );
}

export function PlateLineDrawing() {
  const slot = slotPts();
  const lead = R_CBORE * S * Math.SQRT1_2;
  const holeTip: [number, number] = [px(72) + lead, py(36) + lead];
  const slotTip: [number, number] = [px(38), py(SLOT_A[1] + SLOT_R)];

  return (
    <svg viewBox="0 0 600 420" role="img" aria-labelledby="lm01-title lm01-desc" fontFamily={MONO}>
      <title id="lm01-title">Workshop drawing of the LM-01 carriage plate</title>
      <desc id="lm01-desc">
        Plan, front and isometric views of an 84 by 48 by 8 millimetre plate with four 10 millimetre through holes
        counterbored 18 millimetres by 4 deep, and a 6 millimetre radius slot on 24 millimetre centres. The front long
        edge is datum A, the guide face.
      </desc>
      <defs>
        {HOLE_CENTRES.map(([x, y], i) => (
          <clipPath key={i} id={`lm01-cb-${i}`}>
            <polygon points={isoAt(circlePts(x, y, R_CBORE), H)} />
          </clipPath>
        ))}
        <clipPath id="lm01-slot">
          <polygon points={isoAt(slot, H)} />
        </clipPath>
      </defs>

      {/* sheet border with zone ticks */}
      <rect x="12" y="12" width="576" height="396" fill="none" stroke={INK} strokeWidth="1.2" />
      {[108, 204, 300, 396, 492].map((x) => (
        <g key={`zx${x}`}>
          <line x1={x} y1="12" x2={x} y2="18" {...THIN} />
          <line x1={x} y1="402" x2={x} y2="408" {...THIN} />
        </g>
      ))}
      {[110, 210, 310].map((y) => (
        <g key={`zy${y}`}>
          <line x1="12" y1={y} x2="18" y2={y} {...THIN} />
          <line x1="582" y1={y} x2="588" y2={y} {...THIN} />
        </g>
      ))}

      {/* ===== PLAN VIEW ===== */}
      <text x="24" y="32" fill={FAINT} fontSize="10" letterSpacing="1.5">
        PLAN
      </text>
      <rect x={PX} y={PY} width={L * S} height={W * S} {...LINE} />
      <line x1={PX} y1={py(W)} x2={px(L)} y2={py(W)} stroke={GUIDE} strokeWidth="3" />
      {HOLE_CENTRES.map(([x, y]) => (
        <g key={`p${x}-${y}`}>
          <circle cx={px(x)} cy={py(y)} r={R_CBORE * S} {...LINE} strokeWidth="1.5" />
          <circle cx={px(x)} cy={py(y)} r={R_THRU * S} {...LINE} />
        </g>
      ))}
      <polygon points={toPoints(slot.map(([x, y]) => [px(x), py(y)]))} {...LINE} />
      {/* centre lines, extended to double as extension lines */}
      {[12, 72].map((x) => (
        <line key={`cv${x}`} x1={px(x)} y1={PY - 30} x2={px(x)} y2={py(W) + 6} {...CENTRE} />
      ))}
      {[12, 36].map((y) => (
        <line key={`ch${y}`} x1={PX - 30} y1={py(y)} x2={px(L) + 6} y2={py(y)} {...CENTRE} />
      ))}
      <line x1={px(SLOT_A[0] - SLOT_R - 4)} y1={py(24)} x2={px(SLOT_B[0] + SLOT_R + 4)} y2={py(24)} {...CENTRE} />
      {[SLOT_A, SLOT_B].map(([x, y]) => (
        <line key={`cs${x}`} x1={px(x)} y1={py(y - SLOT_R - 3)} x2={px(x)} y2={py(y + SLOT_R + 3)} {...CENTRE} />
      ))}
      {/* edge extension lines */}
      <line x1={PX} y1={PY - 4} x2={PX} y2={PY - 30} {...THIN} />
      <line x1={PX - 4} y1={PY} x2={PX - 30} y2={PY} {...THIN} />
      <line x1={px(L) + 4} y1={PY} x2={px(L) + 28} y2={PY} {...THIN} />
      <line x1={px(L) + 4} y1={py(W)} x2={px(L) + 28} y2={py(W)} {...THIN} />
      {/* dimensions */}
      <HDim x1={PX} x2={px(12)} y={PY - 24} label="12.00" />
      <HDim x1={px(12)} x2={px(72)} y={PY - 24} label="60.00" />
      <VDim y1={PY} y2={py(12)} x={PX - 22} label="12.00" />
      <VDim y1={py(12)} y2={py(36)} x={PX - 22} label="24.00" />
      <VDim y1={PY} y2={py(W)} x={px(L) + 22} label="48.00" />
      {/* hole callout */}
      <polyline points={`${holeTip[0]},${holeTip[1]} 396,276 424,276`} {...THIN} />
      <circle cx={holeTip[0]} cy={holeTip[1]} r="1.8" fill={FAINT} />
      <text x="428" y="279" {...TEXT}>
        4× Ø10.00 THRU
      </text>
      <text x="428" y="293" {...TEXT}>
        CBORE Ø18.00 × 4.00
      </text>
      {/* slot callout */}
      <polyline points={`${slotTip[0]},${slotTip[1]} 200,283 208,283`} {...THIN} />
      <circle cx={slotTip[0]} cy={slotTip[1]} r="1.8" fill={FAINT} />
      <text x="212" y="287" {...TEXT}>
        SLOT R6.00 × 24.00 C/C
      </text>
      {/* datum A on the guide face */}
      <polygon points={`${px(4) - 6},${py(W)} ${px(4) + 6},${py(W)} ${px(4)},${py(W) + 7}`} fill={GUIDE} />
      <line x1={px(4)} y1={py(W) + 7} x2={px(4)} y2={py(W) + 12} stroke={GUIDE} strokeWidth="1" />
      <rect x={px(4) - 8} y={py(W) + 12} width="16" height="16" fill="none" stroke={GUIDE} strokeWidth="1.2" />
      <text x={px(4)} y={py(W) + 24} textAnchor="middle" fill={GUIDE} fontSize="11" fontWeight="600">
        A
      </text>

      {/* ===== FRONT VIEW ===== */}
      <text x="24" y={FY + 20} fill={FAINT} fontSize="10" letterSpacing="1.5">
        FRONT
      </text>
      <rect x={PX} y={FY} width={L * S} height={H * S} {...LINE} />
      <line x1={PX} y1={fz(H)} x2={px(L)} y2={fz(H)} stroke={GUIDE} strokeWidth="3" />
      {[12, 72].map((c) => (
        <g key={`f${c}`}>
          <polyline
            points={`${px(c - R_CBORE)},${FY} ${px(c - R_CBORE)},${fz(CBORE_DEPTH)} ${px(c - R_THRU)},${fz(CBORE_DEPTH)} ${px(c - R_THRU)},${fz(H)}`}
            {...HIDDEN}
          />
          <polyline
            points={`${px(c + R_CBORE)},${FY} ${px(c + R_CBORE)},${fz(CBORE_DEPTH)} ${px(c + R_THRU)},${fz(CBORE_DEPTH)} ${px(c + R_THRU)},${fz(H)}`}
            {...HIDDEN}
          />
          <line x1={px(c)} y1={FY - 6} x2={px(c)} y2={fz(H) + 6} {...CENTRE} />
        </g>
      ))}
      <line x1={px(SLOT_A[0] - SLOT_R)} y1={FY} x2={px(SLOT_A[0] - SLOT_R)} y2={fz(H)} {...HIDDEN} />
      <line x1={px(SLOT_B[0] + SLOT_R)} y1={FY} x2={px(SLOT_B[0] + SLOT_R)} y2={fz(H)} {...HIDDEN} />
      {/* front dimensions */}
      <line x1={PX} y1={fz(H) + 4} x2={PX} y2={fz(H) + 24} {...THIN} />
      <line x1={px(L)} y1={fz(H) + 4} x2={px(L)} y2={fz(H) + 24} {...THIN} />
      <HDim x1={PX} x2={px(L)} y={fz(H) + 18} label="84.00" />
      <line x1={px(L) + 4} y1={FY} x2={px(L) + 28} y2={FY} {...THIN} />
      <line x1={px(L) + 4} y1={fz(H)} x2={px(L) + 28} y2={fz(H)} {...THIN} />
      <line x1={px(L) + 22} y1={FY} x2={px(L) + 22} y2={fz(H)} {...THIN} />
      <Arrow x={px(L) + 22} y={FY} dir="u" />
      <Arrow x={px(L) + 22} y={fz(H)} dir="d" />
      <text x={px(L) + 30} y={FY + 20} {...TEXT}>
        8.00
      </text>

      {/* ===== ISOMETRIC VIEW ===== */}
      <polygon points={toPoints([iso(0, W, H), iso(L, W, H), iso(L, W, 0), iso(0, W, 0)])} {...LINE} strokeWidth="1.4" />
      <polygon points={toPoints([iso(L, 0, H), iso(L, W, H), iso(L, W, 0), iso(L, 0, 0)])} {...LINE} strokeWidth="1.4" />
      <polygon points={toPoints([iso(0, 0, H), iso(L, 0, H), iso(L, W, H), iso(0, W, H)])} {...LINE} strokeWidth="1.4" />
      <line
        x1={iso(0, W, 0)[0]}
        y1={iso(0, W, 0)[1]}
        x2={iso(L, W, 0)[0]}
        y2={iso(L, W, 0)[1]}
        stroke={GUIDE}
        strokeWidth="2.6"
      />
      {HOLE_CENTRES.map(([x, y], i) => (
        <g key={`i${i}`}>
          <polygon points={isoAt(circlePts(x, y, R_CBORE), H)} {...LINE} strokeWidth="1.1" />
          <g clipPath={`url(#lm01-cb-${i})`}>
            <polygon points={isoAt(circlePts(x, y, R_CBORE), H - CBORE_DEPTH)} {...LINE} strokeWidth="0.8" />
            <polygon
              points={isoAt(circlePts(x, y, R_THRU), H - CBORE_DEPTH)}
              fill={INK}
              fillOpacity="0.2"
              stroke={INK}
              strokeWidth="0.9"
            />
          </g>
        </g>
      ))}
      <polygon points={isoAt(slot, H)} {...LINE} strokeWidth="1.1" />
      <g clipPath="url(#lm01-slot)">
        <polygon points={isoAt(slot, 0)} fill={INK} fillOpacity="0.16" stroke={INK} strokeWidth="0.8" />
      </g>
      <text x={OX + 20} y="216" textAnchor="middle" fill={FAINT} fontSize="10" letterSpacing="1.5">
        ISOMETRIC · NTS
      </text>

      {/* ===== NOTES ===== */}
      <g fill={FAINT} fontSize="10" letterSpacing="0.4">
        <text x="24" y="376" fill={INK} fontWeight="600" letterSpacing="1.5">
          NOTES
        </text>
        <text x="24" y="390">1. DIMENSIONS IN MM. BREAK SHARP EDGES.</text>
        <text x="24" y="402">2. AMBER EDGE IS DATUM A, THE GUIDE FACE.</text>
      </g>

      {/* ===== TITLE BLOCK ===== */}
      <g>
        <rect x="432" y="330" width="156" height="78" fill="none" stroke={INK} strokeWidth="1.2" />
        <line x1="432" y1="350" x2="588" y2="350" {...THIN} />
        <line x1="432" y1="386" x2="588" y2="386" {...THIN} />
        <line x1="506" y1="386" x2="506" y2="408" {...THIN} />
        <text x="440" y="344" fill={FAINT} fontSize="9" letterSpacing="1.2">
          SZM FORGE · SHEET 1/1
        </text>
        <text x="440" y="368" fill={INK} fontSize="15" fontWeight="700" letterSpacing="0.5">
          LM-01
        </text>
        <text x="440" y="381" fill={INK} fontSize="10" letterSpacing="1">
          CARRIAGE PLATE
        </text>
        <text x="440" y="401" fill={FAINT} fontSize="9" letterSpacing="1">
          UNITS mm
        </text>
        <text x="547" y="401" fill={FAINT} fontSize="9" letterSpacing="0.3" textAnchor="middle">
          ILLUSTRATIVE
        </text>
      </g>
    </svg>
  );
}

/* ---------- shaded version (fixed isometric coordinates) ---------- */
const A = [80, 150];
const B = [330, 78];
const C = [482, 168];
const D = [232, 242];
const T = 26; // thickness, projected

const HOLES: Array<[number, number]> = [
  [150, 157],
  [320, 108],
  [412, 164],
  [242, 212],
];

const SLOT_PATH = 'M232,140 L314,116 A12,12 0 0 1 326,134 L244,158 A12,12 0 0 1 232,140 Z';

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
