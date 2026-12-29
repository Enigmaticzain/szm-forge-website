import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import '../styles/forge.css';
import { measure, mm, resultText, TARGET_MM, turnsLabel } from '../lib/travel';

/**
 * SZM Forge — signature homepage experience: the last 5.00 mm.
 *
 * A precision pen plotter (LM-01) draws the SZM monogram on warm drafting
 * paper and stops with its nib 1.00 mm short of the corner. Three chapters
 * carry six camera shots: the gap, the decision, the result. One pure
 * calculation (`measure()` in lib/travel) feeds the scene, the readout, the
 * inspector and the no-WebGL fallback, so a gap marker and a "corner closed"
 * message can never coexist.
 *
 * Layout reserves the text and camera regions independently (no copy floats
 * over bright hardware). The two matched pairs are offered directly in the
 * page — four turns constant — with replay driving the same stroke from the
 * same origin. Scrolling moves the camera only; it never overwrites a
 * manual choice. The plotter is an illustration of kinematics, nothing more.
 */

/* Drawing space (mm). The last stroke is the closing segment of the frame. */
const STROKES: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[3, 3], [47, 3]],
  [[47, 3], [47, 27]],
  [[3, 27], [3, 3]],
  [[3, 27], [42, 27]],
  [[16, 7.5], [9.5, 7.5], [9.5, 12.5], [16.5, 15.5], [16.5, 22.5], [9.5, 22.5]],
  [[20, 7.5], [27, 7.5], [20, 22.5], [27.5, 22.5]],
  [[30.5, 22.5], [30.5, 7.5], [36, 16], [41.5, 7.5], [41.5, 22.5]],
  [[42, 27], [47, 27]],
];
const DRAW_W = 50;
const DRAW_H = 33;
const PAPER_W = 4.6;
const PAPER_H = 3.036;
/** One shared unit conversion: 50 mm of paper = 4.6 world units. The thread,
 *  the nut advance and the nib all use it — 1 mm on paper is 1 mm of travel. */
const UNIT_PER_MM = PAPER_W / DRAW_W;
/** The pen is drawn to the sheet edge beyond this travel; the readout stays exact. */
const SHEET_TRAVEL_LIMIT = DRAW_W - 0.4 - 42;

function segLen(a: readonly [number, number], b: readonly [number, number]): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}
const STROKE_LENS = STROKES.map((s) => {
  let total = 0;
  for (let i = 1; i < s.length; i++) total += segLen(s[i - 1], s[i]);
  return total;
});
const PRE_FINAL_LEN = STROKE_LENS.slice(0, -1).reduce((a, b) => a + b, 0);

function pointInStroke(stroke: ReadonlyArray<readonly [number, number]>, d: number) {
  let remaining = d;
  for (let i = 1; i < stroke.length; i++) {
    const len = segLen(stroke[i - 1], stroke[i]);
    if (remaining <= len) {
      const t = len === 0 ? 0 : remaining / len;
      return {
        x: stroke[i - 1][0] + (stroke[i][0] - stroke[i - 1][0]) * t,
        y: stroke[i - 1][1] + (stroke[i][1] - stroke[i - 1][1]) * t,
      };
    }
    remaining -= len;
  }
  const last = stroke[stroke.length - 1];
  return { x: last[0], y: last[1] };
}

/* Six camera shots inside three chapters. Shot 6a returns to the exact
 * opening composition so the before/after can be compared in place. */
type Pose = { pos: [number, number, number]; tgt: [number, number, number] };
const SHOT_GAP: Pose = { pos: [3.1, 1.0, 2.7], tgt: [1.45, -0.6, 0.05] };
const CAM_KEYS: Array<{ p: number; pose: Pose }> = [
  { p: 0.0, pose: SHOT_GAP },
  { p: 0.17, pose: { pos: [3.15, 1.05, 2.62], tgt: [1.45, -0.6, 0.05] } },
  { p: 0.3, pose: { pos: [2.6, 1.5, 3.4], tgt: [0.4, 0.25, 0.35] } },
  { p: 0.45, pose: { pos: [5.8, 3.4, 7.2], tgt: [0, -0.2, 0] } },
  { p: 0.6, pose: { pos: [1.4, 6.0, 3.2], tgt: [1.2, -0.8, 0] } },
  { p: 0.72, pose: { pos: [3.2, 1.8, 3.0], tgt: [1.2, 0.2, 0.4] } },
  { p: 0.84, pose: SHOT_GAP },
  { p: 1.0, pose: { pos: [6.6, 3.0, 8.4], tgt: [0, -0.35, 0] } },
];

const CHAPTERS = [
  { no: '01', word: 'The gap', p: 0.0 },
  { no: '02', word: 'The decision', p: 0.34 },
  { no: '03', word: 'The result', p: 0.86 },
] as const;

