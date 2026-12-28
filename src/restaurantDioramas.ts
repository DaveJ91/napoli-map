import * as THREE from "three";
import type { Spot } from "./spots";
import type {
  AwningStyle,
  DioramaTextureAtlas,
  SignStyle,
  WallStyle,
  WindowStyle,
} from "./dioramaTextures";

export type SharedLightingMaterials = {
  windowAmberMat: THREE.MeshStandardMaterial;
  doorwayGlowMat: THREE.MeshStandardMaterial;
  lanternMat: THREE.MeshStandardMaterial;
  festoonBulbMat: THREE.MeshStandardMaterial;
  brassPlaqueMat: THREE.MeshStandardMaterial;
};

export type AddSteamFn = (
  x: number,
  y: number,
  z: number,
  count: number,
  rise: number,
  baseScale: number,
) => void;

export type DioramaPalette = {
  cobble: THREE.MeshStandardMaterial;
  plinth: THREE.MeshStandardMaterial;
  trim: THREE.MeshStandardMaterial;
  stoneCastle: THREE.MeshStandardMaterial;
  stoneDark: THREE.MeshStandardMaterial;
  roof: THREE.MeshStandardMaterial;
  roofDark: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  firewood: THREE.MeshStandardMaterial;
  marble: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  shutter: THREE.MeshStandardMaterial;
  shutterDark: THREE.MeshStandardMaterial;
  heritageGreen: THREE.MeshStandardMaterial;
  navy: THREE.MeshStandardMaterial;
  crimson: THREE.MeshStandardMaterial;
  terracottaPot: THREE.MeshStandardMaterial;
  foliage: THREE.MeshStandardMaterial;
  foliageLight: THREE.MeshStandardMaterial;
  lemon: THREE.MeshStandardMaterial;
  orangeFruit: THREE.MeshStandardMaterial;
  chalkboard: THREE.MeshStandardMaterial;
  redCloth: THREE.MeshStandardMaterial;
  whiteCloth: THREE.MeshStandardMaterial;
  checkCloth: THREE.MeshStandardMaterial;
  redChair: THREE.MeshStandardMaterial;
  umbrellaCream: THREE.MeshStandardMaterial;
  bikeYellow: THREE.MeshStandardMaterial;
  tireRubber: THREE.MeshStandardMaterial;
  neonGold: THREE.MeshStandardMaterial;
  skyPoster: THREE.MeshStandardMaterial;
  iceBed: THREE.MeshStandardMaterial;
  crateBlue: THREE.MeshStandardMaterial;
  glassWindbreak: THREE.MeshStandardMaterial;
  patronCoatA: THREE.MeshStandardMaterial;
  patronCoatB: THREE.MeshStandardMaterial;
  patronCoatC: THREE.MeshStandardMaterial;
  patronHead: THREE.MeshStandardMaterial;
  passalacquaGold: THREE.MeshStandardMaterial;
  ovenGlow: THREE.MeshStandardMaterial;
  wineBottle: THREE.MeshStandardMaterial;
  yellowGuard: THREE.MeshStandardMaterial;
};

export type DioramaContext = {
  atlas: DioramaTextureAtlas;
  lighting: SharedLightingMaterials;
  pal: DioramaPalette;
  boxGeo: THREE.BoxGeometry;
  planeGeo: THREE.PlaneGeometry;
  cylGeo: THREE.CylinderGeometry;
  cylLowGeo: THREE.CylinderGeometry;
  coneGeo: THREE.ConeGeometry;
  domeGeo: THREE.SphereGeometry;
  sphereGeo: THREE.SphereGeometry;
  torusGeo: THREE.TorusGeometry;
  dispose: () => void;
};

export const SIGNATURE_DIORAMA_IDS = new Set([
  "michele",
  "kalo",
  "concettina",
  "sorbillo",
  "starita",
  "carmela",
  "damaria",
  "mattonella",
  "tandem",
  "mexico",
  "gran_caffe_gambrinus",
  "attanasio",
  "poppella",
  "esterina",
  "pescheria_azzurra",
  "scaturchio",
]);

const FOOD_CATS = new Set(["Pizza", "Coffee", "Gelato", "Eats", "Wine", "Markets"]);

export function isFoodDioramaSpot(spot: Spot): boolean {
  return SIGNATURE_DIORAMA_IDS.has(spot.id) || FOOD_CATS.has(spot.cat);
}

export function createDioramaContext(
  atlas: DioramaTextureAtlas,
  lighting: SharedLightingMaterials,
): DioramaContext {
  const pal: DioramaPalette = {
    cobble: new THREE.MeshStandardMaterial({ color: 0x5c5856, roughness: 0.92, metalness: 0.06 }),
    plinth: new THREE.MeshStandardMaterial({ color: 0xe3d6c1, roughness: 0.86, metalness: 0.04 }),
    trim: new THREE.MeshStandardMaterial({ color: 0xf4ecdf, roughness: 0.76, metalness: 0.04 }),
    stoneCastle: new THREE.MeshStandardMaterial({ color: 0xc5b092, roughness: 0.88, metalness: 0.04 }),
    stoneDark: new THREE.MeshStandardMaterial({ color: 0x8c7b66, roughness: 0.9, metalness: 0.04 }),
    roof: new THREE.MeshStandardMaterial({ color: 0xb1542d, roughness: 0.76, metalness: 0.05 }),
    roofDark: new THREE.MeshStandardMaterial({ color: 0x8d3f20, roughness: 0.78, metalness: 0.05 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x2a211b, roughness: 0.52, metalness: 0.48 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x6c4227, roughness: 0.72, metalness: 0.08 }),
    woodDark: new THREE.MeshStandardMaterial({ color: 0x452616, roughness: 0.65, metalness: 0.12 }),
    firewood: new THREE.MeshStandardMaterial({ color: 0x53321c, roughness: 0.88, metalness: 0.04 }),
    marble: new THREE.MeshStandardMaterial({ color: 0xf7f2ea, roughness: 0.36, metalness: 0.08 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xd6a352, roughness: 0.32, metalness: 0.62 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0x5d4530, roughness: 0.44, metalness: 0.52 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xc8d0d6, roughness: 0.24, metalness: 0.78 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xc86d39, roughness: 0.38, metalness: 0.46 }),
    shutter: new THREE.MeshStandardMaterial({ color: 0x3f6452, roughness: 0.74, metalness: 0.06 }),
    shutterDark: new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.72, metalness: 0.08 }),
    heritageGreen: new THREE.MeshStandardMaterial({ color: 0x1e4d37, roughness: 0.64, metalness: 0.1 }),
    navy: new THREE.MeshStandardMaterial({ color: 0x1a3152, roughness: 0.52, metalness: 0.2 }),
    crimson: new THREE.MeshStandardMaterial({ color: 0x9b2428, roughness: 0.68, metalness: 0.06 }),
    terracottaPot: new THREE.MeshStandardMaterial({ color: 0xb65833, roughness: 0.8, metalness: 0.04 }),
    foliage: new THREE.MeshStandardMaterial({ color: 0x3f6834, roughness: 0.84, metalness: 0.02 }),
    foliageLight: new THREE.MeshStandardMaterial({ color: 0x5a8846, roughness: 0.82, metalness: 0.02 }),
    lemon: new THREE.MeshStandardMaterial({
      color: 0xf9d83d,
      emissive: 0x5c4700,
      emissiveIntensity: 0.22,
      roughness: 0.46,
      metalness: 0.04,
    }),
    orangeFruit: new THREE.MeshStandardMaterial({
      color: 0xe86e24,
      emissive: 0x451a00,
      emissiveIntensity: 0.16,
      roughness: 0.52,
      metalness: 0.04,
    }),
    chalkboard: new THREE.MeshStandardMaterial({ color: 0x201f20, roughness: 0.88, metalness: 0.04 }),
    redCloth: new THREE.MeshStandardMaterial({ color: 0xa8282b, roughness: 0.76, metalness: 0.04 }),
    whiteCloth: new THREE.MeshStandardMaterial({ color: 0xf8f4ec, roughness: 0.78, metalness: 0.02 }),
    checkCloth: new THREE.MeshStandardMaterial({ color: 0xd9483b, roughness: 0.76, metalness: 0.03 }),
    redChair: new THREE.MeshStandardMaterial({ color: 0xc92c2a, roughness: 0.46, metalness: 0.12 }),
    umbrellaCream: new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.78, metalness: 0.02 }),
    bikeYellow: new THREE.MeshStandardMaterial({
      color: 0xffd026,
      emissive: 0x705400,
      emissiveIntensity: 0.34,
      roughness: 0.36,
      metalness: 0.22,
    }),
    tireRubber: new THREE.MeshStandardMaterial({ color: 0x1d1d1f, roughness: 0.86, metalness: 0.06 }),
    neonGold: new THREE.MeshStandardMaterial({
      color: 0xffe46b,
      emissive: 0xffb71c,
      emissiveIntensity: 1.9,
      roughness: 0.18,
      metalness: 0.08,
    }),
    skyPoster: new THREE.MeshStandardMaterial({ color: 0x3b86c6, roughness: 0.62, metalness: 0.05 }),
    iceBed: new THREE.MeshStandardMaterial({
      color: 0xdff4fa,
      emissive: 0x5ba3be,
      emissiveIntensity: 0.2,
      roughness: 0.22,
      metalness: 0.14,
    }),
    crateBlue: new THREE.MeshStandardMaterial({ color: 0x2277b5, roughness: 0.66, metalness: 0.06 }),
    glassWindbreak: new THREE.MeshStandardMaterial({
      color: 0x89a9b8,
      roughness: 0.14,
      metalness: 0.24,
      transparent: true,
      opacity: 0.46,
    }),
    patronCoatA: new THREE.MeshStandardMaterial({ color: 0x2c3c52, roughness: 0.82, metalness: 0.04 }),
    patronCoatB: new THREE.MeshStandardMaterial({ color: 0x7d3b32, roughness: 0.82, metalness: 0.04 }),
    patronCoatC: new THREE.MeshStandardMaterial({ color: 0x5c6448, roughness: 0.82, metalness: 0.04 }),
    patronHead: new THREE.MeshStandardMaterial({ color: 0xe6bfa0, roughness: 0.76, metalness: 0.02 }),
    passalacquaGold: new THREE.MeshStandardMaterial({
      color: 0xf7cf3c,
      emissive: 0x996d08,
      emissiveIntensity: 0.55,
      roughness: 0.34,
      metalness: 0.28,
    }),
    ovenGlow: new THREE.MeshStandardMaterial({
      color: 0xffa84c,
      emissive: 0xff5a12,
      emissiveIntensity: 1.5,
      roughness: 0.28,
      metalness: 0.05,
    }),
    wineBottle: new THREE.MeshStandardMaterial({ color: 0x284a2a, roughness: 0.26, metalness: 0.18 }),
    yellowGuard: new THREE.MeshStandardMaterial({ color: 0xe8b620, roughness: 0.44, metalness: 0.25 }),
  };

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const planeGeo = new THREE.PlaneGeometry(1, 1);
  const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
  const cylLowGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
  const coneGeo = new THREE.ConeGeometry(0.5, 1, 10);
  const domeGeo = new THREE.SphereGeometry(0.5, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const sphereGeo = new THREE.SphereGeometry(0.5, 10, 8);
  const torusGeo = new THREE.TorusGeometry(0.5, 0.11, 8, 18);

  function dispose() {
    for (const mat of Object.values(pal)) {
      mat.dispose();
    }
    boxGeo.dispose();
    planeGeo.dispose();
    cylGeo.dispose();
    cylLowGeo.dispose();
    coneGeo.dispose();
    domeGeo.dispose();
    sphereGeo.dispose();
    torusGeo.dispose();
  }

  return {
    atlas,
    lighting,
    pal,
    boxGeo,
    planeGeo,
    cylGeo,
    cylLowGeo,
    coneGeo,
    domeGeo,
    sphereGeo,
    torusGeo,
    dispose,
  };
}

// ---------- Low-level primitive builders ----------

