import * as THREE from "three";
import type { Cat } from "./spots";

// Laser-cut wooden architectural cutaway dioramas for the spot cards.
// Palette: Driftwood, Warm Oak, Dark Walnut, Terracotta, Hammered Copper, Sea-Glass Teal, Warm Parchment.

export const PAL = {
  driftwood: 0xd6c3a5,
  oak: 0xb98b5b,
  walnut: 0x6e4b32,
  terracotta: 0xc4633e,
  copper: 0xb86a3d,
  teal: 0x3b7a80,
  parchment: 0xf7f1e5,
  plaster: 0xead9bd,
  stone: 0xcbb99a,
  tuff: 0xb9a27f,
  dark: 0x3a271a,
  ember: 0xff8a2a,
  cream: 0xf3e6cf,
  wine: 0x5e2a2e,
  leaf: 0x6f8a4a,
  lemon: 0xe8c547,
};

export type Diorama = {
  group: THREE.Group;
  update?: (t: number, dt: number) => void;
  radius: number;
  target: THREE.Vector3;
};

type MatOpts = { rough?: number; metal?: number; emissive?: number; ei?: number; flat?: boolean; opacity?: number };

const matCache = new Map<string, THREE.MeshStandardMaterial>();

function mat(color: number, o: MatOpts = {}): THREE.MeshStandardMaterial {
  const key = [color, o.rough ?? 0.78, o.metal ?? 0.04, o.emissive ?? 0, o.ei ?? 0, o.flat ? 1 : 0, o.opacity ?? 1].join("|");
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness: o.rough ?? 0.78,
      metalness: o.metal ?? 0.04,
      flatShading: !!o.flat,
      emissive: o.emissive ?? 0x000000,
      emissiveIntensity: o.ei ?? 0,
      transparent: (o.opacity ?? 1) < 1,
      opacity: o.opacity ?? 1,
    });
    matCache.set(key, m);
  }
  return m;
}

// Materials are shared across builds, so each renderer clone gets its own copies and disposes them itself.
function ownMaterials(root: THREE.Object3D) {
  const map = new Map<THREE.Material, THREE.Material>();
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh && !(o as THREE.Points).isPoints) return;
    const m = mesh.material as THREE.Material;
    if (!map.has(m)) map.set(m, m.clone());
    mesh.material = map.get(m)!;
  });
}

function mesh(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}

function box(w: number, h: number, d: number, color: number, x = 0, y = 0, z = 0, o?: MatOpts) {
  return mesh(new THREE.BoxGeometry(w, h, d), mat(color, o), x, y, z);
}

function cyl(rt: number, rb: number, h: number, color: number, x = 0, y = 0, z = 0, seg = 20, o?: MatOpts) {
  return mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, o), x, y, z);
}

function sphere(r: number, color: number, x = 0, y = 0, z = 0, o?: MatOpts) {
  return mesh(new THREE.SphereGeometry(r, 18, 12), mat(color, o), x, y, z);
}

/** Flat arch ring (half torus) standing in the XY plane. */
function archRing(r: number, tube: number, color: number, x = 0, y = 0, z = 0) {
  return mesh(new THREE.TorusGeometry(r, tube, 8, 24, Math.PI), mat(color), x, y, z);
}

/** Solid arch-topped slab: rectangle with a semicircular top, extruded along Z. */
function archSlab(w: number, h: number, depth: number, color: number, o?: MatOpts) {
  const s = new THREE.Shape();
  const r = w / 2;
  s.moveTo(-r, 0);
  s.lineTo(-r, h);
  s.absarc(0, h, r, Math.PI, 0, true);
  s.lineTo(r, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 16 });
  g.translate(0, 0, -depth / 2);
  return mesh(g, mat(color, o));
}

/** Wall in the XY plane with an arched doorway cut through it. */
function archWall(w: number, h: number, t: number, doorW: number, doorH: number, color: number, o?: MatOpts) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h);
  s.lineTo(-w / 2, h);
  s.closePath();
  const hole = new THREE.Path();
  const r = doorW / 2;
  hole.moveTo(-r, 0);
  hole.lineTo(-r, doorH);
  hole.absarc(0, doorH, r, Math.PI, 0, true);
  hole.lineTo(r, 0);
  hole.closePath();
  s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 16 });
  g.translate(0, 0, -t / 2);
  return mesh(g, mat(color, o));
}

/** Striped awning sloping down toward the front (+Z). */
function awning(w: number, depth: number, a: number, b: number, stripes = 8) {
  const g = new THREE.Group();
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    const s = box(sw, 0.035, depth, i % 2 ? b : a, -w / 2 + sw / 2 + i * sw, 0, 0);
    g.add(s);
    const valance = box(sw, 0.12, 0.03, i % 2 ? b : a, -w / 2 + sw / 2 + i * sw, -0.07, depth / 2);
    g.add(valance);
  }
  g.rotation.x = 0.42;
  return g;
}

function pizza(r = 0.16) {
  const g = new THREE.Group();
  g.add(cyl(r, r, 0.025, 0xe2b46a, 0, 0, 0, 20));
  g.add(cyl(r * 0.86, r * 0.86, 0.012, 0xc94a32, 0, 0.017, 0, 20));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    g.add(cyl(r * 0.16, r * 0.16, 0.012, PAL.cream, Math.cos(a) * r * 0.45, 0.026, Math.sin(a) * r * 0.45, 10));
  }
  return g;
}

function table(r = 0.26, h = 0.36) {
  const g = new THREE.Group();
  g.add(cyl(r, r, 0.035, PAL.oak, 0, h, 0, 20));
  g.add(cyl(0.035, 0.05, h, PAL.walnut, 0, h / 2, 0, 10));
  g.add(cyl(r * 0.55, r * 0.6, 0.025, PAL.walnut, 0, 0.012, 0, 14));
  return g;
}

function chair(color = PAL.walnut) {
  const g = new THREE.Group();
  g.add(box(0.18, 0.025, 0.18, color, 0, 0.2, 0));
  g.add(box(0.18, 0.22, 0.025, color, 0, 0.32, -0.08));
  for (const [x, z] of [[-0.07, -0.07], [0.07, -0.07], [-0.07, 0.07], [0.07, 0.07]]) {
    g.add(box(0.022, 0.2, 0.022, color, x, 0.1, z));
  }
  return g;
}

function bottle(color = 0x2f4a2c) {
  const g = new THREE.Group();
  g.add(cyl(0.035, 0.04, 0.16, color, 0, 0.08, 0, 10, { rough: 0.3 }));
  g.add(cyl(0.014, 0.02, 0.08, color, 0, 0.2, 0, 8, { rough: 0.3 }));
  return g;
}

function lemonTree() {
  const g = new THREE.Group();
  g.add(cyl(0.09, 0.11, 0.16, PAL.terracotta, 0, 0.08, 0, 12));
  g.add(cyl(0.02, 0.025, 0.22, PAL.walnut, 0, 0.26, 0, 8));
  g.add(sphere(0.17, PAL.leaf, 0, 0.46, 0));
  for (const [x, y, z] of [[0.1, 0.44, 0.1], [-0.11, 0.5, 0.06], [0.02, 0.56, 0.12], [-0.04, 0.4, 0.15]]) {
    g.add(sphere(0.035, PAL.lemon, x, y, z));
  }
  return g;
}

function lantern(scale = 1) {
  const g = new THREE.Group();
  g.add(box(0.07 * scale, 0.1 * scale, 0.07 * scale, 0xffc978, 0, 0, 0, { emissive: 0xffa640, ei: 1.4, rough: 0.4 }));
  g.add(box(0.09 * scale, 0.02 * scale, 0.09 * scale, PAL.copper, 0, 0.06 * scale, 0, { metal: 0.6, rough: 0.4 }));
  return g;
}