function chapterOf(p: number): number {
  return p < 0.3 ? 0 : p < 0.78 ? 1 : 2;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

type ViewMode = 'solid' | 'wireframe' | 'section';

interface PartInfo {
  name: string;
  body: string;
  spec: string | (() => string);
}

interface InspectState {
  name: string;
  body: string;
  specHtml: string;
}

/* ---------- procedural textures ---------- */

function carbonTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const cell = 16;
  for (let y = 0; y < 128 / cell; y++) {
    for (let x = 0; x < 128 / cell; x++) {
      const horiz = (x + y) % 2 === 0;
      const grad = horiz
        ? g.createLinearGradient(x * cell, y * cell, x * cell + cell, y * cell)
        : g.createLinearGradient(x * cell, y * cell + cell, x * cell, y * cell);
      grad.addColorStop(0, '#17191c');
      grad.addColorStop(0.5, '#2b2f34');
      grad.addColorStop(1, '#141619');
      g.fillStyle = grad;
      g.fillRect(x * cell, y * cell, cell, cell);
      g.strokeStyle = 'rgba(0,0,0,.55)';
      g.lineWidth = 1;
      g.strokeRect(x * cell + 0.5, y * cell + 0.5, cell - 1, cell - 1);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(14, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function brushedTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#8a8a8a';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const y = Math.random() * 256;
    const v = 108 + Math.random() * 92;
    g.strokeStyle =
      'rgba(' + Math.round(v) + ',' + Math.round(v) + ',' + Math.round(v) + ',' + (0.1 + Math.random() * 0.28) + ')';
    g.lineWidth = Math.random() < 0.85 ? 1 : 2;
    const x = Math.random() * 256;
    const len = 24 + Math.random() * 130;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + len, y);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  return t;
}

function knurlTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#7a7a7a';
  g.fillRect(0, 0, 128, 128);
  g.lineWidth = 3;
  for (let i = -128; i < 256; i += 12) {
    g.strokeStyle = 'rgba(40,40,40,0.55)';
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke();
    g.strokeStyle = 'rgba(200,200,200,0.4)';
    g.beginPath(); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(10, 1);
  return t;
}

function plateLabelTexture(text: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 512, 128);
  g.fillStyle = 'rgba(16,18,22,0.88)';
  g.font = '600 62px "IBM Plex Mono", ui-monospace, monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function blobShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(128, 128, 10, 128, 128, 126);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.6, 'rgba(0,0,0,0.34)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/* Paper: warm drafting sheet drawn in real time as the pen moves. */
class PaperSurface {
  readonly texture: THREE.CanvasTexture;
  private readonly canvas: HTMLCanvasElement;
  private readonly g: CanvasRenderingContext2D;
  private readonly base: HTMLCanvasElement;
  private lastDrawn = -1;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1024;
    this.canvas.height = 676;
    this.g = this.canvas.getContext('2d')!;
    this.base = this.makeBase();
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
    this.draw(TARGET_MM - 1); // opens stopped 1.00 mm short (4 turns × 1.00 mm)
  }

  private makeBase(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 676;
    const g = c.getContext('2d')!;
    const sx = 1024 / DRAW_W;
    const sy = 676 / DRAW_H;
    g.fillStyle = '#efe5cf';
    g.fillRect(0, 0, 1024, 676);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle =
        Math.random() < 0.5 ? 'rgba(120,100,70,0.05)' : 'rgba(255,252,240,0.06)';
      g.fillRect(Math.random() * 1024, Math.random() * 676, 1.6, 1.6);
    }
    g.strokeStyle = 'rgba(96,110,124,0.13)';
    g.lineWidth = 1;
    g.beginPath();
    for (let x = 0; x <= DRAW_W; x += 5) {
      g.moveTo(x * sx, 0);
      g.lineTo(x * sx, 676);
    }
    for (let y = 0; y <= DRAW_H; y += 5) {
      g.moveTo(0, y * sy);
      g.lineTo(1024, y * sy);
    }
    g.stroke();
    g.strokeStyle = 'rgba(40,44,52,0.55)';
    g.lineWidth = 2;
    const tick = 14;
    const corners: Array<[number, number, number, number]> = [
      [10, 10, 1, 1],
      [1014, 10, -1, 1],
      [10, 666, 1, -1],
      [1014, 666, -1, -1],
    ];
    corners.forEach(([x, y, dx, dy]) => {
      g.beginPath();
      g.moveTo(x + dx * tick, y);
      g.lineTo(x, y);
      g.lineTo(x, y + dy * tick);
      g.stroke();
    });
    g.strokeStyle = 'rgba(60,90,140,0.35)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(512 - 16, 338);
    g.lineTo(512 + 16, 338);
    g.moveTo(512, 338 - 16);
    g.lineTo(512, 338 + 16);
    g.stroke();
    // target corner: faint registration ring where the stroke must land
    const tx = 47 * sx;
    const ty = 27 * sy;
    g.strokeStyle = 'rgba(150,90,16,0.6)';
    g.setLineDash([5, 4]);
    g.beginPath();
    g.arc(tx, ty, 13, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
    return c;
  }

  /** Redraw when the completed length of the final stroke changes. */
  draw(finalMm: number) {
    if (Math.abs(finalMm - this.lastDrawn) < 0.0025) return;
    this.lastDrawn = finalMm;
    const g = this.g;
    const sx = 1024 / DRAW_W;
    const sy = 676 / DRAW_H;
    g.drawImage(this.base, 0, 0);
    g.strokeStyle = '#22252b';
    g.lineWidth = 6.5;
    g.lineJoin = 'round';
    g.lineCap = 'round';

    const total = PRE_FINAL_LEN + Math.max(0, finalMm);
    let offset = 0;
    STROKES.forEach((stroke, si) => {
      const len = STROKE_LENS[si];
      const isFinal = si === STROKES.length - 1;
      let upto = total - offset;
      if (upto <= 0) {
        offset += len;
        return;
      }
      if (upto >= len && !isFinal) upto = len;
      g.beginPath();
      let drawn = 0;
      let started = false;
      for (let i = 1; i < stroke.length; i++) {
        const a = stroke[i - 1];
        const b = stroke[i];
        const sl = segLen(a, b);
        if (drawn >= upto) break;
        const take = Math.min(sl, upto - drawn);
        const t = sl === 0 ? 0 : take / sl;
        const ex = a[0] + (b[0] - a[0]) * t;
        const ey = a[1] + (b[1] - a[1]) * t;
        if (!started) {
          g.moveTo(a[0] * sx, a[1] * sy);
          started = true;
        }
        g.lineTo(ex * sx, ey * sy);
        drawn += take;
      }
      if (isFinal && upto > len && started) {
        // overshoot: the pen carries straight past the corner (to the sheet edge)
        const last = stroke[stroke.length - 1];
        g.lineTo(Math.min(last[0] + (upto - len), DRAW_W - 0.4) * sx, last[1] * sy);
      }
      g.stroke();
      offset += len;
    });
    this.texture.needsUpdate = true;
  }
}

/**
 * Continuous helical thread ridge sunk into the shaft root, so it reads as a
 * machined thread rather than a spring. Pitch is in world units at the true
 * paper scale (pitchMm × UNIT_PER_MM): one turn of rotation advances the nut
 * exactly one pitch, and the nib moves 1 mm on the sheet for 1 mm of travel.
 */
class HelixCurve extends THREE.Curve<THREE.Vector3> {
  constructor(
    private readonly x0: number,
    private readonly x1: number,
    private readonly radius: number,
    private readonly pitchVisual: number,
  ) {
    super();
  }
  getPoint(t: number, target = new THREE.Vector3()): THREE.Vector3 {
    const len = this.x1 - this.x0;
    const revs = len / this.pitchVisual;
    const a = t * revs * Math.PI * 2;
    return target.set(this.x0 + t * len, Math.cos(a) * this.radius, Math.sin(a) * this.radius);
  }
}

/* ---------- no-WebGL still + equivalent calculator (SVG) ---------- */

const FB_S = 9.2;
const fbX = (mmX: number) => 50 + mmX * FB_S;
const fbY = (mmY: number) => 44 + mmY * FB_S;

function strokePath(stroke: ReadonlyArray<readonly [number, number]>): string {
  return stroke.map((p, i) => `${i === 0 ? 'M' : 'L'}${fbX(p[0]).toFixed(1)},${fbY(p[1]).toFixed(1)}`).join(' ');
}

function FallbackStill({
  pitch,
  turns,
  replayId,
}: {
  pitch: number;
  turns: number;
  replayId: number;
}) {
  const reduced = prefersReducedMotion();
  const m = measure(pitch, turns);
  const [progress, setProgress] = useState(1);

  useEffect(() => {
    if (replayId === 0) return;
    if (reduced) {
      setProgress(1);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const q = Math.min((now - t0) / 1500, 1);
      setProgress(q * q * (3 - 2 * q));
      if (q < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [replayId, reduced]);

  useEffect(() => {
    // A new programme settles on its endpoint without an auto-loop.
    setProgress(1);
  }, [pitch, turns]);

  const drawnMm = Math.min(m.travelMm * progress, SHEET_TRAVEL_LIMIT);
  const penX = fbX(42 + drawnMm);
  const cornerX = fbX(47);
  const lineY = fbY(27);
  const settled = progress >= 1;
  const showDim = settled && Math.abs(m.signedGapMm) > 0.0001;
  const dimFrom = m.signedGapMm > 0 ? penX : cornerX;
  const dimTo = m.signedGapMm > 0 ? cornerX : penX;
  const dimLabel = m.signedGapMm > 0 ? `${mm(m.signedGapMm)} short` : `${mm(-m.signedGapMm)} past`;
  const finalPath = `M${fbX(42)},${lineY} L${penX.toFixed(1)},${lineY}`;

  return (
    <svg
      className="fe-fallback-svg"
      viewBox="0 0 560 392"
      role="img"
      aria-label={`Drawing of the plotter's final stroke. ${resultText(m, pitch, turns)}`}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <pattern id="fe-grid" width={FB_S * 5} height={FB_S * 5} patternUnits="userSpaceOnUse">
          <path d={`M${FB_S * 5} 0 L0 0 0 ${FB_S * 5}`} fill="none" stroke="rgba(96,110,124,0.18)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x="20" y="14" width="520" height="340" fill="#efe5cf" stroke="#b3a37f" strokeWidth="1.5" />
      <rect x="20" y="14" width="520" height="340" fill="url(#fe-grid)" />
      {STROKES.slice(0, -1).map((s, i) => (
        <path key={i} d={strokePath(s)} fill="none" stroke="#22252b" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      ))}
      {m.state === 'short' ? (
        <line x1={penX} y1={lineY} x2={cornerX} y2={lineY} stroke="#8a4d00" strokeWidth="1.6" strokeDasharray="5 4" />
      ) : null}
      <path d={finalPath} fill="none" stroke="#22252b" strokeWidth="3" strokeLinecap="round" />
      {m.state === 'closed' && settled ? (
        <g>
          <circle cx={cornerX} cy={lineY} r="11" fill="none" stroke="#22252b" strokeWidth="2" />
          <path d={`M${cornerX - 5},${lineY} l4,4 l7,-8`} fill="none" stroke="#22252b" strokeWidth="2" strokeLinecap="round" />
        </g>
      ) : (
        <circle cx={cornerX} cy={lineY} r="7" fill="none" stroke="#8a4d00" strokeWidth="1.6" strokeDasharray="3 3" />
      )}
      {showDim ? (
        <g stroke={m.signedGapMm > 0 ? '#8a4d00' : '#4a6a8a'} strokeWidth="1.8">
          <line x1={dimFrom} y1={lineY + 26} x2={dimTo} y2={lineY + 26} />
          <line x1={dimFrom} y1={lineY + 20} x2={dimFrom} y2={lineY + 32} />
          <line x1={dimTo} y1={lineY + 20} x2={dimTo} y2={lineY + 32} />
        </g>
      ) : null}
      {showDim ? (
        <text x={(dimFrom + dimTo) / 2} y={lineY + 50} textAnchor="middle" fill={m.signedGapMm > 0 ? '#8a4d00' : '#33506e'} fontSize="15" fontFamily="'IBM Plex Mono', monospace">
          {dimLabel}
        </text>
      ) : null}
      {/* the nib, touching the ink endpoint */}
      <g transform={`translate(${penX.toFixed(1)},${lineY}) rotate(24)`}>
        <rect x="-5" y="-64" width="10" height="44" rx="3" fill="#2b2f34" />
        <rect x="-7" y="-70" width="14" height="8" rx="2" fill="#e8930c" />
        <polygon points="-5,-20 5,-20 0,0" fill="#8f979f" stroke="#3a3f45" strokeWidth="0.8" />
      </g>
      <text x="30" y="382" fill="#6a6350" fontSize="12.5" fontFamily="'IBM Plex Mono', monospace">
        Final stroke needs {mm(TARGET_MM)} · drawn to {mm(m.travelMm)}
      </text>
    </svg>
  );
}

/* ---------- the experience ---------- */

export function ForgeExperience({ releaseAvailable = false }: { releaseAvailable?: boolean }) {
  const filmRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [chapter, setChapter] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);
  const [pitch, setPitch] = useState(1.0);
  const [turns, setTurns] = useState(4);
  const [view, setView] = useState<ViewMode>('solid');
  const [annotations, setAnnotations] = useState(true);
  const [orbitOn, setOrbitOn] = useState(false);
  const [inspect, setInspect] = useState<InspectState | null>(null);
  const [announce, setAnnounce] = useState('');
  const [fbReplay, setFbReplay] = useState(0);

  const live = useRef({ pitch: 1.0, turns: 4, annotations: true, panelOpen: false, orbit: false, manualExplode: false });
  const currentPart = useRef<THREE.Object3D | null>(null);
  const rebuildThreadRef = useRef<(() => void) | null>(null);
  const applyViewRef = useRef<((m: ViewMode) => void) | null>(null);
  const requestReplayRef = useRef<(() => void) | null>(null);
  const settleCbRef = useRef<(() => void) | null>(null);
  const lastChapterRef = useRef(-1);
  const inspectBtnRef = useRef<HTMLButtonElement>(null);

  const explodeRangeRef = useRef<HTMLInputElement>(null);
  const explodeValRef = useRef<HTMLElement>(null);
  const instantRef = useRef<HTMLElement>(null);
  const annoPenRef = useRef<HTMLDivElement>(null);
  const annoScrewRef = useRef<HTMLDivElement>(null);
  const annoScrewVRef = useRef<HTMLElement>(null);
  const annoNutRef = useRef<HTMLDivElement>(null);
  const dimLabelRef = useRef<HTMLDivElement>(null);
  const rulerFillRef = useRef<HTMLDivElement>(null);

  const m = measure(pitch, turns);

  const defaultInspect = useCallback((p: number, t: number): InspectState => {
    const mmv = measure(p, t);
    return {
      name: 'The pen plotter',
      body: 'A precision plotting machine, stopped short of finishing its drawing. Choose a matched pair, replay the four turns, or open Inspect Assembly and click a component — the screw, the nut and the pen are where the answer lives.',
      specHtml:
        'Fitted pair <b>' + mm(p) + '</b> · <b>' + turnsLabel(t) + ' turns</b> · travel <b>' + mm(mmv.travelMm) + '</b>',
    };
  }, []);

  const applyPart = useCallback((obj: THREE.Object3D) => {
    const part = obj.userData.part as PartInfo | undefined;
    if (!part) return;
    currentPart.current = obj;
    setInspect({
      name: part.name,
      body: part.body,
      specHtml: typeof part.spec === 'function' ? part.spec() : part.spec,
    });
  }, []);

  /* Announce each settled result once (replay end or easing arrival). */
  useEffect(() => {
    settleCbRef.current = () => {
      setAnnounce(resultText(measure(live.current.pitch, live.current.turns), live.current.pitch, live.current.turns));
    };
  }, [pitch, turns]);

  useEffect(() => {
    live.current.pitch = pitch;
    rebuildThreadRef.current?.();
    if (currentPart.current) applyPart(currentPart.current);
    else setInspect((cur) => cur ?? defaultInspect(pitch, turns));
  }, [pitch, applyPart, defaultInspect, turns]);

  useEffect(() => {
    live.current.turns = turns;
    if (currentPart.current) applyPart(currentPart.current);
  }, [turns, applyPart]);

  useEffect(() => { live.current.annotations = annotations; }, [annotations]);
  useEffect(() => { live.current.panelOpen = panelOpen; }, [panelOpen]);
  useEffect(() => { live.current.orbit = orbitOn; }, [orbitOn]);
  useEffect(() => { applyViewRef.current?.(view); }, [view]);

  const onPair = (v: number) => {
    live.current.pitch = v;
    setPitch(v);
  };
  const onTurns = (v: number) => {
    const clamped = THREE.MathUtils.clamp(Math.round(v * 4) / 4, 0, 8);
    live.current.turns = clamped;
    setTurns(clamped);
  };
  const onExplode = (v: number) => {
    live.current.manualExplode = true;
    if (explodeValRef.current) explodeValRef.current.textContent = v + '%';
  };
  const onOrbit = (checked: boolean) => {
    live.current.orbit = checked;
    setOrbitOn(checked);
  };
  const togglePanel = (open?: boolean) => {
    const next = open ?? !panelOpen;
    live.current.panelOpen = next;
    setPanelOpen(next);
    if (!next) inspectBtnRef.current?.focus();
  };
  const handleReplay = () => {
    if (failed) {
      setFbReplay((n) => n + 1);
      setAnnounce(resultText(m, pitch, turns));
      return;
    }
    requestReplayRef.current?.();
  };
  const handleReset = () => {
    live.current.pitch = 1;
    live.current.turns = 4;
    setPitch(1);
    setTurns(4);
    handleReplay();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && panelOpen) togglePanel(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panelOpen]);

  const scrollToProgress = useCallback((p: number) => {
    const film = filmRef.current;
    if (!film) return;
    const top = film.offsetTop + p * (film.offsetHeight - window.innerHeight);
    window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    const filmEl = filmRef.current;
    if (!wrap || !filmEl) return;
    const wrapDiv: HTMLDivElement = wrap;
    const filmDiv: HTMLDivElement = filmEl;
    const reduced = prefersReducedMotion();

    /* ---------- renderer (WebGL is optional; failure selects the still) ---------- */
    const probe = document.createElement('canvas');
    if (!probe.getContext('webgl2') && !probe.getContext('webgl')) {
      setFailed(true);
      return;
    }
    let renderer: THREE.WebGLRenderer;
    try {
      RectAreaLightUniformsLib.init();
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.localClippingEnabled = true;
    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute(
      'aria-label',
      'Interactive 3D illustration of the LM-01 pen plotter. Use the matched-pair controls to compare travel; open Inspect Assembly for details.',
    );
    wrapDiv.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0a0a0b, 20, 42);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    if ('environmentIntensity' in scene) scene.environmentIntensity = 0.6;

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 140);

    /* ---------- materials (visually distinct, PBR starting points) ---------- */
    const brushed = brushedTexture();
    const steelKnurl = new THREE.MeshPhysicalMaterial({
      color: 0xc9ced4, metalness: 1.0, roughness: 0.34, bumpMap: knurlTexture(), bumpScale: 0.6, envMapIntensity: 1.1,
    });
    const MAT = {
      aluminium: new THREE.MeshPhysicalMaterial({ color: 0xb9bfc6, metalness: 0.9, roughness: 0.38, roughnessMap: brushed, envMapIntensity: 0.95 }),
      titanium: new THREE.MeshPhysicalMaterial({ color: 0x9aa1a9, metalness: 1.0, roughness: 0.44, roughnessMap: brushed, envMapIntensity: 1.0 }),
      steel: new THREE.MeshPhysicalMaterial({ color: 0xd2d6da, metalness: 1.0, roughness: 0.3, roughnessMap: brushed, envMapIntensity: 1.15 }),
      steelDark: new THREE.MeshPhysicalMaterial({ color: 0x33383f, metalness: 0.85, roughness: 0.45, envMapIntensity: 0.85 }),
      bluedSteel: new THREE.MeshPhysicalMaterial({ color: 0x2b3038, metalness: 0.9, roughness: 0.32, envMapIntensity: 0.95 }),
      carbon: new THREE.MeshPhysicalMaterial({ map: carbonTexture(), color: 0xffffff, metalness: 0.15, roughness: 0.44, clearcoat: 0.65, clearcoatRoughness: 0.38, envMapIntensity: 0.85 }),
      amber: new THREE.MeshPhysicalMaterial({ color: 0xd9821e, metalness: 0.6, roughness: 0.34, envMapIntensity: 1.0 }),
      brass: new THREE.MeshPhysicalMaterial({ color: 0xb08a4e, metalness: 1.0, roughness: 0.38, envMapIntensity: 1.1 }),
      polymer: new THREE.MeshStandardMaterial({ color: 0x17181a, metalness: 0.15, roughness: 0.55 }),
      black: new THREE.MeshStandardMaterial({ color: 0x101112, metalness: 0.3, roughness: 0.65 }),
    };
    const allMats: THREE.Material[] = [...Object.values(MAT), steelKnurl];
    const edgeMats: THREE.LineBasicMaterial[] = [];

    /* ---------- studio lighting: broad soft key, narrow rim, dark separation ---------- */
    const key = new THREE.DirectionalLight(0xfff1dd, 1.9);
    key.position.set(-4.5, 7.5, 4.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -6.5;
    key.shadow.camera.right = 6.5;
    key.shadow.camera.top = 5.5;
    key.shadow.camera.bottom = -4.5;
    key.shadow.camera.far = 32;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    scene.add(key);

    const rectKey = new THREE.RectAreaLight(0xfff2e0, 4.2, 9, 3.2);
    rectKey.position.set(-4.5, 5, 3.5);
    scene.add(rectKey);
    rectKey.lookAt(0, -0.3, 0);

    const rimRect = new THREE.RectAreaLight(0xbfd2ea, 2.8, 5, 1.4);
    rimRect.position.set(5, 2.5, -4.5);
    scene.add(rimRect);
    rimRect.lookAt(0.5, 0, 0);

    const rim = new THREE.SpotLight(0xc3d4ea, 40, 45, Math.PI / 6, 0.6, 1.7);
    rim.position.set(-7, 3.5, -6);
    scene.add(rim);
    scene.add(rim.target);
    scene.add(new THREE.HemisphereLight(0x394048, 0x0b0b0c, 0.45));

    /* ---------- floor + contact blob ---------- */
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(70, 70),
      new THREE.MeshStandardMaterial({ color: 0x0a0a0b, metalness: 0.08, roughness: 0.94 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.5;
    floor.receiveShadow = true;
    scene.add(floor);
    allMats.push(floor.material);

    const blob = new THREE.Mesh(
      new THREE.PlaneGeometry(10.5, 7.5),
      new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.8 }),
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = -1.485;
    scene.add(blob);
    allMats.push(blob.material);

    /* ---------- geometry helpers ---------- */
    const explodables: { obj: THREE.Object3D; base: THREE.Vector3; dir: THREE.Vector3 }[] = [];
    function regExplode(obj: THREE.Object3D, dir: [number, number, number]) {
      explodables.push({ obj, base: obj.position.clone(), dir: new THREE.Vector3(...dir) });
    }
    function shadowed(mesh: THREE.Mesh): THREE.Mesh {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    }
    function rbox(w: number, h: number, d: number, mat: THREE.Material, r = 0.04): THREE.Mesh {
      return shadowed(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, Math.min(w, h, d) / 2.2)), mat));
    }
    function cylX(r: number, len: number, mat: THREE.Material, seg = 36): THREE.Mesh {
      const m = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat));
      m.rotation.z = Math.PI / 2;
      return m;
    }
    function cylZ(r: number, len: number, mat: THREE.Material, seg = 28): THREE.Mesh {
      const m = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat));
      m.rotation.x = Math.PI / 2;
      return m;
    }
    function barBetween(a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material): THREE.Mesh {
      const dir = new THREE.Vector3().subVectors(b, a);
      const len = dir.length();
      const m = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 20), mat));
      m.position.copy(a).addScaledVector(dir, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      return m;
    }
    function hexBolt(r: number, h: number, mat: THREE.Material = MAT.bluedSteel): THREE.Mesh {
      return shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 6), mat));
    }
    /** Counterbored socket screw: bright head with a dark hex recess. */
    function socketScrew(r = 0.055, h = 0.055): THREE.Group {
      const g = new THREE.Group();
      const head = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), MAT.bluedSteel));
      g.add(head);
      const sock = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.54, r * 0.54, h * 1.04, 6), MAT.black);
      sock.position.y = 0.001;
      g.add(sock);
      return g;
    }
    function addEdges(parent: THREE.Object3D, mesh: THREE.Mesh) {
      const mat = new THREE.LineBasicMaterial({ color: 0xdbe3ee, transparent: true, opacity: 0 });
      const lines = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 32), mat);
      lines.position.copy(mesh.position);
      lines.rotation.copy(mesh.rotation);
      lines.scale.copy(mesh.scale);
      parent.add(lines);
      edgeMats.push(mat);
    }

    /* ---------- the machine ---------- */
    const machine = new THREE.Group();
    scene.add(machine);

    /* base frame */
    const baseG = new THREE.Group();
    machine.add(baseG);
    [-1, 1].forEach((s) => {
      const side = rbox(0.4, 0.52, 5.8, MAT.aluminium, 0.05);
      side.position.set(s * 3.1, -1.14, 0);
      baseG.add(side);
      addEdges(baseG, side);
      const trim = rbox(0.44, 0.2, 5.8, MAT.carbon, 0.04);
      trim.position.set(s * 3.1, -1.36, 0);
      baseG.add(trim);
      [-2.6, 2.6].forEach((z) => {
        const foot = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.14, 24), MAT.black));
        foot.position.set(s * 3.1, -1.47, z);
        baseG.add(foot);
      });
    });
    [-1, 1].forEach((s) => {
      const cross = rbox(6.6, 0.44, 0.38, MAT.steelDark, 0.05);
      cross.position.set(0, -1.14, s * 2.65);
      baseG.add(cross);
    });
    baseG.userData.part = {
      name: 'Base frame',
      body: 'Machined aluminium extrusions on carbon-fibre trim. The datum everything else registers against — including the paper bed that carries the drawing.',
      spec: 'Datum A · machine frame',
    } satisfies PartInfo;

    /* Y rails (bed guides) */
    [-1, 1].forEach((s) => {
      const rail = cylZ(0.09, 5.5, MAT.steel, 28);
      rail.position.set(s * 2.95, -0.82, 0);
      rail.userData.part = {
        name: 'Bed rails',
        body: 'Polished steel rails the paper bed slides on. As the bed advances, every line of the drawing arrives under the pen.',
        spec: 'Ground steel · bed axis',
      } satisfies PartInfo;
      machine.add(rail);
      [-2.45, 2.45].forEach((z) => {
        const sup = rbox(0.5, 0.34, 0.42, MAT.steelDark, 0.04);
        sup.position.set(s * 2.95, -1.02, z);
        machine.add(sup);
      });
    });

    /* paper bed (slides in Z with the drawing) */
    const bedG = new THREE.Group();
    machine.add(bedG);
    const bedPlate = rbox(5.4, 0.14, 3.6, MAT.aluminium, 0.04);
    bedPlate.position.y = -1.0;
    bedG.add(bedPlate);
    addEdges(bedG, bedPlate);
    const paper = new PaperSurface();
    const paperMat = new THREE.MeshStandardMaterial({ map: paper.texture, color: 0xffffff, metalness: 0.0, roughness: 0.85 });
    allMats.push(paperMat);
    const paperMesh = new THREE.Mesh(new THREE.PlaneGeometry(PAPER_W, PAPER_H), paperMat);
    paperMesh.rotation.x = -Math.PI / 2;
    paperMesh.position.y = -0.918;
    paperMesh.receiveShadow = true;
    bedG.add(paperMesh);
    const rulerStrip = rbox(PAPER_W, 0.035, 0.2, MAT.steelDark, 0.01);
    rulerStrip.position.set(0, -0.915, PAPER_H / 2 + 0.22);
    bedG.add(rulerStrip);
    for (let i = 0; i <= 46; i++) {
      const tick = new THREE.Mesh(
        new THREE.BoxGeometry(0.016, 0.012, i % 5 === 0 ? 0.13 : 0.075),
        MAT.aluminium,
      );
      tick.position.set(-PAPER_W / 2 + (i * PAPER_W) / 46, -0.895, PAPER_H / 2 + 0.22);
      bedG.add(tick);
    }
    [-1, 1].forEach((s) => {
      const shoe = rbox(0.52, 0.36, 0.8, MAT.titanium, 0.05);
      shoe.position.set(s * 2.95, -0.93, 0);
      bedG.add(shoe);
    });
    const targetMat = new THREE.MeshBasicMaterial({ color: 0xe8930c, transparent: true, opacity: 0.9 });
    allMats.push(targetMat);
    const cornerRing = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.014, 8, 32), targetMat);
    cornerRing.rotation.x = Math.PI / 2;
    cornerRing.position.set(((47 / DRAW_W) - 0.5) * PAPER_W, -0.9, ((27 / DRAW_H) - 0.5) * PAPER_H);
    bedG.add(cornerRing);
    bedG.userData.part = {
      name: 'Paper bed',
      body: 'The bed carries the sheet under the pen, advancing line by line. The amber ring marks the corner the final stroke must reach.',
      spec: 'Sheet 50 × 33 · registration corner marked',
    } satisfies PartInfo;
    regExplode(bedG, [0, -0.55, 0]);

    /* gantry beam (explodes upward) */
    const beamG = new THREE.Group();
    machine.add(beamG);
    const beam = rbox(6.6, 0.52, 0.5, MAT.aluminium, 0.05);
    beam.position.y = 0.5;
    beamG.add(beam);
    addEdges(beamG, beam);
    const groove = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.15, 0.03), MAT.black);
    groove.position.set(0, 0.46, 0.256);
    beamG.add(groove);
    const topStrip = rbox(6.6, 0.12, 0.24, MAT.steelDark, 0.03);
    topStrip.position.set(0, 0.8, 0);
    beamG.add(topStrip);
    [-1, 1].forEach((s) => {
      const upright = rbox(0.42, 1.75, 0.55, MAT.steelDark, 0.05);
      upright.position.set(s * 3.08, -0.12, 0);
      beamG.add(upright);
      const foot = rbox(0.64, 0.42, 1.05, MAT.titanium, 0.05);
      foot.position.set(s * 3.08, -0.84, 0);
      beamG.add(foot);
      [-0.32, 0.32].forEach((z) => {
        const roller = cylX(0.15, 0.5, MAT.bluedSteel, 28);
        roller.position.set(s * 3.08, -0.84, z);
        beamG.add(roller);
      });
    });
    beamG.userData.part = {
      name: 'Gantry beam',
      body: 'The fixed bridge the carriage travels along. The lead screw hangs from its face — that screw is where the one-millimetre error lives.',
      spec: 'Machined aluminium · 6.6 span',
    } satisfies PartInfo;
    regExplode(beamG, [0, 1.3, 0]);

    /* screw bearings (mounted on beam face) */
    [-1, 1].forEach((s) => {
      const blk = rbox(0.44, 0.54, 0.36, MAT.steelDark, 0.04);
      blk.position.set(s * 2.72, 0.18, 0.42);
      beamG.add(blk);
      const boss = cylX(0.22, 0.5, MAT.titanium, 28);
      boss.position.set(s * 2.72, 0.18, 0.42);
      beamG.add(boss);
      ([-0.42, 0.42] as const).forEach((dy) => {
        const b = hexBolt(0.05, 0.06);
        b.position.set(s * 2.72, 0.18 + dy * 0.42, 0.62);
        b.rotation.x = Math.PI / 2;
        beamG.add(b);
      });
    });

    /* motor (left, static on beam end) */
    const motor = new THREE.Group();
    motor.position.set(-3.3, 0.18, 0.42);
    const motorBody = cylX(0.3, 0.7, MAT.steelDark, 32);
    motor.add(motorBody);
    [-0.22, 0, 0.22].forEach((dx) => {
      const fin = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.305, 0.03, 10, 36), MAT.black));
      fin.rotation.y = Math.PI / 2;
      fin.position.x = dx;
      motor.add(fin);
    });
    const motorCap = cylX(0.22, 0.14, MAT.carbon, 28);
    motorCap.position.x = -0.42;
    motor.add(motorCap);
    motor.userData.part = {
      name: 'Drive motor',
      body: 'Turns the lead screw. Count its turns and you know — exactly — how far the pen should have travelled.',
      spec: 'Stepper · turns counted by the programme',
    } satisfies PartInfo;
    beamG.add(motor);

    /* lead screw + handwheel (spinning group on the screw axis) */
    const screwSpin = new THREE.Group();
    screwSpin.position.set(0, 0.18, 0.42);
    machine.add(screwSpin);
    const screwShaft = cylX(0.105, 6.1, MAT.steel, 40);
    screwSpin.add(screwShaft);
    [-1, 1].forEach((s) => {
      const journal = cylX(0.082, 0.55, MAT.steel, 28);
      journal.position.x = s * 2.82;
      screwSpin.add(journal);
    });
    const threadMesh = new THREE.Mesh(new THREE.BufferGeometry(), MAT.titanium);
    threadMesh.castShadow = true;
    screwSpin.add(threadMesh);
    const wheel = new THREE.Group();
    wheel.position.x = 3.42;
    screwSpin.add(wheel);
    const rimT = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.08, 16, 56), MAT.aluminium));
    rimT.rotation.y = Math.PI / 2;
    wheel.add(rimT);
    for (let i = 0; i < 3; i++) {
      const spoke = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.98, 14), MAT.titanium));
      spoke.rotation.x = (i * Math.PI) / 3;
      wheel.add(spoke);
    }
    const hub = cylX(0.19, 0.3, MAT.bluedSteel, 28);
    wheel.add(hub);
    const markerBall = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 16), MAT.amber));
    markerBall.position.set(0.1, 0.52, 0);
    wheel.add(markerBall);
    wheel.userData.part = {
      name: 'Handwheel',
      body: 'One full turn of this wheel is one turn of the screw — and exactly one pitch of pen travel. Count them, and the error explains itself.',
      spec: 'Machined aluminium · amber index mark',
    } satisfies PartInfo;
    screwSpin.userData.part = {
      name: 'Lead screw',
      body: 'The cause of the gap. A single-start screw advances its nut one pitch per turn. Match the pitch to the programme and the travel follows.',
      spec: () => 'Fitted pitch <b>' + mm(live.current.pitch) + '</b> · single-start',
    } satisfies PartInfo;
    regExplode(screwSpin, [0, 0, 1.05]);

    function rebuildThread() {
      // True scale: visual pitch = pitchMm × UNIT_PER_MM (0.092 / 0.115 units).
      const pitchVisual = live.current.pitch * UNIT_PER_MM;
      const curve = new HelixCurve(-2.55, 2.55, 0.112, pitchVisual);
      const revs = 5.1 / pitchVisual;
      const segments = Math.round(THREE.MathUtils.clamp(revs * 14, 320, 1400));
      const geo = new THREE.TubeGeometry(curve, segments, 0.016, 6, false);
      threadMesh.geometry.dispose();
      threadMesh.geometry = geo;
    }
    rebuildThread();
    rebuildThreadRef.current = rebuildThread;

    /* carriage + nut + pen (translates in X; does not spin) */
    const carriageG = new THREE.Group();
    machine.add(carriageG);
    /* main block + split clamp jaw with a through clamp bolt */
    const cBlock = rbox(0.8, 0.68, 0.62, MAT.steelDark, 0.06);
    cBlock.position.set(-0.08, 0.42, 0.48);
    carriageG.add(cBlock);
    addEdges(carriageG, cBlock);
    const jaw = rbox(0.28, 0.6, 0.56, MAT.steelDark, 0.05);
    jaw.position.set(0.48, 0.42, 0.48);
    carriageG.add(jaw);
    const clampBolt = cylX(0.042, 0.52, MAT.steel, 20);
    clampBolt.position.set(0.48, 0.62, 0.48);
    carriageG.add(clampBolt);
    const clampHead = socketScrew(0.062, 0.06);
    clampHead.rotation.z = -Math.PI / 2;
    clampHead.position.set(0.76, 0.62, 0.48);
    carriageG.add(clampHead);
    const cCap = rbox(0.86, 0.13, 0.52, MAT.aluminium, 0.04);
    cCap.position.set(0.02, 0.82, 0.48);
    carriageG.add(cCap);
    ([-0.26, 0.3] as const).forEach((bx) => {
      ([-0.14, 0.14] as const).forEach((bz) => {
        const b = socketScrew();
        b.position.set(bx, 0.91, 0.48 + bz);
        carriageG.add(b);
      });
    });
    /* engraved plate label */
    const labelMat = new THREE.MeshStandardMaterial({
      map: plateLabelTexture('LM-01'), transparent: true, metalness: 0.6, roughness: 0.5,
      polygonOffset: true, polygonOffsetFactor: -1, depthWrite: false,
    });
    allMats.push(labelMat);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.13), labelMat);
    label.position.set(-0.08, 0.52, 0.792);
    carriageG.add(label);
    const sliderShoe = rbox(0.72, 0.24, 0.34, MAT.titanium, 0.05);
    sliderShoe.position.set(0, 0.84, 0.08);
    carriageG.add(sliderShoe);
    const nutRing = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.075, 14, 36), MAT.brass));
    nutRing.rotation.y = Math.PI / 2;
    nutRing.position.set(0.18, 0.18, 0.42);
    carriageG.add(nutRing);
    /* brass nut body riding the screw (visible in macro and section views) */
    const nutBody = cylX(0.175, 0.38, MAT.brass, 28);
    nutBody.position.set(0.18, 0.18, 0.42);
    carriageG.add(nutBody);
    carriageG.add(
      barBetween(new THREE.Vector3(0, 0.3, 0.42), new THREE.Vector3(0, -0.08, -0.14), 0.06, MAT.bluedSteel),
    );
    /* pen holder: fork + turned, knurled collar with machined grooves */
    const fork = rbox(0.2, 0.34, 0.2, MAT.steelDark, 0.04);
    fork.position.set(0, -0.1, -0.16);
    carriageG.add(fork);
    const collar = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.17, 32), steelKnurl));
    collar.position.set(0, -0.24, -0.16);
    carriageG.add(collar);
    [-0.05, 0.05].forEach((dy) => {
      const grooveRing = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.011, 8, 32), MAT.black);
      grooveRing.rotation.x = Math.PI / 2;
      grooveRing.position.set(0, -0.24 + dy, -0.16);
      carriageG.add(grooveRing);
    });
    carriageG.userData.part = {
      name: 'Carriage & nut',
      body: 'The amber ring is the nut, riding the screw inside the split clamp. It is matched to the fitted pair — change the pair and the same four turns travel further.',
      spec: () => 'Nut pitch <b>' + mm(live.current.pitch) + '</b> · matched pair · split clamp',
    } satisfies PartInfo;
    regExplode(carriageG, [0, 0.25, 1.6]);

    /* the pen itself: conical machined nib */
    const penG = new THREE.Group();
    penG.position.set(0, -0.92, 0);
    penG.rotation.x = -0.31;
    carriageG.add(penG);
    const penBody = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 1.05, 24), MAT.polymer));
    penBody.position.y = 0.56;
    penG.add(penBody);
    const penCollar = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.022, 10, 24), MAT.steel));
    penCollar.rotation.x = Math.PI / 2;
    penCollar.position.y = 0.94;
    penG.add(penCollar);
    const penTip = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.042, 0.3, 20), MAT.steel));
    penTip.position.y = 0.15;
    penG.add(penTip);
    const penTop = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14), MAT.amber));
    penTop.position.y = 1.09;
    penG.add(penTop);
    penG.userData.part = {
      name: 'Pen',
      body: 'A fine technical pen in a sprung holder, its nib on the ink endpoint. Where it stands on the sheet is the whole story — watch the corner it may or may not reach.',
      spec: '0.35 mm line · sprung holder',
    } satisfies PartInfo;

    /* 3D gap/overtravel dimension (visible whenever the pen is not on target) */
    const dimGeo = new THREE.BufferGeometry();
    dimGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3));
    const dimMat = new THREE.LineBasicMaterial({ color: 0xe8930c, transparent: true, opacity: 0.95 });
    const dimLine = new THREE.LineSegments(dimGeo, dimMat);
    dimLine.frustumCulled = false;
    machine.add(dimLine);
    allMats.push(dimMat);
    function updateDim(x0: number, x1: number) {
      const pos = dimGeo.attributes.position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      const y = -0.885;
      const z = 0.03;
      arr[0] = x0; arr[1] = y; arr[2] = z;
      arr[3] = x1; arr[4] = y; arr[5] = z;
      arr[6] = x0; arr[7] = y - 0.07; arr[8] = z;
      arr[9] = x0; arr[10] = y + 0.07; arr[11] = z;
      arr[12] = x1; arr[13] = y - 0.07; arr[14] = z;
      arr[15] = x1; arr[16] = y + 0.07; arr[17] = z;
      pos.needsUpdate = true;
    }

    /* ---------- view modes ---------- */
    const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
    function setView(mode: ViewMode) {
      const wire = mode === 'wireframe';
      const section = mode === 'section';
      allMats.forEach((mt) => {
        const rec = mt as THREE.MeshPhysicalMaterial;
        if ('wireframe' in rec) rec.wireframe = wire;
        rec.clippingPlanes = section ? [clipPlane] : null;
        rec.clipShadows = section;
        rec.needsUpdate = true;
      });
      edgeMats.forEach((mt) => { mt.opacity = wire ? 0.5 : section ? 0.3 : 0; });
    }
    applyViewRef.current = setView;
    setView(liveViewInitial());

    function liveViewInitial(): ViewMode {
      return 'solid';
    }

    /* ---------- picking ---------- */
    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();
    let boxHelper: THREE.BoxHelper | null = null;
    function pick(cx: number, cy: number): THREE.Object3D | null {
      const r = canvas.getBoundingClientRect();
      pointerNDC.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObject(machine, true);
      for (const hit of hits) {
        let o: THREE.Object3D | null = hit.object;
        while (o && !(o.userData.part as PartInfo | undefined)) o = o.parent;
        if (o) return o;
      }
      return null;
    }

    /* ---------- input: orbit is opt-in; picking always available ---------- */
    let yawOff = 0;
    let pitchOff = 0;
    let dragging = false;
    let downX = 0;
    let downY = 0;
    let lastX = 0;
    let lastY = 0;
    let downT = 0;

    const onPointerDown = (ev: PointerEvent) => {
      dragging = true;
      downX = lastX = ev.clientX;
      downY = lastY = ev.clientY;
      downT = performance.now();
      try { canvas.setPointerCapture(ev.pointerId); } catch { /* synthetic events */ }
    };
    const onPointerMove = (ev: PointerEvent) => {
      if (!dragging || !live.current.orbit) return;
      const dx = ev.clientX - lastX;
      const dy = ev.clientY - lastY;
      lastX = ev.clientX;
      lastY = ev.clientY;
      yawOff = THREE.MathUtils.clamp(yawOff + dx * 0.005, -1.3, 1.3);
      pitchOff = THREE.MathUtils.clamp(pitchOff + dy * 0.003, -0.45, 0.75);
    };
    const onPointerUp = (ev: PointerEvent) => {
      dragging = false;
      const moved = Math.abs(ev.clientX - downX) + Math.abs(ev.clientY - downY);
      if (moved < 6 && performance.now() - downT < 450) {
        const part = pick(ev.clientX, ev.clientY);
        if (part) {
          applyPart(part);
          if (boxHelper) {
            scene.remove(boxHelper);
            boxHelper.geometry.dispose();
            (boxHelper.material as THREE.Material).dispose();
            boxHelper = null;
          }
          boxHelper = new THREE.BoxHelper(part, 0xe8930c);
          (boxHelper.material as THREE.LineBasicMaterial).transparent = true;
          (boxHelper.material as THREE.LineBasicMaterial).opacity = 0.85;
          scene.add(boxHelper);
          live.current.panelOpen = true;
          setPanelOpen(true);
        }
      }
    };
    const onPointerCancel = () => { dragging = false; };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (!live.current.orbit) return;
      const step = 0.12;
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); yawOff = Math.max(-1.3, yawOff - step); }
      if (ev.key === 'ArrowRight') { ev.preventDefault(); yawOff = Math.min(1.3, yawOff + step); }
      if (ev.key === 'ArrowUp') { ev.preventDefault(); pitchOff = Math.max(-0.45, pitchOff - step * 0.6); }
      if (ev.key === 'ArrowDown') { ev.preventDefault(); pitchOff = Math.min(0.75, pitchOff + step * 0.6); }
    };
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerCancel);
    canvas.addEventListener('keydown', onKeyDown);

    /* ---------- annotations (only while inspecting) ---------- */
    const _v = new THREE.Vector3();
    function project(el: HTMLDivElement | null, x: number, y: number, z: number) {
      if (!el) return;
      _v.set(x, y, z).project(camera);
      if (_v.z > 1 || _v.z < -1) {
        el.style.display = 'none';
        return;
      }
      el.style.display = '';
      el.style.left = ((_v.x * 0.5 + 0.5) * wrapDiv.clientWidth).toFixed(1) + 'px';
      el.style.top = ((-_v.y * 0.5 + 0.5) * wrapDiv.clientHeight).toFixed(1) + 'px';
    }

    /* ---------- resize: observe the actual container ---------- */
    function resize() {
      const w = wrapDiv.clientWidth;
      const h = wrapDiv.clientHeight;
      if (w === 0 || h === 0) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(resize);
      ro.observe(wrapDiv);
    } else {
      window.addEventListener('resize', resize);
    }

    /* ---------- choreography helpers ---------- */
    const _pos = new THREE.Vector3();
    const _tgt = new THREE.Vector3();
    const _off = new THREE.Vector3();
    const _s1pos = new THREE.Vector3(...SHOT_GAP.pos);
    const _s1tgt = new THREE.Vector3(...SHOT_GAP.tgt);
    function camAt(p: number) {
      let i = 0;
      while (i < CAM_KEYS.length - 2 && p > CAM_KEYS[i + 1].p) i++;
      const a = CAM_KEYS[i];
      const b = CAM_KEYS[i + 1];
      let t: number;
      if (reduced) {
        t = p >= (a.p + b.p) / 2 ? 1 : 0;
      } else {
        t = smooth(THREE.MathUtils.clamp((p - a.p) / (b.p - a.p), 0, 1));
      }
      _pos.set(
        a.pose.pos[0] + (b.pose.pos[0] - a.pose.pos[0]) * t,
        a.pose.pos[1] + (b.pose.pos[1] - a.pose.pos[1]) * t,
        a.pose.pos[2] + (b.pose.pos[2] - a.pose.pos[2]) * t,
      );
      _tgt.set(
        a.pose.tgt[0] + (b.pose.tgt[0] - a.pose.tgt[0]) * t,
        a.pose.tgt[1] + (b.pose.tgt[1] - a.pose.tgt[1]) * t,
        a.pose.tgt[2] + (b.pose.tgt[2] - a.pose.tgt[2]) * t,
      );
    }
    function stageExplode(p: number): number {
      if (p < 0.4) return 0;
      if (p < 0.47) return smooth((p - 0.4) / 0.07);
      if (p < 0.56) return 1;
      if (p < 0.64) return 1 - smooth((p - 0.56) / 0.08);
      return 0;
    }
    const toWorldX = (mmX: number) => ((mmX / DRAW_W) - 0.5) * PAPER_W;
    const toWorldZ = (mmY: number) => ((mmY / DRAW_H) - 0.5) * PAPER_H;

    /* ---------- replay: timed from the press, never from a wall-clock loop ---------- */
    let replayT0 = -1;
    let replayFrom = 0;
    let compareHoldUntil = 0;
    let compareBlend = 0;
    requestReplayRef.current = () => {
      replayT0 = performance.now();
      replayFrom = currentTravel;
    };

    /* ---------- main loop ---------- */
    let raf = 0;
    let lastNow = performance.now();
    let currentTravel = measure(live.current.pitch, live.current.turns).travelMm;
    let settledKey = `${live.current.pitch}|${live.current.turns}`;
    let penLift = 0.13;
    let firstFrame = true;

    function frame(now: number) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;

      /* pause rendering while the stage is far offscreen */
      const filmRect = filmDiv.getBoundingClientRect();
      if (filmRect.bottom < -80 || filmRect.top > window.innerHeight + 80) return;

      const total = filmDiv.offsetHeight - window.innerHeight;
      const p = total > 0 ? THREE.MathUtils.clamp(-filmRect.top / total, 0, 1) : 0;
      const ch = chapterOf(p);
      if (ch !== lastChapterRef.current) {
        lastChapterRef.current = ch;
        setChapter(ch);
      }

      const prog = measure(live.current.pitch, live.current.turns);
      const targetTravel = prog.travelMm;
      const progKey = `${live.current.pitch}|${live.current.turns}`;

      /* travel state machine: replay phases, else damped settle */
      let penDown: boolean;
      if (replayT0 >= 0) {
        const t = (now - replayT0) / 1000;
        const DUR = 2.6;
        compareBlend = THREE.MathUtils.clamp((now - replayT0) / 350, 0, 1);
        if (reduced || t >= DUR) {
          currentTravel = targetTravel;
          penDown = false;
          replayT0 = -1;
          compareHoldUntil = now + 800;
          if (settledKey !== progKey) {
            settledKey = progKey;
            settleCbRef.current?.();
          }
        } else if (t < 0.35) {
          // lift and reset the trace to the stroke origin
          const q = smooth(t / 0.35);
          currentTravel = replayFrom * (1 - q);
          penDown = false;
        } else if (t < 0.6) {
          currentTravel = 0;
          penDown = t > 0.52;
        } else {
          // drive the matched pair from the origin to planned travel
          const q = smooth((t - 0.6) / (DUR - 0.6));
          currentTravel = targetTravel * q;
          penDown = true;
        }
      } else {
        if (now < compareHoldUntil) compareBlend = Math.max(compareBlend, 1);
        else compareBlend = Math.max(0, compareBlend - dt * 2.5);
        const diff = targetTravel - currentTravel;
        if (Math.abs(diff) < 0.0015) {
          currentTravel = targetTravel;
          penDown = false;
          if (settledKey !== progKey) {
            settledKey = progKey;
            settleCbRef.current?.();
          }
        } else {
          currentTravel += diff * (1 - Math.exp(-dt * 4.5));
          penDown = true;
        }
      }

      /* camera: scroll pose, framed for the container, blended to the fixed
       * comparison shot while a replay plays so the eye never has to search */
      camAt(p);
      if (compareBlend > 0) {
        _pos.lerp(_s1pos, compareBlend);
        _tgt.lerp(_s1tgt, compareBlend);
      }
      _off.copy(_pos).sub(_tgt);
      const fit = THREE.MathUtils.clamp(1.3 / Math.max(camera.aspect, 0.4), 1, 2.6);
      _off.multiplyScalar(fit);
      const sph = new THREE.Spherical().setFromVector3(_off);
      if (compareBlend < 0.5 && live.current.orbit) {
        sph.theta += yawOff;
        sph.phi = THREE.MathUtils.clamp(sph.phi + pitchOff, 0.25, 1.45);
      }
      camera.position.copy(_tgt).add(_off.setFromSpherical(sph));
      camera.lookAt(_tgt);

      /* explode (film-driven unless the visitor took over) */
      let e: number;
      const explodeRange = explodeRangeRef.current;
      if (live.current.manualExplode) {
        e = explodeRange ? parseInt(explodeRange.value, 10) / 100 : 0;
      } else {
        e = stageExplode(p);
        if (explodeRange) explodeRange.value = String(Math.round(e * 100));
        if (explodeValRef.current) explodeValRef.current.textContent = 'auto';
      }
      explodables.forEach((it) => {
        if (it.obj === carriageG || it.obj === bedG) return;
        it.obj.position.copy(it.base).addScaledVector(it.dir, e);
      });

      /* pen point along the final stroke (overshoot extends past the corner) */
      const drawn = currentTravel;
      const penMmX = Math.min(42 + drawn, DRAW_W - 0.4);
      const penPoint = pointInStroke(STROKES[STROKES.length - 1], Math.min(drawn, TARGET_MM));
      const penX = toWorldX(drawn <= TARGET_MM ? penPoint.x : penMmX);
      const bedZ = -toWorldZ(penPoint.y);
      const liftTarget = penDown ? 0 : 0.13;
      penLift += (liftTarget - penLift) * (reduced ? 1 : Math.min(1, dt * 9));

      carriageG.position.set(penX, 0.25 * e, 1.6 * e);
      nutRing.position.x = 0.18 + 0.6 * e;
      penG.position.y = -0.92 + penLift;
      bedG.position.set(0, -0.55 * e, bedZ);
      paper.draw(drawn);

      /* screw + wheel rotation: one full turn per pitch of travel, at true scale */
      screwSpin.rotation.x = -((drawn / live.current.pitch) * UNIT_PER_MM) / (live.current.pitch * UNIT_PER_MM) * Math.PI * 2 * -1 * -1;
      screwSpin.rotation.x = -(drawn / live.current.pitch) * Math.PI * 2;

      clipPlane.constant = penX + 0.55;

      /* dimension: amber while short, pale steel when past, absent on target.
       * Driven by instantaneous travel, so it shrinks to nothing at closure
       * and can never accompany a settled "closed" message. */
      const cornerX = toWorldX(47);
      const displayGap = TARGET_MM - drawn;
      dimLine.visible = Math.abs(displayGap) > 0.02;
      if (dimLine.visible) {
        dimMat.color.setHex(displayGap > 0 ? 0xe8930c : 0x9db4cc);
        if (displayGap > 0) updateDim(penX, cornerX);
        else updateDim(cornerX, penX);
      }
      targetMat.opacity = displayGap > 0.02 ? 0.9 : 0;

      if (instantRef.current) instantRef.current.textContent = mm(drawn);

      if (boxHelper && currentPart.current) {
        try { boxHelper.update(); } catch { /* mid-rebuild; ignore */ }
      }

      renderer.render(scene, camera);
      if (firstFrame) {
        firstFrame = false;
        setReady(true);
      }

      /* on-paper dimension label: rides the 3D dimension line whenever the
       * pen is not on target, so the measurement reads on the sheet itself */
      const dimLabel = dimLabelRef.current;
      if (dimLabel) {
        if (dimLine.visible) {
          project(dimLabel, (penX + cornerX) / 2, -0.8, 0.1);
          const txt = displayGap > 0 ? mm(displayGap) : `${mm(-displayGap)} past`;
          if (dimLabel.textContent !== txt) dimLabel.textContent = txt;
        } else {
          dimLabel.style.display = 'none';
        }
      }

      /* ruler fill tracks instantaneous travel against the 5.00 mm target */
      const rulerFill = rulerFillRef.current;
      if (rulerFill) {
        const pct = THREE.MathUtils.clamp(drawn / TARGET_MM, 0, 1) * 100;
        rulerFill.style.width = pct.toFixed(2) + '%';
        const past = drawn > TARGET_MM ? '1' : '';
        if (rulerFill.dataset.past !== past) {
          rulerFill.dataset.past = past;
          rulerFill.style.backgroundColor = past ? '#9db4cc' : '#e8930c';
        }
      }

      /* part labels: screw + nut also appear in the decision chapter;
       * the pen label stays an inspector-only detail */
      const panelMode = live.current.panelOpen && live.current.annotations;
      const labelMode = panelMode || lastChapterRef.current >= 1;
      if (labelMode) {
        project(annoScrewRef.current, -1.6, 0.55, 0.42 + 1.05 * e);
        project(annoNutRef.current, penX + 0.62, 0.5, 0.42 + 1.6 * e);
        if (annoScrewVRef.current) annoScrewVRef.current.textContent = mm(live.current.pitch) + ' fitted';
      }
      if (panelMode) {
        project(annoPenRef.current, penX, -0.15, 0);
      } else if (annoPenRef.current) {
        annoPenRef.current.style.display = 'none';
      }
    }
    raf = requestAnimationFrame(frame);

    /* ---------- cleanup ---------- */
    return () => {
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      else window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      canvas.removeEventListener('keydown', onKeyDown);
      rebuildThreadRef.current = null;
      applyViewRef.current = null;
      requestReplayRef.current = null;
      if (boxHelper) {
        scene.remove(boxHelper);
        boxHelper.geometry.dispose();
      }
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
      });
      allMats.forEach((mt) => {
        const rec = mt as THREE.MeshPhysicalMaterial;
        rec.map?.dispose();
        rec.roughnessMap?.dispose();
        rec.bumpMap?.dispose();
        mt.dispose();
      });
      edgeMats.forEach((mt) => mt.dispose());
      dimGeo.dispose();
      paper.texture.dispose();
      pmrem.dispose();
      renderer.dispose();
      try {
        const ext = renderer.getContext().getExtension('WEBGL_lose_context');
        ext?.loseContext();
      } catch { /* already gone */ }
      canvas.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const inspected = inspect ?? defaultInspect(pitch, turns);
  const showAnnos = (panelOpen && annotations) || chapter >= 1;
  const overSheet = m.travelMm > SHEET_TRAVEL_LIMIT;

  const primaryCta = releaseAvailable ? (
    <Link className="btn btn-primary" to="/download">Download SZM Forge</Link>
  ) : (
    <Link className="btn btn-primary" to="/early-access">Request early access</Link>
  );

  const heading =
    chapter === 1
      ? 'Four turns. Which pitch reaches the corner?'
      : chapter === 2
        ? m.state === 'closed'
          ? 'The corner closes.'
          : m.state === 'past'
            ? 'Past the corner.'
            : 'Still one millimetre short.'
        : m.state === 'closed'
          ? 'One millimetre, closed.'
          : m.state === 'past'
            ? 'Past the corner.'
            : 'One millimetre short.';

  return (
    <div className="fe-film" ref={filmRef}>
      <div className="fe-stage">
        {/* ---- reserved text region: copy never floats over the machine ---- */}
        <div className="fe-copy">
          <p className="fe-eyebrow">Desktop engineering software</p>

          <div className="fe-copy-blocks" key={chapter}>
          <div className="fe-copy-block" hidden={chapter !== 0}>
            <h1 className="fe-display">{heading}</h1>
            <p className="fe-lede">
              Design parts, assemble machines and test how they move in <strong>SZM Forge</strong> —
              on your own workstation. This is the plotter LM-01, an illustration of the last
              5.00&nbsp;mm: it stops 1.00&nbsp;mm before the corner it was told to reach.
            </p>
            <div className="fe-cta-row">
              {primaryCta}
              <button type="button" className="btn btn-secondary" onClick={() => scrollToProgress(0.32)}>
                Explore the mechanism <span aria-hidden="true">↓</span>
              </button>
            </div>
            <p className="fe-micro">Active prototype. No release dates promised — one honest measurement at a time.</p>
          </div>

          <div className="fe-copy-block" hidden={chapter !== 1}>
            <h1 className="fe-display fe-display-sm">{heading}</h1>
            <p className="fe-lede">
              The fitted 1.00&nbsp;mm pair travels <strong>4.00&nbsp;mm</strong> in four turns. Fit the
              matched 1.25&nbsp;mm pair and the same four turns travel <strong>5.00&nbsp;mm</strong>. The
              drawing, the scale and the target do not change — only the pair does. Press replay and
              watch the same stroke from the same origin.
            </p>
          </div>

          <div className="fe-copy-block" hidden={chapter !== 2}>
            <h1 className="fe-display fe-display-sm">{heading}</h1>
            <p className="fe-lede">
              {m.state === 'closed'
                ? 'That last millimetre is the whole idea: change one part, and the travel, the fit and the consequence all change with it — measured before anything is cut.'
                : m.state === 'past'
                  ? 'Overtravel is a result too: the same arithmetic tells you the pen went 1.25 mm too far. In a real assembly, that is a collision — caught here, on paper.'
                  : 'One millimetre short is also an answer. The measurement is exact, and the fix is a different part — not a different hope.'}
            </p>
            <div className="fe-cta-row">
              {primaryCta}
              <Link className="btn btn-secondary" to="/help">Help &amp; guides</Link>
            </div>
          </div>
          </div>

          <div className="fe-chapter-foot">
            <p className="fe-chapter-now" aria-hidden="true">
              {CHAPTERS[chapter].no} — {CHAPTERS[chapter].word}
            </p>
            <nav className="fe-chapter-jumps" aria-label="Chapters">
              {CHAPTERS.map((c, i) => (
                <button
                  key={c.p}
                  type="button"
                  className={i === chapter ? 'is-now' : undefined}
                  aria-current={i === chapter ? 'true' : undefined}
                  onClick={() => scrollToProgress(c.p)}
                >
                  {c.no} {c.word.replace('The ', '')}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* ---- camera region ---- */}
        <div className="fe-canvas-col">
          <div className="fe-canvas-wrap" ref={wrapRef}>
            {failed ? (
              <FallbackStill pitch={pitch} turns={turns} replayId={fbReplay} />
            ) : !ready ? (
              <p className="fe-loading" role="status">Preparing the plotter…</p>
            ) : null}
            <div style={{ display: showAnnos ? '' : 'none' }} aria-hidden="true">
              <div className="fe-anno" ref={annoPenRef}>Pen · on the ink</div>
              <div className="fe-anno" ref={annoScrewRef}>
                Lead screw · <b ref={annoScrewVRef}>1.00 mm fitted</b>
              </div>
              <div className="fe-anno" ref={annoNutRef}>Nut · matched pair</div>
            </div>
            <div className="fe-dim-label" ref={dimLabelRef} aria-hidden="true" style={{ display: 'none' }} />
            {orbitOn && !failed ? (
              <p className="fe-orbit-hint">Free orbit on — drag to look around · <b>Esc</b> exits inspection</p>
            ) : null}
          </div>

          {!failed ? (
            <div className={`fe-ruler${chapter >= 1 ? ' is-on' : ''}`} aria-hidden="true">
              <div className="fe-ruler-track">
                <div className="fe-ruler-fill" ref={rulerFillRef} />
              </div>
              <span className="fe-ruler-label">{mm(pitch)} / turn</span>
            </div>
          ) : null}

          {panelOpen ? (
            <aside className="fe-panel" id="fe-panel" aria-label="Assembly inspection">
              <div className="fe-panel-head">
                <p>Inspect Assembly</p>
                <button type="button" onClick={() => togglePanel(false)} aria-label="Close inspection">✕</button>
              </div>

              <section className="fe-panel-sec" aria-labelledby="fe-part-h">
                <h2 id="fe-part-h">{inspected.name}</h2>
                <p>{inspected.body}</p>
                <p className="fe-spec" dangerouslySetInnerHTML={{ __html: inspected.specHtml }} />
                <p className="fe-note">Click a component in the scene to inspect it.</p>
              </section>

              <section className="fe-panel-sec" aria-labelledby="fe-mech-h">
                <h3 id="fe-mech-h">Measurement</h3>
                <span className="lab" aria-hidden="true">
                  Programme <b>{mm(pitch)} × {turnsLabel(turns)} turns</b>
                </span>
                <dl className="fe-meas">
                  <div>
                    <dt>Planned travel</dt>
                    <dd>{mm(m.travelMm)}</dd>
                  </div>
                  <div>
                    <dt>Instantaneous</dt>
                    <dd ref={instantRef}>{mm(m.travelMm)}</dd>
                  </div>
                  <div>
                    <dt>Signed remaining</dt>
                    <dd className={m.state === 'short' ? 'warn' : undefined}>
                      {m.state === 'short' ? `${mm(m.signedGapMm)} short` : m.state === 'past' ? `${mm(-m.signedGapMm)} past` : '0.00 mm · on target'}
                    </dd>
                  </div>
                </dl>
                <label className="lab" htmlFor="fe-turns">
                  Turns <b>{turnsLabel(turns)}</b>
                </label>
                <input
                  id="fe-turns"
                  type="range"
                  min={0}
                  max={8}
                  step={0.25}
                  value={turns}
                  onChange={(e) => onTurns(parseFloat(e.target.value))}
                />
                {turns !== 4 ? (
                  <button type="button" className="fe-link-btn" onClick={() => onTurns(4)}>
                    Return to four turns
                  </button>
                ) : null}
                {overSheet ? (
                  <p className="fe-note">
                    At this travel the pen is drawn to the sheet edge; the measurement stays exact.
                  </p>
                ) : null}
                {!failed ? (
                  <p className="fe-note">
                    Keep 1.00&nbsp;mm and turn five times, or fit the matched 1.25&nbsp;mm pair — the
                    endpoint is the same, the drive is not.
                  </p>
                ) : null}
              </section>

              {!failed ? (
                <section className="fe-panel-sec" aria-labelledby="fe-view-h">
                  <h3 id="fe-view-h">View</h3>
                  <span className="fe-seg" role="group" aria-label="View mode">
                    <button type="button" aria-pressed={view === 'solid'} onClick={() => setView('solid')}>Solid</button>
                    <button type="button" aria-pressed={view === 'wireframe'} onClick={() => setView('wireframe')}>Wire</button>
                    <button type="button" aria-pressed={view === 'section'} onClick={() => setView('section')}>Section</button>
                  </span>
                  <label className="lab" htmlFor="fe-explode">
                    Exploded view <b ref={explodeValRef}>auto</b>
                  </label>
                  <input
                    id="fe-explode"
                    ref={explodeRangeRef}
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    defaultValue={0}
                    onChange={(e) => onExplode(parseInt(e.target.value, 10))}
                  />
                  <label className="fe-switch">
                    <input type="checkbox" checked={annotations} onChange={(e) => setAnnotations(e.target.checked)} />
                    Dimension labels
                  </label>
                  <label className="fe-switch">
                    <input type="checkbox" checked={orbitOn} onChange={(e) => onOrbit(e.target.checked)} />
                    Free orbit (drag + arrow keys)
                  </label>
                </section>
              ) : null}
            </aside>
          ) : null}
        </div>

        {/* ---- the decision: in the page, outside the inspector ---- */}
        <div className="fe-decision">
          <span className="lab" id="fe-pair-lab">Matched pair · {turnsLabel(turns)} turns</span>
          <span className="fe-seg" role="group" aria-labelledby="fe-pair-lab">
            <button type="button" aria-pressed={pitch === 1.0} onClick={() => onPair(1.0)}>
              1.00 mm pitch
            </button>
            <button type="button" aria-pressed={pitch === 1.25} onClick={() => onPair(1.25)}>
              1.25 mm pitch
            </button>
          </span>
          <button type="button" className="btn btn-primary fe-replay" onClick={handleReplay}>
            Replay {turnsLabel(turns)} turns
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleReset}
            disabled={pitch === 1 && turns === 4}
          >
            Reset
          </button>
          <p className="fe-result">
            <b>{mm(m.travelMm)}</b> travelled
            {turns !== 4 ? <span className="fe-result-prog"> ({mm(pitch)} × {turnsLabel(turns)})</span> : null}
            {' · '}
            {m.state === 'short' ? (
              <span className="fe-warn">{mm(m.signedGapMm)} short</span>
            ) : m.state === 'past' ? (
              <span className="fe-past">{mm(-m.signedGapMm)} past target</span>
            ) : (
              <span className="fe-closed">corner closed</span>
            )}
          </p>
          {overSheet ? (
            <p className="fe-result-note">Pen drawn to the sheet edge at this travel; measurement exact.</p>
          ) : null}
          <p className="sr-only" role="status" aria-live="polite">{announce}</p>
          <button
            type="button"
            className="fe-inspect-btn"
            ref={inspectBtnRef}
            aria-expanded={panelOpen}
            aria-controls="fe-panel"
            onClick={() => togglePanel()}
          >
            <span className="fe-dot" aria-hidden="true" />
            {panelOpen ? 'Close inspection' : 'Inspect Assembly'}
          </button>
        </div>
      </div>
    </div>
  );
}
