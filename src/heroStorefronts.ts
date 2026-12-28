import * as THREE from "three";
import { MercatorCoordinate } from "maplibre-gl";
import type { CustomLayerInterface, CustomRenderMethodInput, Map as MLMap, MapSourceDataEvent } from "maplibre-gl";
import type { Spot } from "./spots";
import type { LightingMood } from "./coupleFeatures";
import { createDioramaTextureAtlas, type DioramaTextureAtlas } from "./dioramaTextures";
import { buildRestaurantDiorama, createDioramaContext, type DioramaContext } from "./restaurantDioramas";

export type HeroStorefrontState = {
  selectedId: string | null;
  hoveredId: string | null;
  rainy: boolean;
  mood: LightingMood;
  dayFilter: string;
  dayMatchIds: Set<string> | null;
};

type SteamWisp = {
  mesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  speed: number;
  rise: number;
  baseScale: number;
};

type BuildingEntry = {
  id: string;
  spot: Spot;
  root: THREE.Group;
  model: THREE.Group;
  halo: THREE.Mesh;
  haloMat: THREE.MeshBasicMaterial;
  accentMat: THREE.MeshStandardMaterial;
  baseScale: number;
  currentHighlight: number;
  isDayTrip: boolean;
  steams: SteamWisp[];
};

export type HeroStorefrontsController = {
  layer: CustomLayerInterface;
  setState: (next: Partial<HeroStorefrontState>) => void;
  warmUp: () => void;
};