function plinth(w: number, d: number) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  const r = 0.12;
  const hw = w / 2;
  const hd = d / 2;
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 3,
    curveSegments: 6,
  });
  geo.rotateX(-Math.PI / 2);
  const base = mesh(geo, mat(PAL.walnut, { rough: 0.7 }));
  base.position.y = 0.035;
  g.add(base);
  const top = box(w - 0.1, 0.05, d - 0.1, PAL.driftwood, 0, 0.29, 0, { rough: 0.85 });
  g.add(top);
  // Thin oak inlay line around the top edge.
  const trim = box(w - 0.02, 0.025, d - 0.02, PAL.oak, 0, 0.255, 0);
  g.add(trim);
  return g;
}

const FLOOR = 0.315;

function checkerFloor(w: number, d: number, a: number, b: number, n = 8) {
  const g = new THREE.Group();
  const cw = w / n;
  const m = Math.round(d / cw);
  const cd = d / m;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      g.add(box(cw, 0.012, cd, (i + j) % 2 ? a : b, -w / 2 + cw / 2 + i * cw, 0, -d / 2 + cd / 2 + j * cd, { rough: 0.35 }));
    }
  }
  return g;
}

function steam(count: number, x: number, y: number, z: number) {
  const pos = new Float32Array(count * 3);
  const seed: number[] = [];
  for (let i = 0; i < count; i++) {
    seed.push(Math.random());
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: 0xfff6e8, size: 0.07, transparent: true, opacity: 0.55, depthWrite: false });
  const pts = new THREE.Points(geo, m);
  const update = (t: number) => {
    const arr = geo.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const p = (t * 0.35 + seed[i]) % 1;
      arr.setXYZ(i, x + Math.sin(p * 9 + i) * 0.04 * p, y + p * 0.55, z + Math.cos(p * 7 + i) * 0.03 * p);
    }
    arr.needsUpdate = true;
  };
  return { pts, update };
}


// ---------------------------------------------------------------- Architectural Miniature Helpers

function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** Stepped cornice & pitched terracotta tile trim along top of cutaway walls. */
function steppedCornice(g: THREE.Group, xLeft: number, zBack: number, w: number, d: number, topY: number) {
  // Back wall stepped cornice
  g.add(box(w + 0.14, 0.06, 0.2, PAL.stone, 0, topY + 0.03, zBack));
  g.add(box(w + 0.22, 0.05, 0.26, PAL.driftwood, 0, topY + 0.085, zBack + 0.02));
  // Terracotta ridge tiles along top of back wall
  for (let i = 0; i < 12; i++) {
    const tx = -w / 2 + 0.18 + i * ((w - 0.36) / 11);
    const tile = cyl(0.055, 0.065, 0.24, i % 2 ? PAL.terracotta : 0xb85835, tx, topY + 0.135, zBack + 0.02, 8);
    tile.rotation.x = Math.PI / 2;
    g.add(tile);
  }
  // Left facade cornice
  g.add(box(0.22, 0.06, d + 0.14, PAL.stone, xLeft, topY - 0.12, 0));
  g.add(box(0.28, 0.05, d + 0.22, PAL.driftwood, xLeft - 0.02, topY - 0.065, 0));
}

/** Recessed window with glass, wooden mullions, stone sill, and louvered shutters. */
function shutteredWindow(shutterColor = PAL.teal) {
  const g = new THREE.Group();
  // Frame & recessed glass
  g.add(box(0.46, 0.58, 0.06, PAL.walnut, 0, 0, 0));
  g.add(box(0.38, 0.5, 0.04, 0x3b4d54, 0, 0, 0.02, { rough: 0.18, metal: 0.25 }));
  // Mullion cross
  g.add(box(0.38, 0.025, 0.05, PAL.parchment, 0, 0.04, 0.035));
  g.add(box(0.025, 0.5, 0.05, PAL.parchment, 0, 0, 0.035));
  // Stone sill
  g.add(box(0.54, 0.05, 0.12, PAL.stone, 0, -0.31, 0.04));
  // Louvered shutters left & right
  for (const side of [-1, 1]) {
    const sh = new THREE.Group();
    sh.add(box(0.18, 0.54, 0.028, shutterColor, 0, 0, 0));
    for (let k = -2; k <= 2; k++) {
      sh.add(box(0.14, 0.02, 0.034, PAL.dark, 0, k * 0.09, 0.005));
    }
    sh.position.set(side * 0.31, 0, 0.04);
    sh.rotation.y = -side * 0.22;
    g.add(sh);
  }
  return g;
}

/** Wrought-iron Juliet balcony with thin vertical balusters. */
function julietBalcony(w = 0.62) {
  const g = new THREE.Group();
  g.add(box(w + 0.08, 0.05, 0.22, PAL.stone, 0, 0, 0.08));
  g.add(box(w, 0.025, 0.025, PAL.dark, 0, 0.28, 0.17, { metal: 0.7, rough: 0.35 }));
  for (let i = 0; i <= 6; i++) {
    const bx = -w / 2 + i * (w / 6);
    g.add(box(0.016, 0.26, 0.016, PAL.dark, bx, 0.14, 0.17, { metal: 0.7, rough: 0.35 }));
  }
  for (const side of [-1, 1]) {
    g.add(box(0.018, 0.025, 0.17, PAL.dark, side * (w / 2), 0.28, 0.085, { metal: 0.7, rough: 0.35 }));
  }
  return g;
}

/** Hanging copper pendant lamp with warm glowing bulb. */
function pendantLamp(drop = 0.34) {
  const g = new THREE.Group();
  g.add(cyl(0.008, 0.008, drop, PAL.dark, 0, -drop / 2, 0, 6));
  g.add(cyl(0.04, 0.12, 0.08, PAL.copper, 0, -drop, 0, 14, { metal: 0.65, rough: 0.32 }));
  g.add(sphere(0.036, 0xffe09e, 0, -drop - 0.04, 0, { emissive: 0xffb347, ei: 1.8, rough: 0.2 }));
  return g;
}

/** Pavement A-frame wooden menu easel. */
function pavementEasel() {
  const g = new THREE.Group();
  const front = box(0.22, 0.34, 0.025, PAL.walnut, 0, 0.17, 0.05);
  front.rotation.x = -0.22;
  g.add(front);
  const chalk = box(0.17, 0.24, 0.028, 0x2f2a26, 0, 0.18, 0.056);
  chalk.rotation.x = -0.22;
  g.add(chalk);
  const back = box(0.22, 0.34, 0.025, PAL.walnut, 0, 0.17, -0.05);
  back.rotation.x = 0.22;
  g.add(back);
  return g;
}

/** Miniature parked Italian Vespa scooter. */
function miniVespa(bodyColor = 0xc84b31) {
  const g = new THREE.Group();
  // Two wheels
  for (const x of [-0.18, 0.18]) {
    const wheel = cyl(0.09, 0.09, 0.05, PAL.dark, x, 0.09, 0, 12);
    wheel.rotation.x = Math.PI / 2;
    g.add(wheel);
    const hub = cyl(0.045, 0.045, 0.056, PAL.cream, x, 0.09, 0, 10);
    hub.rotation.x = Math.PI / 2;
    g.add(hub);
  }
  // Curved rear body & floorboard
  g.add(box(0.28, 0.15, 0.16, bodyColor, -0.1, 0.19, 0, { rough: 0.3, metal: 0.25 }));
  g.add(box(0.24, 0.04, 0.14, PAL.dark, 0.04, 0.11, 0));
  // Front legshield & handlebars
  const shield = box(0.05, 0.26, 0.17, bodyColor, 0.16, 0.25, 0, { rough: 0.3, metal: 0.25 });
  shield.rotation.z = 0.18;
  g.add(shield);
  g.add(box(0.05, 0.04, 0.24, PAL.stone, 0.15, 0.39, 0, { metal: 0.5, rough: 0.3 }));
  g.add(sphere(0.036, 0xfff0c2, 0.19, 0.39, 0, { emissive: 0xffd27d, ei: 1.1, rough: 0.2 }));
  // Leather saddle
  g.add(box(0.22, 0.05, 0.13, PAL.walnut, -0.08, 0.29, 0));
  return g;
}

