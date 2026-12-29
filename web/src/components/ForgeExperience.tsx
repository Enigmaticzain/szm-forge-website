import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import '../styles/forge.css';

/**
 * SZM Forge — signature homepage experience.
 *
 * A precision pen plotter draws the SZM monogram on warm drafting paper.
 * It stops exactly 1.00 mm short of closing the frame: the fitted screw
 * advances the pen 1.00 mm per turn and the programme calls for four turns,
 * while the final stroke needs 5.00 mm. The visitor can inspect the
 * assembly, discover the cause, and fit the matched 1.25 mm screw-and-nut
 * pair (or reprogramme five turns) to close the gap.
 *
 * Six cinematic stages are driven by scroll. The machine is the only
 * permanent presence: all technical information hides behind a single
 * "Inspect Assembly" action. Pen movement, bed travel and drawn ink are
 * one mechanically consistent chain — turns × pitch = travel, always.
 */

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

const STAGES = [
  { until: 0.17, no: 'Stage 01 / 06', word: 'The unfinished drawing', desc: 'Almost everything is drawn. One millimetre before the corner, the plotter stops. <b>Can you close a one-millimetre gap?</b>' },
  { until: 0.34, no: 'Stage 02 / 06', word: 'The mechanical cause', desc: 'The cause is in the drive. The fitted screw advances the pen <b>1.00 mm per turn</b> — the drawing needs 5.00 mm in four turns.' },
  { until: 0.52, no: 'Stage 03 / 06', word: 'The exploded assembly', desc: 'Bed, beam, carriage, screw and nut — every part on its own axis. <b>Drag to orbit; click a part to inspect it.</b>' },
  { until: 0.69, no: 'Stage 04 / 06', word: 'The measured movement', desc: 'Four turns, measured: <b>4.00 mm travelled, 1.00 mm still to go</b>. The gap is arithmetic, not mystery.' },
  { until: 0.85, no: 'Stage 05 / 06', word: 'The design modification', desc: 'Fit the matched <b>1.25 mm screw-and-nut pair</b> so four turns travel 5.00 mm — or keep 1.00 mm and turn five times.' },
  { until: 1.01, no: 'Stage 06 / 06', word: 'The completed machine', desc: 'The final stroke lands exactly on the corner. <b>One matched pair, one closed drawing</b> — the mark, finished.' },
] as const;

const STAGE_PS = [0, 0.18, 0.37, 0.55, 0.74, 0.92];
const FINAL_MM = 5.0; // final closing stroke, in drawing millimetres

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

const CAM = [
  { p: 0.0, pos: [3.1, 1.5, 3.4], tgt: [1.7, -0.7, -0.1] },
  { p: 0.18, pos: [3.3, 1.3, 3.1], tgt: [1.6, 0.25, 0.3] },
  { p: 0.37, pos: [5.6, 3.2, 6.6], tgt: [0, -0.2, 0] },
  { p: 0.56, pos: [0.4, 5.0, 5.6], tgt: [0.6, -0.7, 0] },
  { p: 0.74, pos: [4.4, 1.9, 4.8], tgt: [0.9, 0.15, 0.2] },
  { p: 0.92, pos: [6.4, 3.0, 8.2], tgt: [0, -0.35, 0] },
  { p: 1.0, pos: [6.1, 2.7, 8.4], tgt: [0, -0.35, 0] },
];

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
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
        ? g.createLinearGradient(x * cell, y * cell, x * cell, y * cell + cell)
        : g.createLinearGradient(x * cell, y * cell, x * cell + cell, y * cell);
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
    this.draw(FINAL_MM - 1); // opens stopped 1.00 mm short (4 turns × 1.00 mm)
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
    // fibre flecks
    for (let i = 0; i < 2600; i++) {
      g.fillStyle =
        Math.random() < 0.5 ? 'rgba(120,100,70,0.05)' : 'rgba(255,252,240,0.06)';
      g.fillRect(Math.random() * 1024, Math.random() * 676, 1.6, 1.6);
    }
    // drafting grid, 5 mm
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
    // crop ticks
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
    // centre marks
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
    g.strokeStyle = 'rgba(180,105,20,0.65)';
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
      // walk this stroke to `upto` millimetres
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
        // overshoot: the pen carries straight past the corner
        const last = stroke[stroke.length - 1];
        g.lineTo(Math.min(last[0] + (upto - len), DRAW_W - 0.4) * sx, last[1] * sy);
      }
      g.stroke();
      offset += len;
    });
    this.texture.needsUpdate = true;
  }
}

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