const ORIGIN_LNG = 14.25;
const ORIGIN_LAT = 40.84;
const DIORAMA_WARMUP_ZOOM = 13.5;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function mergeMeshGroup(meshes: THREE.Mesh[]): THREE.BufferGeometry {
  let totalVerts = 0;
  let totalIndices = 0;

  for (let i = 0; i < meshes.length; i++) {
    const geo = meshes[i].geometry;
    const pos = geo.getAttribute("position");
    if (!pos) continue;
    totalVerts += pos.count;
    totalIndices += geo.index ? geo.index.count : pos.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices = totalVerts > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);

  const vec = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3();
  let vertOffset = 0;
  let indexOffset = 0;

  for (let i = 0; i < meshes.length; i++) {
    const mesh = meshes[i];
    mesh.updateMatrix();
    const mat4 = mesh.matrix;
    normalMatrix.getNormalMatrix(mat4);

    const geo = mesh.geometry;
    const posAttr = geo.getAttribute("position");
    const normAttr = geo.getAttribute("normal");
    const uvAttr = geo.getAttribute("uv");
    if (!posAttr) continue;

    const count = posAttr.count;
    for (let v = 0; v < count; v++) {
      const dst3 = (vertOffset + v) * 3;
      const dst2 = (vertOffset + v) * 2;

      vec.set(posAttr.getX(v), posAttr.getY(v), posAttr.getZ(v)).applyMatrix4(mat4);
      positions[dst3] = vec.x;
      positions[dst3 + 1] = vec.y;
      positions[dst3 + 2] = vec.z;

      if (normAttr) {
        vec.set(normAttr.getX(v), normAttr.getY(v), normAttr.getZ(v)).applyMatrix3(normalMatrix).normalize();
        normals[dst3] = vec.x;
        normals[dst3 + 1] = vec.y;
        normals[dst3 + 2] = vec.z;
      }

      if (uvAttr) {
        uvs[dst2] = uvAttr.getX(v);
        uvs[dst2 + 1] = uvAttr.getY(v);
      }
    }

    const idxAttr = geo.index;
    if (idxAttr) {
      const idxCount = idxAttr.count;
      for (let k = 0; k < idxCount; k++) {
        indices[indexOffset + k] = idxAttr.getX(k) + vertOffset;
      }
      indexOffset += idxCount;
    } else {
      for (let k = 0; k < count; k++) {
        indices[indexOffset + k] = vertOffset + k;
      }
      indexOffset += count;
    }

    vertOffset += count;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  merged.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  merged.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  merged.computeBoundingSphere();
  return merged;
}

export function createHeroStorefrontsLayer(spots: Spot[]): HeroStorefrontsController {
  const state: HeroStorefrontState = {
    selectedId: null,
    hoveredId: null,
    rainy: false,
    mood: "golden",
    dayFilter: "all",
    dayMatchIds: null,
  };

  let mapRef: MLMap | null = null;
  let glRef: WebGL2RenderingContext | null = null;
  let renderer: THREE.WebGLRenderer | null = null;
  let scene: THREE.Scene | null = null;
  let camera: THREE.Camera | null = null;
  let sunLight: THREE.DirectionalLight | null = null;
  let fillLight: THREE.DirectionalLight | null = null;
  let hemiLight: THREE.HemisphereLight | null = null;
  let ambientLight: THREE.AmbientLight | null = null;
  let sceneReady = false;
  let warmUpRequested = false;

  // Shared emissive materials so mood & rain updates happen in O(1) with zero allocations
  let windowAmberMat: THREE.MeshStandardMaterial | null = null;
  let doorwayGlowMat: THREE.MeshStandardMaterial | null = null;
  let lanternMat: THREE.MeshStandardMaterial | null = null;
  let festoonBulbMat: THREE.MeshStandardMaterial | null = null;
  let brassPlaqueMat: THREE.MeshStandardMaterial | null = null;
  let sotterraneaGlowMat: THREE.MeshStandardMaterial | null = null;
  let vesuviusConeMat: THREE.MeshStandardMaterial | null = null;
  let steamMat: THREE.MeshBasicMaterial | null = null;
  let dioramaAtlas: DioramaTextureAtlas | null = null;
  let dioramaCtx: DioramaContext | null = null;

  // Base accent lantern intensity tracked for smooth per-building selection brightening
  let baseAccentEmissive = 1.1;

  const entries: BuildingEntry[] = [];
  const entriesById = new Map<string, BuildingEntry>();
  const mergedGeometries: THREE.BufferGeometry[] = [];

  // Pre-allocated matrices (zero per-frame allocations)
  // Negative Y scale converts left-handed Mercator (+y South) into standard right-handed Three.js
  // (+X East, +Y Up, +Z South toward viewer) so outward normals, culling & signboard text are exact.
  const originMc = MercatorCoordinate.fromLngLat([ORIGIN_LNG, ORIGIN_LAT], 0);
  const meterScale = originMc.meterInMercatorCoordinateUnits();
  const sceneMatrix = new THREE.Matrix4()
    .makeTranslation(originMc.x, originMc.y, originMc.z)
    .multiply(new THREE.Matrix4().makeScale(meterScale, -meterScale, meterScale))
    .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
  const mvpMatrix = new THREE.Matrix4();
  const finalMatrix = new THREE.Matrix4();

  const reducedMotionQuery =
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  // Reusable shared geometries (allocated lazily on first warm-up / zoom >= 13.5)
  let boxGeo: THREE.BoxGeometry | null = null;
  let planeGeo: THREE.PlaneGeometry | null = null;
  let cylGeo: THREE.CylinderGeometry | null = null;
  let cylLowGeo: THREE.CylinderGeometry | null = null;
  let coneGeo: THREE.ConeGeometry | null = null;
  let domeGeo: THREE.SphereGeometry | null = null;
  let sphereGeo: THREE.SphereGeometry | null = null;
  let haloGeo: THREE.RingGeometry | null = null;

  function ensureSharedGeometries() {
    if (boxGeo) return;
    boxGeo = new THREE.BoxGeometry(1, 1, 1);
    planeGeo = new THREE.PlaneGeometry(1, 1);
    cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
    cylLowGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
    coneGeo = new THREE.ConeGeometry(0.5, 1, 12);
    domeGeo = new THREE.SphereGeometry(0.5, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
    sphereGeo = new THREE.SphereGeometry(0.5, 10, 8);
    haloGeo = new THREE.RingGeometry(0.56, 0.94, 32);
    haloGeo.rotateX(-Math.PI / 2);
  }

  function addBox(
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
    const m = new THREE.Mesh(boxGeo!, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  }

  function addPlane(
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
    const m = new THREE.Mesh(planeGeo!, mat);
    m.scale.set(w, h, 1);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  }

  function addCyl(
    parent: THREE.Object3D,
    rTop: number,
    h: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    lowPoly = false,
    rx = 0,
    rz = 0,
  ): THREE.Mesh {
    const m = new THREE.Mesh(lowPoly ? cylLowGeo! : cylGeo!, mat);
    m.scale.set(rTop * 2, h, rTop * 2);
    m.position.set(x, y, z);
    if (rx || rz) m.rotation.set(rx, 0, rz);
    parent.add(m);
    return m;
  }

  function addSphere(
    parent: THREE.Object3D,
    sx: number,
    sy: number,
    sz: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
  ): THREE.Mesh {
    const m = new THREE.Mesh(sphereGeo!, mat);
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  function addBistroTable(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    tableMat: THREE.Material,
    ironMat: THREE.Material,
    chairMat: THREE.Material,
    accentMat?: THREE.Material,
    cupMat?: THREE.Material,
  ) {
    // Pedestal + round tabletop
    addCyl(parent, 0.14, 1.0, x, y + 0.5, z, ironMat, true);
    addCyl(parent, 0.9, 0.16, x, y + 1.04, z, tableMat, true);
    // Two tiny chairs with backs flanking table
    addBox(parent, 0.56, 0.62, 0.56, x - 1.1, y + 0.34, z, chairMat);
    addBox(parent, 0.12, 0.72, 0.56, x - 1.34, y + 0.92, z, ironMat);
    addBox(parent, 0.56, 0.62, 0.56, x + 1.1, y + 0.34, z, chairMat);
    addBox(parent, 0.12, 0.72, 0.56, x + 1.34, y + 0.92, z, ironMat);
    if (cupMat) {
      // Tiny espresso cups on marble bistro table
      addCyl(parent, 0.15, 0.22, x - 0.32, y + 1.22, z + 0.12, cupMat, true);
      addCyl(parent, 0.15, 0.22, x + 0.32, y + 1.22, z - 0.1, cupMat, true);
    } else if (accentMat) {
      // Tiny glowing candle votive in the centre
      addCyl(parent, 0.14, 0.34, x, y + 1.28, z, accentMat, true);
    }
  }

  function addPottedCitrusTree(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    potMat: THREE.Material,
    woodMat: THREE.Material,
    foliageMat: THREE.Material,
    foliageLightMat: THREE.Material,
    lemonMat: THREE.Material,
  ) {
    // Terracotta planter + rim
    addCyl(parent, 0.68, 1.15, x, y + 0.58, z, potMat, true);
    addCyl(parent, 0.78, 0.22, x, y + 1.18, z, potMat, true);
    // Woody stem
    addCyl(parent, 0.14, 1.3, x, y + 1.78, z, woodMat, true);
    // Lush Mediterranean olive/lemon crown
    addSphere(parent, 1.85, 1.65, 1.85, x, y + 2.85, z, foliageMat);
    addSphere(parent, 1.3, 1.15, 1.3, x + 0.35, y + 3.25, z + 0.25, foliageLightMat);
    // Tiny Amalfi lemon dots peeking through foliage
    addSphere(parent, 0.32, 0.26, 0.32, x - 0.55, y + 2.85, z + 0.68, lemonMat);
    addSphere(parent, 0.3, 0.25, 0.3, x + 0.58, y + 3.12, z + 0.58, lemonMat);
    addSphere(parent, 0.28, 0.24, 0.28, x + 0.08, y + 2.45, z + 0.82, lemonMat);
  }

  function addJulietBalcony(
    parent: THREE.Object3D,
    x: number,
    y: number,
    zFront: number,
    width: number,
    ironMat: THREE.Material,
    trimMat: THREE.Material,
    potMat?: THREE.Material,
    foliageMat?: THREE.Material,
  ) {
    // Stone balcony floor slab & carved corbels
    addBox(parent, width + 0.6, 0.42, 1.65, x, y, zFront + 0.78, trimMat);
    addBox(parent, 0.42, 0.65, 1.2, x - width * 0.36, y - 0.48, zFront + 0.55, trimMat);
    addBox(parent, 0.42, 0.65, 1.2, x + width * 0.36, y - 0.48, zFront + 0.55, trimMat);
    // Wrought-iron top & bottom rails
    const railH = 1.45;
    addBox(parent, width + 0.3, 0.14, 0.14, x, y + railH, zFront + 1.48, ironMat);
    addBox(parent, width + 0.3, 0.12, 0.12, x, y + 0.32, zFront + 1.48, ironMat);
    // Side returns
    addBox(parent, 0.14, 0.14, 1.5, x - width * 0.5 - 0.08, y + railH, zFront + 0.75, ironMat);
    addBox(parent, 0.14, 0.14, 1.5, x + width * 0.5 + 0.08, y + railH, zFront + 0.75, ironMat);
    // Vertical balusters
    const bars = Math.max(4, Math.round(width / 0.72));
    for (let i = 0; i <= bars; i++) {
      const bx = x - width * 0.5 + (width * i) / bars;
      addBox(parent, 0.1, railH, 0.1, bx, y + railH * 0.5 + 0.1, zFront + 1.48, ironMat);
    }
    if (potMat && foliageMat) {
      // Terracotta flower box perched on the railing
      addBox(parent, width * 0.52, 0.42, 0.46, x, y + 0.52, zFront + 1.15, potMat);
      addSphere(parent, width * 0.56, 0.55, 0.62, x, y + 0.88, zFront + 1.15, foliageMat);
    }
  }

  function addFestoonString(
    parent: THREE.Object3D,
    x1: number,
    x2: number,
    y: number,
    z: number,
    bulbCount: number,
    ironMat: THREE.Material,
    bulbMat: THREE.Material,
  ) {
    // Subtle dark catenary wire
    const span = x2 - x1;
    addBox(parent, span, 0.08, 0.08, (x1 + x2) * 0.5, y + 0.1, z, ironMat);
    for (let i = 0; i < bulbCount; i++) {
      const t = bulbCount === 1 ? 0.5 : i / (bulbCount - 1);
      const bx = x1 + span * t;
      const sag = Math.sin(t * Math.PI) * 0.58;
      addSphere(parent, 0.36, 0.42, 0.36, bx, y - sag, z, bulbMat);
    }
  }

  function addChalkboardMenu(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    woodMat: THREE.Material,
    chalkMat: THREE.Material,
    trimMat: THREE.Material,
  ) {
    addBox(parent, 1.05, 1.55, 0.16, x, y + 0.78, z, woodMat, -0.14, 0.22, 0);
    addBox(parent, 0.82, 1.25, 0.2, x, y + 0.82, z + 0.03, chalkMat, -0.14, 0.22, 0);
    addBox(parent, 0.55, 0.12, 0.22, x, y + 1.12, z + 0.06, trimMat, -0.14, 0.22, 0);
    addBox(parent, 0.62, 0.09, 0.22, x, y + 0.84, z + 0.06, trimMat, -0.14, 0.22, 0);
  }

  function addFirewoodStack(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    woodMat: THREE.Material,
    firewoodMat: THREE.Material,
  ) {
    addBox(parent, 1.6, 0.14, 0.9, x, y + 0.08, z, woodMat);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const lx = x - 0.45 + col * 0.45 + (row % 2) * 0.12;
        const ly = y + 0.3 + row * 0.34;
        const log = new THREE.Mesh(cylLowGeo!, col % 2 === 0 ? firewoodMat : woodMat);
        log.scale.set(0.32, 0.85, 0.32);
        log.rotation.x = Math.PI / 2;
        log.position.set(lx, ly, z);
        parent.add(log);
      }
    }
  }

  function addShutteredWindow(
    parent: THREE.Object3D,
    x: number,
    y: number,
    zFront: number,
    w: number,
    h: number,
    winMat: THREE.Material,
    shutterMat: THREE.Material,
    trimMat: THREE.Material,
  ) {
    addBox(parent, w, h, 0.45, x, y, zFront, winMat);
    addBox(parent, w + 0.65, 0.36, 0.72, x, y - h * 0.5 - 0.16, zFront + 0.12, trimMat);
    addBox(parent, w + 0.55, 0.34, 0.68, x, y + h * 0.5 + 0.16, zFront + 0.1, trimMat);
    const sw = Math.max(0.68, w * 0.3);
    addBox(parent, sw, h + 0.16, 0.56, x - w * 0.5 - sw * 0.5 - 0.08, y, zFront + 0.08, shutterMat);
    addBox(parent, sw, h + 0.16, 0.56, x + w * 0.5 + sw * 0.5 + 0.08, y, zFront + 0.08, shutterMat);
  }

  function addStripedAwning(
    parent: THREE.Object3D,
    width: number,
    y: number,
    zFront: number,
    stripeCount: number,
    matA: THREE.Material,
    matB: THREE.Material,
  ) {
    const sw = width / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      const sx = -width / 2 + sw * (i + 0.5);
      addBox(parent, sw * 0.99, 0.28, 3.3, sx, y, zFront + 1.5, i % 2 === 0 ? matA : matB, 0.32, 0, 0);
      // Scalloped front valance drop
      addBox(parent, sw * 0.99, 0.64, 0.18, sx, y - 0.68, zFront + 3.05, i % 2 === 0 ? matA : matB);
    }
  }

  function addPitchedRoof(
    parent: THREE.Object3D,
    width: number,
    depth: number,
    yBase: number,
    ridgeH: number,
    roofMat: THREE.Material,
    trimMat: THREE.Material,
    ridgeTileMat?: THREE.Material,
  ) {
    // Moulded cornice ledge
    addBox(parent, width + 1.3, 0.72, depth + 1.3, 0, yBase + 0.36, 0, trimMat);
    addBox(parent, width + 0.8, 0.4, depth + 0.8, 0, yBase - 0.12, 0, trimMat);
    // Two sloped roof planes meeting at the ridge
    const halfD = (depth + 1.1) * 0.5;
    const slopeLen = Math.hypot(halfD, ridgeH);
    const angle = Math.atan2(ridgeH, halfD);
    addBox(parent, width + 1.1, 0.55, slopeLen, 0, yBase + 0.75 + ridgeH * 0.5, halfD * 0.5, roofMat, angle, 0, 0);
    addBox(parent, width + 1.1, 0.55, slopeLen, 0, yBase + 0.75 + ridgeH * 0.5, -halfD * 0.5, roofMat, -angle, 0, 0);
    // Terracotta ridge beam + decorative ridge tiles
    const rMat = ridgeTileMat ?? roofMat;
    addBox(parent, width + 1.2, 0.52, 0.62, 0, yBase + 0.78 + ridgeH + 0.14, 0, rMat);
    const tileCount = Math.max(5, Math.round(width / 2.2));
    for (let i = 0; i < tileCount; i++) {
      const tx = -width * 0.46 + (width * 0.92 * i) / (tileCount - 1);
      addBox(parent, 0.72, 0.36, 0.78, tx, yBase + 0.78 + ridgeH + 0.42, 0, rMat);
    }
  }

  function addSteamStack(
    parent: THREE.Object3D,
    steams: SteamWisp[],
    x: number,
    y: number,
    z: number,
    count: number,
    rise: number,
    baseScale: number,
    mat: THREE.Material,
  ) {
    for (let i = 0; i < count; i++) {
      const phase = (i / count) * Math.PI * 2 + Math.random() * 1.4;
      const t0 = (i + 0.35) / count;
      const m = new THREE.Mesh(sphereGeo!, mat);
      m.position.set(
        x + Math.sin(t0 * Math.PI * 2 + phase) * baseScale * 0.45,
        y + t0 * rise,
        z + Math.cos(t0 * Math.PI * 2) * baseScale * 0.25,
      );
      const sc0 = baseScale * (0.65 + t0 * 0.95) * (1 - t0 * 0.45);
      m.scale.setScalar(Math.max(0.05, sc0));
      parent.add(m);
      steams.push({
        mesh: m,
        baseX: x,
        baseY: y,
        baseZ: z,
        phase,
        speed: 0.75 + (i % 3) * 0.18,
        rise,
        baseScale,
      });
    }
  }

  function batchModelStaticMeshes(model: THREE.Group, steams: SteamWisp[]) {
    const steamMeshes = new Set<THREE.Object3D>();
    for (let i = 0; i < steams.length; i++) {
      steamMeshes.add(steams[i].mesh);
    }

    const byMaterial = new Map<THREE.Material, THREE.Mesh[]>();
    for (let i = 0; i < model.children.length; i++) {
      const child = model.children[i];
      if (!(child instanceof THREE.Mesh) || steamMeshes.has(child)) continue;
      if (Array.isArray(child.material)) continue;
      const list = byMaterial.get(child.material);
      if (list) list.push(child);
      else byMaterial.set(child.material, [child]);
    }

    for (const [mat, meshes] of byMaterial) {
      if (meshes.length <= 1) continue;
      const mergedGeo = mergeMeshGroup(meshes);
      mergedGeometries.push(mergedGeo);
      for (let i = 0; i < meshes.length; i++) {
        model.remove(meshes[i]);
      }
      model.add(new THREE.Mesh(mergedGeo, mat));
    }
  }

  function buildScene() {
    ensureSharedGeometries();
    scene = new THREE.Scene();
    camera = new THREE.Camera();

    // Bright, warm golden-hour Neapolitan lighting (key aimed onto South-facing +Z hero facades)
    ambientLight = new THREE.AmbientLight(0xfff3df, 1.05);
    scene.add(ambientLight);

    hemiLight = new THREE.HemisphereLight(0xfff7e8, 0xc79f74, 1.15);
    scene.add(hemiLight);

    sunLight = new THREE.DirectionalLight(0xffe1b0, 1.75);
    sunLight.position.set(-90, 210, 260);
    scene.add(sunLight);

    fillLight = new THREE.DirectionalLight(0xf6ead6, 0.85);
    fillLight.position.set(180, 150, -160);
    scene.add(fillLight);

    // Shared architectural materials (Driftwood / Warm Parchment / Hammered Copper / Sea-Glass Teal)
    const matPlinth = new THREE.MeshStandardMaterial({ color: 0xe6d9c3, roughness: 0.88, metalness: 0.04 });
    const matTuff = new THREE.MeshStandardMaterial({ color: 0xe5cca8, roughness: 0.82, metalness: 0.04 });
    const matOchre = new THREE.MeshStandardMaterial({ color: 0xd9a874, roughness: 0.8, metalness: 0.04 });
    const matSienna = new THREE.MeshStandardMaterial({ color: 0xc98252, roughness: 0.78, metalness: 0.05 });
    const matApricot = new THREE.MeshStandardMaterial({ color: 0xe2b185, roughness: 0.8, metalness: 0.04 });
    const matParchment = new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.76, metalness: 0.03 });
    const matMarble = new THREE.MeshStandardMaterial({ color: 0xf8f3eb, roughness: 0.45, metalness: 0.06 });
    const matRoof = new THREE.MeshStandardMaterial({ color: 0xb0532c, roughness: 0.75, metalness: 0.06 });
    const matRoofDark = new THREE.MeshStandardMaterial({ color: 0x8f4122, roughness: 0.78, metalness: 0.06 });
    const matTrim = new THREE.MeshStandardMaterial({ color: 0xf7eee0, roughness: 0.75, metalness: 0.04 });
    const matCopper = new THREE.MeshStandardMaterial({ color: 0xc76e3b, roughness: 0.45, metalness: 0.35 });
    const matBrass = new THREE.MeshStandardMaterial({ color: 0xd4a052, roughness: 0.34, metalness: 0.58 });
    const matBronze = new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.45, metalness: 0.52 });
    const matIron = new THREE.MeshStandardMaterial({ color: 0x332116, roughness: 0.55, metalness: 0.42 });
    const matWood = new THREE.MeshStandardMaterial({ color: 0x6e4226, roughness: 0.72, metalness: 0.08 });
    const matFirewood = new THREE.MeshStandardMaterial({ color: 0x52311a, roughness: 0.88, metalness: 0.04 });
    const matChalkboard = new THREE.MeshStandardMaterial({ color: 0x24201e, roughness: 0.85, metalness: 0.04 });
    const matShutter = new THREE.MeshStandardMaterial({ color: 0x486b59, roughness: 0.74, metalness: 0.06 });
    const matCreamAwning = new THREE.MeshStandardMaterial({ color: 0xfbf4e6, roughness: 0.78, metalness: 0.02 });
    const matStoneCastle = new THREE.MeshStandardMaterial({ color: 0xc8b292, roughness: 0.88, metalness: 0.04 });
    const matStoneDark = new THREE.MeshStandardMaterial({ color: 0x9b8466, roughness: 0.9, metalness: 0.04 });
    const matTerracottaPot = new THREE.MeshStandardMaterial({ color: 0xb85832, roughness: 0.8, metalness: 0.04 });
    const matFoliage = new THREE.MeshStandardMaterial({ color: 0x4a6f3a, roughness: 0.82, metalness: 0.02 });
    const matFoliageLight = new THREE.MeshStandardMaterial({ color: 0x638a4c, roughness: 0.8, metalness: 0.02 });
    const matLemon = new THREE.MeshStandardMaterial({
      color: 0xf8d33c,
      emissive: 0x5e4900,
      emissiveIntensity: 0.25,
      roughness: 0.45,
      metalness: 0.05,
    });
    const matRedCarpet = new THREE.MeshStandardMaterial({ color: 0xb92b27, roughness: 0.78, metalness: 0.04 });
    const matLegoYellow = new THREE.MeshStandardMaterial({
      color: 0xffd633,
      emissive: 0x6b5200,
      emissiveIntensity: 0.25,
      roughness: 0.52,
      metalness: 0.03,
    });
    const matLegoRed = new THREE.MeshStandardMaterial({
      color: 0xe32b2b,
      emissive: 0x520808,
      emissiveIntensity: 0.22,
      roughness: 0.48,
      metalness: 0.04,
    });
    const matLegoBlue = new THREE.MeshStandardMaterial({
      color: 0x2675b8,
      roughness: 0.36,
      metalness: 0.08,
      emissive: 0x164a78,
      emissiveIntensity: 0.48,
    });
    const matLegoGreen = new THREE.MeshStandardMaterial({
      color: 0x2d9458,
      roughness: 0.36,
      metalness: 0.08,
      emissive: 0x185732,
      emissiveIntensity: 0.45,
    });

    windowAmberMat = new THREE.MeshStandardMaterial({
      color: 0xffd28a,
      emissive: 0xffa43b,
      emissiveIntensity: 0.62,
      roughness: 0.28,
      metalness: 0.05,
    });
    doorwayGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffe0a8,
      emissive: 0xff9830,
      emissiveIntensity: 0.72,
      roughness: 0.3,
      metalness: 0.05,
    });
    lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfff0c4,
      emissive: 0xffb84d,
      emissiveIntensity: 1.05,
      roughness: 0.2,
      metalness: 0.1,
    });
    festoonBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff3cc,
      emissive: 0xffbe55,
      emissiveIntensity: 0.95,
      roughness: 0.22,
      metalness: 0.05,
    });
    brassPlaqueMat = new THREE.MeshStandardMaterial({
      color: 0xe6be70,
      emissive: 0x9e6a1e,
      emissiveIntensity: 0.38,
      roughness: 0.32,
      metalness: 0.52,
    });
    sotterraneaGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffe19c,
      emissive: 0xff9e2c,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.08,
    });
    vesuviusConeMat = new THREE.MeshStandardMaterial({
      color: 0x9c6e4c,
      roughness: 0.92,
      metalness: 0.03,
    });
    steamMat = new THREE.MeshBasicMaterial({
      color: 0xfbf6ee,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });

    dioramaAtlas = createDioramaTextureAtlas();
    dioramaCtx = createDioramaContext(dioramaAtlas, {
      windowAmberMat,
      doorwayGlowMat,
      lanternMat,
      festoonBulbMat,
      brassPlaqueMat,
    });

    const palazzoPalette = [matOchre, matSienna, matApricot, matTuff];
    let tIdx = 0;

    for (const spot of spots) {
      const mc = MercatorCoordinate.fromLngLat([spot.lng, spot.lat], 0);
      const x = (mc.x - originMc.x) / meterScale;
      const z = (mc.y - originMc.y) / meterScale;

      const root = new THREE.Group();
      root.position.set(x, 0, z);

      // +Z facade naturally faces South toward the bay & default viewer camera
      const model = new THREE.Group();
      root.add(model);

      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xffc368,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const halo = new THREE.Mesh(haloGeo!, haloMat);
      halo.position.y = 0.45;
      halo.scale.setScalar(spot.dayTrip ? 240 : 19);
      root.add(halo);

      // Per-building accent lantern material so selection smoothly brightens this spot's lanterns/windows
      const accentMat = new THREE.MeshStandardMaterial({
        color: 0xfff2c6,
        emissive: 0xffb84d,
        emissiveIntensity: baseAccentEmissive,
        roughness: 0.22,
        metalness: 0.08,
      });

      const steams: SteamWisp[] = [];
      const isDayTrip = !!spot.dayTrip;

      if (spot.id === "lego") {
        // ---- LEGO Certified Store Napoli (Via Scarlatti 110, Vomero) ----
        addBox(model, 22.5, 1.4, 19, 0, 0.7, 1.4, matPlinth);
        // Opening-day red carpet entry strip!
        addBox(model, 4.4, 0.16, 4.8, 0, 1.46, 8.8, matRedCarpet);
        addBox(model, 0.22, 0.18, 4.8, -2.15, 1.47, 8.8, matBrass);
        addBox(model, 0.22, 0.18, 4.8, 2.15, 1.47, 8.8, matBrass);
        // Bright LEGO yellow main facade
        addBox(model, 19.2, 17.5, 14, 0, 10.1, -0.5, matLegoYellow);
        // Crisp red architectural cornice, fascia band & corner pilasters
        addBox(model, 20.0, 4.2, 14.6, 0, 16.6, -0.5, matLegoRed);
        addBox(model, 1.4, 17.5, 14.5, -9.2, 10.1, -0.5, matLegoRed);
        addBox(model, 1.4, 17.5, 14.5, 9.2, 10.1, -0.5, matLegoRed);
        // Studded yellow-and-red parapet cornice
        addBox(model, 20.6, 1.15, 15.4, 0, 19.3, -0.5, matLegoYellow);
        for (let sx = -8.4; sx <= 8.4; sx += 2.8) {
          addCyl(model, 0.65, 0.55, sx, 20.1, 6.4, matLegoYellow, true);
        }
        // Oversized 3D red 2x2 LEGO brick marquee mounted proudly on top
        addBox(model, 7.6, 3.4, 5.6, 0, 21.5, 2.2, matLegoRed);
        addCyl(model, 1.15, 1.15, -1.8, 23.6, 0.9, matLegoRed);
        addCyl(model, 1.15, 1.15, 1.8, 23.6, 0.9, matLegoRed);
        addCyl(model, 1.15, 1.15, -1.8, 23.6, 3.5, matLegoRed);
        addCyl(model, 1.15, 1.15, 1.8, 23.6, 3.5, matLegoRed);
        // Colourful brick-mosaic glowing display windows flanking glowing entrance
        addBox(model, 4.8, 6.8, 0.45, -5.7, 5.3, 6.5, matLegoRed);
        addBox(model, 4.0, 5.9, 0.6, -5.7, 5.3, 6.62, matLegoBlue);
        addBox(model, 4.8, 6.8, 0.45, 5.7, 5.3, 6.5, matLegoYellow);
        addBox(model, 4.0, 5.9, 0.6, 5.7, 5.3, 6.62, matLegoGreen);
        addBox(model, 4.0, 7.0, 0.55, 0, 5.1, 6.58, doorwayGlowMat);
        // Glowing entrance sconces
        addCyl(model, 0.42, 1.15, -2.55, 7.2, 6.9, accentMat, true);
        addCyl(model, 0.42, 1.15, 2.55, 7.2, 6.9, accentMat, true);
        // Striped red & yellow entrance awning + festoon lights
        addStripedAwning(model, 16.8, 10.7, 6.6, 6, matLegoRed, matLegoYellow);
        addFestoonString(model, -7.8, 7.8, 9.5, 9.6, 7, matIron, festoonBulbMat);
        // Upper lit brick-display windows
        for (const ux of [-5.4, 0, 5.4]) {
          addBox(model, 4.1, 3.7, 0.42, ux, 13.0, 6.5, matLegoRed);
          addBox(model, 3.4, 3.0, 0.55, ux, 13.0, 6.6, windowAmberMat);
        }
      } else if (spot.id === "vesuvius") {
        // ---- Mount Vesuvius Crater (multi-tiered slopes, Somma ridge, crater rim & fumarole plume) ----
        addCyl(model, 168, 22, 0, 11, 0, matStoneDark, true);
        // Main volcanic base slope
        const coneBase = new THREE.Mesh(coneGeo!, vesuviusConeMat);
        coneBase.scale.set(285, 168, 285);
        coneBase.position.set(0, 96, 0);
        model.add(coneBase);
        // Monte Somma ancient caldera ridge shoulder
        const coneSomma = new THREE.Mesh(coneGeo!, matStoneDark);
        coneSomma.scale.set(190, 128, 190);
        coneSomma.position.set(-44, 96, -34);
        model.add(coneSomma);
        // Upper terracotta volcanic cone
        const coneMid = new THREE.Mesh(coneGeo!, matSienna);
        coneMid.scale.set(168, 116, 168);
        coneMid.position.set(14, 128, -8);
        model.add(coneMid);
        // Sculpted rocky crater rim + warm volcanic caldera glow
        addCyl(model, 38, 12, 0, 170, 0, matRoofDark);
        addCyl(model, 30, 8, 0, 176, 0, matStoneDark);
        addCyl(model, 21, 6, 0, 177, 0, accentMat);
        // Drifting fumarole steam plume
        addSteamStack(model, steams, 0, 188, 0, 5, 95, 24, steamMat);
      } else if (spot.id === "pompeii") {
        // ---- Pompeii (fluted Roman temple columns, forum architrave & sun-baked plinth) ----
        addBox(model, 225, 16, 165, 0, 8, 0, matPlinth);
        addBox(model, 196, 12, 136, 0, 22, 0, matStoneCastle);
        addBox(model, 174, 8, 114, 0, 32, 0, matTuff);
        // Six classical fluted columns along front + colonnade flanks
        for (let i = 0; i < 6; i++) {
          const cx = -72 + i * 28.8;
          // Column base + shaft + capital
          addBox(model, 13, 6, 13, cx, 39, 44, matTrim);
          addCyl(model, 5.6, 58, cx, 70, 44, matTrim);
          addBox(model, 14, 6, 14, cx, 100, 44, matTrim);
          // Rear ruins columns at varied weathered heights
          const rh = 44 + (i % 3) * 10;
          addCyl(model, 5.4, rh, cx, 36 + rh * 0.5, -44, matStoneCastle);
        }
        // Forum architrave & triangular broken pediment
        addBox(model, 168, 13, 20, 0, 108, 44, matTrim);
        addBox(model, 96, 11, 18, -36, 122, 44, matStoneCastle, 0, 0, 0.24);
        addBox(model, 72, 11, 18, 40, 119, 44, matStoneCastle, 0, 0, -0.24);
        // Inner warm sanctuary cella & glowing altar
        addBox(model, 82, 40, 48, 0, 56, 0, matTuff);
        addBox(model, 26, 26, 8, 0, 50, 24, windowAmberMat);
        addCyl(model, 6.5, 10, 0, 41, 66, accentMat, true);
      } else if (spot.id === "ovo") {
        // ---- Castel dell'Ovo (weathered volcanic sea-tuff ashlar masonry, battlements, sea-arch windows & warm lantern glow) ----
        const matOvoTuff = dioramaAtlas.landmarkMat("ovo-sea-tuff");
        const matOvoArch = dioramaAtlas.landmarkMat("ovo-sea-arch");
        // Volcanic promontory sea-rock plinth
        addBox(model, 29, 3.2, 26, 0, 1.6, 0, matStoneDark);
        // Sea-wall arched bastion buttresses & glowing sea-arch windows along waterfront face
        for (let ax = -9; ax <= 9; ax += 6) {
          addBox(model, 2.8, 5.2, 2.0, ax, 5.2, 10.6, matOvoTuff);
        }
        for (const wx of [-6, 6]) {
          addPlane(model, 3.0, 3.8, wx, 5.1, 10.18, matOvoArch);
        }
        // Main weathered volcanic tuff fortress curtain body
        addBox(model, 23.4, 15.0, 20.2, 0, 10.7, 0, matOvoTuff);
        // Four fortified corner watch-turrets with corbelled stone battlements
        for (const [tx, tz] of [
          [-10.4, 9.0],
          [10.4, 9.0],
          [-10.4, -9.0],
          [10.4, -9.0],
        ]) {
          addBox(model, 5.6, 22.8, 5.6, tx, 13.6, tz, matOvoTuff);
          addBox(model, 6.2, 1.2, 6.2, tx, 25.0, tz, matTrim);
          // Corner turret parapet merlons
          for (const [mx, mz] of [
            [-2.1, 2.3],
            [2.1, 2.3],
            [-2.1, -2.3],
            [2.1, -2.3],
          ]) {
            addBox(model, 1.4, 1.4, 1.0, tx + mx, 26.2, tz + mz, matOvoTuff);
          }
        }
        // Crenellated merlons crowning front, rear & side rampart parapets
        for (let i = -3; i <= 3; i++) {
          addBox(model, 1.9, 2.1, 1.35, i * 2.8, 19.2, 9.5, matOvoTuff);
          addBox(model, 1.9, 2.1, 1.35, i * 2.8, 19.2, -9.5, matOvoTuff);
        }
        for (let i = -2; i <= 2; i++) {
          addBox(model, 1.35, 2.1, 1.9, -11.1, 19.2, i * 3.0, matOvoTuff);
          addBox(model, 1.35, 2.1, 1.9, 11.1, 19.2, i * 3.0, matOvoTuff);
        }
        // Upper sea-arch fortress windows inset into main wall & Normanna central keep
        for (const wx of [-5.2, 5.2]) {
          addPlane(model, 2.8, 3.6, wx, 13.2, 10.22, matOvoArch);
          addBox(model, 3.3, 0.35, 0.65, wx, 11.3, 10.28, matTrim);
        }
        // Tall Normanna central keep with battlements & golden courtyard beacon
        addBox(model, 10.4, 24.0, 10.4, 0, 15.2, -1.0, matOvoTuff);
        addBox(model, 11.2, 1.2, 11.2, 0, 27.2, -1.0, matTrim);
        addPlane(model, 3.0, 4.0, 0, 22.8, 4.32, matOvoArch);
        addCyl(model, 1.5, 2.6, 0, 29.0, -1.0, accentMat, true);
        // Grand arched sea-gate portal & wrought-iron wall lanterns glowing warmly in Evening mood
        addBox(model, 5.6, 8.0, 1.1, 0, 6.8, 10.1, matStoneDark);
        addPlane(model, 4.8, 7.2, 0, 6.6, 10.74, matOvoArch);
        for (const lx of [-3.4, 3.4]) {
          addBox(model, 0.25, 0.25, 0.85, lx, 8.6, 10.55, matIron);
          addCyl(model, 0.52, 1.25, lx, 8.2, 10.95, accentMat, true);
        }
        // Rampart beacon lanterns along front battlements
        for (const lx of [-6.0, 0, 6.0]) {
          addCyl(model, 0.38, 1.05, lx, 20.6, 9.6, accentMat, true);
        }
      } else if (spot.id === "elmo") {
        // ---- Castel Sant'Elmo (golden-ochre Neapolitan tuff six-pointed star fortress, bastions & crenellations) ----
        const matElmoBastion = dioramaAtlas.landmarkMat("elmo-tuff-bastion");
        const matElmoGate = dioramaAtlas.landmarkMat("elmo-gate-arch");
        // Dark volcanic tuff hilltop bedrock plinth
        addBox(model, 28, 3.0, 26, 0, 1.5, 0, matStoneDark);
        // Authentic six-pointed star-fortress intersecting bastion wings (staggered heights avoid coplanar z-fighting)
        const starWings: [number, number, number, number][] = [
          [Math.PI / 2, 15.6, 10.6, 18.88],
          [Math.PI / 6, 15.46, 10.53, 18.78],
          [(5 * Math.PI) / 6, 15.32, 10.46, 18.68],
        ];
        for (const [ang, hWing, yWing, yRim] of starWings) {
          addBox(model, 23.6, hWing, 9.6, 0, yWing, 0, matElmoBastion, 0, ang, 0);
          addBox(model, 24.4, 1.15, 10.3, 0, yRim, 0, matTrim, 0, ang, 0);
        }
        // Corner garitte sentry watch-turrets perched atop all six star-fortress bastion tips
        for (let i = 0; i < 6; i++) {
          const ang = Math.PI / 6 + (i * Math.PI) / 3;
          const vx = Math.cos(ang) * 10.8;
          const vz = Math.sin(ang) * 10.8;
          addCyl(model, 1.55, 4.4, vx, 21.4, vz, matElmoBastion, true);
          addCyl(model, 1.85, 0.7, vx, 23.8, vz, matTrim, true);
          const cap = new THREE.Mesh(coneGeo!, matStoneDark);
          cap.scale.set(3.5, 2.2, 3.5);
          cap.position.set(vx, 25.2, vz);
          model.add(cap);
        }
        // Crenellated merlons crowning the South & North bastion parapets
        for (const mx of [-3.6, -1.2, 1.2, 3.6]) {
          addBox(model, 1.45, 1.6, 1.0, mx, 20.2, 11.4, matElmoBastion);
          addBox(model, 1.45, 1.6, 1.0, mx, 20.2, -11.4, matElmoBastion);
        }
        // Elevated Piazza d'Armi central keep & sunset-terrace watchtower
        addBox(model, 11.2, 6.8, 11.2, 0, 22.6, 0, matElmoBastion);
        addBox(model, 12.0, 1.0, 12.0, 0, 26.3, 0, matTrim);
        for (const mx of [-4.2, -1.4, 1.4, 4.2]) {
          addBox(model, 1.5, 1.5, 1.0, mx, 27.5, 5.4, matElmoBastion);
        }
        // Monumental casemate gateway arch mounted flush on South bastion face + upper keep embrasure
        addBox(model, 5.8, 7.6, 1.0, 0, 6.6, 11.9, matStoneDark);
        addPlane(model, 5.0, 6.8, 0, 6.5, 12.48, matElmoGate);
        addPlane(model, 3.0, 3.4, 0, 22.6, 5.68, matElmoGate);
        // Sunset-terrace perimeter beacon lanterns along South rampart
        for (const lx of [-3.6, -1.2, 1.2, 3.6]) {
          addCyl(model, 0.14, 1.1, lx, 20.0, 10.6, matIron, true);
          addCyl(model, 0.42, 1.0, lx, 20.8, 10.6, accentMat, true);
        }
      } else if (spot.id === "plebiscito") {
        // ---- Piazza del Plebiscito / San Francesco di Paola (classical cream travertine colonnade & verdigris copper dome) ----
        const matTravertine = dioramaAtlas.landmarkMat("plebiscito-travertine");
        const matCopperDome = dioramaAtlas.landmarkMat("plebiscito-copper-dome");
        const matColonnade = dioramaAtlas.landmarkMat("plebiscito-colonnade");
        // Grand stepped travertine piazza plinth
        addBox(model, 31.5, 1.6, 26.5, 0, 0.8, 1.4, matPlinth);
        addBox(model, 28.0, 0.6, 22.0, 0, 1.9, 0.4, matTrim);
        // Central Pantheon-style travertine cylindrical drum + stepped ring cornice
        addCyl(model, 7.8, 13.4, 0, 8.8, -2.2, matTravertine);
        addCyl(model, 8.3, 1.1, 0, 15.4, -2.2, matTrim);
        // Main oxidized verdigris copper dome + flanking twin basilica side domes
        const dome = new THREE.Mesh(domeGeo!, matCopperDome);
        dome.scale.set(15.2, 12.2, 15.2);
        dome.position.set(0, 15.6, -2.2);
        model.add(dome);
        for (const side of [-1, 1]) {
          addCyl(model, 3.2, 9.8, side * 8.6, 7.0, -3.4, matTravertine, true);
          const sideDome = new THREE.Mesh(domeGeo!, matCopperDome);
          sideDome.scale.set(6.2, 5.0, 6.2);
          sideDome.position.set(side * 8.6, 11.8, -3.4);
          model.add(sideDome);
        }
        // Subtle architectural travertine ribs & brass cupola lantern at apex
        for (let r = 0; r < 6; r++) {
          const ang = (r / 6) * Math.PI;
          addBox(model, 15.3, 0.42, 0.38, 0, 16.9, -2.2, matTrim, 0, ang, 0);
        }
        addCyl(model, 1.55, 3.2, 0, 22.4, -2.2, matBrass, true);
        addCyl(model, 0.92, 1.45, 0, 24.4, -2.2, accentMat, true);
        // Hexastyle neoclassical pedimented portico with travertine columns
        addBox(model, 13.0, 1.6, 5.6, 0, 13.0, 5.4, matTravertine);
        addBox(model, 7.6, 1.5, 2.5, -2.7, 14.6, 6.9, matTrim, 0, 0, 0.34);
        addBox(model, 7.6, 1.5, 2.5, 2.7, 14.6, 6.9, matTrim, 0, 0, -0.34);
        for (let i = -2; i <= 2; i++) {
          addCyl(model, 0.68, 10.6, i * 2.4, 7.1, 7.0, matTravertine, true);
          addBox(model, 1.55, 0.55, 1.55, i * 2.4, 12.2, 7.0, matTrim);
        }
        addBox(model, 4.8, 6.8, 0.65, 0, 5.2, 4.4, doorwayGlowMat);
        // Sweeping semicircular travertine colonnade wings with warmly uplighted arcade fronts
        for (const side of [-1, 1]) {
          const ry = side * -0.38;
          const wingX = side * 10.2;
          const wingZ = 2.2;
          addBox(model, 9.6, 9.6, 4.2, wingX, 6.6, wingZ, matTravertine, 0, ry, 0);
          addBox(model, 10.0, 0.8, 4.6, wingX, 11.7, wingZ, matTrim, 0, ry, 0);
          addPlane(
            model,
            9.2,
            8.6,
            wingX + 2.22 * Math.sin(ry),
            6.5,
            wingZ + 2.22 * Math.cos(ry),
            matColonnade,
            0,
            ry,
            0,
          );
        }
        // Twin bronze equestrian statues on tall travertine plinths + piazza lamp posts
        for (const sx of [-6.0, 6.0]) {
          addBox(model, 2.8, 3.0, 3.4, sx, 3.4, 11.0, matTravertine);
          addBox(model, 3.1, 0.45, 3.7, sx, 4.95, 11.0, matTrim);
          addBox(model, 1.55, 1.75, 2.25, sx, 5.9, 11.0, matBronze);
          addSphere(model, 0.88, 1.18, 0.88, sx, 7.1, 11.3, matBronze);
        }
        for (const lx of [-11.5, 11.5]) {
          addCyl(model, 0.18, 4.2, lx, 4.0, 10.6, matIron, true);
          addCyl(model, 0.48, 1.1, lx, 6.3, 10.6, accentMat, true);
        }
      } else if (spot.id === "sanita") {
        // ---- Palazzo dello Spagnolo, Rione Sanità (signature double-arched open Baroque hawk-wing staircase) ----
        addBox(model, 23, 1.4, 18.5, 0, 0.7, 0.6, matPlinth);
        addBox(model, 20, 20.5, 14.5, 0, 11.6, -0.6, matSienna);
        // Ornate cream Baroque cornice & stepped pediment
        addBox(model, 21.2, 1.4, 15.6, 0, 22.3, -0.6, matTrim);
        addBox(model, 12.6, 3.2, 2.0, 0, 24.4, 6.4, matTrim);
        addBox(model, 6.8, 2.2, 2.0, 0, 26.8, 6.4, matCopper);
        // Warm recessed interior courtyard glow visible behind the open double staircase
        addBox(model, 15.2, 17.5, 1.0, 0, 11.0, 6.2, doorwayGlowMat);
        // Signature hawk-wing open staircase arches & diagonal stair balustrades!
        for (const yTier of [6.4, 14.6]) {
          addBox(model, 16.2, 1.2, 1.6, 0, yTier + 3.2, 6.95, matTrim);
          for (const px of [-7.6, -2.5, 2.5, 7.6]) {
            addBox(model, 1.15, 7.4, 1.55, px, yTier, 6.95, matTrim);
          }
          // Angled hawk-wing stair flights
          addBox(model, 5.2, 1.1, 1.35, -5.0, yTier - 1.1, 7.05, matParchment, 0, 0, 0.42);
          addBox(model, 5.2, 1.1, 1.35, 5.0, yTier - 1.1, 7.05, matParchment, 0, 0, -0.42);
        }
        // Courtyard archway lanterns
        addCyl(model, 0.48, 1.25, -2.5, 8.2, 7.8, accentMat, true);
        addCyl(model, 0.48, 1.25, 2.5, 8.2, 7.8, accentMat, true);
      } else if (spot.id === "sansevero") {
        // ---- Cappella Sansevero (Baroque travertine & piperno facade, sculpted portal & warm stained-glass glow) ----
        const matBaroque = dioramaAtlas.landmarkMat("sansevero-baroque");
        const matPortal = dioramaAtlas.landmarkMat("sansevero-portal");
        const matStainedGlass = dioramaAtlas.landmarkMat("sansevero-stained-glass");
        const matPiperno = dioramaCtx.pal.cobble;
        // Basalt street apron & travertine chapel plinth
        addBox(model, 22.6, 1.4, 18.4, 0, 0.7, 0.6, matPlinth);
        addBox(model, 19.4, 19.8, 14.2, 0, 11.3, -0.5, matBaroque);
        // Coupled dark piperno pilasters & baroque entablature cornice
        for (const px of [-8.4, -3.4, 3.4, 8.4]) {
          addBox(model, 1.1, 19.4, 0.95, px, 11.2, 6.72, matPiperno);
          addBox(model, 1.45, 0.75, 1.2, px, 20.8, 6.76, matTrim);
        }
        addBox(model, 20.6, 1.4, 15.4, 0, 21.6, -0.5, matTrim);
        // Baroque broken-scroll pediment gable & copper bell-cote finial
        addBox(model, 13.0, 3.2, 2.0, 0, 23.8, 6.2, matBaroque);
        addBox(model, 7.4, 1.1, 2.3, -3.4, 25.4, 6.3, matTrim, 0, 0, 0.28);
        addBox(model, 7.4, 1.1, 2.3, 3.4, 25.4, 6.3, matTrim, 0, 0, -0.28);
        addBox(model, 4.6, 2.8, 2.2, 0, 27.0, 6.2, matCopper);
        // Sculpted Baroque chapel portal with dark piperno frame & gilded crest
        addBox(model, 6.2, 9.2, 1.15, 0, 6.0, 6.62, matPiperno);
        addPlane(model, 5.4, 8.4, 0, 5.8, 7.28, matPortal);
        // Flanking lower & upper jewel-toned stained-glass chapel windows
        for (const xOff of [-5.9, 5.9]) {
          addBox(model, 3.6, 5.8, 0.5, xOff, 6.0, 6.64, matPiperno);
          addPlane(model, 3.0, 5.1, xOff, 6.0, 6.96, matStainedGlass);
          addBox(model, 3.4, 5.4, 0.5, xOff, 14.8, 6.64, matPiperno);
          addPlane(model, 2.8, 4.7, xOff, 14.8, 6.96, matStainedGlass);
        }
        // Central upper clerestory stained-glass rose window
        addBox(model, 4.2, 5.8, 0.55, 0, 14.8, 6.66, matTrim);
        addPlane(model, 3.5, 5.1, 0, 14.8, 7.01, matStainedGlass);
        // Wrought-iron sanctuary lanterns flanking the sculpted portal
        for (const lx of [-3.4, 3.4]) {
          addBox(model, 0.24, 0.24, 0.78, lx, 8.0, 7.0, matIron);
          addCyl(model, 0.46, 1.25, lx, 7.6, 7.38, accentMat, true);
        }
      } else if (spot.id === "maradona") {
        // ---- Largo Maradona (Quartieri Spagnoli tenement, high-detail #10 tribute mural, checkered flags, bunting & shrine awning) ----
        const matTenementWall = dioramaAtlas.wallMat("neapolitan-ochre");
        const matMural = dioramaAtlas.landmarkMat("maradona-mural");
        const matShrineAwning = dioramaAtlas.landmarkMat("maradona-shrine-awning");
        const matBunting = dioramaAtlas.landmarkMat("maradona-bunting");
        // Stepped cobblestone piazza plinth
        addBox(model, 21.0, 1.4, 17.6, 0, 0.7, 1.0, matPlinth);
        // Weathered Quartieri Spagnoli tenement building
        addBox(model, 17.8, 23.6, 13.0, 0, 13.2, -0.5, matTenementWall);
        addPitchedRoof(model, 17.8, 13.0, 25.0, 2.8, matRoof, matTrim, matRoofDark);
        // High-detail procedural Largo Maradona #10 tribute mural panel on front facade
        addBox(model, 12.6, 15.2, 0.45, 0, 15.2, 6.08, matTrim);
        addPlane(model, 12.0, 14.6, 0, 15.2, 6.38, matMural);
        // Upper Juliet balconies draped with sky-blue & white checkered supporter flags
        addJulietBalcony(model, -6.2, 19.4, 6.0, 3.8, matIron, matTrim);
        addJulietBalcony(model, 6.2, 19.4, 6.0, 3.8, matIron, matTrim);
        addPlane(model, 3.2, 1.6, -6.2, 19.9, 7.58, matBunting);
        addPlane(model, 3.2, 1.6, 6.2, 19.9, 7.58, matBunting);
        // Overhead street bunting & checkered flag line strung across the alley
        addBox(model, 13.4, 0.08, 0.08, 0, 21.2, 7.5, matIron);
        for (let i = 0; i < 5; i++) {
          const lx = -4.2 + i * 2.1;
          const sag = Math.sin((i / 4) * Math.PI) * 0.48;
          addPlane(model, 1.45, 1.25, lx, 20.5 - sag, 7.54, matBunting);
        }
        // Street-level Maradona shrine awning (sky-blue & white striped + checkered valance)
        addBox(model, 10.6, 0.34, 3.8, 0, 6.5, 7.45, matShrineAwning, 0.26, 0, 0);
        addBox(model, 10.6, 0.72, 0.16, 0, 5.75, 9.25, matShrineAwning);
        // Illuminated Maradona street shrine niche, votive candles & warm floodlights
        addBox(model, 6.8, 4.4, 0.55, 0, 3.6, 6.12, doorwayGlowMat);
        addBox(model, 7.4, 0.45, 1.2, 0, 1.85, 6.65, matTrim);
        for (const cx of [-2.0, -0.7, 0.7, 2.0]) {
          addCyl(model, 0.22, 0.55, cx, 2.35, 6.85, accentMat, true);
        }
        addCyl(model, 0.52, 1.25, -4.1, 4.9, 6.95, accentMat, true);
        addCyl(model, 0.52, 1.25, 4.1, 4.9, 6.95, accentMat, true);
        addFestoonString(model, -5.0, 5.0, 5.75, 9.35, 7, matIron, festoonBulbMat);
      } else if (spot.id === "sotterranea") {
        // ---- Napoli Sotterranea (stone archway entrance, warm subterranean glow & historic shuttered windows) ----
        addBox(model, 22, 1.4, 18, 0, 0.7, 0.8, matPlinth);
        addBox(model, 18, 16.5, 14, 0, 9.6, -0.5, matStoneCastle);
        addPitchedRoof(model, 18, 14, 17.9, 3.0, matRoofDark, matTrim, matRoof);
        // Deep stone archway surround + warm subterranean glow
        addBox(model, 8.6, 10.6, 1.7, 0, 6.7, 6.8, matStoneDark);
        addBox(model, 5.6, 8.4, 0.85, 0, 5.6, 7.4, sotterraneaGlowMat);
        addCyl(model, 0.65, 1.5, -4.8, 8.4, 7.8, accentMat, true);
        addCyl(model, 0.65, 1.5, 4.8, 8.4, 7.8, accentMat, true);
        // Shuttered upper historic windows
        addShutteredWindow(model, -5.4, 14.0, 6.55, 2.6, 3.5, windowAmberMat, matShutter, matTrim);
        addShutteredWindow(model, 5.4, 14.0, 6.55, 2.6, 3.5, windowAmberMat, matShutter, matTrim);
      } else if (spot.id === "molo_beverello") {
        // ---- Molo Beverello (maritime stone quay, bollards & a white-and-teal hydrofoil alongside) ----
        const matHullWhite = new THREE.MeshStandardMaterial({ color: 0xf7f3ea, roughness: 0.42, metalness: 0.08 });
        const matHullTeal = new THREE.MeshStandardMaterial({ color: 0x2f6d73, roughness: 0.45, metalness: 0.12 });
        const matGlass = new THREE.MeshStandardMaterial({ color: 0x2b4a55, roughness: 0.18, metalness: 0.3 });
        // Stone quay with a lighter coping edge and harbour water strip in front
        addBox(model, 34, 1.6, 13, 0, 0.8, -3.5, matStoneCastle);
        addBox(model, 34.6, 0.5, 1.2, 0, 1.75, 2.6, matTrim);
        // Quay paving joints
        for (const jx of [-12, -6, 0, 6, 12]) addBox(model, 0.18, 0.06, 11, jx, 1.62, -3.8, matStoneDark);
        // Mooring bollards along the quay edge
        for (const bx of [-13, -4.5, 4.5, 13]) {
          addCyl(model, 0.55, 1.3, bx, 2.4, 1.9, matIron, true);
          addSphere(model, 1.4, 0.7, 1.4, bx, 3.1, 1.9, matIron);
        }
        // Small ticket kiosk with a teal roof and glowing window
        addBox(model, 6.2, 4.2, 4.4, -11.5, 3.7, -6.2, matParchment);
        addBox(model, 7.0, 0.6, 5.2, -11.5, 6.1, -6.2, matHullTeal);
        addBox(model, 3.6, 1.8, 0.2, -11.5, 4.1, -3.95, windowAmberMat);
        // Hydrofoil hull: long white body with a teal waterline stripe, pointed bow
        const hx = 3.5;
        const hz = 9.2;
        addBox(model, 22, 2.6, 5.2, hx, 1.6, hz, matHullWhite);
        addBox(model, 22.2, 0.7, 5.35, hx, 0.55, hz, matHullTeal);
        const bow = new THREE.Mesh(coneGeo!, matHullWhite);
        bow.scale.set(5.2, 6.2, 2.6);
        bow.rotation.z = -Math.PI / 2;
        bow.position.set(hx + 14.0, 1.6, hz);
        model.add(bow);
        const bowStripe = new THREE.Mesh(coneGeo!, matHullTeal);
        bowStripe.scale.set(5.35, 2.2, 0.7);
        bowStripe.rotation.z = -Math.PI / 2;
        bowStripe.position.set(hx + 12.2, 0.55, hz);
        model.add(bowStripe);
        // Passenger cabin with dark window band and teal roof
        addBox(model, 15.5, 2.8, 4.4, hx - 1.2, 4.3, hz, matHullWhite);
        addBox(model, 14.6, 1.3, 4.55, hx - 1.2, 4.45, hz, matGlass);
        addBox(model, 16.2, 0.5, 4.8, hx - 1.2, 5.95, hz, matHullTeal);
        // Bridge and mast
        addBox(model, 4.2, 2.0, 3.4, hx + 4.6, 7.1, hz, matHullWhite);
        addBox(model, 3.6, 1.0, 3.5, hx + 4.8, 7.2, hz, matGlass);
        addCyl(model, 0.12, 3.2, hx - 3.5, 7.7, hz, matIron, true);
        // Hydrofoil struts and foil beneath the hull
        addBox(model, 0.35, 1.6, 0.35, hx + 6.5, -0.3, hz - 2.0, matHullTeal);
        addBox(model, 0.35, 1.6, 0.35, hx + 6.5, -0.3, hz + 2.0, matHullTeal);
        addBox(model, 1.2, 0.25, 6.4, hx + 6.5, -1.0, hz, matHullTeal);
      } else if (spot.id === "corricella") {
        // ---- Marina Corricella, Procida (layered pastel Mediterranean harbor facades, arched loggias, shuttered windows & moored boats) ----
        const matLemonFacade = dioramaAtlas.landmarkMat("corricella-lemon");
        const matCoralFacade = dioramaAtlas.landmarkMat("corricella-coral");
        const matRoseFacade = dioramaAtlas.landmarkMat("corricella-rose");
        const matApricotFacade = dioramaAtlas.landmarkMat("corricella-apricot");
        const matTerraWall = dioramaAtlas.landmarkMat("ovo-sea-tuff");
        const matBoatBlue = new THREE.MeshStandardMaterial({ color: 0x3b6f9c, roughness: 0.6, metalness: 0.06 });
        const matBoatRed = new THREE.MeshStandardMaterial({ color: 0xb8453a, roughness: 0.6, metalness: 0.06 });
        // Harbour stone quay & promenade coping
        addBox(model, 41, 1.4, 24.5, 0, 0.7, -1.8, matStoneCastle);
        addBox(model, 41.4, 0.45, 1.1, 0, 1.55, 9.8, matTrim);
        // Back row: Terra Murata fortified sea-tuff wall with crenellations
        addBox(model, 39, 7.8, 3.2, 0, 5.3, -11.4, matTerraWall);
        for (let cx = -17; cx <= 17; cx += 4.2) addBox(model, 2.0, 1.6, 3.3, cx, 9.9, -11.4, matTerraWall);
        // Amphitheater of stacked pastel Procida houses (back tier climbing uphill, then front harbor tier)
        const houses: [number, number, number, number, THREE.Material, boolean][] = [
          [-14.8, 10.2, 7.6, -6.6, matLemonFacade, false],
          [-7.0, 12.6, 7.8, -6.8, matCoralFacade, true],
          [1.0, 11.2, 7.8, -6.6, matRoseFacade, false],
          [9.0, 13.4, 7.6, -6.8, matApricotFacade, true],
          [16.2, 9.6, 6.4, -6.6, matLemonFacade, false],
          [-12.2, 8.0, 6.8, 1.6, matApricotFacade, true],
          [-4.6, 9.2, 7.6, 1.8, matRoseFacade, false],
          [3.4, 7.8, 7.2, 1.6, matCoralFacade, true],
          [11.2, 8.8, 7.4, 1.8, matLemonFacade, false],
        ];
        for (const [hx, hh, hw, hz, hm, vaulted] of houses) {
          addBox(model, hw, hh, 6.4, hx, 1.4 + hh / 2, hz, hm);
          if (vaulted) {
            // Iconic Procida whitewashed Mediterranean vaulted roof terrace
            addBox(model, hw + 0.35, 0.4, 6.7, hx, 1.4 + hh + 0.18, hz, matTrim);
            const vault = new THREE.Mesh(domeGeo!, matParchment);
            vault.scale.set(hw * 0.72, 2.2, 4.8);
            vault.position.set(hx, 1.4 + hh + 0.25, hz);
            model.add(vault);
          } else {
            addBox(model, hw + 0.5, 0.45, 6.9, hx, 1.4 + hh + 0.2, hz, matRoof);
          }
        }
        // Iconic external whitewashed vefio staircases climbing between the pastel houses
        for (let i = 0; i < 6; i++) {
          addBox(model, 1.3, 0.5, 1.1, -8.6, 1.65 + i * 0.55, 5.4 - i * 0.9, matTrim);
          addBox(model, 1.3, 0.5, 1.1, 7.25, 1.65 + i * 0.52, 5.4 - i * 0.9, matTrim);
        }
        // Waterfront harbourside promenade lamps glowing warmly in Evening mood
        for (const lx of [-15.5, -5.2, 5.2, 15.5]) {
          addCyl(model, 0.14, 3.0, lx, 3.0, 9.4, matIron, true);
          addCyl(model, 0.38, 0.85, lx, 4.7, 9.4, accentMat, true);
        }
        // Moored wooden gozzi fishing boats along the harbor quay
        const boats: [number, number, THREE.Material][] = [
          [-13.5, 12.8, matBoatBlue],
          [-6.0, 13.4, matCreamAwning],
          [1.5, 12.7, matBoatRed],
          [9.0, 13.5, matBoatBlue],
          [15.5, 12.8, matCreamAwning],
        ];
        for (const [bx, bz, bm] of boats) {
          addBox(model, 5.2, 1.1, 1.9, bx, 0.55, bz, bm);
          addBox(model, 3.4, 0.25, 1.3, bx, 1.15, bz, matParchment);
          const bBow = new THREE.Mesh(coneGeo!, bm);
          bBow.scale.set(1.9, 2.0, 1.1);
          bBow.rotation.z = -Math.PI / 2;
          bBow.position.set(bx + 3.4, 0.55, bz);
          model.add(bBow);
        }
      } else if (spot.id === "caracale") {
        // ---- Ristorante Caracalé, Procida (waterfront stone terrace, timber pergola, festoon lights & harbour tables) ----
        const matSeaWall = new THREE.MeshStandardMaterial({ color: 0xb9a488, roughness: 0.9, metalness: 0.04 });
        // Terrace platform and low sea wall facing the harbour
        addBox(model, 30, 1.6, 20, 0, 0.8, 0, matSeaWall);
        addBox(model, 30.4, 1.2, 0.9, 0, 2.1, 9.6, matStoneCastle);
        addBox(model, 30.6, 0.3, 1.2, 0, 2.8, 9.6, matTrim);
        // Restaurant building behind the terrace
        addBox(model, 22, 11, 7.5, 0, 7.1, -6.2, matApricot);
        addPitchedRoof(model, 22, 7.5, 12.6, 2.6, matRoof, matTrim, matRoofDark);
        addBox(model, 3.4, 5.6, 0.4, 0, 4.4, -2.35, doorwayGlowMat);
        addShutteredWindow(model, -6.6, 5.0, -2.35, 3.0, 3.8, windowAmberMat, matShutter, matTrim);
        addShutteredWindow(model, 6.6, 5.0, -2.35, 3.0, 3.8, windowAmberMat, matShutter, matTrim);
        addShutteredWindow(model, -6.6, 9.8, -2.35, 2.4, 3.0, windowAmberMat, matShutter, matTrim);
        addShutteredWindow(model, 0, 9.8, -2.35, 2.4, 3.0, windowAmberMat, matShutter, matTrim);
        addShutteredWindow(model, 6.6, 9.8, -2.35, 2.4, 3.0, windowAmberMat, matShutter, matTrim);
        // Copper name plaque
        addBox(model, 8.4, 1.2, 0.3, 0, 7.6, -2.3, matCopper);
        // Timber pergola over the terrace
        for (const [px, pz] of [[-11, -1.6], [11, -1.6], [-11, 8.2], [11, 8.2], [0, 8.2], [0, -1.6]] as [number, number][]) {
          addBox(model, 0.5, 7.2, 0.5, px, 5.2, pz, matWood);
        }
        addBox(model, 23.4, 0.45, 0.5, 0, 8.9, -1.6, matWood);
        addBox(model, 23.4, 0.45, 0.5, 0, 8.9, 8.2, matWood);
        for (let rx = -11; rx <= 11; rx += 2.2) addBox(model, 0.28, 0.3, 10.6, rx, 9.25, 3.3, matWood);
        // Festoon lights draped under the pergola
        addFestoonString(model, -10.6, 10.6, 8.55, 8.0, 9, matIron, festoonBulbMat);
        addFestoonString(model, -10.6, 10.6, 8.55, -1.2, 9, matIron, festoonBulbMat);
        // Harbour-side dining tables with candles
        for (const [tx, tz] of [[-7.2, 2.0], [0, 2.0], [7.2, 2.0], [-7.2, 6.4], [0, 6.4], [7.2, 6.4]] as [number, number][]) {
          addBistroTable(model, tx, 1.6, tz, matParchment, matIron, matCopper, accentMat);
        }
        // Potted lemon trees at the terrace corners
        addPottedCitrusTree(model, -13.2, 1.6, 7.6, matTerracottaPot, matWood, matFoliage, matFoliageLight, matLemon);
        addPottedCitrusTree(model, 13.2, 1.6, 7.6, matTerracottaPot, matWood, matFoliage, matFoliageLight, matLemon);
      } else if (spot.id === "avpn") {
        // ---- AVPN Scuola di Pizza (warm brick pizza-school facade, domed oven glow & copper AVPN plaque) ----
        const matBrick = new THREE.MeshStandardMaterial({ color: 0xa85a3c, roughness: 0.86, metalness: 0.03 });
        const matBrickDark = new THREE.MeshStandardMaterial({ color: 0x87452d, roughness: 0.88, metalness: 0.03 });
        const matOvenGlow = sotterraneaGlowMat;
        addBox(model, 24, 1.4, 20, 0, 0.7, 1.4, matPlinth);
        addBox(model, 20, 16.5, 14, 0, 9.6, -0.8, matBrick);
        // Brick courses
        for (let by = 3.2; by < 17; by += 2.2) addBox(model, 20.1, 0.16, 14.1, 0, by, -0.8, matBrickDark);
        addBox(model, 20.8, 0.9, 14.8, 0, 18.2, -0.8, matTrim);
        addPitchedRoof(model, 20, 14, 18.6, 3.0, matRoof, matTrim, matRoofDark);
        // Copper AVPN plaque above the entrance
        addBox(model, 12.4, 2.2, 0.4, 0, 11.6, 6.3, matBronze);
        addBox(model, 11.4, 1.6, 0.52, 0, 11.6, 6.38, matCopper);
        addBox(model, 9.6, 0.32, 0.58, 0, 11.6, 6.44, brassPlaqueMat);
        // Arched entrance with warm glow
        addBox(model, 5.0, 6.6, 0.5, -4.8, 4.7, 6.25, matTrim);
        addBox(model, 3.8, 5.8, 0.62, -4.8, 4.4, 6.32, doorwayGlowMat);
        addCyl(model, 1.9, 0.64, -4.8, 7.3, 6.32, doorwayGlowMat, false, Math.PI / 2, 0);
        addCyl(model, 2.5, 0.5, -4.8, 7.3, 6.26, matTrim, false, Math.PI / 2, 0);
        // Domed wood-fired oven seen through the big front window
        addBox(model, 8.6, 6.4, 0.45, 4.4, 4.8, 6.25, matTrim);
        addBox(model, 7.6, 5.4, 0.55, 4.4, 4.7, 6.3, matBrickDark);
        addCyl(model, 2.6, 0.4, 4.4, 3.6, 6.5, matStoneDark, false, Math.PI / 2, 0);
        const ovenDome = new THREE.Mesh(domeGeo!, matParchment);
        ovenDome.scale.set(5.2, 4.6, 0.5);
        ovenDome.position.set(4.4, 3.6, 6.5);
        model.add(ovenDome);
        addBox(model, 2.4, 1.7, 0.3, 4.4, 3.0, 6.78, matOvenGlow);
        addCyl(model, 1.2, 0.3, 4.4, 3.85, 6.78, matOvenGlow, false, Math.PI / 2, 0);
        // Upper windows
        for (const ux of [-6.2, 0, 6.2]) addShutteredWindow(model, ux, 14.8, 6.25, 2.4, 3.4, windowAmberMat, matShutter, matTrim);
        // Oven chimney with steam
        addBox(model, 2.4, 5.6, 2.4, 6.2, 22.0, -3.2, matBrickDark);
        addBox(model, 2.9, 0.6, 2.9, 6.2, 25.0, -3.2, matTrim);
        addSteamStack(model, steams, 6.2, 25.8, -3.2, 3, 9.0, 1.5, steamMat);
        addFirewoodStack(model, 8.6, 1.4, 7.4, matWood, matFirewood);
        addPottedCitrusTree(model, -9.0, 1.4, 7.8, matTerracottaPot, matWood, matFoliage, matFoliageLight, matLemon);
      } else if (spot.id === "con_mollica") {
        // ---- Con Mollica o Senza (Pignasecca salumeria: tiled counter, hanging prosciutti & striped awning) ----
        const matProsciutto = new THREE.MeshStandardMaterial({ color: 0xa8483a, roughness: 0.62, metalness: 0.04 });
        const matProsciuttoFat = new THREE.MeshStandardMaterial({ color: 0xf1dcc4, roughness: 0.7, metalness: 0.02 });
        const matTile = new THREE.MeshStandardMaterial({ color: 0xf3efe6, roughness: 0.35, metalness: 0.04 });
        const matTileBlue = new THREE.MeshStandardMaterial({ color: 0x3f7f8c, roughness: 0.38, metalness: 0.05 });
        addBox(model, 22, 1.4, 19, 0, 0.7, 1.5, matPlinth);
        addBox(model, 18.5, 17.5, 13.5, 0, 10.1, -0.8, matOchre);
        addPitchedRoof(model, 18.5, 13.5, 18.8, 3.2, matRoof, matTrim, matRoofDark);
        // Painted shop sign
        addBox(model, 14.0, 1.8, 0.4, 0, 11.2, 6.05, matWood);
        addBox(model, 13.0, 1.2, 0.5, 0, 11.2, 6.12, matCreamAwning);
        // Striped awning
        addStripedAwning(model, 17.0, 9.8, 6.1, 7, matCopper, matCreamAwning);
        // Open shopfront with tiled back wall
        addBox(model, 15.6, 7.4, 0.4, 0, 5.1, 6.0, matTile);
        for (let ty = 2.2; ty < 8.6; ty += 1.3) addBox(model, 15.6, 0.12, 0.44, 0, ty, 6.02, matTileBlue);
        for (let tx = -6.5; tx <= 6.5; tx += 1.3) addBox(model, 0.12, 7.4, 0.44, tx, 5.1, 6.02, matTileBlue);
        addBox(model, 15.8, 7.6, 0.2, 0, 5.1, 5.95, doorwayGlowMat);
        // Hanging prosciutti from a rail
        addBox(model, 14.6, 0.18, 0.18, 0, 8.3, 6.5, matIron);
        for (let i = 0; i < 7; i++) {
          const px = -6.3 + i * 2.1;
          const drop = i % 2 === 0 ? 0 : 0.5;
          addCyl(model, 0.05, 0.6, px, 7.95 - drop, 6.55, matIron, true);
          addSphere(model, 1.25, 2.5, 0.9, px, 6.5 - drop, 6.55, matProsciutto);
          addSphere(model, 0.9, 0.7, 0.95, px, 5.55 - drop, 6.55, matProsciuttoFat);
        }
        // Tiled counter in front of the shop
        addBox(model, 15.0, 2.4, 2.2, 0, 2.6, 7.6, matTile);
        addBox(model, 15.4, 0.3, 2.6, 0, 3.95, 7.6, matMarble);
        for (let tx = -6.6; tx <= 6.6; tx += 1.4) addBox(model, 0.1, 2.3, 0.06, tx, 2.6, 8.72, matTileBlue);
        addBox(model, 15.0, 0.12, 0.06, 0, 2.6, 8.72, matTileBlue);
        // Glass display of cheeses and bread on the counter
        addBox(model, 6.0, 1.3, 1.4, -3.8, 4.75, 7.5, matGlassCase());
        addBox(model, 3.2, 0.9, 1.0, 4.2, 4.55, 7.5, matParchment);
        function matGlassCase() {
          return new THREE.MeshStandardMaterial({ color: 0xd9eef0, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.55 });
        }
        // Chalkboard and crates of bread outside
        addChalkboardMenu(model, -8.6, 1.4, 8.4, matWood, matChalkboard, matCreamAwning);
        addBox(model, 2.2, 1.2, 1.6, 8.4, 2.0, 8.6, matWood);
        addSphere(model, 1.8, 0.8, 1.2, 8.4, 2.8, 8.6, matApricot);
      } else if (
        buildRestaurantDiorama(
          dioramaCtx,
          spot,
          model,
          accentMat,
          (sx, sy, sz, count, rise, baseScale) =>
            addSteamStack(model, steams, sx, sy, sz, count, rise, baseScale, steamMat!),
        )
      ) {
        // Realistic bespoke or category-tailored 3D architectural restaurant/cafe diorama
      } else {
        // ---- Non-food Neapolitan Palazzo (Sights, Spas, Viewpoints) ----
        const wallMat = palazzoPalette[tIdx++ % palazzoPalette.length];
        addBox(model, 22, 1.4, 19.5, 0, 0.7, 1.5, matPlinth);
        addBox(model, 18.5, 18.5, 14, 0, 10.6, -0.8, wallMat);
        addPitchedRoof(model, 18.5, 14, 19.8, 3.5, matRoof, matTrim, matRoofDark);
        // Warm terracotta pergola / awning with hanging lantern festoon
        addBox(model, 16.6, 0.34, 3.4, 0, 9.5, 7.8, matWood);
        addBox(model, 16.2, 0.24, 3.1, 0, 9.75, 7.8, matRoof, 0.16, 0, 0);
        addBox(model, 0.42, 8.2, 0.42, -7.8, 5.4, 9.2, matWood);
        addBox(model, 0.42, 8.2, 0.42, 7.8, 5.4, 9.2, matWood);
        addFestoonString(model, -7.6, 7.6, 9.15, 9.3, 7, matIron, festoonBulbMat);
        // Carved arched timber double doors + warm interior glow + brass sconces
        addBox(model, 5.2, 7.0, 0.72, 0, 4.9, 6.25, matWood);
        addBox(model, 3.7, 5.8, 0.88, 0, 4.9, 6.32, doorwayGlowMat);
        addCyl(model, 0.52, 1.35, -3.5, 7.1, 6.8, accentMat, true);
        addCyl(model, 0.52, 1.35, 3.5, 7.1, 6.8, accentMat, true);
        // Ground-floor windows + olive-green louvered shutters
        addShutteredWindow(model, -6.0, 5.1, 6.25, 3.0, 4.5, windowAmberMat, matShutter, matTrim);
        addShutteredWindow(model, 6.0, 5.1, 6.25, 3.0, 4.5, windowAmberMat, matShutter, matTrim);
        // Upper shuttered palazzo windows + wrought-iron Juliet balcony with terracotta flowerpots
        for (const ux of [-5.5, 0, 5.5]) {
          addShutteredWindow(model, ux, 14.8, 6.25, 2.5, 4.1, windowAmberMat, matShutter, matTrim);
        }
        addJulietBalcony(model, 0, 12.3, 6.25, 4.6, matIron, matTrim, matTerracottaPot, matFoliage);
        // Chalkboard daily specials menu + potted olive/lemon trees
        addChalkboardMenu(model, -3.0, 1.4, 7.5, matWood, matChalkboard, matCreamAwning);
        addPottedCitrusTree(model, -8.3, 1.4, 8.2, matTerracottaPot, matWood, matFoliage, matFoliageLight, matLemon);
        addPottedCitrusTree(model, 8.3, 1.4, 8.2, matTerracottaPot, matWood, matFoliage, matFoliageLight, matLemon);
        // Candlelit outdoor dining tables
        addBistroTable(model, -5.2, 1.4, 9.4, matOchre, matIron, matWood, accentMat);
        addBistroTable(model, 5.2, 1.4, 9.4, matOchre, matIron, matWood, accentMat);
      }

      batchModelStaticMeshes(model, steams);
      scene.add(root);
      const entry: BuildingEntry = {
        id: spot.id,
        spot,
        root,
        model,
        halo,
        haloMat,
        accentMat,
        baseScale: 1,
        currentHighlight: 0,
        isDayTrip,
        steams,
      };
      entries.push(entry);
      entriesById.set(spot.id, entry);
    }
  }

  function applyLightingMood() {
    if (
      !ambientLight ||
      !hemiLight ||
      !sunLight ||
      !fillLight ||
      !windowAmberMat ||
      !doorwayGlowMat ||
      !lanternMat ||
      !festoonBulbMat ||
      !brassPlaqueMat ||
      !sotterraneaGlowMat ||
      !vesuviusConeMat
    ) {
      return;
    }
    if (state.mood === "evening") {
      // Deep twilight atmosphere with rich warm amber storefront windows, glowing lanterns & bright festoon lights
      ambientLight.color.setHex(state.rainy ? 0x3b485c : 0x4b5872);
      ambientLight.intensity = 0.68;
      hemiLight.color.setHex(0x637698);
      hemiLight.groundColor.setHex(0x2d2628);
      hemiLight.intensity = 0.72;
      sunLight.color.setHex(0x8ba3cc);
      sunLight.intensity = 0.58;
      fillLight.intensity = 0.45;

      windowAmberMat.color.setHex(0xffebad);
      windowAmberMat.emissive.setHex(0xff9d24);
      windowAmberMat.emissiveIntensity = 2.65;

      doorwayGlowMat.color.setHex(0xfff1c4);
      doorwayGlowMat.emissive.setHex(0xff8a14);
      doorwayGlowMat.emissiveIntensity = 2.9;

      lanternMat.emissive.setHex(0xffc13d);
      lanternMat.emissiveIntensity = 3.1;

      festoonBulbMat.color.setHex(0xfff7d6);
      festoonBulbMat.emissive.setHex(0xffbd3b);
      festoonBulbMat.emissiveIntensity = 3.35;

      brassPlaqueMat.emissiveIntensity = 1.25;
      baseAccentEmissive = 3.1;
      sotterraneaGlowMat.emissiveIntensity = 2.75;
      vesuviusConeMat.color.setHex(0x524c54);
    } else if (state.rainy) {
      // Cooler overcast ambient, while shopfront windows, festoons & lanterns glow warm and cosy
      ambientLight.color.setHex(0xcfdce4);
      ambientLight.intensity = 0.92;
      hemiLight.color.setHex(0xdbe8f0);
      hemiLight.groundColor.setHex(0x8f8274);
      hemiLight.intensity = 0.95;
      sunLight.color.setHex(0xd8e6f0);
      sunLight.intensity = 1.1;
      fillLight.intensity = 0.72;

      windowAmberMat.color.setHex(0xffe6a8);
      windowAmberMat.emissive.setHex(0xffa428);
      windowAmberMat.emissiveIntensity = 1.85;

      doorwayGlowMat.color.setHex(0xfff0c2);
      doorwayGlowMat.emissive.setHex(0xff941a);
      doorwayGlowMat.emissiveIntensity = 2.1;

      lanternMat.emissive.setHex(0xffbc3b);
      lanternMat.emissiveIntensity = 2.4;

      festoonBulbMat.color.setHex(0xfff3cc);
      festoonBulbMat.emissive.setHex(0xffb436);
      festoonBulbMat.emissiveIntensity = 2.6;

      brassPlaqueMat.emissiveIntensity = 0.85;
      baseAccentEmissive = 2.4;
      sotterraneaGlowMat.emissiveIntensity = 2.4;
      vesuviusConeMat.color.setHex(0x7c746c);
    } else if (state.mood === "morning") {
      // Crisp bright Mediterranean morning espresso light
      ambientLight.color.setHex(0xf5f9fc);
      ambientLight.intensity = 1.12;
      hemiLight.color.setHex(0xffffff);
      hemiLight.groundColor.setHex(0xd4c3ab);
      hemiLight.intensity = 1.2;
      sunLight.color.setHex(0xfff6e3);
      sunLight.intensity = 1.85;
      fillLight.intensity = 0.92;

      windowAmberMat.color.setHex(0xf6d9a6);
      windowAmberMat.emissive.setHex(0xffb454);
      windowAmberMat.emissiveIntensity = 0.28;

      doorwayGlowMat.color.setHex(0xfae5ba);
      doorwayGlowMat.emissive.setHex(0xffa842);
      doorwayGlowMat.emissiveIntensity = 0.35;

      lanternMat.emissive.setHex(0xffc060);
      lanternMat.emissiveIntensity = 0.45;

      festoonBulbMat.color.setHex(0xfbf2dc);
      festoonBulbMat.emissive.setHex(0xffca6b);
      festoonBulbMat.emissiveIntensity = 0.35;

      brassPlaqueMat.emissiveIntensity = 0.22;
      baseAccentEmissive = 0.48;
      sotterraneaGlowMat.emissiveIntensity = 0.6;
      vesuviusConeMat.color.setHex(0xa67f5e);
    } else {
      // Signature Golden Hour
      ambientLight.color.setHex(0xfff3df);
      ambientLight.intensity = 1.05;
      hemiLight.color.setHex(0xfff7e8);
      hemiLight.groundColor.setHex(0xc79f74);
      hemiLight.intensity = 1.15;
      sunLight.color.setHex(0xffe1b0);
      sunLight.intensity = 1.75;
      fillLight.intensity = 0.85;

      windowAmberMat.color.setHex(0xffd28a);
      windowAmberMat.emissive.setHex(0xffa43b);
      windowAmberMat.emissiveIntensity = 0.68;

      doorwayGlowMat.color.setHex(0xffe0a8);
      doorwayGlowMat.emissive.setHex(0xff9830);
      doorwayGlowMat.emissiveIntensity = 0.78;

      lanternMat.emissive.setHex(0xffb84d);
      lanternMat.emissiveIntensity = 1.1;

      festoonBulbMat.color.setHex(0xfff3cc);
      festoonBulbMat.emissive.setHex(0xffbe55);
      festoonBulbMat.emissiveIntensity = 1.25;

      brassPlaqueMat.emissiveIntensity = 0.42;
      baseAccentEmissive = 1.15;
      sotterraneaGlowMat.emissiveIntensity = 0.9;
      vesuviusConeMat.color.setHex(0x9c6e4c);
    }

    // Sync procedural diorama texture atlas and neon/oven accent emissives with lighting mood
    dioramaAtlas?.setMood(state.mood, state.rainy);
    if (dioramaCtx) {
      if (state.mood === "evening") {
        dioramaCtx.pal.neonGold.emissiveIntensity = 3.2;
        dioramaCtx.pal.ovenGlow.emissiveIntensity = 2.6;
        dioramaCtx.pal.passalacquaGold.emissiveIntensity = 1.4;
      } else if (state.rainy) {
        dioramaCtx.pal.neonGold.emissiveIntensity = 2.4;
        dioramaCtx.pal.ovenGlow.emissiveIntensity = 2.0;
        dioramaCtx.pal.passalacquaGold.emissiveIntensity = 0.9;
      } else if (state.mood === "morning") {
        dioramaCtx.pal.neonGold.emissiveIntensity = 1.05;
        dioramaCtx.pal.ovenGlow.emissiveIntensity = 1.1;
        dioramaCtx.pal.passalacquaGold.emissiveIntensity = 0.35;
      } else {
        dioramaCtx.pal.neonGold.emissiveIntensity = 1.9;
        dioramaCtx.pal.ovenGlow.emissiveIntensity = 1.5;
        dioramaCtx.pal.passalacquaGold.emissiveIntensity = 0.55;
      }
    }

    // Immediately sync resting emissive on each building's accent lanterns
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      e.accentMat.emissiveIntensity = baseAccentEmissive + e.currentHighlight * 1.85;
    }
  }

  const elevCache = new Map<string, number>();
  let elevTimer: number | null = null;
  function refreshTerrainElevations() {
    if (!mapRef || !sceneReady) return;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const elev = mapRef.queryTerrainElevation?.([e.spot.lng, e.spot.lat]);
      if (typeof elev === "number" && Number.isFinite(elev)) {
        elevCache.set(e.id, elev);
        e.root.position.y = elev;
      }
    }
  }
  function scheduleElevationRefresh() {
    if (!sceneReady || elevTimer !== null) return;
    elevTimer = window.setTimeout(() => {
      elevTimer = null;
      refreshTerrainElevations();
    }, 180);
  }

  let pendingHighlight = false;

  function hasActiveSteamSpot(): boolean {
    if (!sceneReady) return false;
    const sel = state.selectedId ? entriesById.get(state.selectedId) : undefined;
    if (sel && sel.steams.length > 0) return true;
    const hov = state.hoveredId ? entriesById.get(state.hoveredId) : undefined;
    if (hov && hov.steams.length > 0) return true;
    return false;
  }

  function ensureSceneReady(gl: WebGL2RenderingContext) {
    if (sceneReady || !mapRef) return;
    if (!renderer) {
      renderer = new THREE.WebGLRenderer({
        canvas: mapRef.getCanvas(),
        context: gl,
        antialias: true,
      });
      renderer.autoClear = false;
    }
    buildScene();
    sceneReady = true;
    applyLightingMood();
    refreshTerrainElevations();
    scheduleElevationRefresh();
  }

  function onSourceData(ev: MapSourceDataEvent) {
    if (sceneReady && ev.sourceId === "naples-dem" && ev.isSourceLoaded) scheduleElevationRefresh();
  }

  function onMoveEnd() {
    if (!mapRef) return;
    if (!sceneReady && (warmUpRequested || mapRef.getZoom() >= DIORAMA_WARMUP_ZOOM) && glRef) {
      ensureSceneReady(glRef);
      mapRef.triggerRepaint();
      return;
    }
    if (sceneReady && (pendingHighlight || (!reducedMotionQuery?.matches && !document.hidden && hasActiveSteamSpot()))) {
      mapRef.triggerRepaint();
    }
  }

  const layer: CustomLayerInterface = {
    id: "hero-storefronts",
    type: "custom",
    renderingMode: "3d",

    onAdd(map: MLMap, gl: WebGL2RenderingContext) {
      mapRef = map;
      glRef = gl;
      map.on("idle", scheduleElevationRefresh);
      map.on("sourcedata", onSourceData);
      map.on("moveend", onMoveEnd);
      // Defer heavy diorama texture atlas & 3D scene construction until zoom >= 13.5 or explicit warmUp()
      if (warmUpRequested || map.getZoom() >= DIORAMA_WARMUP_ZOOM) {
        ensureSceneReady(gl);
      }
    },

    render(gl: WebGL2RenderingContext, options: CustomRenderMethodInput) {
      if (!mapRef) return;

      const zoom = mapRef.getZoom();
      if (!sceneReady) {
        if (warmUpRequested || zoom >= DIORAMA_WARMUP_ZOOM) {
          ensureSceneReady(gl);
        } else {
          return;
        }
      }
      if (!renderer || !scene || !camera) return;
      if (zoom < 9.2) return;
      const now = performance.now() * 0.001;
      const reduced = !!reducedMotionQuery?.matches;
      const isMapMoving =
        typeof window !== "undefined" &&
        Boolean((window as unknown as { __napoliMapMoving?: boolean }).__napoliMapMoving);
      const cityLod = smoothstep(13.2, 14.9, zoom);
      const dayTripLod = smoothstep(9.2, 10.6, zoom);
      // Miniature architectural diorama scale at close street zoom so facades, awnings & tables stand proud of OSM blocks
      const cityZoomScale = cityLod * (1.26 + 0.36 * smoothstep(15.2, 17.4, zoom));
      // Regional landmark scale for Vesuvius & Pompeii eases down as you zoom closer
      const dayTripScale = dayTripLod * (1.0 + 1.15 * (1 - smoothstep(10.5, 13.8, zoom)));

      let needsContinue = false;
      let hasActiveSteam = false;

      for (let i = 0; i < entries.length; i++) {
        const e = entries[i];
        const sBase = e.isDayTrip ? dayTripScale : cityZoomScale;
        if (sBase < 0.01) {
          e.root.visible = false;
          continue;
        }
        e.root.visible = true;
        const cachedElev = elevCache.get(e.id);
        if (cachedElev !== undefined) {
          e.root.position.y = cachedElev;
        }

        const isActive = state.selectedId === e.id || state.hoveredId === e.id;
        const isRainPromoted = state.rainy && e.id === "sotterranea";
        const targetH = isActive ? 1 : isRainPromoted ? 0.55 : 0;
        const diff = targetH - e.currentHighlight;
        if (Math.abs(diff) > 0.004) {
          e.currentHighlight += diff * 0.14;
          needsContinue = true;
        } else {
          e.currentHighlight = targetH;
        }

        const isDimmed =
          (state.dayFilter !== "all" && state.dayMatchIds !== null && !state.dayMatchIds.has(e.id) && !isActive) ||
          (state.rainy && e.id === "vesuvius");
        const dimFactor = isDimmed ? 0.78 : 1.0;

        const liftScale = 1 + e.currentHighlight * 0.11;
        e.model.scale.setScalar(sBase * dimFactor * liftScale);

        // Smoothly brighten this storefront's lanterns & candles on selection/hover
        e.accentMat.emissiveIntensity = baseAccentEmissive + e.currentHighlight * 1.9;

        if (e.currentHighlight > 0.01) {
          e.halo.visible = true;
          const pulse = reduced ? 1 : 1 + Math.sin(now * 2.4) * 0.055;
          e.halo.position.y = 0.45 + e.currentHighlight * 0.85;
          e.halo.scale.setScalar((e.isDayTrip ? 238 : 19.2) * sBase * pulse);
          e.haloMat.opacity = e.currentHighlight * (state.rainy || state.mood === "evening" ? 0.66 : 0.5);
        } else {
          e.halo.visible = false;
        }

        // Animate wood-fired oven / espresso / volcanic steam wisps only on active spots while stationary
        const steamInZoom = e.steams.length > 0 && (!e.isDayTrip ? zoom >= 14.5 : zoom >= 10.5);
        if (steamInZoom && isActive && !isMapMoving && !reduced && !document.hidden) {
          hasActiveSteam = true;
          for (let j = 0; j < e.steams.length; j++) {
            const st = e.steams[j];
            const t = (now * st.speed + st.phase) % 1;
            st.mesh.position.set(
              st.baseX + Math.sin(t * Math.PI * 2 + st.phase) * st.baseScale * 0.45,
              st.baseY + t * st.rise,
              st.baseZ + Math.cos(t * Math.PI * 2) * st.baseScale * 0.25,
            );
            const sc = st.baseScale * (0.65 + t * 0.95) * (1 - t * 0.45);
            st.mesh.scale.setScalar(Math.max(0.05, sc));
          }
        }
      }

      const mainMatrix = options.defaultProjectionData?.mainMatrix ?? options.modelViewProjectionMatrix;
      mvpMatrix.fromArray(mainMatrix as unknown as number[]);
      finalMatrix.copy(mvpMatrix).multiply(sceneMatrix);
      camera.projectionMatrix.copy(finalMatrix);

      renderer.resetState();
      renderer.render(scene, camera);

      // Gate continuous repaint strictly to active steam spots or settling highlight transitions while stationary
      pendingHighlight = needsContinue;
      if (!isMapMoving && !document.hidden && (hasActiveSteam || needsContinue)) {
        mapRef.triggerRepaint();
      }
    },

    onRemove() {
      if (elevTimer !== null) {
        window.clearTimeout(elevTimer);
        elevTimer = null;
      }
      if (mapRef) {
        mapRef.off("idle", scheduleElevationRefresh);
        mapRef.off("sourcedata", onSourceData);
        mapRef.off("moveend", onMoveEnd);
      }
      const materials = new Set<THREE.Material>();
      if (scene) {
        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            if (Array.isArray(obj.material)) {
              for (const m of obj.material) materials.add(m);
            } else if (obj.material) {
              materials.add(obj.material);
            }
          }
        });
      }
      for (let i = 0; i < entries.length; i++) {
        materials.add(entries[i].haloMat);
        materials.add(entries[i].accentMat);
      }
      for (const sharedMat of [
        windowAmberMat,
        doorwayGlowMat,
        lanternMat,
        festoonBulbMat,
        brassPlaqueMat,
        sotterraneaGlowMat,
        vesuviusConeMat,
        steamMat,
      ]) {
        if (sharedMat) materials.add(sharedMat);
      }
      dioramaCtx?.dispose();
      dioramaCtx = null;
      dioramaAtlas?.dispose();
      dioramaAtlas = null;
      for (const mat of materials) {
        mat.dispose();
      }
      for (let i = 0; i < mergedGeometries.length; i++) {
        mergedGeometries[i].dispose();
      }
      mergedGeometries.length = 0;
      boxGeo?.dispose();
      planeGeo?.dispose();
      cylGeo?.dispose();
      cylLowGeo?.dispose();
      coneGeo?.dispose();
      domeGeo?.dispose();
      sphereGeo?.dispose();
      haloGeo?.dispose();
      boxGeo = null;
      planeGeo = null;
      cylGeo = null;
      cylLowGeo = null;
      coneGeo = null;
      domeGeo = null;
      sphereGeo = null;
      haloGeo = null;
      entries.length = 0;
      entriesById.clear();
      windowAmberMat = null;
      doorwayGlowMat = null;
      lanternMat = null;
      festoonBulbMat = null;
      brassPlaqueMat = null;
      sotterraneaGlowMat = null;
      vesuviusConeMat = null;
      steamMat = null;
      renderer?.dispose();
      renderer = null;
      scene = null;
      camera = null;
      mapRef = null;
      glRef = null;
      sceneReady = false;
      warmUpRequested = false;
    },
  };

  function setState(next: Partial<HeroStorefrontState>) {
    const moodChanged =
      (next.rainy !== undefined && next.rainy !== state.rainy) ||
      (next.mood !== undefined && next.mood !== state.mood);
    Object.assign(state, next);
    if (sceneReady) {
      if (moodChanged) applyLightingMood();
      mapRef?.triggerRepaint();
    }
  }

  function warmUp() {
    warmUpRequested = true;
    if (!sceneReady && mapRef && glRef) {
      ensureSceneReady(glRef);
      mapRef.triggerRepaint();
    }
  }

  return { layer, setState, warmUp };
}