/** Add rich museum-grade architectural details to any cutaway facade (cornice, shuttered window, Juliet balcony, pendant lamps, easel, potted citrus, optional Vespa). */
function addArchitecturalPolish(
  g: THREE.Group,
  opts: { shutterColor?: number; includeVespa?: boolean; vespaColor?: number; topY?: number } = {},
) {
  const topY = opts.topY ?? FLOOR + 1.7;
  steppedCornice(g, -1.85, -1.4, 3.8, 2.8, topY);

  // Shuttered window & Juliet balcony on the back wall
  const win = shutteredWindow(opts.shutterColor ?? PAL.teal);
  win.position.set(1.15, FLOOR + 1.08, -1.32);
  g.add(win);
  const bal = julietBalcony(0.6);
  bal.position.set(1.15, FLOOR + 0.72, -1.31);
  g.add(bal);

  // Hanging wrought-iron street lantern on exterior facade
  const wallBracket = box(0.22, 0.024, 0.024, PAL.dark, -2.0, FLOOR + 1.25, 0.58, { metal: 0.7 });
  g.add(wallBracket);
  const streetLamp = lantern(0.95);
  streetLamp.position.set(-2.08, FLOOR + 1.16, 0.58);
  g.add(streetLamp);

  // Two warm brass pendant lamps inside the cutaway ceiling
  for (const px of [-0.55, 0.65]) {
    const p = pendantLamp(0.3);
    p.position.set(px, topY - 0.04, -0.15);
    g.add(p);
  }

  // Pavement A-frame menu easel + potted citrus tree outside front corner
  const easel = pavementEasel();
  easel.position.set(-1.58, FLOOR, 1.16);
  easel.rotation.y = 0.45;
  g.add(easel);

  const tree = lemonTree();
  tree.position.set(1.62, FLOOR, 1.05);
  g.add(tree);

  if (opts.includeVespa) {
    const v = miniVespa(opts.vespaColor ?? 0xc84b31);
    v.position.set(1.38, FLOOR, 1.18);
    v.rotation.y = -0.35;
    g.add(v);
  }
}

// ---------------------------------------------------------------- Pizzerias