const DEFAULT_INSPECT: InspectState = {
  name: 'The pen plotter',
  body: 'A precision plotting machine, stopped one millimetre short of finishing its drawing. Click any component to inspect it — the screw, the nut and the pen are where the answer lives.',
  specHtml: 'Fitted pair <b>1.00 mm</b> · programme <b>4 turns</b> · stroke needs <b>5.00 mm</b>',
};

export function ForgeExperience() {
  const filmRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const [failed, setFailed] = useState(false);
  const [stageIdx, setStageIdx] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);
  const [pitch, setPitch] = useState(1.0);
  const [turns, setTurns] = useState(4);
  const [view, setView] = useState<ViewMode>('solid');
  const [annotations, setAnnotations] = useState(true);
  const [inspect, setInspect] = useState<InspectState>(DEFAULT_INSPECT);

  const live = useRef({ pitch: 1.0, turns: 4, manualExplode: false, annotations: true, panelOpen: false });
  const currentPart = useRef<THREE.Object3D | null>(null);
  const rebuildThreadRef = useRef<(() => void) | null>(null);
  const applyViewRef = useRef<((m: ViewMode) => void) | null>(null);
  const lastStageRef = useRef(-1);
  const hintHiddenRef = useRef(false);

  const roDoneRef = useRef<HTMLElement>(null);
  const roGapRef = useRef<HTMLElement>(null);
  const turnsValRef = useRef<HTMLElement>(null);
  const explodeRangeRef = useRef<HTMLInputElement>(null);
  const explodeValRef = useRef<HTMLElement>(null);
  const annoPenRef = useRef<HTMLDivElement>(null);
  const annoScrewRef = useRef<HTMLDivElement>(null);
  const annoScrewVRef = useRef<HTMLElement>(null);
  const annoNutRef = useRef<HTMLDivElement>(null);
  const annoGapRef = useRef<HTMLDivElement>(null);
  const annoGapVRef = useRef<HTMLElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);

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

  const hideHint = useCallback(() => {
    if (hintHiddenRef.current) return;
    hintHiddenRef.current = true;
    const h = hintRef.current;
    if (h) {
      h.style.opacity = '0';
      window.setTimeout(() => {
        h.style.display = 'none';
      }, 700);
    }
  }, []);

  const scrollToProgress = useCallback((p: number) => {
    const film = filmRef.current;
    if (!film) return;
    const top = film.offsetTop + p * (film.offsetHeight - window.innerHeight);
    window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, []);

  useEffect(() => {
    live.current.pitch = pitch;
    rebuildThreadRef.current?.();
    if (currentPart.current) applyPart(currentPart.current);
  }, [pitch, applyPart]);

  useEffect(() => {
    live.current.turns = turns;
    if (currentPart.current) applyPart(currentPart.current);
  }, [turns, applyPart]);

  useEffect(() => {
    live.current.annotations = annotations;
  }, [annotations]);

  useEffect(() => {
    live.current.panelOpen = panelOpen;
  }, [panelOpen]);

  useEffect(() => {
    applyViewRef.current?.(view);
  }, [view]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const stageEl = stageRef.current;
    const filmEl = filmRef.current;
    if (!wrap || !stageEl || !filmEl) return;
    const stageDiv: HTMLDivElement = stageEl;
    const filmDiv: HTMLDivElement = filmEl;
    const reduced = prefersReducedMotion();

    /* ---------- renderer ---------- */
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.localClippingEnabled = true;
    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute(
      'aria-label',
      'Interactive 3D pen plotter stopped 1 millimetre short of completing its drawing. Drag to orbit, click a component to inspect it, scroll to move through the six stages.',
    );
    wrap.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x080809, 18, 40);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    if ('environmentIntensity' in scene) scene.environmentIntensity = 0.75;

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 140);

    /* ---------- materials (visually distinct) ---------- */
    const brushed = brushedTexture();
    const MAT = {
      aluminium: new THREE.MeshPhysicalMaterial({ color: 0xb7bcc2, metalness: 0.88, roughness: 0.36, roughnessMap: brushed, envMapIntensity: 1.0 }),
      titanium: new THREE.MeshPhysicalMaterial({ color: 0x99a0a7, metalness: 1.0, roughness: 0.48, roughnessMap: brushed, envMapIntensity: 1.0 }),
      steel: new THREE.MeshPhysicalMaterial({ color: 0xd6dade, metalness: 1.0, roughness: 0.12, envMapIntensity: 1.25 }),
      steelDark: new THREE.MeshPhysicalMaterial({ color: 0x353a40, metalness: 0.88, roughness: 0.42, envMapIntensity: 0.85 }),
      bluedSteel: new THREE.MeshPhysicalMaterial({ color: 0x2c3138, metalness: 0.9, roughness: 0.3, envMapIntensity: 0.95 }),
      carbon: new THREE.MeshPhysicalMaterial({ map: carbonTexture(), color: 0xffffff, metalness: 0.15, roughness: 0.44, clearcoat: 0.65, clearcoatRoughness: 0.38, envMapIntensity: 0.85 }),
      amber: new THREE.MeshPhysicalMaterial({ color: 0xd9821e, metalness: 0.65, roughness: 0.32, envMapIntensity: 1.0 }),
      polymer: new THREE.MeshStandardMaterial({ color: 0x17181a, metalness: 0.15, roughness: 0.55 }),
      black: new THREE.MeshStandardMaterial({ color: 0x101112, metalness: 0.3, roughness: 0.65 }),
    };
    MAT.titanium.anisotropy = 0.7;
    MAT.aluminium.anisotropy = 0.4;
    const allMats: THREE.Material[] = Object.values(MAT);
    const matRecords = allMats.map((m) => {
      const rec = m as THREE.MeshPhysicalMaterial;
      return { mat: rec, color: rec.color.clone(), roughness: rec.roughness, metalness: rec.metalness };
    });
    const DRAW_COLOR = new THREE.Color(0x8794a8);

    /* ---------- studio lighting ---------- */
    const key = new THREE.DirectionalLight(0xfff1dd, 2.5);
    key.position.set(5, 8.5, 4);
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

    const rim = new THREE.SpotLight(0xc3d4ea, 55, 45, Math.PI / 5, 0.55, 1.6);
    rim.position.set(-7, 3.5, -6);
    scene.add(rim);
    scene.add(rim.target);

    const fill = new THREE.PointLight(0xffe3ba, 5, 22, 1.8);
    fill.position.set(-3.5, 1.0, 5.5);
    scene.add(fill);
    scene.add(new THREE.AmbientLight(0x2c3138, 0.55));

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
      new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.85 }),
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
    const edgeMats: THREE.LineBasicMaterial[] = [];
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
    const paperMat = new THREE.MeshStandardMaterial({ map: paper.texture, color: 0xffffff, metalness: 0.0, roughness: 0.94 });
    allMats.push(paperMat);
    const paperMesh = new THREE.Mesh(new THREE.PlaneGeometry(PAPER_W, PAPER_H), paperMat);
    paperMesh.rotation.x = -Math.PI / 2;
    paperMesh.position.y = -0.918;
    paperMesh.receiveShadow = true;
    bedG.add(paperMesh);
    /* bed ruler strip with tick marks */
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
    /* registration ring at the corner the pen must reach */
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
    const screwShaft = cylX(0.125, 6.1, MAT.steel, 36);
    screwSpin.add(screwShaft);
    const threadMesh = new THREE.Mesh(new THREE.BufferGeometry(), MAT.titanium);
    threadMesh.castShadow = true;
    screwSpin.add(threadMesh);
    /* handwheel on the same axis */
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
    const marker = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 16), MAT.amber));
    marker.position.set(0.1, 0.52, 0);
    wheel.add(marker);
    wheel.userData.part = {
      name: 'Handwheel',
      body: 'One full turn of this wheel is one turn of the screw — and exactly one pitch of pen travel. Count them, and the error explains itself.',
      spec: 'Machined aluminium · amber index mark',
    } satisfies PartInfo;
    screwSpin.userData.part = {
      name: 'Lead screw',
      body: 'The cause of the gap. This screw is pitched at 1.00 mm: four turns move the pen 4.00 mm. The drawing needs 5.00 mm in those four turns.',
      spec: () => 'Fitted pitch <b>' + live.current.pitch.toFixed(2) + ' mm</b> · single-start',
    } satisfies PartInfo;
    regExplode(screwSpin, [0, 0, 1.05]);

    function pitchVisual(): number {
      return live.current.pitch === 1.25 ? 0.44 : 0.352;
    }
    function rebuildThread() {
      const curve = new HelixCurve(-2.4, 2.35, 0.145, pitchVisual());
      const geo = new THREE.TubeGeometry(curve, 440, 0.038, 10, false);
      threadMesh.geometry.dispose();
      threadMesh.geometry = geo;
    }
    rebuildThread();
    rebuildThreadRef.current = rebuildThread;

    /* carriage + nut + pen (translates in X; does not spin) */
    const carriageG = new THREE.Group();
    machine.add(carriageG);
    const cBlock = rbox(0.92, 0.68, 0.62, MAT.steelDark, 0.06);
    cBlock.position.set(0, 0.42, 0.48);
    carriageG.add(cBlock);
    addEdges(carriageG, cBlock);
    const cCap = rbox(0.7, 0.13, 0.52, MAT.aluminium, 0.04);
    cCap.position.set(0, 0.82, 0.48);
    carriageG.add(cCap);
    ([-0.24, 0.24] as const).forEach((bx) => {
      ([-0.16, 0.16] as const).forEach((bz) => {
        const b = hexBolt(0.045, 0.055);
        b.position.set(bx, 0.91, 0.48 + bz);
        carriageG.add(b);
      });
    });
    const sliderShoe = rbox(0.72, 0.24, 0.34, MAT.titanium, 0.05);
    sliderShoe.position.set(0, 0.84, 0.08);
    carriageG.add(sliderShoe);
    const nutRing = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.075, 14, 36), MAT.amber));
    nutRing.rotation.y = Math.PI / 2;
    nutRing.position.set(0.18, 0.18, 0.42);
    carriageG.add(nutRing);
    /* pen arm + holder */
    carriageG.add(
      barBetween(new THREE.Vector3(0, 0.3, 0.42), new THREE.Vector3(0, -0.08, -0.14), 0.06, MAT.bluedSteel),
    );
    const fork = rbox(0.2, 0.34, 0.2, MAT.steelDark, 0.04);
    fork.position.set(0, -0.1, -0.16);
    carriageG.add(fork);
    carriageG.userData.part = {
      name: 'Carriage & nut',
      body: 'The amber ring is the nut, riding the screw. It is matched to the fitted 1.00 mm screw — which is precisely why the travel comes up 1.00 mm short.',
      spec: () => 'Nut pitch <b>' + live.current.pitch.toFixed(2) + ' mm</b> · matched pair',
    } satisfies PartInfo;
    regExplode(carriageG, [0, 0.25, 1.6]);

    /* the pen itself */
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
    const penTip = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.045, 0.22, 20), MAT.bluedSteel));
    penTip.position.y = 0.11;
    penG.add(penTip);
    const penTop = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14), MAT.amber));
    penTop.position.y = 1.09;
    penG.add(penTop);
    penG.userData.part = {
      name: 'Pen',
      body: 'A fine technical pen in a sprung holder. Where it stands on the sheet is the whole story — watch the corner it cannot quite reach.',
      spec: '0.35 mm line · sprung holder',
    } satisfies PartInfo;

    /* 3D gap dimension (geometry, shown in cause/measurement stages) */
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
      allMats.forEach((m) => {
        const rec = m as THREE.MeshPhysicalMaterial;
        if ('wireframe' in rec) rec.wireframe = wire;
        rec.clippingPlanes = section ? [clipPlane] : null;
        rec.clipShadows = section;
        rec.needsUpdate = true;
      });
    }
    applyViewRef.current = setView;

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

    /* ---------- orbit + inspect input ---------- */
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
      canvas.setPointerCapture(ev.pointerId);
    };
    const onPointerMove = (ev: PointerEvent) => {
      if (!dragging) return;
      const dx = ev.clientX - lastX;
      const dy = ev.clientY - lastY;
      lastX = ev.clientX;
      lastY = ev.clientY;
      yawOff = THREE.MathUtils.clamp(yawOff + dx * 0.005, -1.3, 1.3);
      pitchOff = THREE.MathUtils.clamp(pitchOff + dy * 0.003, -0.45, 0.75);
      if (Math.abs(ev.clientX - downX) + Math.abs(ev.clientY - downY) > 6) hideHint();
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
          hideHint();
        }
      }
    };
    const onPointerCancel = () => {
      dragging = false;
    };
    const onKeyDown = (ev: KeyboardEvent) => {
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
      el.style.left = ((_v.x * 0.5 + 0.5) * stageDiv.clientWidth).toFixed(1) + 'px';
      el.style.top = ((-_v.y * 0.5 + 0.5) * stageDiv.clientHeight).toFixed(1) + 'px';
    }

    /* ---------- resize ---------- */
    function resize() {
      const w = stageDiv.clientWidth;
      const h = stageDiv.clientHeight;
      if (w === 0 || h === 0) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize);

    /* ---------- choreography helpers ---------- */
    const _pos = new THREE.Vector3();
    const _tgt = new THREE.Vector3();
    const _off = new THREE.Vector3();
    function camAt(p: number) {
      let i = 0;
      while (i < CAM.length - 2 && p > CAM[i + 1].p) i++;
      const a = CAM[i];
      const b = CAM[i + 1];
      const t = smooth(THREE.MathUtils.clamp((p - a.p) / (b.p - a.p), 0, 1));
      _pos.set(
        a.pos[0] + (b.pos[0] - a.pos[0]) * t,
        a.pos[1] + (b.pos[1] - a.pos[1]) * t,
        a.pos[2] + (b.pos[2] - a.pos[2]) * t,
      );
      _tgt.set(
        a.tgt[0] + (b.tgt[0] - a.tgt[0]) * t,
        a.tgt[1] + (b.tgt[1] - a.tgt[1]) * t,
        a.tgt[2] + (b.tgt[2] - a.tgt[2]) * t,
      );
    }
    function stageExplode(p: number): number {
      if (p < 0.34) return 0;
      if (p < 0.40) return smooth((p - 0.34) / 0.06) * 0.9;
      if (p < 0.48) return 0.9;
      if (p < 0.55) return 0.9 * (1 - smooth((p - 0.48) / 0.07));
      return 0;
    }
    function drawingFactor(p: number): number {
      if (p <= 0.03) return 1;
      if (p >= 0.2) return 0;
      return 1 - smooth((p - 0.03) / 0.17);
    }
    const toWorldX = (mmX: number) => ((mmX / DRAW_W) - 0.5) * PAPER_W;
    const toWorldZ = (mmY: number) => ((mmY / DRAW_H) - 0.5) * PAPER_H;

    /* ---------- main loop ---------- */
    let raf = 0;
    let lastNow = performance.now();
    let currentTravel = live.current.pitch * live.current.turns; // opens stopped short
    let penLift = 0.13;
    function frame(now: number) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;
      const rect = filmDiv.getBoundingClientRect();
      const total = filmDiv.offsetHeight - window.innerHeight;
      const p = total > 0 ? THREE.MathUtils.clamp(-rect.top / total, 0, 1) : 0;

      let idx = STAGES.findIndex((s) => p < s.until);
      if (idx < 0) idx = STAGES.length - 1;
      if (idx !== lastStageRef.current) {
        lastStageRef.current = idx;
        setStageIdx(idx);
      }

      /* camera + user orbit offset */
      camAt(p);
      _off.copy(_pos).sub(_tgt);
      const sph = new THREE.Spherical().setFromVector3(_off);
      sph.theta += yawOff;
      sph.phi = THREE.MathUtils.clamp(sph.phi + pitchOff, 0.25, 1.45);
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
        if (it.obj === carriageG || it.obj === bedG) return; // handled below (dynamic axes)
        it.obj.position.copy(it.base).addScaledVector(it.dir, e);
      });

      /* pen travel: target from pitch × turns; measured-test cycle in stage 04 */
      const targetTravel = live.current.pitch * live.current.turns;
      let drawnFinal: number;
      let moving: boolean;
      if (idx === 3 && !reduced) {
        const cycle = (now % 3600) / 3600;
        if (cycle < 0.7) {
          drawnFinal = targetTravel * smooth(cycle / 0.7);
          moving = true;
        } else if (cycle < 0.85) {
          drawnFinal = targetTravel;
          moving = false;
        } else {
          drawnFinal = targetTravel * (1 - (cycle - 0.85) / 0.15);
          moving = false; // pen lifted while returning
        }
        currentTravel = drawnFinal;
      } else {
        const diff = targetTravel - currentTravel;
        const step = dt * 3.2;
        currentTravel += THREE.MathUtils.clamp(diff, -step, step);
        drawnFinal = currentTravel;
        moving = Math.abs(diff) > 0.01;
      }

      /* pen point along the final stroke (overshoot extends past the corner) */
      const penMmX = Math.min(42 + drawnFinal, DRAW_W - 0.4);
      const penPoint = pointInStroke(STROKES[STROKES.length - 1], Math.min(drawnFinal, FINAL_MM));
      const penX = toWorldX(drawnFinal <= FINAL_MM ? penPoint.x : penMmX);
      const bedZ = -toWorldZ(penPoint.y);
      const liftTarget = moving ? 0 : 0.13;
      penLift += (liftTarget - penLift) * (reduced ? 1 : Math.min(1, dt * 9));

      carriageG.position.set(penX, 0.25 * e, 1.6 * e);
      nutRing.position.x = 0.18 + 0.6 * e;
      penG.position.y = -0.92 + penLift;
      bedG.position.set(0, -0.55 * e, bedZ);
      paper.draw(drawnFinal);

      /* screw + wheel rotation: one full turn per pitch of travel */
      screwSpin.rotation.x = -(drawnFinal / live.current.pitch) * Math.PI * 2;

      /* section plane follows the carriage */
      clipPlane.constant = penX + 0.55;

      /* drawing → solid material blend */
      const d = drawingFactor(p);
      matRecords.forEach((r) => {
        if (r.mat === MAT.carbon) return;
        r.mat.color.copy(r.color).lerp(DRAW_COLOR, d * 0.7);
        r.mat.metalness = r.metalness + (0.08 - r.metalness) * d;
        r.mat.roughness = r.roughness + (0.88 - r.roughness) * d;
      });
      edgeMats.forEach((m) => {
        m.opacity = d * 0.9;
      });

      /* gap dimension geometry */
      const cornerX = toWorldX(47);
      const gap = FINAL_MM - drawnFinal;
      const showDim = idx === 0 || idx === 1 || idx === 3 || live.current.panelOpen;
      dimLine.visible = showDim && Math.abs(gap) > 0.02;
      if (dimLine.visible) {
        if (gap > 0) updateDim(penX, cornerX);
        else updateDim(cornerX, penX);
      }
      targetMat.opacity = gap > 0.02 ? 0.9 : 0;

      /* panel readouts (only exist while the panel is open) */
      if (roDoneRef.current) roDoneRef.current.textContent = drawnFinal.toFixed(2) + ' mm';
      if (roGapRef.current) {
        if (Math.abs(gap) <= 0.02) {
          roGapRef.current.textContent = 'Corner met — drawing closed';
          roGapRef.current.classList.remove('warn');
        } else if (gap > 0) {
          roGapRef.current.textContent = 'Gap remaining ' + gap.toFixed(2) + ' mm';
          roGapRef.current.classList.add('warn');
        } else {
          roGapRef.current.textContent = 'Overshoot ' + (-gap).toFixed(2) + ' mm past the corner';
          roGapRef.current.classList.add('warn');
        }
      }
      if (turnsValRef.current) {
        turnsValRef.current.textContent =
          idx === 3 && !reduced && live.current.turns !== drawnFinal / live.current.pitch
            ? (drawnFinal / live.current.pitch).toFixed(1) + '′'
            : live.current.turns.toFixed(1);
      }

      if (boxHelper && currentPart.current) {
        try {
          boxHelper.update();
        } catch {
          /* mid-rebuild; ignore */
        }
      }

      renderer.render(scene, camera);

      /* annotations only while inspecting */
      if (live.current.panelOpen && live.current.annotations) {
        project(annoPenRef.current, penX, -0.15, 0);
        project(annoScrewRef.current, -1.6, 0.55, 0.42 + 1.05 * e);
        project(annoNutRef.current, penX + 0.55, 0.45, 0.42 + 1.6 * e);
        project(annoGapRef.current, (penX + cornerX) / 2, -0.82, 0.05);
        if (annoScrewVRef.current) annoScrewVRef.current.textContent = live.current.pitch.toFixed(2) + ' mm fitted';
        if (annoGapVRef.current) {
          annoGapVRef.current.textContent =
            Math.abs(gap) <= 0.02 ? 'closed' : gap > 0 ? gap.toFixed(2) + ' mm gap' : 'overshoot';
        }
      }
    }
    raf = requestAnimationFrame(frame);

    /* ---------- cleanup ---------- */
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      canvas.removeEventListener('keydown', onKeyDown);
      rebuildThreadRef.current = null;
      applyViewRef.current = null;
      if (boxHelper) {
        scene.remove(boxHelper);
        boxHelper.geometry.dispose();
      }
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
      });
      allMats.forEach((m) => {
        const rec = m as THREE.MeshPhysicalMaterial;
        rec.map?.dispose();
        rec.roughnessMap?.dispose();
        m.dispose();
      });
      edgeMats.forEach((m) => m.dispose());
      dimGeo.dispose();
      paper.texture.dispose();
      pmrem.dispose();
      renderer.dispose();
      try {
        const ext = renderer.getContext().getExtension('WEBGL_lose_context');
        ext?.loseContext();
      } catch {
        /* already gone */
      }
      canvas.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onPair = (v: number) => {
    live.current.pitch = v;
    setPitch(v);
  };
  const onTurns = (v: number) => {
    live.current.turns = v;
    setTurns(v);
  };
  const onExplode = (v: number) => {
    live.current.manualExplode = true;
    if (explodeValRef.current) explodeValRef.current.textContent = v + '%';
  };
  const onAnnotations = (checked: boolean) => {
    live.current.annotations = checked;
    setAnnotations(checked);
  };
  const togglePanel = () => {
    setPanelOpen((open) => {
      live.current.panelOpen = !open;
      return !open;
    });
    hideHint();
  };

  if (failed) {
    return (
      <div className="fe-fallback">
        <p className="k">SZM Forge — the pen plotter</p>
        <h1>Can you close a one-millimetre gap?</h1>
        <p>
          The interactive 3D plotter could not start on this device (WebGL is unavailable or
          disabled). The same problem is worked on paper below: the closing stroke needs 5.00 mm,
          and four turns of the fitted 1.00 mm screw travel only 4.00 mm — leaving the corner
          exactly 1.00 mm short.
        </p>
      </div>
    );
  }

  const stage = STAGES[stageIdx];
  const showAnnos = panelOpen && annotations;

  return (
    <div className="fe-film" ref={filmRef}>
      <div className="fe-stage" ref={stageRef}>
        <div className="fe-canvas-wrap" ref={wrapRef} />

        <div style={{ display: showAnnos ? '' : 'none' }} aria-hidden="true">
          <div className="fe-anno" ref={annoPenRef}>Pen · drawing</div>
          <div className="fe-anno" ref={annoScrewRef}>
            Lead screw · <b ref={annoScrewVRef}>1.00 mm fitted</b>
          </div>
          <div className="fe-anno" ref={annoNutRef}>Nut · matched pair</div>
          <div className="fe-anno fe-dimline" ref={annoGapRef}>
            Final stroke · <b ref={annoGapVRef}>1.00 mm gap</b>
          </div>
        </div>

        <div className="fe-stage-nav">
          <p className="fe-scene-label">
            Pen plotter <b>LM-01</b>
          </p>
          <nav aria-label="Stages">
            {STAGE_PS.map((p, i) => (
              <button
                key={p}
                type="button"
                className={i === stageIdx ? 'is-now' : undefined}
                onClick={() => scrollToProgress(p)}
              >
                <b>0{i + 1}</b>
                {STAGES[i].word.replace('The ', '')}
              </button>
            ))}
          </nav>
        </div>

        <p className="fe-scroll-cue">Scroll — one millimetre at a time</p>

        <div className="fe-stage-title" aria-live="polite">
          <p className="no">{stage.no}</p>
          <h1>{stage.word}</h1>
          <p dangerouslySetInnerHTML={{ __html: stage.desc }} />
        </div>

        <nav className="fe-rail" aria-label="Stage progress">
          {STAGE_PS.map((p, i) => (
            <button
              key={p}
              type="button"
              className={i === stageIdx ? 'is-now' : undefined}
              onClick={() => scrollToProgress(p)}
              aria-label={'Go to stage ' + (i + 1) + ': ' + STAGES[i].word}
            >
              0{i + 1}
            </button>
          ))}
        </nav>

        <p className="fe-hint" ref={hintRef}>
          Drag to orbit · Click a part · <b>Scroll to run the film</b>
        </p>

        <button
          type="button"
          className="fe-inspect-btn"
          aria-expanded={panelOpen}
          aria-controls="fe-panel"
          onClick={togglePanel}
        >
          <span className="fe-dot" aria-hidden="true" />
          {panelOpen ? 'Close inspection' : 'Inspect Assembly'}
        </button>

        {panelOpen ? (
          <aside className="fe-panel" id="fe-panel" aria-label="Assembly inspection">
            <div className="fe-panel-head">
              <p>Inspect Assembly</p>
              <button type="button" onClick={togglePanel} aria-label="Close inspection">
                ✕
              </button>
            </div>

            <section className="fe-panel-sec" aria-labelledby="fe-part-h">
              <h2 id="fe-part-h">{inspect.name}</h2>
              <p>{inspect.body}</p>
              <p className="fe-spec" dangerouslySetInnerHTML={{ __html: inspect.specHtml }} />
            </section>

            <section className="fe-panel-sec" aria-labelledby="fe-mech-h">
              <h3 id="fe-mech-h">The change</h3>
              <span className="lab" id="fe-pair-lab">Screw-and-nut pair</span>
              <span className="fe-seg" role="group" aria-labelledby="fe-pair-lab">
                <button type="button" aria-pressed={pitch === 1.0} onClick={() => onPair(1.0)}>
                  1.00 mm pair
                </button>
                <button type="button" aria-pressed={pitch === 1.25} onClick={() => onPair(1.25)}>
                  1.25 mm pair
                </button>
              </span>
              <label className="lab" htmlFor="fe-turns">
                Turns <b ref={turnsValRef}>4.0</b>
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
              <dl className="fe-meas">
                <div>
                  <dt>Pen completed</dt>
                  <dd ref={roDoneRef}>4.00 mm</dd>
                </div>
                <div>
                  <dt>Final stroke</dt>
                  <dd ref={roGapRef} className="warn">Gap remaining 1.00 mm</dd>
                </div>
              </dl>
              <p className="fe-note">
                The stroke needs 5.00 mm. Four turns of the matched 1.25 mm pair travel exactly
                that — watch the pen close the corner.
              </p>
            </section>

            <section className="fe-panel-sec" aria-labelledby="fe-view-h">
              <h3 id="fe-view-h">View</h3>
              <span className="fe-seg" role="group" aria-label="View mode">
                <button type="button" aria-pressed={view === 'solid'} onClick={() => setView('solid')}>
                  Solid
                </button>
                <button type="button" aria-pressed={view === 'wireframe'} onClick={() => setView('wireframe')}>
                  Wire
                </button>
                <button type="button" aria-pressed={view === 'section'} onClick={() => setView('section')}>
                  Section
                </button>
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
                <input type="checkbox" checked={annotations} onChange={(e) => onAnnotations(e.target.checked)} />
                Dimensions
              </label>
            </section>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
