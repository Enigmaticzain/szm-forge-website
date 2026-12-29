import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import '../styles/forge.css';

/**
 * SZM Forge — cinematic homepage experience (Direction B, evolved).
 *
 * A real-time Three.js lead-screw demonstrator: engineering drawings resolve
 * into solid PBR geometry, components assemble, the mechanism simulates,
 * and the visitor can orbit, explode, section and re-parameterise it.
 * Scrolling drives six stages; the control deck is always available.
 *
 * The arithmetic shown is exact (travel = pitch × starts × turns); the
 * geometry is scaled for legibility and labelled as illustrative.
 *
 * Everything functional (routes, auth, billing, support) lives outside this
 * component and is unchanged — this is purely the presentation layer.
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
  { until: 0.17, no: 'Stage 01 / 06', word: 'Concept', desc: 'It begins as a drawing. <b>Dimension lines, centre marks, thread profiles</b> — the idea, before it is metal.' },
  { until: 0.34, no: 'Stage 02 / 06', word: 'Design', desc: 'The sketch resolves into <b>solid geometry</b>. Lines thicken into machined aluminium, titanium and steel.' },
  { until: 0.52, no: 'Stage 03 / 06', word: 'Assembly', desc: 'Components travel home on their own axes — <b>bearings seat, rails register, the wheel finds the shaft</b>.' },
  { until: 0.69, no: 'Stage 04 / 06', word: 'Simulation', desc: 'Turn the input and the mechanism answers: <b>one turn, one pitch of travel</b>. Consequences you can watch.' },
  { until: 0.85, no: 'Stage 05 / 06', word: 'Intelligence', desc: 'Change one parameter and the consequences follow: <b>travel changes, and a mismatched nut refuses to engage</b>.' },
  { until: 1.01, no: 'Stage 06 / 06', word: 'Creation', desc: 'The completed machine, wide and still. <b>Your designs stay on your workstation</b> — this is where they start.' },
] as const;

const STAGE_PS = [0, 0.18, 0.37, 0.55, 0.74, 0.92];
const NUT_PITCH = 1.25;
const TRAV_START_X = -1.85;

const CAM = [
  { p: 0.0, pos: [2.3, 1.05, 3.1], tgt: [-0.3, 0.0, 0] },
  { p: 0.18, pos: [4.6, 2.4, 5.2], tgt: [0, -0.05, 0] },
  { p: 0.37, pos: [5.5, 2.1, 6.3], tgt: [0, -0.1, 0] },
  { p: 0.56, pos: [1.0, 1.5, 6.9], tgt: [-0.2, -0.05, 0] },
  { p: 0.74, pos: [3.1, 1.05, 3.7], tgt: [1.15, 0.0, 0] },
  { p: 0.92, pos: [6.7, 2.9, 7.7], tgt: [0, -0.15, 0] },
  { p: 1.0, pos: [6.3, 2.55, 8.0], tgt: [0, -0.15, 0] },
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

/* ---------- procedural textures (original, generated in-browser) ---------- */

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
  t.repeat.set(16, 2);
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
  for (let i = 0; i < 1600; i++) {
    const y = Math.random() * 256;
    const v = 110 + Math.random() * 90;
    g.strokeStyle =
      'rgba(' + Math.round(v) + ',' + Math.round(v) + ',' + Math.round(v) + ',' + (0.12 + Math.random() * 0.25) + ')';
    g.lineWidth = Math.random() < 0.85 ? 1 : 2;
    const x = Math.random() * 256;
    const len = 20 + Math.random() * 120;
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

function nameplateTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#101214';
  g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = '#e8930c';
  g.lineWidth = 5;
  g.strokeRect(14, 14, 996, 228);
  g.textBaseline = 'middle';
  g.fillStyle = '#d7dce1';
  g.font = '700 84px Oswald, "Arial Narrow", sans-serif';
  g.fillText('SZM FORGE', 48, 104);
  g.fillStyle = '#8d949d';
  g.font = '500 44px "IBM Plex Mono", monospace';
  g.fillText('LM-01 · CONCEPT MODULE · DRAWN TO MEASURE', 50, 196);
  g.fillStyle = '#e8930c';
  g.fillRect(48, 140, 120, 8);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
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
  name: 'The module',
  body: 'A bench-top lead-screw module — the machine SZM Forge exists to help you design. Click any component to inspect it. Drag to orbit; scroll to direct the camera.',
  specHtml: 'Geometry scaled for legibility · <b>arithmetic exact</b>',
};