function pizzeria(id: string): Diorama {
  const g = new THREE.Group();
  g.add(plinth(4.2, 3.3));
  const updates: ((t: number) => void)[] = [];

  const wallColor = id === "concettina" ? PAL.stone : PAL.plaster;
  const floor = box(3.7, 0.03, 2.8, 0xc9a47a, 0, FLOOR + 0.015, 0, { rough: 0.6 });
  g.add(floor);
  if (id === "concettina") {
    const chk = checkerFloor(3.6, 2.7, 0xd8c6a6, 0x8d7458, 9);
    chk.position.y = FLOOR + 0.035;
    g.add(chk);
  }

  // Facade on the left, with an arched doorway, and the back wall. Front and right are cut away.
  const facade = archWall(2.8, 1.55, 0.12, 0.62, 0.78, wallColor);
  facade.rotation.y = Math.PI / 2;
  facade.position.set(-1.85, FLOOR, 0);
  g.add(facade);
  const back = box(3.8, 1.7, 0.12, wallColor, 0, FLOOR + 0.85, -1.4);
  g.add(back);
  // Stone block courses for Concettina's Sanita stonework.
  if (id === "concettina") {
    for (let row = 0; row < 5; row++) {
      for (let k = 0; k < 6; k++) {
        const z = -1.25 + k * 0.5 + (row % 2) * 0.25;
        if (z > 1.3) continue;
        if (Math.abs(z) < 0.45 && row < 3) continue;
        g.add(box(0.02, 0.26, 0.46, row % 2 ? 0xd3c1a2 : 0xc2ad8c, -1.925, FLOOR + 0.16 + row * 0.3, z));
      }
    }
  }
  // Arch trim around the doorway.
  const trim = archRing(0.36, 0.045, id === "concettina" ? PAL.tuff : PAL.oak);
  trim.rotation.y = Math.PI / 2;
  trim.position.set(-1.93, FLOOR + 0.78, 0);
  g.add(trim);
  for (const z of [-0.36, 0.36]) g.add(box(0.03, 0.78, 0.08, id === "concettina" ? PAL.tuff : PAL.oak, -1.93, FLOOR + 0.39, z));
  const doorGlow = box(0.02, 0.8, 0.6, 0xffc27a, -1.78, FLOOR + 0.45, 0, { emissive: 0xff9a3c, ei: 0.7 });
  g.add(doorGlow);

  // Striped awning over the facade.
  const stripes: Record<string, [number, number]> = {
    sorbillo: [0xb23a2e, PAL.cream],
    michele: [PAL.terracotta, PAL.cream],
    kalo: [PAL.teal, PAL.cream],
    starita: [0x8a3b2a, 0xf1dfbf],
    concettina: [PAL.copper, PAL.cream],
    avpn: [PAL.walnut, PAL.parchment],
  };
  const [sa, sb] = stripes[id] ?? [PAL.terracotta, PAL.cream];
  const aw = awning(2.2, 0.62, sa, sb, id === "sorbillo" ? 12 : 8);
  aw.rotation.z = -Math.PI / 2;
  aw.rotation.y = 0;
  // awning() slopes along its local z; rotate so it projects out to -X.
  aw.rotation.set(0, -Math.PI / 2, 0);
  aw.rotateX(0.0);
  aw.position.set(-2.2, FLOOR + 1.32, 0);
  aw.rotation.x = 0;
  g.add(aw);
  // Tilt the awning down toward the street.
  aw.rotation.z = 0.38;

  // Brass sign above the awning.
  const sign = box(0.04, 0.22, 1.2, PAL.copper, -1.94, FLOOR + 1.56, 0, { metal: 0.7, rough: 0.35 });
  g.add(sign);
  if (id === "avpn") {
    const plaque = box(0.03, 0.3, 0.42, PAL.copper, -1.95, FLOOR + 1.2, 0.95, { metal: 0.75, rough: 0.3 });
    g.add(plaque);
    g.add(box(0.035, 0.22, 0.34, PAL.walnut, -1.955, FLOOR + 1.2, 0.95));
  }

  // Domed wood-fired oven in the back right corner.
  const oven = new THREE.Group();
  oven.add(box(1.15, 0.55, 1.0, PAL.terracotta, 0, 0.275, 0));
  const dome = mesh(new THREE.SphereGeometry(0.58, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat(PAL.copper, { metal: 0.45, rough: 0.45 }), 0, 0.55, 0);
  oven.add(dome);
  const mouth = archSlab(0.5, 0.2, 0.06, 0x2a1408);
  mouth.position.set(0, 0.2, 0.5);
  oven.add(mouth);
  const fire = archSlab(0.36, 0.14, 0.03, PAL.ember, { emissive: 0xff6a1a, ei: 2.2 });
  fire.position.set(0, 0.2, 0.53);
  oven.add(fire);
  const emberLight = new THREE.PointLight(0xff8a32, 2.2, 2.4, 1.6);
  emberLight.position.set(0, 0.4, 0.7);
  oven.add(emberLight);
  oven.position.set(1.05, FLOOR + 0.03, -0.82);
  oven.rotation.y = -0.35;
  g.add(oven);
  updates.push((t) => {
    emberLight.intensity = 2.0 + Math.sin(t * 9.0) * 0.35 + Math.sin(t * 23.0) * 0.18;
    (fire.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.0 + Math.sin(t * 11.0) * 0.5;
  });

  // Brick chimney flue rising from the oven.
  const flue = box(0.26, 1.25, 0.26, 0xa8553a, 1.25, FLOOR + 1.35, -1.12);
  g.add(flue);
  for (let i = 0; i < 5; i++) g.add(box(0.28, 0.015, 0.28, 0x8c4530, 1.25, FLOOR + 0.85 + i * 0.22, -1.12));
  g.add(box(0.34, 0.06, 0.34, PAL.walnut, 1.25, FLOOR + 2.0, -1.12));

  // Marble prep counter.
  const counterX = id === "avpn" ? -0.55 : -0.35;
  g.add(box(1.5, 0.46, 0.5, PAL.oak, counterX, FLOOR + 0.26, -1.05));
  g.add(box(1.58, 0.04, 0.58, 0xf1ece2, counterX, FLOOR + 0.51, -1.05, { rough: 0.25 }));
  const p1 = pizza(0.15);
  p1.position.set(counterX - 0.35, FLOOR + 0.54, -1.05);
  g.add(p1);
  g.add(sphere(0.07, 0xf4ead6, counterX + 0.25, FLOOR + 0.58, -1.0));
  g.add(sphere(0.06, 0xf4ead6, counterX + 0.42, FLOOR + 0.57, -1.1));
  if (id === "avpn") {
    g.add(box(1.1, 0.46, 0.46, PAL.oak, 0.95, FLOOR + 0.26, 0.75));
    g.add(box(1.18, 0.04, 0.54, 0xf1ece2, 0.95, FLOOR + 0.51, 0.75, { rough: 0.25 }));
    const p2 = pizza(0.14);
    p2.position.set(0.8, FLOOR + 0.54, 0.75);
    g.add(p2);
    // Twin benches for students.
    for (const z of [0.3, 1.2]) g.add(box(1.0, 0.06, 0.16, PAL.walnut, 0.95, FLOOR + 0.22, z));
  }

  // Oak tables with tiny pizzas.
  const spots: [number, number][] = id === "avpn" ? [[-0.9, 0.7]] : [[-0.75, 0.65], [0.35, 0.55]];
  for (const [x, z] of spots) {
    const t = table(0.27, 0.36);
    t.position.set(x, FLOOR + 0.03, z);
    g.add(t);
    const p = pizza(0.14);
    p.position.set(x, FLOOR + 0.41, z);
    g.add(p);
    for (const [dx, dz, ry] of [[-0.4, 0, Math.PI / 2], [0.4, 0.05, -Math.PI / 2]] as const) {
      const c = chair();
      c.position.set(x + dx, FLOOR + 0.03, z + dz);
      c.rotation.y = ry;
      g.add(c);
    }
  }

  // Warm interior glow.
  const warm = new THREE.PointLight(0xffae52, 3.2, 5, 1.4);
  warm.position.set(-0.2, FLOOR + 1.3, -0.2);
  g.add(warm);

  return { group: g, radius: 5.6, target: new THREE.Vector3(0, 0.9, 0), update: (t) => updates.forEach((u) => u(t)) };
}

// ---------------------------------------------------------------- Coffee, pastry, street food

function cafe(id: string): Diorama {
  const g = new THREE.Group();
  g.add(plinth(4.0, 3.2));
  const updates: ((t: number) => void)[] = [];
  g.add(box(3.5, 0.03, 2.7, 0xd2b48c, 0, FLOOR + 0.015, 0));

  const facade = archWall(2.7, 1.5, 0.12, 0.6, 0.8, PAL.plaster);
  facade.rotation.y = Math.PI / 2;
  facade.position.set(-1.75, FLOOR, 0);
  g.add(facade);
  g.add(box(3.6, 1.65, 0.12, PAL.plaster, 0, FLOOR + 0.825, -1.35));
  const trim = archRing(0.35, 0.04, PAL.oak);
  trim.rotation.y = Math.PI / 2;
  trim.position.set(-1.83, FLOOR + 0.8, 0);
  g.add(trim);

  const stripeSets: Record<string, [number, number]> = {
    mexico: [PAL.teal, PAL.cream],
    sansone: [PAL.copper, PAL.cream],
    diaz: [PAL.walnut, PAL.driftwood],
    venti: [PAL.terracotta, PAL.cream],
    professore: [0x7a4a2c, PAL.cream],
    attanasio: [PAL.terracotta, 0xf6e7c8],
    poppella: [0xc98a8a, PAL.cream],
    esterina: [PAL.copper, PAL.cream],
    con_mollica: [PAL.teal, PAL.parchment],
  };
  const [sa, sb] = stripeSets[id] ?? [PAL.copper, PAL.cream];
  const aw = awning(2.1, 0.58, sa, sb, 8);
  aw.rotation.y = -Math.PI / 2;
  aw.rotation.z = 0.38;
  aw.position.set(-2.08, FLOOR + 1.3, 0);
  g.add(aw);
  g.add(box(0.04, 0.2, 1.1, PAL.copper, -1.84, FLOOR + 1.52, 0, { metal: 0.7, rough: 0.35 }));

  // Backlit glass display counter.
  const pastry = id === "attanasio" || id === "poppella";
  const salumi = id === "con_mollica";
  g.add(box(1.9, 0.5, 0.55, PAL.oak, 0.25, FLOOR + 0.28, -0.55));
  const glass = box(1.86, 0.42, 0.5, 0xd9f0ee, 0.25, FLOOR + 0.74, -0.55, { rough: 0.1, opacity: 0.32 });
  glass.castShadow = false;
  g.add(glass);
  g.add(box(1.92, 0.03, 0.56, PAL.copper, 0.25, FLOOR + 0.96, -0.55, { metal: 0.6, rough: 0.4 }));
  const backLight = box(1.8, 0.04, 0.04, 0xffd9a0, 0.25, FLOOR + 0.9, -0.78, { emissive: 0xffc070, ei: 1.6 });
  g.add(backLight);

  if (pastry) {
    // Tiered pastry trays.
    for (let tier = 0; tier < 2; tier++) {
      const y = FLOOR + 0.56 + tier * 0.18;
      g.add(box(1.6, 0.015, 0.4, PAL.driftwood, 0.25, y, -0.55));
      for (let i = 0; i < 6; i++) {
        const x = -0.45 + i * 0.28;
        if (id === "poppella") {
          // Fiocco di neve: soft round bun with cream top.
          g.add(sphere(0.075, 0xd9a35e, x, y + 0.07, -0.55));
          g.add(sphere(0.04, PAL.cream, x, y + 0.13, -0.55));
        } else if (i % 2) {
          // Riccia: crisp lobster-tail shell.
          const r = cyl(0.05, 0.07, 0.16, 0xd39a4e, x, y + 0.05, -0.55, 10);
          r.rotation.z = Math.PI / 2;
          g.add(r);
        } else {
          // Frolla: smooth dome.
          const d = mesh(new THREE.SphereGeometry(0.075, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xe0b066), x, y + 0.01, -0.55);
          g.add(d);
        }
      }
    }
  } else if (salumi) {
    for (let i = 0; i < 5; i++) {
      const x = -0.4 + i * 0.32;
      g.add(box(0.24, 0.08, 0.16, 0xe3c48c, x, FLOOR + 0.58, -0.55));
      g.add(box(0.2, 0.025, 0.13, 0xc46a5a, x, FLOOR + 0.63, -0.55));
    }
    // Hanging prosciutti.
    g.add(box(1.6, 0.04, 0.04, PAL.walnut, 0.2, FLOOR + 1.45, -1.2));
    for (let i = 0; i < 4; i++) {
      const x = -0.4 + i * 0.4;
      const ham = sphere(0.11, i % 2 ? 0xb9654c : 0xa5553f, x, FLOOR + 1.12, -1.18);
      ham.scale.set(0.8, 1.6, 0.7);
      g.add(ham);
      g.add(cyl(0.012, 0.012, 0.12, PAL.cream, x, FLOOR + 1.36, -1.18, 6));
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const x = -0.5 + i * 0.3;
      g.add(cyl(0.06, 0.06, 0.05, i % 2 ? 0xc98b4a : 0xe0b878, x, FLOOR + 0.57, -0.55, 12));
    }
    for (let i = 0; i < 5; i++) {
      const x = -0.35 + i * 0.3;
      g.add(sphere(0.05, i % 2 ? 0x8a4b2a : 0xd8a55a, x, FLOOR + 0.76, -0.55));
    }
  }

  // Hammered-copper espresso machine with steam.
  if (!salumi) {
    const mx = -1.05;
    g.add(box(0.5, 0.34, 0.36, PAL.copper, mx, FLOOR + 0.7, -1.0, { metal: 0.65, rough: 0.38 }));
    g.add(box(0.54, 0.04, 0.4, 0x8e4f2b, mx, FLOOR + 0.89, -1.0, { metal: 0.6, rough: 0.4 }));
    g.add(box(0.46, 0.03, 0.3, 0x3b2a20, mx, FLOOR + 0.54, -0.98));
    for (const dx of [-0.12, 0.12]) {
      g.add(cyl(0.035, 0.03, 0.06, PAL.cream, mx + dx, FLOOR + 0.58, -0.9, 10));
      g.add(box(0.03, 0.08, 0.03, 0x2c2c2c, mx + dx, FLOOR + 0.66, -0.95));
    }
    g.add(box(0.5, 0.5, 0.4, PAL.walnut, mx, FLOOR + 0.28, -1.0));
    const st = steam(26, mx, FLOOR + 0.62, -0.9);
    g.add(st.pts);
    updates.push(st.update);
  } else {
    g.add(box(0.9, 0.5, 0.4, PAL.oak, -1.0, FLOOR + 0.28, -1.0));
    g.add(box(0.96, 0.04, 0.46, PAL.driftwood, -1.0, FLOOR + 0.55, -1.0));
  }

  // Hanging menu board on the back wall.
  g.add(box(0.7, 0.5, 0.03, 0x2f3a33, 1.15, FLOOR + 1.2, -1.27));
  g.add(box(0.76, 0.56, 0.02, PAL.oak, 1.15, FLOOR + 1.2, -1.285));
  for (let i = 0; i < 4; i++) g.add(box(0.46 - (i % 2) * 0.1, 0.025, 0.01, 0xe9dcc2, 1.1, FLOOR + 1.36 - i * 0.1, -1.25));

  // Sidewalk bistro chairs outside the facade.
  for (const z of [-0.75, 0.8]) {
    const t = table(0.18, 0.32);
    t.position.set(-1.45 + 0, FLOOR + 0.01, z);
    // place outside on the plinth, left of facade is tight; use front edge instead
  }
  for (const [x, z] of [[-0.9, 1.05], [0.4, 1.1]] as const) {
    const t = table(0.17, 0.32);
    t.position.set(x, FLOOR + 0.02, z);
    g.add(t);
    g.add(cyl(0.03, 0.025, 0.05, PAL.cream, x, FLOOR + 0.37, z, 10));
    for (const dx of [-0.3, 0.3]) {
      const c = chair(PAL.teal);
      c.position.set(x + dx, FLOOR + 0.02, z);
      c.rotation.y = dx < 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(c);
    }
  }

  const warm = new THREE.PointLight(0xffae52, 3.0, 5, 1.4);
  warm.position.set(0.1, FLOOR + 1.2, -0.3);
  g.add(warm);
  return { group: g, radius: 5.4, target: new THREE.Vector3(0, 0.9, 0), update: (t) => updates.forEach((u) => u(t)) };
}

// ---------------------------------------------------------------- Trattorias

function trattoria(id: string): Diorama {
  const g = new THREE.Group();
  const sea = id === "caracale";
  g.add(plinth(4.3, 3.4));
  if (sea) {
    const water = box(4.1, 0.04, 0.9, PAL.teal, 0, FLOOR + 0.02, 1.25, { rough: 0.25 });
    g.add(water);
    g.add(box(4.1, 0.12, 0.18, PAL.stone, 0, FLOOR + 0.06, 0.75));
  }
  g.add(box(3.8, 0.03, sea ? 2.0 : 2.9, 0xc49a6c, 0, FLOOR + 0.015, sea ? -0.35 : 0));

  // Facade with louvered shutters.
  g.add(box(0.12, 1.6, 2.9, PAL.plaster, -1.9, FLOOR + 0.8, 0));
  g.add(box(3.9, 1.7, 0.12, 0xe6d2b0, 0, FLOOR + 0.85, -1.45));
  // Doorway
  g.add(box(0.03, 1.0, 0.55, PAL.walnut, -1.83, FLOOR + 0.5, 0.1));
  for (const z of [-0.95, 1.05]) {
    g.add(box(0.03, 0.55, 0.42, 0x3d5a52, -1.83, FLOOR + 1.05, z));
    for (let i = 0; i < 5; i++) g.add(box(0.04, 0.025, 0.4, PAL.teal, -1.81, FLOOR + 0.84 + i * 0.1, z));
  }
  for (const z of [-0.45, 0.65]) {
    const tree = lemonTree();
    tree.position.set(-1.55, FLOOR, z > 0 ? 1.15 : -1.15);
    if (sea) tree.position.z = z > 0 ? 0.45 : -1.15;
    g.add(tree);
  }

  if (sea) {
    // Timber pergola over the waterfront tables.
    for (const [x, z] of [[-1.2, 0.55], [1.5, 0.55], [-1.2, -0.2], [1.5, -0.2]] as const) {
      g.add(box(0.07, 1.3, 0.07, PAL.walnut, x, FLOOR + 0.65, z));
    }
    for (let i = 0; i < 7; i++) g.add(box(2.9, 0.04, 0.06, PAL.oak, 0.15, FLOOR + 1.32, -0.3 + i * 0.15));
    for (const x of [-0.6, 0.9]) {
      const l = lantern(1.1);
      l.position.set(x, FLOOR + 1.18, 0.2);
      g.add(l);
    }
    // Harbour lights along the quay.
    for (const x of [-1.7, 0, 1.7]) {
      g.add(cyl(0.02, 0.025, 0.5, 0x2e3a3a, x, FLOOR + 0.32, 0.78, 8));
      g.add(sphere(0.05, 0xffd79a, x, FLOOR + 0.6, 0.78, { emissive: 0xffb85a, ei: 1.6 }));
    }
  }

  // Wall sconces.
  for (const x of [-0.9, 0.9]) {
    g.add(box(0.06, 0.12, 0.04, PAL.copper, x, FLOOR + 1.15, -1.37, { metal: 0.6 }));
    g.add(sphere(0.05, 0xffd08a, x, FLOOR + 1.24, -1.32, { emissive: 0xffa640, ei: 1.5 }));
  }

  // Arched kitchen pass in the back wall.
  const pass = archSlab(0.8, 0.35, 0.04, 0x3a2416);
  pass.position.set(0, FLOOR + 0.62, -1.37);
  g.add(pass);
  const passGlow = archSlab(0.66, 0.3, 0.02, 0xffc27a, { emissive: 0xff9a3c, ei: 1.1 });
  passGlow.position.set(0, FLOOR + 0.62, -1.34);
  g.add(passGlow);
  g.add(box(1.0, 0.05, 0.22, PAL.driftwood, 0, FLOOR + 0.62, -1.25));

  // Dining tables with wine and plates.
  const tables: [number, number][] = sea ? [[-0.6, 0.1], [0.8, 0.1]] : [[-0.8, 0.2], [0.7, -0.1], [0.0, 0.95]];
  for (const [x, z] of tables) {
    const t = table(0.28, 0.36);
    t.position.set(x, FLOOR + 0.03, z);
    g.add(t);
    const b = bottle();
    b.position.set(x - 0.06, FLOOR + 0.41, z - 0.04);
    g.add(b);
    g.add(cyl(0.08, 0.08, 0.012, PAL.cream, x + 0.1, FLOOR + 0.415, z + 0.06, 14));
    g.add(cyl(0.05, 0.05, 0.014, 0xc9573a, x + 0.1, FLOOR + 0.425, z + 0.06, 12));
    for (const dx of [-0.42, 0.42]) {
      const c = chair();
      c.position.set(x + dx, FLOOR + 0.03, z);
      c.rotation.y = dx < 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(c);
    }
  }

  const warm = new THREE.PointLight(0xffae52, 3.2, 5, 1.4);
  warm.position.set(0, FLOOR + 1.25, -0.3);
  g.add(warm);
  return { group: g, radius: 5.7, target: new THREE.Vector3(0, 0.85, 0) };
}

// ---------------------------------------------------------------- LEGO

function legoStore(): Diorama {
  const g = new THREE.Group();
  g.add(plinth(4.0, 3.2));
  g.add(box(3.5, 0.03, 2.7, 0xd8c29e, 0, FLOOR + 0.015, 0));
  // Wooden-framed Vomero storefront on the left.
  g.add(box(0.12, 1.6, 2.8, PAL.oak, -1.75, FLOOR + 0.8, 0));
  g.add(box(0.14, 1.7, 0.16, PAL.walnut, -1.75, FLOOR + 0.85, -1.35));
  g.add(box(0.14, 1.7, 0.16, PAL.walnut, -1.75, FLOOR + 0.85, 1.35));
  const glassPane = box(0.03, 1.1, 2.2, 0xd6eeef, -1.68, FLOOR + 0.7, 0, { rough: 0.1, opacity: 0.3 });
  glassPane.castShadow = false;
  g.add(glassPane);
  g.add(box(3.6, 1.7, 0.12, PAL.driftwood, 0, FLOOR + 0.85, -1.4));

  // Red 2x2 LEGO roof sign.
  const sign = new THREE.Group();
  sign.add(box(0.12, 0.34, 0.7, 0xd62828, 0, 0, 0, { rough: 0.35 }));
  for (const z of [-0.17, 0.17]) sign.add(cyl(0.09, 0.09, 0.06, 0xd62828, 0, 0.2, z, 14, { rough: 0.35 }));
  sign.position.set(-1.86, FLOOR + 1.45, 0);
  g.add(sign);

  // Pick-a-Brick wall: tiny studded bricks in red, yellow, blue, green, white.
  const colors = [0xd62828, 0xf2c230, 0x1f6fc4, 0x3c9a4a, 0xf4f1ea];
  g.add(box(2.6, 1.35, 0.06, 0xefe6d4, 0.3, FLOOR + 0.75, -1.3));
  let k = 0;
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 12; col++) {
      const c = colors[(row * 3 + col + (row % 2)) % colors.length];
      k++;
      const x = -0.85 + col * 0.21;
      const y = FLOOR + 0.2 + row * 0.21;
      g.add(box(0.19, 0.12, 0.1, c, x, y, -1.22, { rough: 0.35 }));
      for (const dx of [-0.045, 0.045]) g.add(cyl(0.025, 0.025, 0.025, c, x + dx, y + 0.07, -1.22, 8, { rough: 0.35 }));
    }
  }
  void k;

  // Central display table with a mini brick-built Vesuvius.
  g.add(box(1.3, 0.42, 0.8, PAL.oak, 0.1, FLOOR + 0.24, 0.35));
  g.add(box(1.38, 0.04, 0.88, PAL.driftwood, 0.1, FLOOR + 0.47, 0.35));
  const layers: [number, number, number][] = [
    [0.9, 0.1, 0x6b7f45],
    [0.72, 0.1, 0x7d6a45],
    [0.54, 0.1, 0x6e4b32],
    [0.36, 0.1, 0x5a3d2a],
  ];
  layers.forEach(([w, h, c], i) => {
    const y = FLOOR + 0.49 + h / 2 + i * h;
    g.add(box(w, h, w * 0.8, c, 0.1, y, 0.35, { rough: 0.4 }));
    const studs = Math.max(1, Math.round(w / 0.18));
    for (let s = 0; s < studs; s++) {
      g.add(cyl(0.035, 0.035, 0.025, c, 0.1 - w / 2 + (w / studs) * (s + 0.5), y + h / 2 + 0.012, 0.35 - w * 0.2, 8, { rough: 0.4 }));
    }
  });
  g.add(box(0.2, 0.04, 0.16, 0xe2582a, 0.1, FLOOR + 0.91, 0.35, { emissive: 0xff5a1f, ei: 0.8, rough: 0.4 }));

  // Small brick models on side shelves.
  for (const z of [-0.6, 0.9]) {
    g.add(box(0.3, 0.9, 0.5, PAL.walnut, -1.45, FLOOR + 0.45, z));
    g.add(box(0.2, 0.14, 0.3, colors[Math.round(z * 10) % 5 + 2] ?? 0x1f6fc4, -1.42, FLOOR + 0.97, z, { rough: 0.35 }));
  }

  const warm = new THREE.PointLight(0xffae52, 2.6, 5, 1.4);
  warm.position.set(0.2, FLOOR + 1.4, 0.2);
  g.add(warm);
  return { group: g, radius: 5.4, target: new THREE.Vector3(0, 0.9, 0) };
}

