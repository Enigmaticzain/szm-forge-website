import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * A planetary gearbox built from real involute-proportioned geometry
 * (sun 12T, three planets 18T, ring 48T, module 0.1). Every frame is a pure
 * function of `progress`, so scrolling backwards reverses the assembly.
 *
 *   0.00 – 0.58  parts travel along their assembly axes and seat
 *   0.50 – 0.78  the drive turns: sun → planets → carrier
 *   0.70 – 1.00  a section plane cuts the housing; the camera moves inside
 */

const M = 0.1;
const Z_SUN = 12;
const Z_PLANET = 18;
const Z_RING = 48;
const R_SUN = (M * Z_SUN) / 2;
const R_PLANET = (M * Z_PLANET) / 2;
const R_RING = (M * Z_RING) / 2;
const ORBIT = R_SUN + R_PLANET;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function toothPath(teeth: number, pitchR: number, internal: boolean) {
  const add = internal ? pitchR - M : pitchR + M;
  const ded = internal ? pitchR + 1.25 * M : pitchR - 1.25 * M;
  const pts: THREE.Vector2[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    // root land, flank rising, tip land, flank falling — 10 samples per tooth
    const profile: [number, number][] = [
      [0.0, ded],
      [0.14, ded],
      [0.2, lerp(ded, add, 0.35)],
      [0.24, lerp(ded, add, 0.72)],
      [0.3, add],
      [0.45, add],
      [0.51, lerp(ded, add, 0.72)],
      [0.55, lerp(ded, add, 0.35)],
      [0.61, ded],
      [0.86, ded],
    ];
    for (const [f, r] of profile) {
      const t = a + f * step;
      pts.push(new THREE.Vector2(Math.cos(t) * r, Math.sin(t) * r));
    }
  }
  return pts;
}

function circlePath(r: number, segments = 96, reverse = false) {
  const p = new THREE.Path();
  for (let i = 0; i <= segments; i++) {
    const t = (reverse ? -1 : 1) * (i / segments) * Math.PI * 2;
    const x = Math.cos(t) * r;
    const y = Math.sin(t) * r;
    if (i === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  return p;
}

const extrude = (shape: THREE.Shape, depth: number, bevel = 0.012) => {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 48,
  });
  g.translate(0, 0, -depth / 2);
  return g;
};

function spurGear(teeth: number, pitchR: number, depth: number, bore: number) {
  const shape = new THREE.Shape(toothPath(teeth, pitchR, false));
  shape.holes.push(circlePath(bore, 48, true));
  return extrude(shape, depth);
}

function ringGear(depth: number) {
  const outer = new THREE.Shape();
  outer.absarc(0, 0, R_RING + 0.42, 0, Math.PI * 2, false);
  const inner = new THREE.Path(toothPath(Z_RING, R_RING, true).reverse());
  outer.holes.push(inner);
  return extrude(outer, depth, 0.01);
}

function annulus(rOut: number, rIn: number, depth: number, bevel = 0.012) {
  const s = new THREE.Shape();
  s.absarc(0, 0, rOut, 0, Math.PI * 2, false);
  s.holes.push(circlePath(rIn, 96, true));
  return extrude(s, depth, bevel);
}

function housingProfile() {
  // Lathe profile (radius, axial) of a cast housing with flange and ribs.
  const pts = [
    [R_RING + 0.42, -0.62],
    [R_RING + 0.8, -0.62],
    [R_RING + 0.8, -0.5],
    [R_RING + 0.6, -0.48],
    [R_RING + 0.6, 0.5],
    [R_RING + 0.8, 0.52],
    [R_RING + 0.8, 0.62],
    [R_RING + 0.42, 0.62],
  ].map(([r, z]) => new THREE.Vector2(r, z));
  const g = new THREE.LatheGeometry(pts, 160);
  g.rotateX(Math.PI / 2);
  return g;
}

type Part = {
  obj: THREE.Object3D;
  home: THREE.Vector3;
  from: THREE.Vector3;
  start: number;
  end: number;
  spin?: number;
};