export function ForgeExperience() {
  const filmRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const [failed, setFailed] = useState(false);
  const [stageIdx, setStageIdx] = useState(0);
  const [pitch, setPitch] = useState(1.25);
  const [turns, setTurns] = useState(4);
  const [view, setView] = useState<ViewMode>('solid');
  const [annotations, setAnnotations] = useState(true);
  const [inspect, setInspect] = useState<InspectState>(DEFAULT_INSPECT);

  /* live values read by the render loop without re-rendering */
  const live = useRef({ pitch: 1.25, turns: 4, manualExplode: false, annotations: true });
  const currentPart = useRef<THREE.Object3D | null>(null);
  const rebuildThreadRef = useRef<(() => void) | null>(null);
  const applyViewRef = useRef<((m: ViewMode) => void) | null>(null);
  const lastStageRef = useRef(-1);

  /* direct-DOM refs updated inside the RAF loop */
  const roTravelRef = useRef<HTMLSpanElement>(null);
  const roStateRef = useRef<HTMLDivElement>(null);
  const turnsValRef = useRef<HTMLElement>(null);
  const explodeRangeRef = useRef<HTMLInputElement>(null);
  const explodeValRef = useRef<HTMLElement>(null);
  const annoScrewRef = useRef<HTMLDivElement>(null);
  const annoTravellerRef = useRef<HTMLDivElement>(null);
  const annoTravellerVRef = useRef<HTMLElement>(null);
  const annoWheelRef = useRef<HTMLDivElement>(null);
  const annoBearingRef = useRef<HTMLDivElement>(null);
  const annoDimRef = useRef<HTMLDivElement>(null);
  const annoDimVRef = useRef<HTMLElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const hintHiddenRef = useRef(false);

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
    const reduced = prefersReducedMotion();
    const top = film.offsetTop + p * (film.offsetHeight - window.innerHeight);
    window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
  }, []);

  /* keep deck state and loop state in sync; refresh dynamic part specs */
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
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.localClippingEnabled = true;
    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute(
      'aria-label',
      'Interactive 3D lead-screw module. Drag to orbit the camera, click a component to inspect it, scroll to move through the six stages.',
    );
    wrap.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x070708, 16, 34);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    if ('environmentIntensity' in scene) scene.environmentIntensity = 0.85;

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);

    /* ---------- materials ---------- */
    const brushed = brushedTexture();
    const MAT = {
      aluminium: new THREE.MeshPhysicalMaterial({ color: 0xb9bec4, metalness: 0.9, roughness: 0.38, roughnessMap: brushed, envMapIntensity: 1.0 }),
      titanium: new THREE.MeshPhysicalMaterial({ color: 0x969da5, metalness: 1.0, roughness: 0.5, roughnessMap: brushed, envMapIntensity: 1.05 }),
      steel: new THREE.MeshPhysicalMaterial({ color: 0xd3d7db, metalness: 1.0, roughness: 0.14, envMapIntensity: 1.2 }),
      steelDark: new THREE.MeshPhysicalMaterial({ color: 0x3b4046, metalness: 0.9, roughness: 0.36, envMapIntensity: 0.9 }),
      carbon: new THREE.MeshPhysicalMaterial({ map: carbonTexture(), color: 0xffffff, metalness: 0.15, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.35, envMapIntensity: 0.9 }),
      amber: new THREE.MeshPhysicalMaterial({ color: 0xd9821e, metalness: 0.65, roughness: 0.3, envMapIntensity: 1.0 }),
      black: new THREE.MeshStandardMaterial({ color: 0x17181a, metalness: 0.4, roughness: 0.6 }),
    };
    MAT.titanium.anisotropy = 0.6;
    const allMats: THREE.Material[] = Object.values(MAT);
    const matRecords = allMats.map((m) => {
      const rec = m as THREE.MeshPhysicalMaterial;
      return { mat: rec, color: rec.color.clone(), roughness: rec.roughness, metalness: rec.metalness };
    });
    const DRAW_COLOR = new THREE.Color(0x7e8ca3);

    /* ---------- lights ---------- */
    const key = new THREE.DirectionalLight(0xfff2e0, 2.6);
    key.position.set(5, 8, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -6;
    key.shadow.camera.right = 6;
    key.shadow.camera.top = 5;
    key.shadow.camera.bottom = -4;
    key.shadow.camera.far = 30;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    scene.add(key);

    const rim = new THREE.SpotLight(0xbfd0e6, 60, 40, Math.PI / 5, 0.5, 1.6);
    rim.position.set(-7, 3.5, -6);
    scene.add(rim);
    scene.add(rim.target);

    const fill = new THREE.PointLight(0xffe2b8, 6, 20, 1.8);
    fill.position.set(-3, 1.2, 5);
    scene.add(fill);
    scene.add(new THREE.AmbientLight(0x30363e, 0.5));

    /* ---------- floor ---------- */
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.MeshStandardMaterial({ color: 0x0a0b0c, metalness: 0.1, roughness: 0.92 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.36;
    floor.receiveShadow = true;
    scene.add(floor);
    allMats.push(floor.material as THREE.Material);

    /* ---------- helpers ---------- */
    const explodables: { obj: THREE.Object3D; base: THREE.Vector3; dir: THREE.Vector3 }[] = [];
    function regExplode(obj: THREE.Object3D, dir: [number, number, number]) {
      explodables.push({ obj, base: obj.position.clone(), dir: new THREE.Vector3(...dir) });
    }
    function shadowed<T extends THREE.Mesh>(mesh: T): T {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    }
    const edgeMats: THREE.LineBasicMaterial[] = [];
    function addEdges(parent: THREE.Object3D, mesh: THREE.Mesh) {
      const geo = new THREE.EdgesGeometry(mesh.geometry, 32);
      const mat = new THREE.LineBasicMaterial({ color: 0xd9e2ee, transparent: true, opacity: 0 });
      const lines = new THREE.LineSegments(geo, mat);
      lines.position.copy(mesh.position);
      lines.rotation.copy(mesh.rotation);
      lines.scale.copy(mesh.scale);
      parent.add(lines);
      edgeMats.push(mat);
    }
    function hexBolt(r: number, h: number, mat: THREE.Material = MAT.steelDark): THREE.Mesh {
      return shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 6), mat));
    }

    /* ---------- the module ---------- */
    const module3d = new THREE.Group();
    scene.add(module3d);

    const baseG = new THREE.Group();
    baseG.position.set(0, -1.05, 0);
    const base = shadowed(new THREE.Mesh(new RoundedBoxGeometry(7.0, 0.34, 2.1, 3, 0.05), MAT.aluminium));
    baseG.add(base);
    addEdges(baseG, base);
    const plateMat = new THREE.MeshStandardMaterial({ map: nameplateTexture(), metalness: 0.3, roughness: 0.5 });
    allMats.push(plateMat);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.625), plateMat);
    plate.position.set(-1.4, 0, 1.056);
    baseG.add(plate);
    baseG.userData.part = {
      name: 'Base plate',
      body: 'Machined aluminium datum for the whole module. Every other component registers against this face.',
      spec: 'Datum A · ground reference',
    } satisfies PartInfo;
    module3d.add(baseG);
    regExplode(baseG, [0, -0.55, 0]);

    [-1, 1].forEach((s) => {
      const p = shadowed(new THREE.Mesh(new RoundedBoxGeometry(6.7, 0.52, 0.09, 2, 0.03), MAT.carbon));
      p.position.set(0, -0.72, s * 1.12);
      p.userData.part = {
        name: 'Carbon side panel',
        body: 'Woven carbon-fibre trim over the base edge — stiff, light, and honest about being decoration.',
        spec: '2×2 twill · clearcoat',
      } satisfies PartInfo;
      module3d.add(p);
      regExplode(p, [0, 0, s * 1.25]);
    });

    function bearingBlock(x: number): THREE.Group {
      const g = new THREE.Group();
      g.position.set(x, -0.24, 0);
      const block = shadowed(new THREE.Mesh(new RoundedBoxGeometry(0.58, 1.32, 1.18, 3, 0.05), MAT.titanium));
      g.add(block);
      addEdges(g, block);
      const boss = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.66, 40), MAT.steelDark));
      boss.rotation.z = Math.PI / 2;
      boss.position.set(0, 0.24, 0);
      g.add(boss);
      const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.7, 32), MAT.black);
      bore.rotation.z = Math.PI / 2;
      bore.position.set(0, 0.24, 0);
      g.add(bore);
      ([-0.19, 0.19] as const).forEach((bx) => {
        ([-0.42, 0.42] as const).forEach((by) => {
          ([-0.6, 0.6] as const).forEach((bz) => {
            const b = hexBolt(0.055, 0.07);
            b.position.set(bx, by, bz);
            b.rotation.x = Math.PI / 2;
            g.add(b);
          });
        });
      });
      g.userData.part = {
        name: 'Bearing block',
        body: 'Brushed-titanium upright carrying the screw on a single bearing. The shaft turns; the block does not.',
        spec: 'Shaft centreline · y = 0 datum',
      } satisfies PartInfo;
      module3d.add(g);
      return g;
    }
    regExplode(bearingBlock(-2.72), [-1.0, 0, 0]);
    regExplode(bearingBlock(2.42), [1.0, 0, 0]);

    const housingG = new THREE.Group();
    housingG.position.set(-3.35, 0, 0);
    const housing = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.85, 40), MAT.steelDark));
    housing.rotation.z = Math.PI / 2;
    housingG.add(housing);
    [-0.28, 0, 0.28].forEach((dx) => {
      const fin = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.035, 10, 40), MAT.black));
      fin.rotation.y = Math.PI / 2;
      fin.position.x = dx;
      housingG.add(fin);
    });
    const cap = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.16, 40), MAT.carbon));
    cap.rotation.z = Math.PI / 2;
    cap.position.x = -0.5;
    housingG.add(cap);
    housingG.userData.part = {
      name: 'End housing',
      body: 'Steel drive-end housing with cooling fins. In the finished machine this is where the motor or handwheel lives.',
      spec: 'Steel · finned',
    } satisfies PartInfo;
    module3d.add(housingG);
    regExplode(housingG, [-1.9, 0, 0]);

    [-1, 1].forEach((s) => {
      const rail = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 5.5, 28), MAT.steel));
      rail.rotation.z = Math.PI / 2;
      rail.position.set(-0.1, -0.54, s * 0.44);
      rail.userData.part = {
        name: 'Guide rail',
        body: 'Polished steel shaft the traveller rides on. The screw decides how far; the rails decide that it travels straight.',
        spec: 'Ø 0.17 · polished steel',
      } satisfies PartInfo;
      module3d.add(rail);
      regExplode(rail, [0, 0, s * 0.95]);
    });

    /* lead screw */
    const screwSpin = new THREE.Group();
    module3d.add(screwSpin);
    const shaft = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 5.9, 36), MAT.steel));
    shaft.rotation.z = Math.PI / 2;
    shaft.position.x = -0.05;
    screwSpin.add(shaft);
    const threadMesh = new THREE.Mesh(new THREE.BufferGeometry(), MAT.titanium);
    threadMesh.castShadow = true;
    screwSpin.add(threadMesh);
    screwSpin.userData.part = {
      name: 'Lead screw',
      body: 'The heart of the example. One turn advances the nut by exactly one pitch — change the pitch and the thread itself is redrawn.',
      spec: () => 'Pitch <b>' + live.current.pitch.toFixed(2) + ' mm</b> · single-start · illustrative',
    } satisfies PartInfo;

    function pitchVisual(): number {
      return live.current.pitch === 1.25 ? 0.42 : 0.336;
    }
    function rebuildThread() {
      const curve = new HelixCurve(-2.35, 2.05, 0.185, pitchVisual());
      const geo = new THREE.TubeGeometry(curve, 420, 0.045, 10, false);
      threadMesh.geometry.dispose();
      threadMesh.geometry = geo;
    }
    rebuildThread();
    rebuildThreadRef.current = rebuildThread;

    /* traveller + nut */
    const travellerG = new THREE.Group();
    module3d.add(travellerG);
    const tBlock = shadowed(new THREE.Mesh(new RoundedBoxGeometry(0.98, 0.8, 1.04, 3, 0.06), MAT.steelDark));
    travellerG.add(tBlock);
    addEdges(travellerG, tBlock);
    const tCap = shadowed(new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.14, 0.8, 2, 0.04), MAT.aluminium));
    tCap.position.y = 0.47;
    travellerG.add(tCap);
    const nutRing = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.07, 14, 36), MAT.amber));
    nutRing.rotation.y = Math.PI / 2;
    nutRing.position.x = 0.52;
    travellerG.add(nutRing);
    [-1, 1].forEach((s) => {
      const shoe = shadowed(new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.3, 0.34, 2, 0.05), MAT.titanium));
      shoe.position.set(0, -0.54, s * 0.44);
      travellerG.add(shoe);
    });
    ([-0.28, 0.28] as const).forEach((bx) => {
      ([-0.3, 0.3] as const).forEach((bz) => {
        const b = hexBolt(0.05, 0.06);
        b.position.set(bx, 0.55, bz);
        travellerG.add(b);
      });
    });
    travellerG.userData.part = {
      name: 'Traveller & nut',
      body: 'The block that moves. Its amber ring is the nut — it only engages a screw of the same pitch, which is the entire lesson of the example.',
      spec: () => 'Travel <b>' + (live.current.pitch * live.current.turns).toFixed(1) + ' mm</b> · nut fixed at 1.25 mm',
    } satisfies PartInfo;

    /* handwheel */
    const wheelSpin = new THREE.Group();
    module3d.add(wheelSpin);
    {
      const ext = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.75, 28), MAT.steel));
      ext.rotation.z = Math.PI / 2;
      ext.position.x = 3.05;
      wheelSpin.add(ext);
      const rimT = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 16, 56), MAT.aluminium));
      rimT.rotation.y = Math.PI / 2;
      rimT.position.x = 3.5;
      wheelSpin.add(rimT);
      for (let i = 0; i < 4; i++) {
        const sp = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.16, 14), MAT.titanium));
        sp.position.x = 3.5;
        sp.rotation.x = (i * Math.PI) / 2;
        wheelSpin.add(sp);
      }
      const hub = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 28), MAT.steelDark));
      hub.rotation.z = Math.PI / 2;
      hub.position.x = 3.5;
      wheelSpin.add(hub);
      const marker = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 16), MAT.amber));
      marker.position.set(3.62, 0.62, 0);
      wheelSpin.add(marker);
    }
    wheelSpin.userData.part = {
      name: 'Handwheel',
      body: 'Your input. Every turn of this wheel is one turn of the screw — and one pitch of travel for the traveller.',
      spec: 'Machined aluminium · amber index',
    } satisfies PartInfo;

    /* base fasteners */
    ([-3.2, 3.2] as const).forEach((bx) => {
      ([-0.85, 0.85] as const).forEach((bz) => {
        const b = hexBolt(0.09, 0.1);
        b.position.set(bx, -0.84, bz);
        module3d.add(b);
      });
    });

    /* 3D travel dimension */
    const dimGeo = new THREE.BufferGeometry();
    dimGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3));
    const dimLine = new THREE.LineSegments(
      dimGeo,
      new THREE.LineBasicMaterial({ color: 0xe8930c, transparent: true, opacity: 0.9 }),
    );
    dimLine.frustumCulled = false;
    module3d.add(dimLine);
    function updateDim(travX: number) {
      const pos = dimGeo.attributes.position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      const y = -1.02;
      const z = 0.88;
      arr[0] = TRAV_START_X; arr[1] = y; arr[2] = z;
      arr[3] = travX; arr[4] = y; arr[5] = z;
      arr[6] = TRAV_START_X; arr[7] = y - 0.14; arr[8] = z;
      arr[9] = TRAV_START_X; arr[10] = y + 0.14; arr[11] = z;
      arr[12] = travX; arr[13] = y - 0.14; arr[14] = z;
      arr[15] = travX; arr[16] = y + 0.14; arr[17] = z;
      pos.needsUpdate = true;
    }

    /* ---------- view modes ---------- */
    const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
    function setView(mode: ViewMode) {
      const wire = mode === 'wireframe';
      const section = mode === 'section';
      allMats.forEach((m) => {
        const rec = m as THREE.MeshPhysicalMaterial;
        rec.wireframe = wire;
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
      const hits = raycaster.intersectObject(module3d, true);
      for (const hit of hits) {
        let o: THREE.Object3D | null = hit.object;
        while (o && !(o.userData.part as PartInfo | undefined)) o = o.parent;
        if (o) return o;
      }
      return null;
    }

    /* ---------- pointer orbit / inspect ---------- */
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

    /* ---------- annotations ---------- */
    const _v = new THREE.Vector3();
    function project(el: HTMLDivElement | null, x: number, y: number, z: number) {
      if (!el) return;
      _v.set(x, y, z).project(camera);
      if (_v.z > 1 || _v.z < -1) {
        el.style.display = 'none';
        return;
      }
      const w = stageDiv.clientWidth;
      const h = stageDiv.clientHeight;
      el.style.display = '';
      el.style.left = ((_v.x * 0.5 + 0.5) * w).toFixed(1) + 'px';
      el.style.top = ((-_v.y * 0.5 + 0.5) * h).toFixed(1) + 'px';
    }
    function updateAnnotations(travX: number, travelMm: number) {
      project(annoScrewRef.current, -1.55, 0.42, 0);
      project(annoTravellerRef.current, travX, 0.78, 0);
      project(annoWheelRef.current, 3.5, 0.85, 0);
      project(annoBearingRef.current, -2.72, 0.75, 0);
      project(annoDimRef.current, (TRAV_START_X + travX) / 2, -1.02, 0.88);
      if (annoTravellerVRef.current) annoTravellerVRef.current.textContent = travelMm.toFixed(1) + ' mm';
      if (annoDimVRef.current) annoDimVRef.current.textContent = travelMm.toFixed(1) + ' mm';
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

    /* ---------- camera + stage helpers ---------- */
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
      if (p < 0.18) return 0.25 + (p / 0.18) * 0.55;
      if (p < 0.37) return 0.8;
      if (p < 0.55) return 0.8 * (1 - (p - 0.37) / 0.18);
      return 0;
    }
    function drawingFactor(p: number): number {
      if (p <= 0.03) return 1;
      if (p >= 0.2) return 0;
      return 1 - smooth((p - 0.03) / 0.17);
    }

    /* ---------- main loop ---------- */
    let raf = 0;
    function frame(now: number) {
      raf = requestAnimationFrame(frame);
      const rect = filmDiv.getBoundingClientRect();
      const total = filmDiv.offsetHeight - window.innerHeight;
      const p = total > 0 ? THREE.MathUtils.clamp(-rect.top / total, 0, 1) : 0;

      let idx = STAGES.findIndex((s) => p < s.until);
      if (idx < 0) idx = STAGES.length - 1;
      if (idx !== lastStageRef.current) {
        lastStageRef.current = idx;
        setStageIdx(idx);
      }

      camAt(p);
      _off.copy(_pos).sub(_tgt);
      const sph = new THREE.Spherical().setFromVector3(_off);
      sph.theta += yawOff;
      sph.phi = THREE.MathUtils.clamp(sph.phi + pitchOff, 0.25, 1.45);
      camera.position.copy(_tgt).add(_off.setFromSpherical(sph));
      camera.lookAt(_tgt);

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
        it.obj.position.copy(it.base).addScaledVector(it.dir, e);
      });
      wheelSpin.position.set(1.7 * e, 0, 0);

      let turnsNow = live.current.turns;
      if (idx === 3 && !reduced) {
        turnsNow = 4 + Math.sin(now * 0.00055) * 3.1;
      }
      const travelMm = live.current.pitch * turnsNow;
      const travX = TRAV_START_X + turnsNow * pitchVisual();
      travellerG.position.set(travX, 1.05 * e, 0);
      const rot = -turnsNow * Math.PI * 2;
      screwSpin.rotation.x = rot;
      wheelSpin.rotation.x = rot;

      clipPlane.constant = travX + 0.55;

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

      updateDim(travX);
      if (roTravelRef.current) roTravelRef.current.textContent = travelMm.toFixed(1);
      if (turnsValRef.current) {
        turnsValRef.current.textContent =
          idx === 3 && !reduced ? turnsNow.toFixed(1) + '′' : live.current.turns.toFixed(1);
      }
      const match = live.current.pitch === NUT_PITCH;
      if (roStateRef.current) {
        roStateRef.current.textContent = match
          ? 'pitch × starts × turns'
          : 'nut mismatch — does not engage';
        roStateRef.current.classList.toggle('warn', !match);
      }

      if (boxHelper && currentPart.current) {
        try {
          boxHelper.update();
        } catch {
          /* object may be mid-rebuild; ignore */
        }
      }

      renderer.render(scene, camera);
      if (live.current.annotations) {
        updateAnnotations(travX, travelMm);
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
      (dimLine.material as THREE.Material).dispose();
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

  const onPitch = (v: number) => {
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

  if (failed) {
    return (
      <div className="fe-fallback">
        <p className="k">SZM Forge — the 3D bench</p>
        <h1>What happens if you change one part?</h1>
        <p>
          The interactive 3D demonstration could not start on this device (WebGL is unavailable or
          disabled). The same example is worked on paper below — four turns at 1.25 mm pitch travel
          5.0 mm; at 1.00 mm, 4.0 mm.
        </p>
      </div>
    );
  }

  const stage = STAGES[stageIdx];

  return (
    <div className="fe-film" ref={filmRef}>
      <div className="fe-stage" ref={stageRef}>
        <div className="fe-canvas-wrap" ref={wrapRef} />

        <div style={{ display: annotations ? '' : 'none' }} aria-hidden="true">
          <div className="fe-anno" ref={annoScrewRef}>Lead screw · <b>illustrative</b></div>
          <div className="fe-anno" ref={annoTravellerRef}>
            Traveller · <b ref={annoTravellerVRef}>5.0 mm</b>
          </div>
          <div className="fe-anno" ref={annoWheelRef}>Handwheel · input</div>
          <div className="fe-anno" ref={annoBearingRef}>Bearing block</div>
          <div className="fe-anno fe-dimline" ref={annoDimRef}>
            Travel <b ref={annoDimVRef}>5.0 mm</b>
          </div>
        </div>

        <div className="fe-stage-nav">
          <p className="fe-scene-label">
            Lead-screw module <b>LM-01</b>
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
                {STAGES[i].word}
              </button>
            ))}
          </nav>
        </div>

        <p className="fe-scroll-cue">Scroll — the drawing becomes a machine</p>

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

        <aside className="fe-inspect" aria-labelledby="fe-inspect-h">
          <p className="k">Component inspection</p>
          <h2 id="fe-inspect-h">{inspect.name}</h2>
          <p>{inspect.body}</p>
          <p className="spec" dangerouslySetInnerHTML={{ __html: inspect.specHtml }} />
        </aside>

        <p className="fe-hint" ref={hintRef}>
          Drag to orbit · Click a part to inspect · <b>Scroll to run the film</b>
        </p>

        <div className="fe-deck" aria-label="Model controls">
          <div className="ctl">
            <span className="lab" id="fe-pitch-lab">Parameter — thread pitch</span>
            <span className="fe-seg" role="group" aria-labelledby="fe-pitch-lab">
              <button type="button" data-pitch="1.25" aria-pressed={pitch === 1.25} onClick={() => onPitch(1.25)}>
                1.25 mm
              </button>
              <button type="button" data-pitch="1" aria-pressed={pitch === 1} onClick={() => onPitch(1)}>
                1.00 mm
              </button>
            </span>
          </div>
          <div className="ctl">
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
          </div>
          <div className="ctl">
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
              defaultValue={25}
              onChange={(e) => onExplode(parseInt(e.target.value, 10))}
            />
          </div>
          <div className="ctl">
            <span className="lab" id="fe-view-lab">View</span>
            <span className="fe-seg" role="group" aria-labelledby="fe-view-lab">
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
          </div>
          <label className="fe-switch">
            <input type="checkbox" checked={annotations} onChange={(e) => onAnnotations(e.target.checked)} />
            Dimensions
          </label>
          <div className="fe-readout" aria-live="polite">
            <div className="v">
              <span ref={roTravelRef}>5.0</span>
              <small> mm</small>
            </div>
            <div className="s" ref={roStateRef}>pitch × starts × turns</div>
          </div>
        </div>
      </div>
    </div>
  );
}