export { mat, mesh, box, cyl, sphere, archRing, archSlab, archWall, plinth, lantern, checkerFloor, ownMaterials, FLOOR, lemonTree, bottle, table, chair };
export { pizzeria, cafe, trattoria, legoStore };
export type { Cat };


// ---------------------------------------------------------------- Gelaterias
export function gelateria(seed: string): Diorama {
  const g = new THREE.Group();
  const h = hashSeed(seed);
  g.add(plinth(4.2, 3.3));
  const wallColor = h % 2 === 0 ? 0xe4ebe1 : 0xf4e7d4;

  // Checkered pastel terrazzo floor
  const chk = checkerFloor(3.6, 2.7, 0xf7efe0, 0xd8c8b0, 8);
  chk.position.y = FLOOR + 0.015;
  g.add(chk);

  // Cutaway facade & back wall
  const facade = archWall(2.8, 1.55, 0.12, 0.68, 0.84, wallColor);
  facade.rotation.y = Math.PI / 2;
  facade.position.set(-1.85, FLOOR, 0);
  g.add(facade);
  g.add(box(3.8, 1.7, 0.12, wallColor, 0, FLOOR + 0.85, -1.4));

  // Scalloped pastel striped awning
  const aw = awning(2.3, 0.62, 0xe89a8c, PAL.parchment, 8);
  aw.rotation.y = -Math.PI / 2;
  aw.position.set(-2.14, FLOOR + 1.32, 0);
  g.add(aw);

  // Marble gelato counter with curved glass vitrine, stainless pozzetti lids & colourful gelato tubs
  g.add(box(2.35, 0.72, 0.72, PAL.parchment, -0.25, FLOOR + 0.36, 0.18));
  g.add(box(2.42, 0.07, 0.78, 0xeae2d3, -0.25, FLOOR + 0.74, 0.18, { rough: 0.28 }));
  g.add(box(1.75, 0.34, 0.56, 0xdff2f0, -0.45, FLOOR + 0.94, 0.18, { rough: 0.1, metal: 0.15, opacity: 0.38 }));

  const flavors = [0x4a291c, 0x9dc183, 0xf7df72, 0xd96b78, 0xfbf5e6, 0xb88355];
  for (let i = 0; i < flavors.length; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    g.add(box(0.42, 0.14, 0.2, flavors[i], -0.92 + col * 0.48, FLOOR + 0.84, 0.07 + row * 0.23, { rough: 0.45 }));
  }
  // Brushed steel pozzetti lids on right side of counter
  for (const lz of [0.05, 0.3]) {
    g.add(cyl(0.11, 0.11, 0.04, 0xcfd6d8, 0.62, FLOOR + 0.79, lz, 14, { metal: 0.75, rough: 0.22 }));
    g.add(sphere(0.025, PAL.dark, 0.62, FLOOR + 0.83, lz));
  }
  // Waffle cone rack
  for (let i = 0; i < 4; i++) {
    g.add(cyl(0.06, 0.015, 0.22, 0xd59a5a, 0.82, FLOOR + 0.88 + i * 0.05, 0.24, 10));
  }

  // Back espresso bar & chalkboard flavour menu
  g.add(box(2.5, 0.66, 0.44, PAL.oak, -0.15, FLOOR + 0.33, -1.06));
  g.add(box(0.55, 0.34, 0.3, PAL.copper, 0.52, FLOOR + 0.83, -1.06, { metal: 0.65, rough: 0.28 }));
  g.add(box(1.35, 0.56, 0.05, 0x332820, -0.42, FLOOR + 1.32, -1.31));

  // Small bistro table & chairs
  const t1 = table(0.24, 0.34);
  t1.position.set(1.25, FLOOR, 0.35);
  g.add(t1);
  const c1 = chair(PAL.oak);
  c1.position.set(1.25, FLOOR, 0.7);
  c1.rotation.y = Math.PI;
  g.add(c1);

  addArchitecturalPolish(g, { shutterColor: 0x8db39a, includeVespa: false });
  return { group: g, radius: 5.4, target: new THREE.Vector3(0, 0.88, 0) };
}