export function GearboxScene({ progress, label }: { progress: number; label: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef(progress);
  const drawRef = useRef<((p: number) => void) | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = true;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

    scene.environmentIntensity = 0.85;

    const key = new THREE.DirectionalLight(0xfff4e6, 2.1);
    key.position.set(4, 6, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -6;
    key.shadow.camera.right = 6;
    key.shadow.camera.top = 6;
    key.shadow.camera.bottom = -6;
    key.shadow.bias = -0.0004;
    key.shadow.radius = 6;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xf0a23a, 2.6);
    rim.position.set(-6, 3, -4);
    scene.add(rim);
    const edge = new THREE.SpotLight(0xffe2b8, 18, 30, Math.PI / 7, 0.6, 1.4);
    edge.position.set(-3, 7, 6);
    scene.add(edge);
    const fill = new THREE.DirectionalLight(0x9fb4d6, 0.35);
    fill.position.set(5, -2, 3);
    scene.add(fill);

    const section = new THREE.Plane(new THREE.Vector3(0, -1, 0), 10);

    // Palette: black-anodised housing and cover, polished steel gears,
    // champagne titanium pins, bronze bearings, amber machined accents.
    const steel = new THREE.MeshPhysicalMaterial({ color: 0xd9dbde, metalness: 1, roughness: 0.16, clearcoat: 0.6, clearcoatRoughness: 0.12 });
    const darkSteel = new THREE.MeshPhysicalMaterial({ color: 0x15161a, metalness: 0.9, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 });
    const titanium = new THREE.MeshPhysicalMaterial({ color: 0xcdb892, metalness: 1, roughness: 0.2, clearcoat: 0.5, clearcoatRoughness: 0.15 });
    const bronze = new THREE.MeshPhysicalMaterial({ color: 0xc58a46, metalness: 1, roughness: 0.24, clearcoat: 0.4 });
    const housingMat = new THREE.MeshPhysicalMaterial({
      color: 0x1a1b1f,
      metalness: 0.75,
      roughness: 0.42,
      clearcoat: 1,
      clearcoatRoughness: 0.28,
      sheen: 0.4,
      sheenColor: new THREE.Color(0x4a3a24),
      sheenRoughness: 0.6,
      clippingPlanes: [section],
      side: THREE.FrontSide,
    });
    const coverMat = new THREE.MeshPhysicalMaterial({
      color: 0x6b6e75,
      metalness: 0.7,
      roughness: 0.34,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      clippingPlanes: [section],
      side: THREE.FrontSide,
    });
    // Interior faces revealed by the section plane read as a machined cut.
    const cutMat = new THREE.MeshStandardMaterial({
      color: 0xb8722a,
      metalness: 0.4,
      roughness: 0.55,
      emissive: 0x5a2f08,
      emissiveIntensity: 0.5,
      clippingPlanes: [section],
      side: THREE.BackSide,
    });
    const withCut = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(geo, mat));
      g.add(new THREE.Mesh(geo, cutMat));
      return g;
    };
    const amber = new THREE.MeshPhysicalMaterial({ color: 0xe8930c, metalness: 0.6, roughness: 0.28, clearcoat: 1, emissive: 0x6a3a05, emissiveIntensity: 0.6 });

    const assembly = new THREE.Group();
    scene.add(assembly);

    const parts: Part[] = [];
    const add = (obj: THREE.Object3D, home: [number, number, number], from: [number, number, number], start: number, end: number) => {
      obj.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      assembly.add(obj);
      const part: Part = { obj, home: new THREE.Vector3(...home), from: new THREE.Vector3(...from), start, end };
      parts.push(part);
      return part;
    };

    // Ring gear (fixed reference) — arrives first
    const ring = new THREE.Mesh(ringGear(0.42), steel);
    add(ring, [0, 0, 0], [0, 0, -1.2], 0.02, 0.2);

    // Sun gear + input shaft
    const sunGroup = new THREE.Group();
    sunGroup.add(new THREE.Mesh(spurGear(Z_SUN, R_SUN, 0.44, 0.14), titanium));
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.2, 48), steel);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 1.3;
    sunGroup.add(shaft);
    const key1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.5), amber);
    key1.position.set(0, 0.15, 2.4);
    sunGroup.add(key1);
    const sun = add(sunGroup, [0, 0, 0], [0, 0, 5.2], 0.14, 0.34);

    // Carrier with three planets on pins and needle bearings
    const carrier = new THREE.Group();
    const carrierPlate = new THREE.Mesh(annulus(ORBIT + 0.5, 0.2, 0.1), darkSteel);
    carrierPlate.position.z = -0.32;
    carrier.add(carrierPlate);
    const planets: THREE.Group[] = [];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const pg = new THREE.Group();
      pg.add(new THREE.Mesh(spurGear(Z_PLANET, R_PLANET, 0.4, 0.2), steel));
      const brg = new THREE.Mesh(annulus(0.2, 0.11, 0.38, 0.006), bronze);
      pg.add(brg);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.72, 32), titanium);
      pin.rotation.x = Math.PI / 2;
      pin.position.z = -0.12;
      pg.add(pin);
      pg.position.set(Math.cos(a) * ORBIT, Math.sin(a) * ORBIT, 0);
      carrier.add(pg);
      planets.push(pg);
    }
    const carrierHome: [number, number, number] = [0, 0, 0];
    const carrierPart = add(carrier, carrierHome, [0, 0, -4.2], 0.08, 0.3);

    // Planets also slide radially in from their own axes during assembly
    const planetFrom = planets.map((pg) => pg.position.clone().multiplyScalar(1.9));
    const planetHome = planets.map((pg) => pg.position.clone());

    // Output bearing — balls between races
    const bearing = new THREE.Group();
    bearing.add(new THREE.Mesh(annulus(0.62, 0.5, 0.16, 0.006), steel));
    bearing.add(new THREE.Mesh(annulus(0.34, 0.15, 0.16, 0.006), steel));
    const ballGeo = new THREE.SphereGeometry(0.075, 24, 16);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const b = new THREE.Mesh(ballGeo, titanium);
      b.position.set(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0);
      bearing.add(b);
    }
    const bearingPart = add(bearing, [0, 0, -0.52], [0, 0, -6.4], 0.2, 0.42);

    // Housing — closes around the mechanism
    const housing = withCut(housingProfile(), housingMat);
    add(housing, [0, 0, 0], [0, 0, -9], 0.3, 0.5);

    // Front cover + bolt circle
    const cover = new THREE.Group();
    cover.add(withCut(annulus(R_RING + 0.8, 0.22, 0.1), coverMat));
    const boltGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.12, 6);
    const bolts: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const b = new THREE.Mesh(boltGeo, darkSteel);
      b.rotation.x = Math.PI / 2;
      b.position.set(Math.cos(a) * (R_RING + 0.6), Math.sin(a) * (R_RING + 0.6), 0.1);
      cover.add(b);
      bolts.push(b);
    }
    const coverPart = add(cover, [0, 0, 0.68], [0, 0, 7.5], 0.38, 0.58);
    coverPart.spin = Math.PI * 0.5;

    // Contact shadow plane
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.45 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -3.6;
    floor.receiveShadow = true;
    scene.add(floor);

    assembly.rotation.set(0.15, -0.65, 0);

    const resize = () => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Shift the projection centre (not the camera) so the assembly stays
      // clear of the headline at every depth: right on landscape, lower on portrait.
      if (w >= h) camera.setViewOffset(w, h, -w * 0.24, 0, w, h);
      else camera.setViewOffset(w, h, 0, -h * 0.13, w, h);
      camera.updateProjectionMatrix();
      draw(progressRef.current);
    };

    const camPos = new THREE.Vector3();
    const camLook = new THREE.Vector3();

    function draw(p: number) {
      for (const part of parts) {
        const t = ease(seg(p, part.start, part.end));
        part.obj.position.lerpVectors(part.from, part.home, t);
        if (part.spin) part.obj.rotation.z = (1 - t) * part.spin;
      }
      const pt = ease(seg(p, 0.1, 0.32));
      planets.forEach((pg, i) => pg.position.lerpVectors(planetFrom[i], planetHome[i], pt));
      void carrierPart;
      void bearingPart;
      bolts.forEach((b, i) => {
        const bt = ease(seg(p, 0.5 + i * 0.006, 0.58 + i * 0.006));
        b.position.z = lerp(0.9, 0.1, bt);
        b.rotation.y = (1 - bt) * Math.PI * 4;
      });

      // Drive: sun input; ring fixed → carrier = sun · Zs/(Zs+Zr)
      const drive = seg(p, 0.5, 1) * Math.PI * 6;
      const sunAngle = drive;
      const carrierAngle = (drive * Z_SUN) / (Z_SUN + Z_RING);
      sun.obj.rotation.z = sunAngle;
      carrier.rotation.z = carrierAngle;
      const planetSelf = -((sunAngle - carrierAngle) * Z_SUN) / Z_PLANET;
      planets.forEach((pg) => (pg.rotation.z = planetSelf + Math.PI / Z_PLANET));
      bearing.rotation.z = carrierAngle;

      // Section plane sweeps down through the housing and cover
      const cut = ease(seg(p, 0.7, 0.9));
      section.constant = lerp(10, 0.02, cut);

      // Camera choreography: wide exploded → three-quarter → macro into the mesh
      const c1 = ease(seg(p, 0, 0.55));
      const c2 = ease(seg(p, 0.6, 1));
      // Framing offset lives in the projection (see resize); only distance varies here.
      const wide = camera.aspect >= 1;
      const offX = 0;
      const offY = 0;
      const near = wide ? 1.3 : 1.75;
      camPos.set(lerp(1.5, 0.8, c1) + offX, lerp(1.2, 0.6, c1) + offY, lerp(24, 17, c1) * near);
      camPos.x = lerp(camPos.x, 2.6 + offX, c2);
      camPos.y = lerp(camPos.y, 3.4 + offY, c2);
      camPos.z = lerp(camPos.z, 10.5 * near, c2);
      camLook.set(offX + lerp(0.2, 0, c1), offY, 0);
      camLook.y = lerp(camLook.y, 0.4 + offY, c2);
      camera.position.copy(camPos);
      camera.lookAt(camLook);
      assembly.rotation.y = lerp(-0.85, -0.45, c1) + c2 * 0.35;
      assembly.rotation.x = lerp(0.2, 0.12, c1) + c2 * 0.35;

      rim.intensity = lerp(0.6, 1.8, c1);
      renderer.render(scene, camera);
    }

    drawRef.current = draw;
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    return () => {
      ro.disconnect();
      drawRef.current = null;
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
          const mat = mesh.material;
          (Array.isArray(mat) ? mat : [mat]).forEach((m) => m.dispose());
        }
      });
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => {
    progressRef.current = progress;
    const id = requestAnimationFrame(() => drawRef.current?.(progress));
    return () => cancelAnimationFrame(id);
  }, [progress]);

  return (
    <div ref={hostRef} className="jx-gl" role="img" aria-label={label}>
      {failed ? <img src="/images/journey/gearbox-exploded.webp" alt="" className="jx-gl-fallback" /> : null}
    </div>
  );
}