function addBox(
  ctx: DioramaContext,
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  rx = 0,
  ry = 0,
  rz = 0,
): THREE.Mesh {
  const m = new THREE.Mesh(ctx.boxGeo, mat);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

function addPlane(
  ctx: DioramaContext,
  parent: THREE.Object3D,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  rx = 0,
  ry = 0,
  rz = 0,
): THREE.Mesh {
  const m = new THREE.Mesh(ctx.planeGeo, mat);
  m.scale.set(w, h, 1);
  m.position.set(x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

function addCyl(
  ctx: DioramaContext,
  parent: THREE.Object3D,
  r: number,
  h: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  lowPoly = true,
  rx = 0,
  rz = 0,
): THREE.Mesh {
  const m = new THREE.Mesh(lowPoly ? ctx.cylLowGeo : ctx.cylGeo, mat);
  m.scale.set(r * 2, h, r * 2);
  m.position.set(x, y, z);
  if (rx || rz) m.rotation.set(rx, 0, rz);
  parent.add(m);
  return m;
}

function addSphere(
  ctx: DioramaContext,
  parent: THREE.Object3D,
  sx: number,
  sy: number,
  sz: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
): THREE.Mesh {
  const m = new THREE.Mesh(ctx.sphereGeo, mat);
  m.scale.set(sx, sy, sz);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

function addCone(
  ctx: DioramaContext,
  parent: THREE.Object3D,
  diameter: number,
  h: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
): THREE.Mesh {
  const m = new THREE.Mesh(ctx.coneGeo, mat);
  m.scale.set(diameter, h, diameter);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

// ---------- Reusable architectural components ----------

function addStreetApron(
  ctx: DioramaContext,
  model: THREE.Group,
  w: number,
  d: number,
  zCenter: number,
  curbMat: THREE.Material = ctx.pal.plinth,
) {
  // Base travertine plinth + dark Neapolitan basalt cobble pavement in front
  addBox(ctx, model, w, 1.0, d, 0, 0.5, zCenter, curbMat);
  addBox(ctx, model, w - 0.6, 0.24, d * 0.48, 0, 1.08, zCenter + d * 0.24, ctx.pal.cobble);
}

function addTerracottaRoof(
  ctx: DioramaContext,
  model: THREE.Group,
  w: number,
  d: number,
  yBase: number,
  ridgeH: number,
  zCenter = -0.8,
  corniceMat: THREE.Material = ctx.pal.trim,
) {
  // Moulded stone cornice eaves
  addBox(ctx, model, w + 1.3, 0.72, d + 1.3, 0, yBase + 0.36, zCenter, corniceMat);
  addBox(ctx, model, w + 0.7, 0.36, d + 0.7, 0, yBase - 0.14, zCenter, corniceMat);
  // Sloped roof planes
  const halfD = (d + 1.0) * 0.5;
  const slopeLen = Math.hypot(halfD, ridgeH);
  const angle = Math.atan2(ridgeH, halfD);
  addBox(ctx, model, w + 1.0, 0.52, slopeLen, 0, yBase + 0.74 + ridgeH * 0.5, zCenter + halfD * 0.5, ctx.pal.roof, angle);
  addBox(ctx, model, w + 1.0, 0.52, slopeLen, 0, yBase + 0.74 + ridgeH * 0.5, zCenter - halfD * 0.5, ctx.pal.roof, -angle);
  // Ridge beam and terracotta barrel tiles
  addBox(ctx, model, w + 1.1, 0.5, 0.6, 0, yBase + 0.8 + ridgeH + 0.12, zCenter, ctx.pal.roofDark);
  const tiles = Math.max(5, Math.round(w / 2.4));
  for (let i = 0; i < tiles; i++) {
    const tx = -w * 0.45 + (w * 0.9 * i) / (tiles - 1);
    addBox(ctx, model, 0.68, 0.34, 0.76, tx, yBase + 0.8 + ridgeH + 0.38, zCenter, ctx.pal.roofDark);
  }
}

function addSignboard(
  ctx: DioramaContext,
  model: THREE.Group,
  w: number,
  h: number,
  x: number,
  y: number,
  zFront: number,
  title: string,
  subtitle: string | undefined,
  style: SignStyle,
  frameMat: THREE.Material,
  accentMat: THREE.MeshStandardMaterial,
  lampCount = 2,
) {
  // Backing box & crisp architectural frame
  addBox(ctx, model, w + 0.7, h + 0.55, 0.48, x, y, zFront + 0.24, frameMat);
  addBox(ctx, model, w + 0.9, 0.26, 0.68, x, y + h * 0.5 + 0.32, zFront + 0.32, frameMat);
  addBox(ctx, model, w + 0.8, 0.22, 0.62, x, y - h * 0.5 - 0.3, zFront + 0.28, frameMat);
  // Front textured signboard plane (clean UVs, no side stretching)
  const sMat = ctx.atlas.signMat(title, subtitle, style);
  addPlane(ctx, model, w, h, x, y, zFront + 0.52, sMat);
  // Overhead gooseneck marquee lamps
  if (lampCount > 0) {
    for (let i = 0; i < lampCount; i++) {
      const t = lampCount === 1 ? 0.5 : i / (lampCount - 1);
      const lx = x - w * 0.36 + w * 0.72 * t;
      addBox(ctx, model, 0.16, 0.16, 0.75, lx, y + h * 0.5 + 0.45, zFront + 0.68, ctx.pal.iron);
      addSphere(ctx, model, 0.48, 0.36, 0.48, lx, y + h * 0.5 + 0.32, zFront + 1.0, accentMat);
    }
  }
}

function addFramedShopWindow(
  ctx: DioramaContext,
  model: THREE.Group,
  w: number,
  h: number,
  x: number,
  y: number,
  zFront: number,
  style: WindowStyle,
  frameMat: THREE.Material,
  sillMat: THREE.Material = ctx.pal.trim,
) {
  // Outer carved/metal surround
  addBox(ctx, model, w + 0.75, h + 0.65, 0.42, x, y, zFront + 0.14, frameMat);
  // Deep interior dark reveal behind glass
  addBox(ctx, model, w + 0.12, h + 0.12, 0.48, x, y, zFront + 0.18, ctx.pal.iron);
  // Glowing textured shopfront window plane
  addPlane(ctx, model, w, h, x, y, zFront + 0.45, ctx.atlas.windowMat(style));
  // Window sill and top lintel
  addBox(ctx, model, w + 1.0, 0.34, 0.74, x, y - h * 0.5 - 0.28, zFront + 0.26, sillMat);
  addBox(ctx, model, w + 0.95, 0.32, 0.68, x, y + h * 0.5 + 0.32, zFront + 0.24, sillMat);
}

function addRecessedPortal(
  ctx: DioramaContext,
  model: THREE.Group,
  w: number,
  h: number,
  x: number,
  yBottom: number,
  zFront: number,
  surroundMat: THREE.Material,
  interiorMat: THREE.Material,
  accentMat: THREE.MeshStandardMaterial,
  arched = false,
) {
  const cy = yBottom + h * 0.5;
  // Side pilasters
  addBox(ctx, model, 0.68, h + 0.4, 0.76, x - w * 0.5 - 0.32, cy, zFront + 0.26, surroundMat);
  addBox(ctx, model, 0.68, h + 0.4, 0.76, x + w * 0.5 + 0.32, cy, zFront + 0.26, surroundMat);
  // Top header or arch
  if (arched) {
    addCyl(ctx, model, w * 0.5 + 0.6, 0.46, x, yBottom + h, zFront + 0.1, surroundMat, false, Math.PI / 2, 0);
    addCyl(ctx, model, w * 0.48, 0.44, x, yBottom + h, zFront + 0.24, interiorMat, false, Math.PI / 2, 0);
    addBox(ctx, model, 0.75, 0.85, 0.72, x, yBottom + h + w * 0.5 + 0.15, zFront + 0.24, ctx.pal.trim);
  } else {
    addBox(ctx, model, w + 1.5, 0.65, 0.74, x, yBottom + h + 0.3, zFront + 0.22, surroundMat);
  }
  // Glowing warm interior doorway plane & threshold step
  addPlane(ctx, model, w, h, x, cy, zFront + 0.46, interiorMat);
  addBox(ctx, model, w + 1.2, 0.28, 1.0, x, yBottom + 0.14, zFront + 0.48, ctx.pal.marble);
  // Twin entrance brass sconces
  addCyl(ctx, model, 0.36, 1.05, x - w * 0.5 - 0.72, yBottom + h * 0.78, zFront + 0.72, accentMat, true);
  addCyl(ctx, model, 0.36, 1.05, x + w * 0.5 + 0.72, yBottom + h * 0.78, zFront + 0.72, accentMat, true);
}

function addTexturedAwning(
  ctx: DioramaContext,
  model: THREE.Group,
  w: number,
  y: number,
  zFront: number,
  depth: number,
  style: AwningStyle,
  slopeAngle = 0.32,
  withPosts = false,
  yFloor = 1.2,
) {
  const mat = ctx.atlas.awningMat(style);
  const zMid = zFront + depth * 0.5;
  // Sloped canopy roof
  addBox(ctx, model, w, 0.24, depth, 0, y, zMid, mat, slopeAngle, 0, 0);
  // Front hanging valance drop
  const frontY = y - Math.sin(slopeAngle) * depth * 0.5 - 0.42;
  const frontZ = zFront + Math.cos(slopeAngle) * depth;
  addBox(ctx, model, w, 0.78, 0.16, 0, frontY, frontZ, mat);
  // Wrought-iron brackets or terrace support posts
  if (withPosts) {
    const postH = frontY - yFloor + 0.35;
    addBox(ctx, model, 0.26, postH, 0.26, -w * 0.47, yFloor + postH * 0.5, frontZ - 0.15, ctx.pal.iron);
    addBox(ctx, model, 0.26, postH, 0.26, w * 0.47, yFloor + postH * 0.5, frontZ - 0.15, ctx.pal.iron);
  } else {
    addBox(ctx, model, 0.18, 0.18, depth * 0.85, -w * 0.46, y - 0.45, zMid - 0.1, ctx.pal.iron, -0.3, 0, 0);
    addBox(ctx, model, 0.18, 0.18, depth * 0.85, w * 0.46, y - 0.45, zMid - 0.1, ctx.pal.iron, -0.3, 0, 0);
  }
}

function addUpperWindowWithBalcony(
  ctx: DioramaContext,
  model: THREE.Group,
  x: number,
  yWin: number,
  zFront: number,
  w = 2.5,
  h = 4.2,
  shutterMat: THREE.Material = ctx.pal.shutter,
  withBalcony = true,
  withFlowers = true,
) {
  // Glowing French door window + shutters + stone lintel
  addBox(ctx, model, w, h, 0.38, x, yWin, zFront + 0.06, ctx.lighting.windowAmberMat);
  addBox(ctx, model, w + 0.7, 0.34, 0.65, x, yWin + h * 0.5 + 0.18, zFront + 0.16, ctx.pal.trim);
  const sw = Math.max(0.68, w * 0.32);
  addBox(ctx, model, sw, h + 0.12, 0.48, x - w * 0.5 - sw * 0.5 - 0.08, yWin, zFront + 0.12, shutterMat);
  addBox(ctx, model, sw, h + 0.12, 0.48, x + w * 0.5 + sw * 0.5 + 0.08, yWin, zFront + 0.12, shutterMat);

  if (withBalcony) {
    const yFloor = yWin - h * 0.5 - 0.22;
    const bw = w + 1.1;
    // Stone slab & corbels
    addBox(ctx, model, bw + 0.5, 0.38, 1.55, x, yFloor, zFront + 0.74, ctx.pal.trim);
    addBox(ctx, model, 0.38, 0.62, 1.1, x - bw * 0.35, yFloor - 0.44, zFront + 0.52, ctx.pal.trim);
    addBox(ctx, model, 0.38, 0.62, 1.1, x + bw * 0.35, yFloor - 0.44, zFront + 0.52, ctx.pal.trim);
    // Wrought-iron railings
    const railH = 1.4;
    addBox(ctx, model, bw + 0.25, 0.14, 0.14, x, yFloor + railH, zFront + 1.44, ctx.pal.iron);
    addBox(ctx, model, bw + 0.25, 0.1, 0.1, x, yFloor + 0.28, zFront + 1.44, ctx.pal.iron);
    addBox(ctx, model, 0.12, 0.14, 1.45, x - bw * 0.5 - 0.06, yFloor + railH, zFront + 0.74, ctx.pal.iron);
    addBox(ctx, model, 0.12, 0.14, 1.45, x + bw * 0.5 + 0.06, yFloor + railH, zFront + 0.74, ctx.pal.iron);
    const bars = Math.max(4, Math.round(bw / 0.7));
    for (let i = 0; i <= bars; i++) {
      const bx = x - bw * 0.5 + (bw * i) / bars;
      addBox(ctx, model, 0.09, railH, 0.09, bx, yFloor + railH * 0.5 + 0.08, zFront + 1.44, ctx.pal.iron);
    }
    if (withFlowers) {
      addBox(ctx, model, bw * 0.5, 0.38, 0.44, x, yFloor + 0.46, zFront + 1.12, ctx.pal.terracottaPot);
      addSphere(ctx, model, bw * 0.54, 0.52, 0.58, x, yFloor + 0.82, zFront + 1.12, ctx.pal.foliageLight);
    }
  } else {
    addBox(ctx, model, w + 0.75, 0.34, 0.68, x, yWin - h * 0.5 - 0.18, zFront + 0.16, ctx.pal.trim);
  }
}

function addFestoonLights(
  ctx: DioramaContext,
  model: THREE.Group,
  x1: number,
  x2: number,
  y: number,
  z: number,
  count: number,
) {
  const span = x2 - x1;
  addBox(ctx, model, span, 0.07, 0.07, (x1 + x2) * 0.5, y + 0.08, z, ctx.pal.iron);
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const bx = x1 + span * t;
    const sag = Math.sin(t * Math.PI) * 0.52;
    addSphere(ctx, model, 0.34, 0.4, 0.34, bx, y - sag, z, ctx.lighting.festoonBulbMat);
  }
}

function addBistroTable(
  ctx: DioramaContext,
  model: THREE.Group,
  x: number,
  y: number,
  z: number,
  topMat: THREE.Material,
  chairMat: THREE.Material,
  accentMat?: THREE.Material,
  espressoCups = false,
  basilPot = false,
) {
  addCyl(ctx, model, 0.13, 0.96, x, y + 0.48, z, ctx.pal.iron, true);
  addCyl(ctx, model, 0.9, 0.18, x, y + 1.0, z, topMat, true);
  // Two chairs flanking the table
  for (const side of [-1, 1]) {
    addBox(ctx, model, 0.54, 0.6, 0.54, x + side * 1.08, y + 0.32, z, chairMat);
    addBox(ctx, model, 0.12, 0.72, 0.54, x + side * 1.32, y + 0.9, z, chairMat);
  }
  if (espressoCups) {
    addCyl(ctx, model, 0.14, 0.22, x - 0.32, y + 1.2, z + 0.1, ctx.pal.whiteCloth, true);
    addCyl(ctx, model, 0.14, 0.22, x + 0.32, y + 1.2, z - 0.08, ctx.pal.whiteCloth, true);
  } else if (basilPot) {
    addBox(ctx, model, 0.34, 0.34, 0.34, x, y + 1.24, z, ctx.pal.redCloth);
    addSphere(ctx, model, 0.48, 0.42, 0.48, x, y + 1.54, z, ctx.pal.foliageLight);
  } else if (accentMat) {
    addCyl(ctx, model, 0.13, 0.34, x, y + 1.26, z, accentMat, true);
  }
}

function addPatioUmbrella(
  ctx: DioramaContext,
  model: THREE.Group,
  x: number,
  yFloor: number,
  z: number,
  radius: number,
  poleH: number,
  canopyMat: THREE.Material = ctx.pal.umbrellaCream,
) {
  addCyl(ctx, model, 0.22, 0.24, x, yFloor + 0.12, z, ctx.pal.stoneDark, true);
  addCyl(ctx, model, 0.12, poleH, x, yFloor + poleH * 0.5, z, ctx.pal.wood, true);
  addCone(ctx, model, radius * 2, 1.35, x, yFloor + poleH + 0.4, z, canopyMat);
  addSphere(ctx, model, 0.26, 0.26, 0.26, x, yFloor + poleH + 1.12, z, ctx.pal.brass);
}

function addPottedTree(
  ctx: DioramaContext,
  model: THREE.Group,
  x: number,
  y: number,
  z: number,
  withLemons = true,
  squarePlanter = false,
) {
  if (squarePlanter) {
    addBox(ctx, model, 1.28, 1.25, 1.28, x, y + 0.62, z, ctx.pal.wood);
    addBox(ctx, model, 1.4, 0.2, 1.4, x, y + 1.28, z, ctx.pal.terracottaPot);
  } else {
    addCyl(ctx, model, 0.66, 1.1, x, y + 0.55, z, ctx.pal.terracottaPot, true);
    addCyl(ctx, model, 0.76, 0.2, x, y + 1.14, z, ctx.pal.terracottaPot, true);
  }
  addCyl(ctx, model, 0.14, 1.35, x, y + 1.78, z, ctx.pal.wood, true);
  addSphere(ctx, model, 1.85, 1.65, 1.85, x, y + 2.88, z, ctx.pal.foliage);
  addSphere(ctx, model, 1.28, 1.15, 1.28, x + 0.34, y + 3.26, z + 0.22, ctx.pal.foliageLight);
  if (withLemons) {
    addSphere(ctx, model, 0.3, 0.24, 0.3, x - 0.52, y + 2.86, z + 0.68, ctx.pal.lemon);
    addSphere(ctx, model, 0.28, 0.24, 0.28, x + 0.54, y + 3.12, z + 0.56, ctx.pal.lemon);
  }
}

function addWaitingPatron(
  ctx: DioramaContext,
  model: THREE.Group,
  x: number,
  yFloor: number,
  z: number,
  coatIdx: number,
  holdingBox = false,
) {
  const coats = [ctx.pal.patronCoatA, ctx.pal.patronCoatB, ctx.pal.patronCoatC];
  const coatMat = coats[coatIdx % coats.length];
  // Legs, torso, head
  addBox(ctx, model, 0.22, 0.85, 0.24, x - 0.14, yFloor + 0.42, z, ctx.pal.iron);
  addBox(ctx, model, 0.22, 0.85, 0.24, x + 0.14, yFloor + 0.42, z, ctx.pal.iron);
  addBox(ctx, model, 0.68, 1.05, 0.42, x, yFloor + 1.34, z, coatMat);
  addSphere(ctx, model, 0.46, 0.48, 0.46, x, yFloor + 2.12, z, ctx.pal.patronHead);
  if (holdingBox) {
    addBox(ctx, model, 0.72, 0.14, 0.72, x, yFloor + 1.25, z + 0.46, ctx.pal.whiteCloth);
  }
}

function addOvenChimney(
  ctx: DioramaContext,
  model: THREE.Group,
  addSteam: AddSteamFn,
  x: number,
  yRoof: number,
  z: number,
) {
  addBox(ctx, model, 2.4, 5.4, 2.4, x, yRoof + 2.5, z, ctx.pal.roofDark);
  addBox(ctx, model, 2.9, 0.65, 2.9, x, yRoof + 5.3, z, ctx.pal.trim);
  addCyl(ctx, model, 0.62, 1.3, x, yRoof + 6.2, z, ctx.pal.terracottaPot, true);
  addSteam(x, yRoof + 7.2, z, 3, 9.5, 1.55);
}

function addChalkboardStand(ctx: DioramaContext, model: THREE.Group, x: number, yFloor: number, z: number) {
  addBox(ctx, model, 1.05, 1.55, 0.16, x, yFloor + 0.78, z, ctx.pal.wood, -0.14, 0.22, 0);
  addBox(ctx, model, 0.84, 1.24, 0.2, x, yFloor + 0.82, z + 0.03, ctx.pal.chalkboard, -0.14, 0.22, 0);
  addBox(ctx, model, 0.56, 0.1, 0.22, x, yFloor + 1.12, z + 0.06, ctx.pal.whiteCloth, -0.14, 0.22, 0);
  addBox(ctx, model, 0.64, 0.08, 0.22, x, yFloor + 0.84, z + 0.06, ctx.pal.whiteCloth, -0.14, 0.22, 0);
}

function addFirewoodStack(ctx: DioramaContext, model: THREE.Group, x: number, yFloor: number, z: number) {
  addBox(ctx, model, 1.65, 0.14, 0.9, x, yFloor + 0.07, z, ctx.pal.wood);
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const lx = x - 0.45 + col * 0.45 + (row % 2) * 0.12;
      const ly = yFloor + 0.3 + row * 0.34;
      addCyl(ctx, model, 0.16, 0.85, lx, ly, z, col % 2 === 0 ? ctx.pal.firewood : ctx.pal.wood, true, Math.PI / 2, 0);
    }
  }
}

function addWineBarrel(
  ctx: DioramaContext,
  model: THREE.Group,
  x: number,
  yFloor: number,
  z: number,
  accentMat: THREE.MeshStandardMaterial,
) {
  addCyl(ctx, model, 0.62, 1.55, x, yFloor + 0.78, z, ctx.pal.wood, true);
  addCyl(ctx, model, 0.66, 0.12, x, yFloor + 0.38, z, ctx.pal.iron, true);
  addCyl(ctx, model, 0.66, 0.12, x, yFloor + 1.18, z, ctx.pal.iron, true);
  // Wine bottle and warm candle perched on barrel top
  addCyl(ctx, model, 0.11, 0.52, x - 0.2, yFloor + 1.82, z, ctx.pal.wineBottle, true);
  addCyl(ctx, model, 0.11, 0.3, x + 0.2, yFloor + 1.71, z + 0.1, accentMat, true);
}

function addProduceCrate(
  ctx: DioramaContext,
  model: THREE.Group,
  x: number,
  yFloor: number,
  z: number,
  fruitMat: THREE.Material,
) {
  addBox(ctx, model, 1.7, 1.05, 1.25, x, yFloor + 0.52, z, ctx.pal.wood);
  for (let i = -1; i <= 1; i++) {
    addSphere(ctx, model, 0.46, 0.42, 0.46, x + i * 0.44, yFloor + 1.12, z - 0.14, fruitMat);
    addSphere(ctx, model, 0.44, 0.4, 0.44, x + i * 0.38, yFloor + 1.16, z + 0.24, fruitMat);
  }
}

function addYellowBicycle(
  ctx: DioramaContext,
  model: THREE.Group,
  x: number,
  yCenter: number,
  zFront: number,
) {
  const wheelOffset = 2.15;
  const wheelY = yCenter;
  const wheelR = 1.05;

  // Two spoked wheels (rubber tires + yellow rims + crossed spokes)
  for (const side of [-1, 1]) {
    const wx = x + side * wheelOffset;
    const tire = new THREE.Mesh(ctx.torusGeo, ctx.pal.tireRubber);
    tire.scale.set(wheelR * 2, wheelR * 2, 1.1);
    tire.position.set(wx, wheelY, zFront);
    model.add(tire);
    addCyl(ctx, model, 0.14, 0.28, wx, wheelY, zFront, ctx.pal.chrome, true, Math.PI / 2, 0);
    for (let s = 0; s < 4; s++) {
      addBox(ctx, model, wheelR * 1.9, 0.06, 0.06, wx, wheelY, zFront, ctx.pal.chrome, 0, 0, (s * Math.PI) / 4);
    }
  }

  // Bright yellow tandem diamond frame tubes
  addBox(ctx, model, wheelOffset * 1.92, 0.16, 0.16, x, wheelY + 0.82, zFront, ctx.pal.bikeYellow, 0, 0, 0.06);
  addBox(ctx, model, wheelOffset * 1.65, 0.16, 0.16, x - 0.1, wheelY + 0.08, zFront, ctx.pal.bikeYellow);
  // Twin seat tubes & chainring cranks
  addBox(ctx, model, 0.15, 1.35, 0.15, x - 0.72, wheelY + 0.62, zFront, ctx.pal.bikeYellow, 0, 0, 0.18);
  addBox(ctx, model, 0.15, 1.42, 0.15, x + 0.55, wheelY + 0.68, zFront, ctx.pal.bikeYellow, 0, 0, 0.18);
  // Rear stays and front fork
  addBox(ctx, model, 1.48, 0.13, 0.13, x - 1.45, wheelY + 0.42, zFront, ctx.pal.bikeYellow, 0, 0, 0.58);
  addBox(ctx, model, 0.16, 1.55, 0.16, x + 1.85, wheelY + 0.68, zFront, ctx.pal.bikeYellow, 0, 0, 0.34);
  // Diagonal brace
  addBox(ctx, model, 1.72, 0.14, 0.14, x + 1.15, wheelY + 0.56, zFront, ctx.pal.bikeYellow, 0, 0, 0.52);
  // Twin tandem saddles & handlebars
  addBox(ctx, model, 0.56, 0.16, 0.28, x - 0.88, wheelY + 1.34, zFront, ctx.pal.tireRubber);
  addBox(ctx, model, 0.56, 0.16, 0.28, x + 0.38, wheelY + 1.44, zFront, ctx.pal.tireRubber);
  addBox(ctx, model, 0.22, 0.14, 0.95, x + 1.62, wheelY + 1.52, zFront, ctx.pal.iron);
  // Wrought-iron mounting brackets behind the bicycle
  addBox(ctx, model, 0.14, 0.75, 0.48, x - 1.1, wheelY - 0.25, zFront - 0.26, ctx.pal.iron);
  addBox(ctx, model, 0.14, 0.75, 0.48, x + 1.1, wheelY - 0.25, zFront - 0.26, ctx.pal.iron);
}

// ---------- 16 Signature Bespoke Restaurant & Cafe Dioramas ----------

function buildDaMichele(
  ctx: DioramaContext,
  model: THREE.Group,
  accentMat: THREE.MeshStandardMaterial,
  addSteam: AddSteamFn,
) {
  addStreetApron(ctx, model, 24.5, 22.0, 2.0);
  // Corner pale-ochre Neapolitan palazzo
  addBox(ctx, model, 20.0, 20.8, 14.4, 0, 11.4, -1.0, ctx.atlas.wallMat("neapolitan-ochre"));
  // Chamfered/rounded limestone corner pilasters & horizontal rustication bands
  for (const sx of [-9.9, 9.9]) {
    addCyl(ctx, model, 0.75, 20.8, sx, 11.4, 6.1, ctx.pal.trim, true);
    addBox(ctx, model, 1.35, 20.8, 1.35, sx, 11.4, -8.0, ctx.pal.trim);
  }
  addBox(ctx, model, 20.6, 0.55, 15.0, 0, 12.8, -1.0, ctx.pal.trim);
  addTerracottaRoof(ctx, model, 20.0, 14.4, 21.8, 3.4, -1.0);

  // Dark green & gold arched signboard "DA MICHELE / DAL 1870"
  addSignboard(
    ctx,
    model,
    11.4,
    4.0,
    0,
    10.2,
    6.2,
    "DA MICHELE",
    "DAL 1870",
    "heritage-green",
    ctx.pal.heritageGreen,
    accentMat,
    3,
  );
  // Subtle heritage arch crown over the signboard
  addBox(ctx, model, 7.6, 0.55, 0.52, 0, 12.55, 6.45, ctx.pal.brass);

  // Twin green-framed glowing oven-view windows + recessed double doorway
  addFramedShopWindow(ctx, model, 4.8, 4.6, -6.1, 4.3, 6.2, "pizza-oven", ctx.pal.heritageGreen);
  addFramedShopWindow(ctx, model, 4.8, 4.6, 6.1, 4.3, 6.2, "pizza-oven", ctx.pal.heritageGreen);
  addRecessedPortal(ctx, model, 3.8, 6.0, 0, 1.2, 6.2, ctx.pal.heritageGreen, ctx.lighting.doorwayGlowMat, accentMat);

  // Brass ticket board & iconic wall crest beside the entrance
  addBox(ctx, model, 1.35, 1.65, 0.24, 2.95, 5.2, 6.45, ctx.pal.brass);
  addBox(ctx, model, 1.05, 1.25, 0.28, 2.95, 5.2, 6.5, ctx.pal.chalkboard);
  addCyl(ctx, model, 0.62, 0.22, -2.95, 5.8, 6.45, ctx.pal.brass, true, Math.PI / 2, 0);

  // Upper Neapolitan palazzo balconies with green shutters
  for (const ux of [-6.0, 0, 6.0]) {
    addUpperWindowWithBalcony(ctx, model, ux, 16.8, 6.2, 2.5, 4.1, ctx.pal.shutter, true, ux === 0);
  }

  // Stylized 3D queue of waiting patrons gathered on the cobble apron
  addWaitingPatron(ctx, model, -3.6, 1.2, 8.6, 0, true);
  addWaitingPatron(ctx, model, -2.2, 1.2, 9.2, 1, false);
  addWaitingPatron(ctx, model, -0.7, 1.2, 8.8, 2, false);
  addWaitingPatron(ctx, model, 1.1, 1.2, 9.4, 0, true);
  addWaitingPatron(ctx, model, 2.6, 1.2, 8.5, 1, false);
  addWaitingPatron(ctx, model, 4.2, 1.2, 9.8, 2, false);
  addWaitingPatron(ctx, model, -5.0, 1.2, 9.9, 1, false);

  addFirewoodStack(ctx, model, -7.8, 1.2, 7.6);
  addPottedTree(ctx, model, 8.4, 1.2, 8.2, true);
  addOvenChimney(ctx, model, addSteam, 6.2, 23.0, -3.6);
}

function build50Kalo(
  ctx: DioramaContext,
  model: THREE.Group,
  accentMat: THREE.MeshStandardMaterial,
  addSteam: AddSteamFn,
) {
  addStreetApron(ctx, model, 26.0, 22.8, 2.4, ctx.pal.stoneDark);
  // Ground floor: sleek dark-anthracite modern corner storefront
  addBox(ctx, model, 21.8, 11.4, 14.4, 0, 6.8, -1.0, ctx.atlas.wallMat("modern-anthracite"));
  // Upper Neapolitan pale-travertine palazzo storey above 50 Kalo (matching real Piazza della Repubblica facade)
  addBox(ctx, model, 21.4, 9.6, 14.0, 0, 17.3, -1.0, ctx.atlas.wallMat("pale-travertine"));
  addBox(ctx, model, 22.2, 0.72, 14.8, 0, 12.6, -1.0, ctx.pal.trim);
  addTerracottaRoof(ctx, model, 21.4, 14.0, 22.1, 3.0, -1.0);

  // Crisp illuminated fascia sign "50 KALO / CIRO SALVO"
  addSignboard(
    ctx,
    model,
    13.2,
    4.1,
    0,
    10.15,
    6.2,
    "50 KALÒ",
    "CIRO SALVO",
    "modern-dark",
    ctx.pal.iron,
    accentMat,
    4,
  );

  // Three wide floor-to-ceiling backlit modern-dining glass bays
  addFramedShopWindow(ctx, model, 5.4, 5.4, -6.5, 4.2, 6.2, "modern-dining", ctx.pal.iron, ctx.pal.chrome);
  addFramedShopWindow(ctx, model, 5.2, 5.4, 0, 4.2, 6.2, "modern-dining", ctx.pal.iron, ctx.pal.chrome);
  addFramedShopWindow(ctx, model, 5.4, 5.4, 6.5, 4.2, 6.2, "modern-dining", ctx.pal.iron, ctx.pal.chrome);

  // Matte slate modern terrace canopy with slim dark steel supports
  addTexturedAwning(ctx, model, 20.6, 7.35, 6.3, 4.6, "slate-modern", 0.14, true, 1.2);
  addFestoonLights(ctx, model, -9.6, 9.6, 6.8, 10.6, 8);

  // Sleek glass terrace perimeter windbreak
  addBox(ctx, model, 21.0, 1.8, 0.14, 0, 2.1, 12.2, ctx.pal.glassWindbreak);
  for (const px of [-10.4, -3.5, 3.5, 10.4]) {
    addBox(ctx, model, 0.18, 2.0, 0.18, px, 2.2, 12.2, ctx.pal.iron);
  }

  // Upper palazzo balconies
  for (const ux of [-6.8, 0, 6.8]) {
    addUpperWindowWithBalcony(ctx, model, ux, 17.2, 6.0, 2.6, 4.1, ctx.pal.shutterDark, true, false);
  }

  // Sleek terrace tables with signature red chairs
  for (const tx of [-7.5, -2.5, 2.5, 7.5]) {
    addBistroTable(ctx, model, tx, 1.2, 9.6, ctx.pal.marble, ctx.pal.redChair, accentMat);
  }
  addPottedTree(ctx, model, -11.0, 1.2, 9.0, false, true);
  addPottedTree(ctx, model, 11.0, 1.2, 9.0, false, true);
  addOvenChimney(ctx, model, addSteam, 7.2, 23.2, -3.5);
}

function buildConcettina(
  ctx: DioramaContext,
  model: THREE.Group,
  accentMat: THREE.MeshStandardMaterial,
  addSteam: AddSteamFn,
) {
  addStreetApron(ctx, model, 25.2, 22.8, 2.4);
  // Pale travertine Sanita facade
  addBox(ctx, model, 19.6, 20.6, 14.0, 0, 11.3, -1.0, ctx.atlas.wallMat("pale-travertine"));
  addBox(ctx, model, 20.4, 0.56, 14.8, 0, 12.8, -1.0, ctx.pal.trim);
  addTerracottaRoof(ctx, model, 19.6, 14.0, 21.6, 3.2, -1.0);

  // Vintage crimson signboard "CONCETTINA AI TRE SANTI / DAL 1951"
  addSignboard(
    ctx,
    model,
    12.4,
    4.1,
    0,
    10.3,
    6.0,
    "CONCETTINA AI TRE SANTI",
    "DAL 1951",
    "vintage-red",
    ctx.pal.trim,
    accentMat,
    3,
  );

  // Warm glowing arched entrance flanked by pizza-oven windows
  addRecessedPortal(ctx, model, 4.0, 5.4, 0, 1.2, 6.0, ctx.pal.trim, ctx.lighting.doorwayGlowMat, accentMat, true);
  addFramedShopWindow(ctx, model, 4.6, 4.6, -6.2, 4.2, 6.0, "pizza-oven", ctx.pal.trim);
  addFramedShopWindow(ctx, model, 4.6, 4.6, 6.2, 4.2, 6.0, "pizza-oven", ctx.pal.trim);

  // Upper Baroque-trimmed Sanita balconies
  for (const ux of [-5.8, 0, 5.8]) {
    addUpperWindowWithBalcony(ctx, model, ux, 16.8, 6.0, 2.5, 4.0, ctx.pal.shutter, true, true);
  }

  // Row of 3 iconic creamy-white patio umbrellas over round marble bistro tables with basil pots
  for (const ux of [-6.4, 0, 6.4]) {
    addPatioUmbrella(ctx, model, ux, 1.2, 9.6, 2.75, 4.6, ctx.pal.umbrellaCream);
    addBistroTable(ctx, model, ux, 1.2, 9.6, ctx.pal.marble, ctx.pal.wood, undefined, false, true);
  }
  addFestoonLights(ctx, model, -8.5, 8.5, 6.5, 9.6, 7);

  // Lush ivy planter flanks
  addBox(ctx, model, 1.5, 1.3, 4.8, -10.2, 1.85, 9.0, ctx.pal.heritageGreen);
  addSphere(ctx, model, 1.8, 1.4, 4.4, -10.2, 2.9, 9.0, ctx.pal.foliage);
  addBox(ctx, model, 1.5, 1.3, 4.8, 10.2, 1.85, 9.0, ctx.pal.heritageGreen);
  addSphere(ctx, model, 1.8, 1.4, 4.4, 10.2, 2.9, 9.0, ctx.pal.foliageLight);

  addOvenChimney(ctx, model, addSteam, -5.8, 22.8, -3.6);
}

function buildSorbillo(
  ctx: DioramaContext,
  model: THREE.Group,
  accentMat: THREE.MeshStandardMaterial,
  addSteam: AddSteamFn,
) {
  addStreetApron(ctx, model, 22.0, 21.8, 2.0);
  // Tall narrow Spaccanapoli palazzo: burgundy-stone ground floor + warm ochre upper floors
  addBox(ctx, model, 17.6, 11.4, 13.8, 0, 6.8, -1.0, ctx.atlas.wallMat("burgundy-stone"));
  addBox(ctx, model, 17.4, 13.4, 13.6, 0, 19.2, -1.0, ctx.atlas.wallMat("neapolitan-ochre"));
  addBox(ctx, model, 18.2, 0.56, 14.4, 0, 12.6, -1.0, ctx.pal.trim);
  addBox(ctx, model, 18.0, 0.44, 14.2, 0, 19.2, -1.0, ctx.pal.trim);
  addTerracottaRoof(ctx, model, 17.4, 13.6, 25.9, 3.0, -1.0);

  // Gold "GINO SORBILLO / VIA DEI TRIBUNALI" burgundy-marble plaque
  addSignboard(
    ctx,
    model,
    11.6,
    3.9,
    0,
    10.1,
    5.9,
    "GINO SORBILLO",
    "VIA DEI TRIBUNALI",
    "burgundy-marble",
    ctx.pal.brass,
    accentMat,
    3,
  );
  // Slanted striped entrance awning cleanly below signboard
  addTexturedAwning(ctx, model, 11.4, 7.2, 5.95, 2.7, "red-cream", 0.3);

  // Deep burgundy-stone portal + oven windows
  addRecessedPortal(ctx, model, 3.8, 5.7, 0, 1.2, 5.9, ctx.pal.bronze, ctx.lighting.doorwayGlowMat, accentMat);
  addFramedShopWindow(ctx, model, 4.0, 4.5, -5.4, 4.2, 5.9, "pizza-oven", ctx.pal.bronze);
  addFramedShopWindow(ctx, model, 4.0, 4.5, 5.4, 4.2, 5.9, "pizza-oven", ctx.pal.bronze);

  // Two tiers of green-shuttered Juliette balconies with wrought-iron railings
  for (const yTier of [15.8, 22.3]) {
    for (const ux of [-4.4, 4.4]) {
      addUpperWindowWithBalcony(ctx, model, ux, yTier, 5.8, 2.4, 3.7, ctx.pal.shutter, true, yTier < 17);
    }
  }

  // Row of signature square-planter sidewalk trees + bustling waiting crowd
  addPottedTree(ctx, model, -7.8, 1.2, 8.0, false, true);
  addPottedTree(ctx, model, -4.6, 1.2, 9.6, false, true);
  addPottedTree(ctx, model, 7.8, 1.2, 8.0, false, true);

  addWaitingPatron(ctx, model, -2.4, 1.2, 8.8, 1, false);
  addWaitingPatron(ctx, model, -0.8, 1.2, 9.5, 0, true);
  addWaitingPatron(ctx, model, 0.9, 1.2, 8.7, 2, false);
  addWaitingPatron(ctx, model, 2.4, 1.2, 9.4, 1, false);
  addWaitingPatron(ctx, model, 4.1, 1.2, 8.9, 0, true);
  addWaitingPatron(ctx, model, 5.4, 1.2, 9.8, 2, false);

  addOvenChimney(ctx, model, addSteam, 5.0, 27.0, -3.5);
}

function buildStarita(
  ctx: DioramaContext,
  model: THREE.Group,
  accentMat: THREE.MeshStandardMaterial,
  addSteam: AddSteamFn,
) {
  addStreetApron(ctx, model, 24.4, 22.0, 2.2);
  // Terracotta-ochre Materdei corner palazzo
  addBox(ctx, model, 20.4, 20.8, 14.4, 0, 11.4, -1.0, ctx.atlas.wallMat("terracotta-stucco"));
  // Corner tuff quoins
  for (const sx of [-10.1, 10.1]) {
    for (let qy = 2.4; qy < 20.4; qy += 3.2) {
      addBox(ctx, model, 0.95, 1.6, 1.4, sx, qy, 6.0, ctx.pal.stoneCastle);
    }
  }
  addBox(ctx, model, 21.0, 0.56, 15.0, 0, 12.9, -1.0, ctx.pal.trim);
  addTerracottaRoof(ctx, model, 20.4, 14.4, 21.8, 3.4, -1.0);

  // Illuminated "STARITA / DAL 1901" vintage-red signboard
  addSignboard(
    ctx,
    model,
    11.8,
    4.0,
    0,
    10.4,
    6.2,
    "STARITA",
    "DAL 1901",
    "vintage-red",
    ctx.pal.brass,
    accentMat,
    3,
  );
  // Bold crimson-solid scalloped awning
  addTexturedAwning(ctx, model, 18.4, 7.5, 6.25, 3.4, "crimson-solid", 0.3);
  addFestoonLights(ctx, model, -8.6, 8.6, 6.6, 9.5, 7);

  // Arched pizza-oven windows with red-tiled dome glow
  addFramedShopWindow(ctx, model, 4.8, 4.6, -5.9, 4.0, 6.2, "pizza-oven", ctx.pal.stoneCastle);
  addCyl(ctx, model, 2.4, 0.38, -5.9, 6.3, 6.32, ctx.pal.stoneCastle, false, Math.PI / 2, 0);
  addFramedShopWindow(ctx, model, 4.8, 4.6, 5.9, 4.0, 6.2, "pizza-oven", ctx.pal.stoneCastle);
  addCyl(ctx, model, 2.4, 0.38, 5.9, 6.3, 6.32, ctx.pal.stoneCastle, false, Math.PI / 2, 0);
  addRecessedPortal(ctx, model, 3.8, 5.6, 0, 1.2, 6.2, ctx.pal.crimson, ctx.lighting.doorwayGlowMat, accentMat, true);

  // Upper Materdei shuttered windows + balconies
  for (const ux of [-6.0, 0, 6.0]) {
    addUpperWindowWithBalcony(ctx, model, ux, 16.9, 6.2, 2.5, 4.0, ctx.pal.shutter, true, true);
  }

  // Red-clothed terrace tables
  for (const tx of [-6.4, 0, 6.4]) {
    addBistroTable(ctx, model, tx, 1.2, 10.0, ctx.pal.redCloth, ctx.pal.redChair, accentMat);
  }
  addPottedTree(ctx, model, -9.4, 1.2, 8.2, true);
  addPottedTree(ctx, model, 9.4, 1.2, 8.2, true);
  addFirewoodStack(ctx, model, -3.0, 1.2, 7.3);
  addOvenChimney(ctx, model, addSteam, 6.2, 23.0, -3.6);
}

function buildDaCarmela(
  ctx: DioramaContext,
  model: THREE.Group,
  accentMat: THREE.MeshStandardMaterial,
  addSteam: AddSteamFn,
) {
  addStreetApron(ctx, model, 24.0, 22.4, 2.2);
  // Warm Neapolitan ochre stucco palazzo
  addBox(ctx, model, 19.2, 20.4, 14.0, 0, 11.2, -1.0, ctx.atlas.wallMat("neapolitan-ochre"));
  addBox(ctx, model, 19.8, 0.52, 14.6, 0, 12.9, -1.0, ctx.pal.trim);
  addTerracottaRoof(ctx, model, 19.2, 14.0, 21.4, 3.2, -1.0);

  // Unmistakable glowing neon "TRATTORIA DA CARMELA" signboard with neon gold tube rails
  addSignboard(
    ctx,
    model,
    12.4,
    4.1,
    0,
    10.45,
    6.0,
    "TRATTORIA DA CARMELA",
    "NAPOLI",
    "neon-trattoria",
    ctx.pal.woodDark,
    accentMat,
    0,
  );
  addBox(ctx, model, 12.6, 0.16, 0.22, 0, 12.65, 6.56, ctx.pal.neonGold);
  addBox(ctx, model, 12.6, 0.16, 0.22, 0, 8.25, 6.56, ctx.pal.neonGold);

  // Yellow-checkered awning canopy + doorway drapes
  addTexturedAwning(ctx, model, 17.8, 7.45, 6.05, 4.2, "yellow-check", 0.22, true, 1.2);
  // Yellow-checkered vertical doorway curtains framing the glowing trattoria bays
  const checkMat = ctx.atlas.awningMat("yellow-check");
  addBox(ctx, model, 1.1, 5.2, 0.35, -3.1, 4.1, 6.28, checkMat);
  addBox(ctx, model, 1.1, 5.2, 0.35, 3.1, 4.1, 6.28, checkMat);

  addFramedShopWindow(ctx, model, 4.6, 4.6, -6.0, 4.1, 6.0, "trattoria-warm", ctx.pal.wood);
  addFramedShopWindow(ctx, model, 4.6, 4.6, 6.0, 4.1, 6.0, "trattoria-warm", ctx.pal.wood);
  addRecessedPortal(ctx, model, 3.8, 5.5, 0, 1.2, 6.0, ctx.pal.wood, ctx.lighting.doorwayGlowMat, accentMat);

  // Fairy-lit street terrace with double festoon strings
  addFestoonLights(ctx, model, -8.4, 8.4, 6.95, 10.0, 8);
  addFestoonLights(ctx, model, -8.4, 8.4, 7.35, 8.1, 7);

  // Upper balconies
  for (const ux of [-5.6, 0, 5.6]) {
    addUpperWindowWithBalcony(ctx, model, ux, 16.7, 6.0, 2.4, 3.9, ctx.pal.shutter, true, true);
  }

  // Lush potted greenery flanking the fairy-lit terrace + cozy street tables
  addPottedTree(ctx, model, -9.2, 1.2, 8.4, true);
  addPottedTree(ctx, model, -9.2, 1.2, 10.6, false);
  addPottedTree(ctx, model, 9.2, 1.2, 8.4, true);
  addPottedTree(ctx, model, 9.2, 1.2, 10.6, false);
  for (const tx of [-5.2, 0, 5.2]) {
    addBistroTable(ctx, model, tx, 1.2, 9.4, ctx.pal.whiteCloth, ctx.pal.wood, accentMat);
  }
  addSteam(4.8, 24.8, -3.2, 2, 6.5, 1.2);
}

function buildDaMaria(
  ctx: DioramaContext,
  model: THREE.Group,
  accentMat: THREE.MeshStandardMaterial,
  addSteam: AddSteamFn,
) {
  addStreetApron(ctx, model, 22.0, 22.2, 2.3);
  // Narrow rustic alley trattoria palazzo
  addBox(ctx, model, 17.6, 20.6, 13.6, 0, 11.3, -1.0, ctx.atlas.wallMat("terracotta-stucco"));
  // Exposed tuff stone lower ground pilasters (matching real Vico Tiratoio facade)
  addBox(ctx, model, 3.2, 7.8, 0.55, -7.2, 5.0, 5.9, ctx.pal.stoneCastle);
  addBox(ctx, model, 3.2, 7.8, 0.55, 7.2, 5.0, 5.9, ctx.pal.stoneCastle);
  addBox(ctx, model, 18.2, 0.52, 14.2, 0, 12.8, -1.0, ctx.pal.trim);
  addTerracottaRoof(ctx, model, 17.6, 13.6, 21.6, 3.2, -1.0);

  // "TRATTORIA DA MARIA" fascia signboard
  addSignboard(
    ctx,
    model,
    11.6,
    3.9,
    0,
    10.35,
    5.8,
    "TRATTORIA DA MARIA",
    "QUARTIERI SPAGNOLI",
    "vintage-red",
    ctx.pal.woodDark,
    accentMat,
    2,
  );

  // Prominent crimson red pitched street awning extending over alley tables
  addTexturedAwning(ctx, model, 17.2, 7.55, 5.9, 4.7, "crimson-solid", 0.24, true, 1.2);
  addFestoonLights(ctx, model, -8.0, 8.0, 6.65, 10.3, 7);

  // Warm open kitchen doorway + trattoria windows
  addRecessedPortal(ctx, model, 4.0, 5.5, 0, 1.2, 5.8, ctx.pal.woodDark, ctx.lighting.doorwayGlowMat, accentMat);
  addFramedShopWindow(ctx, model, 3.9, 4.4, -5.2, 4.1, 5.8, "trattoria-warm", ctx.pal.wood);
  addFramedShopWindow(ctx, model, 3.9, 4.4, 5.2, 4.1, 5.8, "trattoria-warm", ctx.pal.wood);

  // Upper shuttered windows + wrought-iron balcony
  for (const ux of [-4.6, 4.6]) {
    addUpperWindowWithBalcony(ctx, model, ux, 16.8, 5.8, 2.4, 3.9, ctx.pal.shutter, true, true);
  }

  // Alley tables with crisp white cloths & candles
  for (const tx of [-5.2, 0, 5.2]) {
    addBistroTable(ctx, model, tx, 1.2, 9.6, ctx.pal.whiteCloth, ctx.pal.wood, accentMat);
  }
  addPottedTree(ctx, model, 8.2, 1.2, 8.2, false, true);
  addChalkboardStand(ctx, model, -8.2, 1.2, 8.4);
  addSteam(-4.4, 25.0, -3.0, 2, 6.2, 1.15);
}

function buildMattonella(
  ctx: DioramaContext,
  model: THREE.Group,
  accentMat: THREE.MeshStandardMaterial,
) {
  addStreetApron(ctx, model, 23.2, 21.4, 2.0);
  // Neapolitan ochre palazzo
  addBox(ctx, model, 19.0, 20.4, 14.0, 0, 11.2, -1.0, ctx.atlas.wallMat("neapolitan-ochre"));
  addBox(ctx, model, 19.6, 0.54, 14.6, 0, 12.8, -1.0, ctx.pal.trim);
  addTerracottaRoof(ctx, model, 19.0, 14.0, 21.4, 3.2, -1.0);

  // Brass "OSTERIA DELLA MATTONELLA" signboard
  addSignboard(
    ctx,
    model,
    12.4,
    4.0,
    0,
    10.3,
    6.0,
    "OSTERIA DELLA MATTONELLA",
    "PIZZOFALCONE",
    "brass-plaque",
    ctx.pal.bronze,
    accentMat,
    2,
  );
  addTexturedAwning(ctx, model, 16.4, 7.45, 6.05, 2.9, "teal-cream", 0.28);

  // Prominent blue-and-yellow majolica-tile ground-floor bays
  addFramedShopWindow(ctx, model, 4.8, 4.7, -5.8, 4.1, 6.0, "majolica-tile", ctx.pal.woodDark, ctx.pal.brass);
  addFramedShopWindow(ctx, model, 4.8, 4.7, 5.8, 4.1, 6.0, "majolica-tile", ctx.pal.woodDark, ctx.pal.brass);
  addRecessedPortal(ctx, model, 3.8, 5.5, 0, 1.2, 6.0, ctx.pal.woodDark, ctx.lighting.doorwayGlowMat, accentMat, true);

  // Upper wrought-iron balcony & shuttered windows
  for (const ux of [-5.6, 0, 5.6]) {
    addUpperWindowWithBalcony(ctx, model, ux, 16.6, 6.0, 2.4, 3.9, ctx.pal.shutter, ux === 0, true);
  }

  // Cozy candlelit street tables, oak wine barrel & potted olive trees
  addBistroTable(ctx, model, -5.2, 1.2, 9.4, ctx.pal.checkCloth, ctx.pal.wood, accentMat);
  addBistroTable(ctx, model, 5.2, 1.2, 9.4, ctx.pal.checkCloth, ctx.pal.wood, accentMat);
  addWineBarrel(ctx, model, -2.8, 1.2, 7.6, accentMat);
  addPottedTree(ctx, model, -8.8, 1.2, 8.4, true);
  addPottedTree(ctx, model, 8.8, 1.2, 8.4, true);
}

function buildTandem(
  ctx: DioramaContext,
  model: THREE.Group,
  accentMat: THREE.MeshStandardMaterial,
  addSteam: AddSteamFn,
) {
  addStreetApron(ctx, model, 23.6, 21.8, 2.1);
  // Warm ochre stucco frontage
  addBox(ctx, model, 18.8, 21.2, 13.8, 0, 11.6, -1.0, ctx.atlas.wallMat("neapolitan-ochre"));
  addBox(ctx, model, 19.4, 0.52, 14.4, 0, 14.6, -1.0, ctx.pal.trim);
  addTerracottaRoof(ctx, model, 18.8, 13.8, 22.2, 3.2, -1.0);

  // Chalkboard "TANDEM / RAGU NAPOLETANO" signboard cleanly above the yellow bicycle
  addSignboard(
    ctx,
    model,
    11.4,
    3.8,
    0,
    12.2,
    5.9,
    "TANDEM",
    "RAGÙ NAPOLETANO",
    "chalkboard",
    ctx.pal.woodDark,
    accentMat,
    2,
  );

  // Timber portal with red carpeted steps & open rustic wooden shutters
  addRecessedPortal(ctx, model, 4.0, 5.6, 0, 1.2, 5.9, ctx.pal.wood, ctx.lighting.doorwayGlowMat, accentMat);
  addBox(ctx, model, 1.2, 5.6, 0.34, -3.0, 4.0, 6.3, ctx.pal.wood);
  addBox(ctx, model, 1.2, 5.6, 0.34, 3.0, 4.0, 6.3, ctx.pal.wood);
  // Red entry steps (matching tandem/3.jpg!)
  addBox(ctx, model, 4.2, 0.22, 1.6, 0, 1.28, 7.1, ctx.pal.redCloth);

  // THE FAMOUS BRIGHT YELLOW 3D BICYCLE mounted right above the wooden entrance!
  addYellowBicycle(ctx, model, 0, 8.2, 6.85);

  addFramedShopWindow(ctx, model, 4.0, 4.6, -6.1, 4.2, 5.9, "trattoria-warm", ctx.pal.wood);
  addFramedShopWindow(ctx, model, 4.0, 4.6, 6.1, 4.2, 5.9, "trattoria-warm", ctx.pal.wood);

  // Upper Neapolitan windows & balcony
  for (const ux of [-5.4, 0, 5.4]) {
    addUpperWindowWithBalcony(ctx, model, ux, 18.0, 5.9, 2.3, 3.6, ctx.pal.shutter, ux !== 0, true);
  }

  // Lively red-checkered sidewalk tables + cream patio umbrella + chalkboard menu
  addPatioUmbrella(ctx, model, -5.6, 1.2, 9.6, 2.5, 4.4, ctx.pal.umbrellaCream);
  addBistroTable(ctx, model, -5.6, 1.2, 9.6, ctx.pal.checkCloth, ctx.pal.wood, accentMat);
  addBistroTable(ctx, model, 5.4, 1.2, 9.6, ctx.pal.checkCloth, ctx.pal.wood, accentMat);
  addChalkboardStand(ctx, model, 2.8, 1.2, 8.2);
  addPottedTree(ctx, model, 8.6, 1.2, 8.2, false);
  // Slow-simmering ragu chimney steam
  addSteam(4.8, 25.6, -3.0, 2, 7.0, 1.25);
}

function buildCaffeMexico(
  ctx: DioramaContext,
  model: THREE.Group,
  accentMat: THREE.MeshStandardMaterial,
  addSteam: AddSteamFn,
) {
  addStreetApron(ctx, model, 23.6, 21.6, 2.1);
  // Deep navy & brushed steel art-deco ground floor + pale-travertine Piazza Dante upper storey
  addBox(ctx, model, 19.6, 11.8, 14.0, 0, 7.0, -1.0, ctx.atlas.wallMat("modern-anthracite"));
  addBox(ctx, model, 19.2, 9.0, 13.8, 0, 17.4, -1.0, ctx.atlas.wallMat("pale-travertine"));
  addBox(ctx, model, 20.2, 0.65, 14.6, 0, 12.9, -1.0, ctx.pal.chrome);
  addTerracottaRoof(ctx, model, 19.2, 13.8, 21.9, 3.0, -1.0);

  // Brushed stainless-steel art-deco vertical side panels framing the arch (matching mexico/2.jpg!)
  addBox(ctx, model, 3.2, 11.4, 0.52, -8.2, 6.9, 6.0, ctx.pal.chrome);
  addBox(ctx, model, 3.2, 11.4, 0.52, 8.2, 6.9, 6.0, ctx.pal.chrome);
  addBox(ctx, model, 13.4, 1.0, 0.55, 0, 12.2, 6.0, ctx.pal.navy);

  // Prominent "CAFFE MEXICO / PASSALACQUA" navy-steel marquee signboard
  addSignboard(
    ctx,
    model,
    11.4,
    3.9,
    0,
    10.35,
    6.15,
    "CAFFÈ MEXICO",
    "PASSALACQUA",
    "navy-steel",
    ctx.pal.chrome,
    accentMat,
    3,
  );

  // Twin iconic round golden Passalacqua medallions on upper left & right corners
  for (const sx of [-7.8, 7.8]) {
    addCyl(ctx, model, 1.3, 0.42, sx, 10.35, 6.45, ctx.pal.bronze, false, Math.PI / 2, 0);
    addCyl(ctx, model, 1.05, 0.5, sx, 10.35, 6.5, ctx.pal.passalacquaGold, false, Math.PI / 2, 0);
  }

  // Deep navy-and-steel art-deco arched header behind the glass & arched dark awning
  addCyl(ctx, model, 5.4, 0.36, 0, 4.9, 6.08, ctx.pal.navy, false, Math.PI / 2, 0);
  addTexturedAwning(ctx, model, 11.6, 7.45, 6.15, 2.6, "navy-white", 0.32);
  addFramedShopWindow(ctx, model, 10.4, 5.2, 0, 4.0, 6.15, "espresso-bar", ctx.pal.chrome, ctx.pal.navy);

  // Upper Piazza Dante windows
  for (const ux of [-5.8, 0, 5.8]) {
    addUpperWindowWithBalcony(ctx, model, ux, 17.3, 5.9, 2.4, 3.9, ctx.pal.shutterDark, true, false);
  }

  // Piazza Dante round marble bistro tables with tiny espresso cups + espresso steam
  for (const tx of [-5.6, 0, 5.6]) {
    addBistroTable(ctx, model, tx, 1.2, 9.6, ctx.pal.marble, ctx.pal.navy, undefined, true);
  }
  addPottedTree(ctx, model, -9.2, 1.2, 8.4, false, true);
  addPottedTree(ctx, model, 9.2, 1.2, 8.4, false, true);
  addSteam(0, 10.6, 7.6, 2, 6.6, 1.15);
}

function buildGambrinus(
  ctx: DioramaContext,
  model: THREE.Group,
  accentMat: THREE.MeshStandardMaterial,
  addSteam: AddSteamFn,
) {
  addStreetApron(ctx, model, 27.0, 23.0, 2.3, ctx.pal.marble);
  // Grand Belle Epoque neoclassical palazzo
  addBox(ctx, model, 23.6, 22.0, 15.0, 0, 12.1, -1.2, ctx.atlas.wallMat("belle-epoque-cream"));
  // Moulded entablature & rusticated horizontal cornice lines
  addBox(ctx, model, 24.8, 0.85, 16.4, 0, 13.6, -0.6, ctx.pal.trim);
  addBox(ctx, model, 24.4, 0.72, 15.8, 0, 23.2, -1.2, ctx.pal.trim);
  // Classical balustrade parapet along roof
  for (let bx = -10.5; bx <= 10.5; bx += 2.6) {
    addBox(ctx, model, 0.48, 1.4, 0.48, bx, 24.2, 6.4, ctx.pal.trim);
  }
  addBox(ctx, model, 24.0, 0.42, 0.65, 0, 25.0, 6.4, ctx.pal.trim);
  addTerracottaRoof(ctx, model, 22.6, 13.8, 23.6, 2.6, -1.2);

  // 5 fluted neoclassical columns forming a proud colonnade arcade
  for (let i = 0; i < 5; i++) {
    const cx = -9.6 + i * 4.8;
    addBox(ctx, model, 1.45, 0.85, 1.45, cx, 1.62, 7.3, ctx.pal.marble);
    addCyl(ctx, model, 0.56, 7.4, cx, 5.7, 7.3, ctx.pal.trim, false);
    addBox(ctx, model, 1.5, 0.65, 1.5, cx, 9.65, 7.3, ctx.pal.brass);
  }
  // Colonnade entablature frieze beam above the 5 column capitals
  addBox(ctx, model, 22.8, 4.4, 2.1, 0, 12.1, 7.2, ctx.pal.trim);

  // Gilded pediment fascia "GRAN CAFFE GAMBRINUS / 1860" mounted cleanly on entablature
  addSignboard(
    ctx,
    model,
    13.6,
    4.0,
    0,
    12.0,
    8.15,
    "GRAN CAFFÈ GAMBRINUS",
    "1860",
    "belle-epoque",
    ctx.pal.brass,
    accentMat,
    4,
  );
  // Classical triangular pediment crown
  addBox(ctx, model, 6.8, 0.55, 0.9, -2.8, 15.0, 8.2, ctx.pal.trim, 0, 0, 0.22);
  addBox(ctx, model, 6.8, 0.55, 0.9, 2.8, 15.0, 8.2, ctx.pal.trim, 0, 0, -0.22);
  addSphere(ctx, model, 0.85, 0.85, 0.85, 0, 15.85, 8.2, ctx.pal.brass);

  // Tall glowing chandelier salon bays recessed behind the colonnade
  addFramedShopWindow(ctx, model, 4.6, 6.0, -7.2, 4.6, 6.2, "pastry-vitrine", ctx.pal.brass, ctx.pal.marble);
  addFramedShopWindow(ctx, model, 4.6, 6.0, 7.2, 4.6, 6.2, "espresso-bar", ctx.pal.brass, ctx.pal.marble);
  addRecessedPortal(ctx, model, 4.4, 6.4, 0, 1.2, 6.2, ctx.pal.brass, ctx.lighting.doorwayGlowMat, accentMat, true);

  // Upper Belle Epoque windows with white-railed balconies & dark shutters (matching gambrinus/1.jpg!)
  for (const ux of [-7.4, -2.5, 2.5, 7.4]) {
    addUpperWindowWithBalcony(ctx, model, ux, 18.2, 6.3, 2.4, 4.2, ctx.pal.shutterDark, true, false);
  }

  // Formal piazza cafe tables with marble tops, gilded chairs & brass stanchions
  for (const tx of [-8.4, -2.8, 2.8, 8.4]) {
    addBistroTable(ctx, model, tx, 1.2, 10.6, ctx.pal.marble, ctx.pal.brass, undefined, true);
  }
  addPottedTree(ctx, model, -11.6, 1.2, 9.6, false, true);
  addPottedTree(ctx, model, 11.6, 1.2, 9.6, false, true);
  addSteam(0, 11.4, 8.4, 2, 6.5, 1.15);
}

function buildAttanasio(
  ctx: DioramaContext,
  model: THREE.Group,
  accentMat: THREE.MeshStandardMaterial,
  addSteam: AddSteamFn,
) {
  addStreetApron(ctx, model, 22.4, 20.8, 1.8);
  // Alley terracotta bakery palazzo
  addBox(ctx, model, 18.4, 19.8, 13.6, 0, 10.9, -1.0, ctx.atlas.wallMat("terracotta-stucco"));
  // Brushed stainless-steel bakery shopfront cladding (matching attanasio/3.jpg!)
  addBox(ctx, model, 14.8, 7.8, 0.42, 0, 5.1, 5.85, ctx.pal.chrome);
  addBox(ctx, model, 19.0, 0.5, 14.2, 0, 12.6, -1.0, ctx.pal.trim);
  addTerracottaRoof(ctx, model, 18.4, 13.6, 20.8, 3.0, -1.0);

  // "F.LLI ATTANASIO / SFOGLIATELLE" fascia signboard with 4 iconic overhead spotlight bulbs
  addSignboard(
    ctx,
    model,
    11.6,
    3.9,
    0,
    10.25,
    5.9,
    "F.LLI ATTANASIO",
    "SFOGLIATELLE",
    "navy-steel",
    ctx.pal.chrome,
    accentMat,
    4,
  );
  // Red-and-cream striped bakery awning
  addTexturedAwning(ctx, model, 15.8, 7.4, 6.0, 2.8, "red-cream", 0.3);

  // Wide brass-framed glowing pastry-vitrine + open warm bakery doorway
  addFramedShopWindow(ctx, model, 7.6, 5.0, -2.4, 4.1, 6.05, "pastry-vitrine", ctx.pal.brass, ctx.pal.chrome);
  addRecessedPortal(ctx, model, 3.4, 5.4, 4.4, 1.2, 6.0, ctx.pal.chrome, ctx.lighting.doorwayGlowMat, accentMat);

  // Iconic yellow street guardrail bar out front (from attanasio/3.jpg!)
  addBox(ctx, model, 5.4, 0.22, 0.22, -2.4, 2.6, 8.6, ctx.pal.yellowGuard);
  addBox(ctx, model, 0.22, 1.4, 0.22, -5.0, 1.9, 8.6, ctx.pal.yellowGuard);
  addBox(ctx, model, 0.22, 1.4, 0.22, 0.2, 1.9, 8.6, ctx.pal.yellowGuard);

  // Upper alley shuttered windows + balcony
  for (const ux of [-4.8, 0, 4.8]) {
    addUpperWindowWithBalcony(ctx, model, ux, 16.4, 5.8, 2.3, 3.8, ctx.pal.shutter, ux === 0, true);
  }

  // Waiting sfogliatella fans + warm bakery oven steam
  addWaitingPatron(ctx, model, 2.8, 1.2, 8.6, 0, true);
  addWaitingPatron(ctx, model, 4.4, 1.2, 9.2, 2, false);
  addPottedTree(ctx, model, -8.2, 1.2, 8.0, true);
  addOvenChimney(ctx, model, addSteam, -4.8, 22.0, -3.4);
}

function buildPoppella(
  ctx: DioramaContext,
  model: THREE.Group,
  accentMat: THREE.MeshStandardMaterial,
) {
  addStreetApron(ctx, model, 22.8, 21.0, 1.9);
  // Crisp sky-plaster Sanita pastry boutique
  addBox(ctx, model, 18.8, 20.0, 13.8, 0, 11.0, -1.0, ctx.atlas.wallMat("sky-plaster"));
  addBox(ctx, model, 19.4, 0.52, 14.4, 0, 12.8, -1.0, ctx.pal.trim);
  addTerracottaRoof(ctx, model, 18.8, 13.8, 21.0, 3.0, -1.0);

  // Sky-blue signboard "POPPELLA / FIOCCO DI NEVE"
  addSignboard(
    ctx,
    model,
    11.8,
    3.9,
    0,
    10.35,
    5.9,
    "POPPELLA",
    "FIOCCO DI NEVE",
    "sky-pastry",
    ctx.pal.trim,
    accentMat,
    3,
  );
  // Crisp azzurro-white striped pastry awning
  addTexturedAwning(ctx, model, 16.0, 7.5, 5.95, 2.9, "azzurro-white", 0.28);

  // Carved tuff-stone arched doorway + glowing curved pastry vitrine (matching poppella/3.jpg!)
  addRecessedPortal(ctx, model, 4.2, 5.4, 0, 1.2, 5.9, ctx.pal.stoneCastle, ctx.lighting.doorwayGlowMat, accentMat, true);
  addFramedShopWindow(ctx, model, 4.4, 4.5, -5.8, 4.1, 5.9, "pastry-vitrine", ctx.pal.trim, ctx.pal.marble);
  addFramedShopWindow(ctx, model, 4.4, 4.5, 5.8, 4.1, 5.9, "pastry-vitrine", ctx.pal.trim, ctx.pal.marble);

  // Flanking square boutique sign plaques (matching poppella/3.jpg!)
  addBox(ctx, model, 2.1, 2.1, 0.24, -8.2, 5.0, 6.08, ctx.pal.marble);
  addBox(ctx, model, 2.1, 2.1, 0.24, 8.2, 5.0, 6.08, ctx.pal.marble);

  // Upper sky-plaster balconies
  for (const ux of [-5.2, 0, 5.2]) {
    addUpperWindowWithBalcony(ctx, model, ux, 16.5, 5.9, 2.4, 3.8, ctx.pal.shutter, true, ux === 0);
  }

  // Chic marble pastry tables & potted Sanita shrubs
  addBistroTable(ctx, model, -5.0, 1.2, 9.4, ctx.pal.marble, ctx.pal.iron, undefined, true);
  addBistroTable(ctx, model, 5.0, 1.2, 9.4, ctx.pal.marble, ctx.pal.iron, undefined, true);
  addPottedTree(ctx, model, -8.6, 1.2, 8.2, false, true);
  addPottedTree(ctx, model, 8.6, 1.2, 8.2, false, true);
}

function buildZiaEsterina(
  ctx: DioramaContext,
  model: THREE.Group,
  accentMat: THREE.MeshStandardMaterial,
  addSteam: AddSteamFn,
) {
  addStreetApron(ctx, model, 22.0, 21.0, 2.0);
  // Heritage crimson-and-cream piazza street-food palazzo
  addBox(ctx, model, 17.8, 11.4, 13.6, 0, 6.8, -1.0, ctx.atlas.wallMat("burgundy-stone"));
  addBox(ctx, model, 17.6, 8.8, 13.4, 0, 16.9, -1.0, ctx.atlas.wallMat("pale-travertine"));
  addBox(ctx, model, 18.4, 0.54, 14.2, 0, 12.6, -1.0, ctx.pal.trim);
  addTerracottaRoof(ctx, model, 17.6, 13.4, 21.3, 3.0, -1.0);

  // "ZIA ESTERINA / PIZZA FRITTA" crimson heritage signboard
  addSignboard(
    ctx,
    model,
    11.6,
    3.9,
    0,
    10.2,
    5.85,
    "ZIA ESTERINA",
    "PIZZA FRITTA",
    "vintage-red",
    ctx.pal.iron,
    accentMat,
    2,
  );
  addTexturedAwning(ctx, model, 15.6, 7.35, 5.9, 2.7, "red-cream", 0.3);

  // Open marble street-food counter window + gleaming copper fry-cauldron & rising fry steam!
  addFramedShopWindow(ctx, model, 7.4, 4.9, -1.8, 4.2, 5.85, "pizza-oven", ctx.pal.marble, ctx.pal.marble);
  // Protruding marble fry-counter ledge + copper cauldron
  addBox(ctx, model, 7.8, 2.1, 1.8, -1.8, 2.25, 6.75, ctx.pal.marble);
  addCyl(ctx, model, 1.05, 1.15, -2.0, 3.75, 6.9, ctx.pal.copper, false);
  addCyl(ctx, model, 0.85, 0.25, -2.0, 4.35, 6.9, ctx.pal.ovenGlow, false);
  addSteam(-2.0, 5.0, 7.0, 3, 7.6, 1.25);

  // Sky-blue street menu poster beside counter (from esterina/3.jpg!)
  addBox(ctx, model, 2.2, 4.4, 0.24, 4.4, 4.0, 5.98, ctx.pal.skyPoster);
  addRecessedPortal(ctx, model, 2.8, 5.2, 6.4, 1.2, 5.85, ctx.pal.iron, ctx.lighting.doorwayGlowMat, accentMat);

  // Upper windows & balconies
  for (const ux of [-4.8, 0, 4.8]) {
    addUpperWindowWithBalcony(ctx, model, ux, 16.8, 5.7, 2.3, 3.8, ctx.pal.shutter, ux !== 0, true);
  }

  // Tall stainless-steel street-food standing bistro tables (matching esterina/3.jpg!) & waiting patrons
  for (const tx of [-5.2, 1.2, 5.6]) {
    addCyl(ctx, model, 0.14, 1.65, tx, 2.02, 9.5, ctx.pal.chrome, true);
    addCyl(ctx, model, 0.72, 0.14, tx, 2.88, 9.5, ctx.pal.chrome, true);
  }
  addWaitingPatron(ctx, model, -3.2, 1.2, 9.2, 0, true);
  addWaitingPatron(ctx, model, -0.4, 1.2, 9.8, 1, false);
}

function buildPescheriaAzzurra(
  ctx: DioramaContext,
  model: THREE.Group,
  accentMat: THREE.MeshStandardMaterial,
  addSteam: AddSteamFn,
) {
  addStreetApron(ctx, model, 23.6, 22.0, 2.2);
  // Unmistakable bright sea-blue tiled Pignasecca lower frontage + terracotta upper floor
  addBox(ctx, model, 19.2, 11.5, 13.8, 0, 6.85, -1.0, ctx.atlas.wallMat("azzurro-tile"));
  addBox(ctx, model, 19.0, 8.6, 13.6, 0, 16.9, -1.0, ctx.atlas.wallMat("terracotta-stucco"));
  addBox(ctx, model, 19.8, 0.54, 14.4, 0, 12.6, -1.0, ctx.pal.trim);
  addTerracottaRoof(ctx, model, 19.0, 13.6, 21.2, 3.0, -1.0);

  // "PESCHERIA AZZURRA / PIGNASECCA" sea-market signboard
  addSignboard(
    ctx,
    model,
    12.2,
    4.0,
    0,
    10.3,
    5.9,
    "PESCHERIA AZZURRA",
    "PIGNASECCA",
    "sea-market",
    ctx.pal.chrome,
    accentMat,
    3,
  );
  // Bold azzurro-white striped market canopy over street seafood counter
  addTexturedAwning(ctx, model, 18.2, 7.45, 5.95, 4.3, "azzurro-white", 0.24, true, 1.2);
  addFestoonLights(ctx, model, -8.4, 8.4, 6.55, 10.0, 7);

  // Wide seafood-counter backdrop window
  addFramedShopWindow(ctx, model, 13.6, 4.8, 0, 4.3, 5.9, "seafood-counter", ctx.pal.chrome, ctx.pal.marble);

  // Stainless crushed-ice seafood counter out front on the street!
  addBox(ctx, model, 12.6, 2.1, 2.5, -1.0, 2.25, 7.8, ctx.pal.chrome);
  addBox(ctx, model, 12.2, 0.35, 2.3, -1.0, 3.45, 7.9, ctx.pal.iceBed, 0.16, 0, 0);
  // Bright seafood catch accents & lemon slices on the ice bed
  for (let i = -2; i <= 2; i++) {
    addSphere(ctx, model, 0.85, 0.32, 0.55, -1.0 + i * 2.1, 3.72, 7.9, i % 2 === 0 ? ctx.pal.orangeFruit : ctx.pal.patronCoatA);
    addSphere(ctx, model, 0.32, 0.22, 0.32, -0.3 + i * 2.1, 3.68, 8.3, ctx.pal.lemon);
  }

  // Upper Pignasecca shuttered windows & balcony
  for (const ux of [-5.2, 0, 5.2]) {
    addUpperWindowWithBalcony(ctx, model, ux, 16.9, 5.8, 2.4, 3.8, ctx.pal.shutter, ux === 0, true);
  }

  // Casual sidewalk stools, blue seafood crates & grilled-octopus steam
  for (const sx of [-6.0, -3.2, 0.2, 3.2]) {
    addCyl(ctx, model, 0.42, 0.16, sx, 2.2, 10.6, ctx.pal.crateBlue, true);
    addCyl(ctx, model, 0.1, 1.0, sx, 1.7, 10.6, ctx.pal.chrome, true);
  }
  addBox(ctx, model, 1.9, 1.1, 1.4, 7.6, 1.75, 8.6, ctx.pal.crateBlue);
  addBox(ctx, model, 1.9, 1.1, 1.4, 7.6, 2.85, 8.6, ctx.pal.crateBlue);
  addChalkboardStand(ctx, model, -8.4, 1.2, 9.2);
  addSteam(4.2, 4.4, 7.6, 2, 6.4, 1.15);
}

function buildScaturchio(
  ctx: DioramaContext,
  model: THREE.Group,
  accentMat: THREE.MeshStandardMaterial,
  addSteam: AddSteamFn,
) {
  addStreetApron(ctx, model, 24.4, 21.8, 2.1, ctx.pal.marble);
  // Historic 1905 cream Liberty-style palazzo with rich mahogany ground floor
  addBox(ctx, model, 20.2, 20.8, 14.2, 0, 11.5, -1.0, ctx.atlas.wallMat("belle-epoque-cream"));
  // Mahogany Liberty ground-floor wood panelling & pilasters
  addBox(ctx, model, 19.6, 10.8, 0.56, 0, 6.6, 6.1, ctx.pal.woodDark);
  for (const px of [-9.4, -3.2, 3.2, 9.4]) {
    addBox(ctx, model, 0.85, 11.0, 0.85, px, 6.7, 6.25, ctx.pal.wood);
    addBox(ctx, model, 0.95, 0.45, 0.95, px, 12.2, 6.28, ctx.pal.brass);
  }
  addBox(ctx, model, 20.8, 0.56, 14.8, 0, 12.9, -1.0, ctx.pal.trim);
  addTerracottaRoof(ctx, model, 20.2, 14.2, 21.9, 3.2, -1.0);

  // Gilded "SCATURCHIO / DAL 1905" Liberty fascia signboard
  addSignboard(
    ctx,
    model,
    12.0,
    4.0,
    0,
    10.4,
    6.25,
    "SCATURCHIO",
    "DAL 1905",
    "belle-epoque",
    ctx.pal.brass,
    accentMat,
    3,
  );
  addTexturedAwning(ctx, model, 17.6, 7.5, 6.3, 3.0, "teal-cream", 0.28);

  // Twin brass-framed glowing pastry-vitrine bays flanking mahogany Liberty doorway
  addFramedShopWindow(ctx, model, 4.8, 5.0, -6.3, 4.2, 6.25, "pastry-vitrine", ctx.pal.brass, ctx.pal.marble);
  addFramedShopWindow(ctx, model, 4.8, 5.0, 6.3, 4.2, 6.25, "pastry-vitrine", ctx.pal.brass, ctx.pal.marble);
  addRecessedPortal(ctx, model, 4.0, 5.8, 0, 1.2, 6.25, ctx.pal.brass, ctx.lighting.doorwayGlowMat, accentMat, true);

  // Upper Liberty windows & wrought-iron balconies
  for (const ux of [-6.2, 0, 6.2]) {
    addUpperWindowWithBalcony(ctx, model, ux, 17.0, 6.1, 2.5, 4.1, ctx.pal.shutterDark, true, true);
  }

  // Piazza San Domenico marble terrace tables + citrus trees + espresso steam
  for (const tx of [-6.2, 0, 6.2]) {
    addBistroTable(ctx, model, tx, 1.2, 9.8, ctx.pal.marble, ctx.pal.woodDark, undefined, true);
  }
  addPottedTree(ctx, model, -9.6, 1.2, 8.6, true);
  addPottedTree(ctx, model, 9.6, 1.2, 8.6, true);
  addSteam(0, 10.8, 7.6, 2, 6.0, 1.05);
}

// ---------- Tailored Neapolitan Shopfronts for All Remaining Food/Drink Spots ----------

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function formatSignTitle(name: string): string {
  // Clean parenthetical qualifiers and keep crisp uppercase signage
  const cleaned = name
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/\s+-\s+.*$/, "")
    .trim();
  if (cleaned.length <= 24) return cleaned.toUpperCase();
  const words = cleaned.split(/\s+/);
  let out = "";
  for (const w of words) {
    if (out.length + w.length + 1 > 22) break;
    out = out ? `${out} ${w}` : w;
  }
  return (out || cleaned.slice(0, 22)).toUpperCase();
}

function buildTailoredFoodShopfront(
  ctx: DioramaContext,
  spot: Spot,
  model: THREE.Group,
  accentMat: THREE.MeshStandardMaterial,
  addSteam: AddSteamFn,
) {
  const h = hashId(spot.id);
  const title = formatSignTitle(spot.name);
  const subtitle = spot.area ? spot.area.split(",")[0].trim().toUpperCase().slice(0, 22) : undefined;

  let wallStyle: WallStyle;
  let awningStyle: AwningStyle;
  let windowStyle: WindowStyle;
  let signStyle: SignStyle;
  let frameMat: THREE.Material;

  if (spot.cat === "Wine") {
    wallStyle = h % 2 === 0 ? "burgundy-stone" : "neapolitan-ochre";
    awningStyle = h % 2 === 0 ? "crimson-solid" : "teal-cream";
    windowStyle = "wine-cellar";
    signStyle = h % 2 === 0 ? "burgundy-marble" : "brass-plaque";
    frameMat = ctx.pal.bronze;
  } else if (spot.cat === "Coffee") {
    wallStyle = h % 2 === 0 ? "pale-travertine" : "belle-epoque-cream";
    awningStyle = h % 2 === 0 ? "navy-white" : "teal-cream";
    windowStyle = "espresso-bar";
    signStyle = h % 2 === 0 ? "navy-steel" : "brass-plaque";
    frameMat = ctx.pal.brass;
  } else if (spot.cat === "Gelato") {
    wallStyle = h % 2 === 0 ? "sky-plaster" : "belle-epoque-cream";
    awningStyle = h % 2 === 0 ? "azzurro-white" : "teal-cream";
    windowStyle = "pastry-vitrine";
    signStyle = h % 2 === 0 ? "sky-pastry" : "belle-epoque";
    frameMat = ctx.pal.brass;
  } else if (spot.cat === "Markets") {
    wallStyle = h % 2 === 0 ? "terracotta-stucco" : "neapolitan-ochre";
    awningStyle = h % 2 === 0 ? "red-cream" : "azzurro-white";
    windowStyle = h % 2 === 0 ? "seafood-counter" : "trattoria-warm";
    signStyle = h % 2 === 0 ? "sea-market" : "chalkboard";
    frameMat = ctx.pal.wood;
  } else if (spot.cat === "Pizza") {
    wallStyle = h % 2 === 0 ? "neapolitan-ochre" : "terracotta-stucco";
    awningStyle = "red-cream";
    windowStyle = "pizza-oven";
    signStyle = "heritage-green";
    frameMat = ctx.pal.heritageGreen;
  } else {
    // Eats
    wallStyle = h % 2 === 0 ? "terracotta-stucco" : "neapolitan-ochre";
    awningStyle = h % 2 === 0 ? "crimson-solid" : "red-cream";
    windowStyle = "trattoria-warm";
    signStyle = h % 2 === 0 ? "vintage-red" : "chalkboard";
    frameMat = ctx.pal.woodDark;
  }

  const width = 18.2 + (h % 3) * 0.9;
  const height = 19.6 + (h % 3) * 0.9;
  const depth = 13.6;
  const zFront = -1.0 + depth * 0.5;

  addStreetApron(ctx, model, width + 4.4, 21.0, 2.0);
  addBox(ctx, model, width, height, depth, 0, 1.1 + height * 0.5, -1.0, ctx.atlas.wallMat(wallStyle));
  addBox(ctx, model, width + 0.65, 0.5, depth + 0.65, 0, 12.7, -1.0, ctx.pal.trim);
  addTerracottaRoof(ctx, model, width, depth, 1.1 + height, 3.0, -1.0);

  // Crisp readable 3D signboard with the actual spot's name!
  addSignboard(
    ctx,
    model,
    Math.min(11.8, width - 5.0),
    3.85,
    0,
    10.3,
    zFront,
    title,
    subtitle,
    signStyle,
    frameMat,
    accentMat,
    2,
  );

  // Striped / solid category awning + warm festoon string
  const awningDepth = spot.cat === "Markets" ? 4.2 : 3.0;
  addTexturedAwning(ctx, model, width - 1.8, 7.45, zFront + 0.05, awningDepth, awningStyle, 0.26, spot.cat === "Markets", 1.2);
  addFestoonLights(ctx, model, -(width * 0.42), width * 0.42, 6.55, zFront + awningDepth - 0.1, 6);

  // Category-matched glowing windows flanking recessed portal
  const winW = Math.min(4.5, width * 0.24);
  const winX = width * 0.3;
  addFramedShopWindow(ctx, model, winW, 4.5, -winX, 4.1, zFront, windowStyle, frameMat);
  addFramedShopWindow(ctx, model, winW, 4.5, winX, 4.1, zFront, windowStyle, frameMat);
  addRecessedPortal(ctx, model, 3.6, 5.4, 0, 1.2, zFront, frameMat, ctx.lighting.doorwayGlowMat, accentMat, spot.cat === "Wine");

  // Upper Neapolitan shuttered windows & wrought-iron balconies
  const upperY = 16.4 + (h % 3) * 0.35;
  for (const ux of [-winX, 0, winX]) {
    addUpperWindowWithBalcony(ctx, model, ux, upperY, zFront, 2.3, 3.7, ctx.pal.shutter, ux === 0 || h % 2 === 0, true);
  }

  // Category-specific street-level sidewalk props
  if (spot.cat === "Wine") {
    addWineBarrel(ctx, model, -5.0, 1.2, 9.2, accentMat);
    addWineBarrel(ctx, model, 5.0, 1.2, 9.2, accentMat);
    addChalkboardStand(ctx, model, 2.6, 1.2, 8.0);
    addPottedTree(ctx, model, -8.2, 1.2, 8.2, false);
    addPottedTree(ctx, model, 8.2, 1.2, 8.2, false);
  } else if (spot.cat === "Markets") {
    addProduceCrate(ctx, model, -5.6, 1.2, 8.8, ctx.pal.lemon);
    addProduceCrate(ctx, model, -2.8, 1.2, 9.2, ctx.pal.orangeFruit);
    addProduceCrate(ctx, model, 2.8, 1.2, 9.2, ctx.pal.foliageLight);
    addProduceCrate(ctx, model, 5.6, 1.2, 8.8, ctx.pal.lemon);
    addChalkboardStand(ctx, model, 8.2, 1.2, 8.6);
  } else if (spot.cat === "Coffee" || spot.cat === "Gelato") {
    addBistroTable(ctx, model, -5.0, 1.2, 9.4, ctx.pal.marble, ctx.pal.wood, undefined, true);
    addBistroTable(ctx, model, 5.0, 1.2, 9.4, ctx.pal.marble, ctx.pal.wood, undefined, true);
    addPottedTree(ctx, model, -8.2, 1.2, 8.2, true);
    addPottedTree(ctx, model, 8.2, 1.2, 8.2, true);
    if (spot.cat === "Coffee") {
      addSteam(0, 10.5, zFront + 1.4, 2, 5.8, 1.0);
    }
  } else if (spot.cat === "Pizza") {
    addBistroTable(ctx, model, -5.2, 1.2, 9.5, ctx.pal.whiteCloth, ctx.pal.wood, accentMat);
    addBistroTable(ctx, model, 5.2, 1.2, 9.5, ctx.pal.whiteCloth, ctx.pal.wood, accentMat);
    addFirewoodStack(ctx, model, -2.8, 1.2, 7.2);
    addOvenChimney(ctx, model, addSteam, 5.2, 1.1 + height + 1.1, -3.4);
  } else {
    // Eats
    addBistroTable(ctx, model, -5.0, 1.2, 9.4, ctx.pal.checkCloth, ctx.pal.wood, accentMat);
    addBistroTable(ctx, model, 5.0, 1.2, 9.4, ctx.pal.checkCloth, ctx.pal.wood, accentMat);
    addChalkboardStand(ctx, model, -2.8, 1.2, 7.6);
    addPottedTree(ctx, model, -8.2, 1.2, 8.2, true);
    addPottedTree(ctx, model, 8.2, 1.2, 8.2, true);
    addSteam(4.4, 1.1 + height + 2.4, -3.2, 2, 6.2, 1.1);
  }
}

// ---------- Main entry point ----------

export function buildRestaurantDiorama(
  ctx: DioramaContext,
  spot: Spot,
  model: THREE.Group,
  accentMat: THREE.MeshStandardMaterial,
  addSteam: AddSteamFn,
): boolean {
  switch (spot.id) {
    case "michele":
      buildDaMichele(ctx, model, accentMat, addSteam);
      return true;
    case "kalo":
      build50Kalo(ctx, model, accentMat, addSteam);
      return true;
    case "concettina":
      buildConcettina(ctx, model, accentMat, addSteam);
      return true;
    case "sorbillo":
      buildSorbillo(ctx, model, accentMat, addSteam);
      return true;
    case "starita":
      buildStarita(ctx, model, accentMat, addSteam);
      return true;
    case "carmela":
      buildDaCarmela(ctx, model, accentMat, addSteam);
      return true;
    case "damaria":
      buildDaMaria(ctx, model, accentMat, addSteam);
      return true;
    case "mattonella":
      buildMattonella(ctx, model, accentMat);
      return true;
    case "tandem":
      buildTandem(ctx, model, accentMat, addSteam);
      return true;
    case "mexico":
      buildCaffeMexico(ctx, model, accentMat, addSteam);
      return true;
    case "gran_caffe_gambrinus":
      buildGambrinus(ctx, model, accentMat, addSteam);
      return true;
    case "attanasio":
      buildAttanasio(ctx, model, accentMat, addSteam);
      return true;
    case "poppella":
      buildPoppella(ctx, model, accentMat);
      return true;
    case "esterina":
      buildZiaEsterina(ctx, model, accentMat, addSteam);
      return true;
    case "pescheria_azzurra":
      buildPescheriaAzzurra(ctx, model, accentMat, addSteam);
      return true;
    case "scaturchio":
      buildScaturchio(ctx, model, accentMat, addSteam);
      return true;
    default:
      if (!FOOD_CATS.has(spot.cat)) return false;
      buildTailoredFoodShopfront(ctx, spot, model, accentMat, addSteam);
      return true;
  }
}