// ---------------------------------------------------------------- Fresh Fruit Markets
export function marketStall(seed: string): Diorama {
  const g = new THREE.Group();
  const h = hashSeed(seed);
  g.add(plinth(4.2, 3.3));

  // Warm cobblestone market floor
  const cobble = checkerFloor(3.6, 2.7, 0xcab99f, 0xbaa78b, 10);
  cobble.position.y = FLOOR + 0.015;
  g.add(cobble);

  // Back alley wall with shuttered window
  g.add(box(3.8, 1.7, 0.12, PAL.plaster, 0, FLOOR + 0.85, -1.4));
  steppedCornice(g, -1.85, -1.4, 3.8, 2.8, FLOOR + 1.7);
  const win = shutteredWindow(PAL.terracotta);
  win.position.set(-0.95, FLOOR + 1.12, -1.32);
  g.add(win);

  // Slatted wooden market stall posts & angled striped awning
  for (const x of [-1.35, 1.35]) {
    g.add(box(0.11, 1.52, 0.11, PAL.walnut, x, FLOOR + 0.76, 0.86));
    g.add(box(0.11, 1.68, 0.11, PAL.walnut, x, FLOOR + 0.84, -0.78));
  }
  const canopy = awning(3.0, 1.9, PAL.terracotta, PAL.parchment, 8);
  canopy.position.set(0, FLOOR + 1.62, 0.04);
  canopy.rotation.x = 0.16;
  g.add(canopy);

  // Overhead warm market string lights
  for (let i = 0; i < 6; i++) {
    const lx = -1.25 + i * 0.5;
    g.add(sphere(0.038, 0xffe49e, lx, FLOOR + 1.36 - Math.sin((i / 5) * Math.PI) * 0.08, 0.86, { emissive: 0xffb347, ei: 1.7, rough: 0.2 }));
  }

  // Stacked slatted wooden crates overflowing with ripe mangoes, Amalfi lemons & San Marzano tomatoes
  const crates = [
    { x: -0.88, fruit: 0xf5a623, fruit2: 0xe67e22 }, // golden mangoes
    { x: 0.0, fruit: PAL.lemon, fruit2: 0xffe156 },  // Amalfi lemons
    { x: 0.88, fruit: h % 2 ? 0xd1492f : 0xe05a2b, fruit2: 0xb83820 }, // tomatoes / blood oranges
  ];
  for (const c of crates) {
    g.add(box(0.76, 0.44, 0.92, PAL.oak, c.x, FLOOR + 0.22, 0.12));
    // Crate slats
    for (const sy of [0.1, 0.22, 0.34]) {
      g.add(box(0.78, 0.04, 0.95, PAL.walnut, c.x, FLOOR + sy, 0.12));
    }
    for (let j = 0; j < 9; j++) {
      const fx = c.x - 0.22 + (j % 3) * 0.22;
      const fz = -0.14 + Math.floor(j / 3) * 0.26;
      const s = sphere(0.095, j % 2 ? c.fruit : c.fruit2, fx, FLOOR + 0.5, fz, { rough: 0.5 });
      s.scale.set(1.18, 0.88, 1);
      g.add(s);
    }
  }
  // Hanging brass produce scale
  g.add(cyl(0.016, 0.016, 0.46, PAL.copper, 0.0, FLOOR + 1.24, 0.55, 8, { metal: 0.65 }));
  g.add(cyl(0.18, 0.14, 0.045, PAL.copper, 0.0, FLOOR + 1.0, 0.55, 14, { metal: 0.65, rough: 0.3 }));

  const easel = pavementEasel();
  easel.position.set(-1.55, FLOOR, 1.08);
  easel.rotation.y = 0.4;
  g.add(easel);

  return { group: g, radius: 5.4, target: new THREE.Vector3(0, 0.85, 0) };
}

// ---------------------------------------------------------------- Wine Bars & Salumerias
export function enoteca(seed: string): Diorama {
  const g = new THREE.Group();
  const h = hashSeed(seed);
  g.add(plinth(4.2, 3.3));
  const wallColor = h % 2 === 0 ? 0xe4d2ba : 0xdbc5a8;

  g.add(box(3.7, 0.03, 2.8, 0x8f6b4a, 0, FLOOR + 0.015, 0, { rough: 0.65 }));
  const facade = archWall(2.8, 1.55, 0.12, 0.64, 0.8, wallColor);
  facade.rotation.y = Math.PI / 2;
  facade.position.set(-1.85, FLOOR, 0);
  g.add(facade);
  g.add(box(3.8, 1.7, 0.12, wallColor, 0, FLOOR + 0.85, -1.4));

  // Floor-to-ceiling walnut wine racks with rows of miniature bottles
  g.add(box(2.35, 1.48, 0.3, PAL.walnut, -0.45, FLOOR + 0.74, -1.16));
  for (let row = 0; row < 3; row++) {
    g.add(box(2.26, 0.035, 0.32, PAL.oak, -0.45, FLOOR + 0.28 + row * 0.44, -1.14));
    for (let col = 0; col < 7; col++) {
      const b = bottle((row + col) % 3 === 0 ? 0x2f5238 : PAL.wine);
      b.position.set(-1.42 + col * 0.32, FLOOR + 0.3 + row * 0.44, -1.12);
      g.add(b);
    }
  }

  // Hanging cured prosciutto legs & aged cheese wheels along ceiling beam
  g.add(box(2.4, 0.08, 0.08, PAL.walnut, -0.3, FLOOR + 1.52, -0.38));
  for (const hx of [-1.05, -0.58, -0.1]) {
    g.add(cyl(0.01, 0.01, 0.16, PAL.driftwood, hx, FLOOR + 1.42, -0.38, 6));
    const leg = sphere(0.11, 0x9b4432, hx, FLOOR + 1.24, -0.38, { rough: 0.65 });
    leg.scale.set(0.75, 1.35, 0.75);
    g.add(leg);
  }

  // Marble tasting counter, charcuterie board, cheese wheel & two ruby wine glasses
  g.add(box(2.15, 0.74, 0.62, PAL.oak, -0.25, FLOOR + 0.37, 0.22));
  g.add(box(2.22, 0.07, 0.68, 0xf4eee2, -0.25, FLOOR + 0.76, 0.22, { rough: 0.26 }));
  g.add(box(0.68, 0.04, 0.36, PAL.oak, -0.35, FLOOR + 0.82, 0.22));
  g.add(cyl(0.13, 0.13, 0.09, 0xf3d485, -0.52, FLOOR + 0.88, 0.2, 12));
  g.add(box(0.24, 0.04, 0.18, 0xc2564a, -0.16, FLOOR + 0.86, 0.24));
  for (const gx of [0.28, 0.56]) {
    g.add(cyl(0.055, 0.032, 0.13, PAL.wine, gx, FLOOR + 0.96, 0.22, 10, { rough: 0.2 }));
    g.add(cyl(0.012, 0.012, 0.11, 0xeae4d8, gx, FLOOR + 0.85, 0.22, 8));
  }

  // Oak wine barrel with iron hoops on the right
  g.add(cyl(0.28, 0.26, 0.68, PAL.walnut, 1.28, FLOOR + 0.34, 0.45, 16));
  for (const hy of [0.16, 0.52]) {
    g.add(cyl(0.29, 0.29, 0.035, PAL.dark, 1.28, FLOOR + hy, 0.45, 16, { metal: 0.7, rough: 0.35 }));
  }

  addArchitecturalPolish(g, { shutterColor: PAL.wine, includeVespa: false });
  return { group: g, radius: 5.4, target: new THREE.Vector3(0, 0.88, 0) };
}

// ---------------------------------------------------------------- Thermal Spas & Saunas
export function thermalSpa(seed: string): Diorama {
  const g = new THREE.Group();
  const h = hashSeed(seed);
  g.add(plinth(4.2, 3.3));
  const updates: ((t: number) => void)[] = [];

  // Travertine stone floor & vaulted arched back wall
  g.add(box(3.7, 0.04, 2.8, 0xd8cebc, 0, FLOOR + 0.02, 0, { rough: 0.75 }));
  const backVault = archWall(3.8, 1.75, 0.16, 1.2, 0.95, h % 2 ? 0xe0d6c5 : 0xd6ccba);
  backVault.position.set(0, FLOOR, -1.38);
  g.add(backVault);
  g.add(box(1.3, 1.2, 0.06, 0xc7bba6, 0, FLOOR + 0.6, -1.46));
  steppedCornice(g, -1.85, -1.38, 3.8, 2.8, FLOOR + 1.75);

  // Warm stone wall sconces
  for (const sx of [-1.1, 1.1]) {
    const sc = lantern(0.85);
    sc.position.set(sx, FLOOR + 1.15, -1.24);
    g.add(sc);
  }

  // Recessed travertine thermal pool with stone steps & shimmering turquoise mineral water
  g.add(box(2.15, 0.34, 1.85, 0xcfc4b0, -0.58, FLOOR + 0.17, 0.12));
  g.add(box(1.86, 0.3, 1.56, 0x45a3a5, -0.58, FLOOR + 0.22, 0.12, { rough: 0.16, metal: 0.15, emissive: 0x1a565c, ei: 0.45 }));
  // Submerged stone entry steps
  g.add(box(0.24, 0.14, 0.85, 0xd8cebc, 0.24, FLOOR + 0.24, 0.12));
  g.add(box(0.18, 0.08, 0.85, 0xd8cebc, 0.06, FLOOR + 0.2, 0.12));

  // Tiered cedar Finnish sauna benches & glowing volcanic stone stove on right
  g.add(box(1.02, 0.32, 1.65, 0xc98f52, 1.15, FLOOR + 0.16, -0.15));
  g.add(box(0.64, 0.32, 1.6, 0xb87c40, 1.34, FLOOR + 0.48, -0.15));
  g.add(cyl(0.2, 0.22, 0.46, PAL.dark, 0.78, FLOOR + 0.23, 0.92, 12, { metal: 0.4 }));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    g.add(sphere(0.055, PAL.ember, 0.78 + Math.cos(a) * 0.09, FLOOR + 0.49, 0.92 + Math.sin(a) * 0.09, { emissive: 0xff6b1a, ei: 1.5 }));
  }

  // Animated rising volcanic steam particles
  const st1 = steam(14, -0.7, FLOOR + 0.45, 0.05);
  const st2 = steam(10, 0.78, FLOOR + 0.56, 0.92);
  g.add(st1.pts, st2.pts);
  updates.push(st1.update, st2.update);

  return { group: g, update: (t) => updates.forEach((u) => u(t)), radius: 5.4, target: new THREE.Vector3(0, 0.85, 0) };
}

// ---------------------------------------------------------------- Viewpoints & Belvederes
export function belvedere(seed: string): Diorama {
  const g = new THREE.Group();
  const h = hashSeed(seed);
  g.add(plinth(4.2, 3.3));

  // Stone paved panoramic terrace overlooking shimmering teal bay water on the front-right
  g.add(box(3.7, 0.08, 1.85, 0xd8cab2, 0, FLOOR + 0.04, -0.45, { rough: 0.72 }));
  g.add(box(3.7, 0.04, 1.0, 0x3b7a80, 0, FLOOR + 0.02, 0.92, { rough: 0.18, metal: 0.15, emissive: 0x164147, ei: 0.35 }));

  // Classic Neapolitan stone balustrade overlooking the bay
  g.add(box(3.65, 0.07, 0.16, PAL.stone, 0, FLOOR + 0.56, 0.44));
  g.add(box(3.65, 0.06, 0.18, PAL.tuff, 0, FLOOR + 0.1, 0.44));
  for (let i = 0; i < 11; i++) {
    const bx = -1.65 + i * 0.33;
    g.add(cyl(0.036, 0.044, 0.42, PAL.stone, bx, FLOOR + 0.33, 0.44, 10));
  }

  // Iconic Mediterranean umbrella pine on the left (like Terrazza Sant'Antonio!)
  g.add(cyl(0.07, 0.1, 1.15, PAL.walnut, -1.18, FLOOR + 0.62, -0.45, 10));
  const canopy = sphere(0.62, 0x4b6e3a, -1.15, FLOOR + 1.38, -0.42, { rough: 0.85 });
  canopy.scale.set(1.25, 0.52, 1.1);
  g.add(canopy);
  const canopy2 = sphere(0.45, 0x5d8247, -0.78, FLOOR + 1.24, -0.65, { rough: 0.85 });
  canopy2.scale.set(1.15, 0.48, 1.0);
  g.add(canopy2);

  // Wrought-iron & oak couple bench facing the sunset bay
  g.add(box(0.86, 0.05, 0.28, PAL.oak, 0.35, FLOOR + 0.26, -0.35));
  g.add(box(0.86, 0.24, 0.04, PAL.oak, 0.35, FLOOR + 0.42, -0.48));
  for (const lx of [-0.04, 0.74]) {
    g.add(box(0.04, 0.26, 0.28, PAL.dark, lx, FLOOR + 0.13, -0.35, { metal: 0.7 }));
  }

  // Vintage wrought-iron street lamppost with warm golden-hour lantern
  g.add(cyl(0.024, 0.04, 1.32, PAL.dark, 1.35, FLOOR + 0.68, -0.15, 10, { metal: 0.7 }));
  const lamp = lantern(1.1);
  lamp.position.set(1.35, FLOOR + 1.38, -0.15);
  g.add(lamp);

  // Miniature distant Vesuvius silhouette on the horizon corner if even hash
  if (h % 2 === 0) {
    g.add(cyl(0.14, 0.55, 0.42, 0x8e6953, 1.15, FLOOR + 0.24, 0.92, 12, { flat: true }));
  } else {
    const t = lemonTree();
    t.position.set(1.25, FLOOR + 0.06, -0.82);
    g.add(t);
  }

  return { group: g, radius: 5.4, target: new THREE.Vector3(0, 0.85, 0) };
}
