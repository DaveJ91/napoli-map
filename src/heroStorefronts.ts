import * as THREE from "three";
import { MercatorCoordinate } from "maplibre-gl";
import type { CustomLayerInterface, CustomRenderMethodInput, Map as MLMap } from "maplibre-gl";
import type { Spot } from "./spots";
import type { LightingMood } from "./coupleFeatures";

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
  baseScale: number;
  currentHighlight: number;
  isDayTrip: boolean;
  steams: SteamWisp[];
};

const ORIGIN_LNG = 14.25;
const ORIGIN_LAT = 40.84;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function createHeroStorefrontsLayer(spots: Spot[]): {
  layer: CustomLayerInterface;
  setState: (next: Partial<HeroStorefrontState>) => void;
} {
  const state: HeroStorefrontState = {
    selectedId: null,
    hoveredId: null,
    rainy: false,
    mood: "golden",
    dayFilter: "all",
    dayMatchIds: null,
  };

  let mapRef: MLMap | null = null;
  let renderer: THREE.WebGLRenderer | null = null;
  let scene: THREE.Scene | null = null;
  let camera: THREE.Camera | null = null;
  let sunLight: THREE.DirectionalLight | null = null;
  let fillLight: THREE.DirectionalLight | null = null;
  let hemiLight: THREE.HemisphereLight | null = null;
  let ambientLight: THREE.AmbientLight | null = null;

  // Shared emissive materials so Rainy Mode updates in O(1) with zero allocations
  let windowAmberMat: THREE.MeshStandardMaterial | null = null;
  let doorwayGlowMat: THREE.MeshStandardMaterial | null = null;
  let lanternMat: THREE.MeshStandardMaterial | null = null;
  let sotterraneaGlowMat: THREE.MeshStandardMaterial | null = null;
  let vesuviusConeMat: THREE.MeshStandardMaterial | null = null;
  let steamMat: THREE.MeshBasicMaterial | null = null;

  const entries: BuildingEntry[] = [];
  const entriesById = new Map<string, BuildingEntry>();

  // Pre-allocated matrices (zero per-frame allocations)
  const originMc = MercatorCoordinate.fromLngLat([ORIGIN_LNG, ORIGIN_LAT], 0);
  const meterScale = originMc.meterInMercatorCoordinateUnits();
  const sceneMatrix = new THREE.Matrix4()
    .makeTranslation(originMc.x, originMc.y, originMc.z)
    .multiply(new THREE.Matrix4().makeScale(meterScale, meterScale, meterScale))
    .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
  const mvpMatrix = new THREE.Matrix4();
  const finalMatrix = new THREE.Matrix4();

  const reducedMotionQuery =
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  // Reusable shared geometries
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
  const cylLowGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
  const coneGeo = new THREE.ConeGeometry(0.5, 1, 12);
  const domeGeo = new THREE.SphereGeometry(0.5, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const sphereGeo = new THREE.SphereGeometry(0.5, 10, 8);
  const haloGeo = new THREE.RingGeometry(0.58, 0.92, 28);
  haloGeo.rotateX(-Math.PI / 2);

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
    const m = new THREE.Mesh(boxGeo, mat);
    m.scale.set(w, h, d);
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
  ): THREE.Mesh {
    const m = new THREE.Mesh(lowPoly ? cylLowGeo : cylGeo, mat);
    m.scale.set(rTop * 2, h, rTop * 2);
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
  ) {
    // Pedestal + round tabletop
    addCyl(parent, 0.14, 1.0, x, y + 0.5, z, ironMat, true);
    addCyl(parent, 0.85, 0.16, x, y + 1.04, z, tableMat, true);
    // Two tiny chairs flanking table
    addBox(parent, 0.55, 0.65, 0.55, x - 1.05, y + 0.35, z, chairMat);
    addBox(parent, 0.55, 0.65, 0.55, x + 1.05, y + 0.35, z, chairMat);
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
      addBox(parent, sw * 0.99, 0.28, 3.2, sx, y, zFront + 1.45, i % 2 === 0 ? matA : matB, 0.32, 0, 0);
      // Scalloped front valance drop
      addBox(parent, sw * 0.99, 0.62, 0.18, sx, y - 0.68, zFront + 2.95, i % 2 === 0 ? matA : matB);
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
  ) {
    // Cornice ledge
    addBox(parent, width + 1.2, 0.8, depth + 1.2, 0, yBase + 0.4, 0, trimMat);
    // Two sloped roof planes meeting at the ridge
    const halfD = (depth + 1.0) * 0.5;
    const slopeLen = Math.hypot(halfD, ridgeH);
    const angle = Math.atan2(ridgeH, halfD);
    addBox(parent, width + 1.0, 0.55, slopeLen, 0, yBase + 0.8 + ridgeH * 0.5, halfD * 0.5, roofMat, angle, 0, 0);
    addBox(parent, width + 1.0, 0.55, slopeLen, 0, yBase + 0.8 + ridgeH * 0.5, -halfD * 0.5, roofMat, -angle, 0, 0);
    // Ridge beam
    addBox(parent, width + 1.1, 0.48, 0.55, 0, yBase + 0.8 + ridgeH + 0.15, 0, roofMat);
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
      const m = new THREE.Mesh(sphereGeo, mat);
      m.position.set(x, y, z);
      m.scale.setScalar(baseScale);
      parent.add(m);
      steams.push({
        mesh: m,
        baseX: x,
        baseY: y,
        baseZ: z,
        phase: (i / count) * Math.PI * 2 + Math.random() * 1.4,
        speed: 0.75 + (i % 3) * 0.18,
        rise,
        baseScale,
      });
    }
  }

  function buildScene() {
    scene = new THREE.Scene();
    camera = new THREE.Camera();

    // Bright, warm golden-hour Neapolitan lighting (key aimed onto South-facing -Z hero facades)
    ambientLight = new THREE.AmbientLight(0xfff3df, 1.05);
    scene.add(ambientLight);

    hemiLight = new THREE.HemisphereLight(0xfff7e8, 0xc79f74, 1.15);
    scene.add(hemiLight);

    sunLight = new THREE.DirectionalLight(0xffe1b0, 1.75);
    sunLight.position.set(-90, 210, -260);
    scene.add(sunLight);

    fillLight = new THREE.DirectionalLight(0xf6ead6, 0.85);
    fillLight.position.set(180, 150, 160);
    scene.add(fillLight);

    // Shared architectural materials (Driftwood / Warm Parchment / Hammered Copper / Sea-Glass Teal)
    const matPlinth = new THREE.MeshStandardMaterial({ color: 0xe6d9c3, roughness: 0.88, metalness: 0.04 });
    const matTuff = new THREE.MeshStandardMaterial({ color: 0xe5cca8, roughness: 0.82, metalness: 0.04 });
    const matOchre = new THREE.MeshStandardMaterial({ color: 0xd9a874, roughness: 0.8, metalness: 0.04 });
    const matSienna = new THREE.MeshStandardMaterial({ color: 0xc98252, roughness: 0.78, metalness: 0.05 });
    const matApricot = new THREE.MeshStandardMaterial({ color: 0xe2b185, roughness: 0.8, metalness: 0.04 });
    const matParchment = new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.76, metalness: 0.03 });
    const matRoof = new THREE.MeshStandardMaterial({ color: 0xb0532c, roughness: 0.75, metalness: 0.06 });
    const matRoofDark = new THREE.MeshStandardMaterial({ color: 0x8f4122, roughness: 0.78, metalness: 0.06 });
    const matTrim = new THREE.MeshStandardMaterial({ color: 0xf7eee0, roughness: 0.75, metalness: 0.04 });
    const matCopper = new THREE.MeshStandardMaterial({ color: 0xc76e3b, roughness: 0.45, metalness: 0.35 });
    const matBrass = new THREE.MeshStandardMaterial({ color: 0xd4a052, roughness: 0.36, metalness: 0.55 });
    const matIron = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.6, metalness: 0.35 });
    const matWood = new THREE.MeshStandardMaterial({ color: 0x6e4226, roughness: 0.72, metalness: 0.08 });
    const matShutter = new THREE.MeshStandardMaterial({ color: 0x4b6e5f, roughness: 0.76, metalness: 0.06 });
    const matTealAwning = new THREE.MeshStandardMaterial({ color: 0x2c6a70, roughness: 0.72, metalness: 0.05 });
    const matCreamAwning = new THREE.MeshStandardMaterial({ color: 0xfbf4e6, roughness: 0.78, metalness: 0.02 });
    const matStoneCastle = new THREE.MeshStandardMaterial({ color: 0xc8b292, roughness: 0.88, metalness: 0.04 });
    const matStoneDark = new THREE.MeshStandardMaterial({ color: 0x9b8466, roughness: 0.9, metalness: 0.04 });
    const matLegoYellow = new THREE.MeshStandardMaterial({ color: 0xffd633, emissive: 0x6b5200, emissiveIntensity: 0.25, roughness: 0.55, metalness: 0.02 });
    const matLegoRed = new THREE.MeshStandardMaterial({ color: 0xe32b2b, emissive: 0x520808, emissiveIntensity: 0.22, roughness: 0.5, metalness: 0.03 });
    const matLegoBlue = new THREE.MeshStandardMaterial({ color: 0x2675b8, roughness: 0.38, metalness: 0.08, emissive: 0x164a78, emissiveIntensity: 0.45 });
    const matLegoGreen = new THREE.MeshStandardMaterial({ color: 0x2d9458, roughness: 0.38, metalness: 0.08, emissive: 0x185732, emissiveIntensity: 0.42 });
    const matMuralSky = new THREE.MeshStandardMaterial({ color: 0x67b7e8, roughness: 0.65, metalness: 0.05 });
    const matMuralGold = new THREE.MeshStandardMaterial({ color: 0xe9b949, roughness: 0.55, metalness: 0.15 });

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

    const pizzeriaPalette = [matTuff, matOchre, matApricot, matSienna, matParchment];
    const coffeePalette = [matParchment, matTuff, matApricot, matOchre];
    const trattoriaPalette = [matOchre, matSienna, matApricot, matTuff];

    let pIdx = 0;
    let cIdx = 0;
    let tIdx = 0;

    for (const spot of spots) {
      const mc = MercatorCoordinate.fromLngLat([spot.lng, spot.lat], 0);
      const x = (mc.x - originMc.x) / meterScale;
      const z = -(mc.y - originMc.y) / meterScale;

      const root = new THREE.Group();
      root.position.set(x, 0, z);

      // Rotate so intuitive +Z facade faces South (-Z in scene) toward the bay & default viewer camera
      const model = new THREE.Group();
      model.rotation.y = Math.PI;
      root.add(model);

      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xffbd59,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.y = 0.45;
      halo.scale.setScalar(spot.dayTrip ? 240 : 19);
      root.add(halo);

      const steams: SteamWisp[] = [];
      const isDayTrip = !!spot.dayTrip;

      if (spot.id === "lego") {
        // ---- LEGO Certified Store Napoli (Via Scarlatti 110, Vomero) ----
        addBox(model, 22, 1.4, 18, 0, 0.7, 1.0, matPlinth);
        // Bright LEGO yellow main facade
        addBox(model, 19, 17, 14, 0, 9.9, -0.5, matLegoYellow);
        // Crimson red upper fascia band & side pilasters
        addBox(model, 19.6, 4.2, 14.5, 0, 16.4, -0.5, matLegoRed);
        addBox(model, 1.3, 17, 14.4, -9.1, 9.9, -0.5, matLegoRed);
        addBox(model, 1.3, 17, 14.4, 9.1, 9.9, -0.5, matLegoRed);
        // Flat yellow parapet roof with decorative studs along cornice
        addBox(model, 20.2, 1.1, 15.2, 0, 19.0, -0.5, matLegoYellow);
        // Oversized 3D red 2x2 LEGO brick sign mounted proudly on the roof/fascia!
        addBox(model, 7.2, 3.2, 5.4, 0, 21.1, 2.2, matLegoRed);
        addCyl(model, 1.1, 1.1, -1.7, 23.1, 1.0, matLegoRed);
        addCyl(model, 1.1, 1.1, 1.7, 23.1, 1.0, matLegoRed);
        addCyl(model, 1.1, 1.1, -1.7, 23.1, 3.4, matLegoRed);
        addCyl(model, 1.1, 1.1, 1.7, 23.1, 3.4, matLegoRed);
        // Colourful lit display windows flanking glowing entrance
        addBox(model, 4.2, 6.2, 0.5, -5.6, 5.2, 6.55, matLegoBlue);
        addBox(model, 4.2, 6.2, 0.5, 5.6, 5.2, 6.55, matLegoGreen);
        addBox(model, 3.8, 6.8, 0.5, 0, 5.0, 6.55, doorwayGlowMat);
        // Striped red & yellow entrance awning
        addStripedAwning(model, 16.5, 10.6, 6.6, 6, matLegoRed, matLegoYellow);
        // Upper lit brick-display windows
        addBox(model, 3.6, 3.2, 0.45, -5.2, 12.6, 6.55, windowAmberMat);
        addBox(model, 3.6, 3.2, 0.45, 0, 12.6, 6.55, windowAmberMat);
        addBox(model, 3.6, 3.2, 0.45, 5.2, 12.6, 6.55, windowAmberMat);
      } else if (spot.id === "vesuvius") {
        // ---- Mount Vesuvius Crater (stepped volcanic cone + steam) ----
        addCyl(model, 155, 22, 0, 11, 0, matStoneDark, true);
        const coneBase = new THREE.Mesh(coneGeo, vesuviusConeMat);
        coneBase.scale.set(270, 160, 270);
        coneBase.position.set(0, 92, 0);
        model.add(coneBase);
        // Stepped volcanic ridge shoulder
        const coneMid = new THREE.Mesh(coneGeo, matSienna);
        coneMid.scale.set(175, 115, 175);
        coneMid.position.set(16, 126, -12);
        model.add(coneMid);
        // Recessed glowing crater rim
        addCyl(model, 34, 10, 0, 168, 0, matRoofDark);
        addCyl(model, 22, 6, 0, 171, 0, doorwayGlowMat);
        addSteamStack(model, steams, 0, 184, 0, 4, 85, 22, steamMat);
      } else if (spot.id === "pompeii") {
        // ---- Pompeii (Roman temple colonnade & stone forum ruins) ----
        addBox(model, 210, 18, 150, 0, 9, 0, matPlinth);
        addBox(model, 185, 10, 125, 0, 23, 0, matStoneCastle);
        // Six classical fluted columns along the front + side ruins
        for (let i = 0; i < 6; i++) {
          const cx = -72 + i * 28.8;
          addCyl(model, 5.8, 62, cx, 59, 44, matTrim);
          addCyl(model, 5.8, 48 + (i % 3) * 8, cx, 52, -44, matStoneCastle);
        }
        // Entablature & triangular broken pediment
        addBox(model, 164, 12, 18, 0, 95, 44, matTrim);
        addBox(model, 92, 10, 16, -34, 108, 44, matStoneCastle, 0, 0, 0.24);
        addBox(model, 70, 10, 16, 38, 105, 44, matStoneCastle, 0, 0, -0.24);
        // Inner warm sanctuary glow
        addBox(model, 76, 36, 44, 0, 46, 0, matTuff);
        addBox(model, 24, 24, 6, 0, 40, 22, windowAmberMat);
      } else if (spot.id === "ovo" || spot.id === "elmo") {
        // ---- Castel dell'Ovo & Castel Sant'Elmo (stone castle fortresses) ----
        const isStar = spot.id === "elmo";
        addBox(model, 26, 2.2, 24, 0, 1.1, 0, matStoneDark);
        addBox(model, 22, 15, 20, 0, 9.5, 0, matStoneCastle);
        if (isStar) {
          // Star-fort angled bastion diamond
          addBox(model, 20, 14.5, 20, 0, 9.2, 0, matStoneCastle, 0, Math.PI / 4, 0);
        }
        // Four corner watchtowers with crenellations
        for (const [tx, tz] of [
          [-9.5, 8.5],
          [9.5, 8.5],
          [-9.5, -8.5],
          [9.5, -8.5],
        ]) {
          addBox(model, 5.2, 22, 5.2, tx, 12, tz, matStoneDark);
          addBox(model, 5.8, 1.6, 5.8, tx, 23.4, tz, matTrim);
        }
        // Front battlements (merlons)
        for (let i = -3; i <= 3; i++) {
          addBox(model, 2.0, 2.2, 1.6, i * 3.0, 18.2, 9.5, matStoneCastle);
        }
        // Central keep & warm courtyard arch glow
        addBox(model, 9.5, 24, 9.5, 0, 14, -1, matTuff);
        addBox(model, 4.4, 7.2, 0.8, 0, 5.6, 10.1, doorwayGlowMat);
        addCyl(model, 0.5, 1.2, -3.2, 7.6, 10.3, lanternMat, true);
        addCyl(model, 0.5, 1.2, 3.2, 7.6, 10.3, lanternMat, true);
      } else if (spot.id === "plebiscito") {
        // ---- Piazza del Plebiscito (semicircular colonnade + Pantheon dome) ----
        addBox(model, 28, 1.6, 22, 0, 0.8, 0, matPlinth);
        // Central drum + neoclassical dome
        addCyl(model, 7.5, 13, 0, 8.1, -1.5, matParchment);
        const dome = new THREE.Mesh(domeGeo, matStoneCastle);
        dome.scale.set(14.5, 11.5, 14.5);
        dome.position.set(0, 14.5, -1.5);
        model.add(dome);
        addCyl(model, 1.4, 3.0, 0, 21.2, -1.5, matBrass, true);
        // Portico pediment + columns
        addBox(model, 11.5, 1.6, 5.2, 0, 12.6, 5.8, matTrim);
        for (let i = -2; i <= 2; i++) {
          addCyl(model, 0.65, 10.6, i * 2.2, 6.8, 7.2, matTrim, true);
        }
        addBox(model, 4.6, 6.5, 0.6, 0, 4.8, 4.8, doorwayGlowMat);
        // Curved colonnade wings
        for (const side of [-1, 1]) {
          addBox(model, 9.0, 9.5, 4.2, side * 9.5, 6.2, 2.2, matParchment, 0, side * -0.35, 0);
          addBox(model, 7.2, 4.6, 0.6, side * 9.2, 5.0, 4.3, windowAmberMat, 0, side * -0.35, 0);
        }
      } else if (spot.id === "sansevero" || spot.id === "sanita") {
        // ---- Baroque Chapel (Sansevero) & Palazzo dello Spagnolo (Sanità) ----
        addBox(model, 22, 1.4, 18, 0, 0.7, 0.5, matPlinth);
        addBox(model, 19, 19, 14, 0, 10.9, -0.5, spot.id === "sanita" ? matSienna : matParchment);
        // Ornate Baroque stepped pediment
        addBox(model, 20, 1.4, 15, 0, 20.8, -0.5, matTrim);
        addBox(model, 12, 3.4, 2.0, 0, 23.0, 6.2, matTrim);
        addBox(model, 6.5, 2.4, 2.0, 0, 25.4, 6.2, matCopper);
        // Double-tier arched courtyard / loggia glow
        for (const xOff of [-5.2, 0, 5.2]) {
          addBox(model, 3.4, 5.6, 0.6, xOff, 5.2, 6.55, doorwayGlowMat);
          addBox(model, 3.2, 4.6, 0.6, xOff, 13.6, 6.55, windowAmberMat);
        }
        // Decorative pilasters
        for (const px of [-8.2, -2.6, 2.6, 8.2]) {
          addBox(model, 1.0, 18.5, 0.9, px, 10.8, 6.65, matTrim);
        }
      } else if (spot.id === "maradona") {
        // ---- Largo Maradona (Quartieri Spagnoli tenement + sky-blue & gold mural) ----
        addBox(model, 20, 1.4, 16, 0, 0.7, 0.8, matPlinth);
        addBox(model, 17, 23, 13, 0, 12.9, -0.5, matOchre);
        addPitchedRoof(model, 17, 13, 24.4, 2.8, matRoof, matTrim);
        // Iconic Napoli sky-blue & gold mural panel on front facade
        addBox(model, 10.5, 13.2, 0.55, 0, 14.5, 6.1, matMuralSky);
        addBox(model, 7.6, 2.2, 0.68, 0, 18.2, 6.18, matMuralGold);
        addBox(model, 3.2, 5.8, 0.68, 0, 13.2, 6.18, matParchment);
        // Street shrine canopy & warm glowing candles/lanterns
        addBox(model, 8.6, 0.6, 3.4, 0, 6.2, 7.2, matTealAwning, 0.25, 0, 0);
        addBox(model, 5.6, 3.8, 0.5, 0, 3.4, 6.1, doorwayGlowMat);
        addCyl(model, 0.5, 1.1, -3.4, 4.6, 6.6, lanternMat, true);
        addCyl(model, 0.5, 1.1, 3.4, 4.6, 6.6, lanternMat, true);
      } else if (spot.id === "sotterranea") {
        // ---- Napoli Sotterranea (stone archway entrance + warm subterranean glow) ----
        addBox(model, 22, 1.4, 18, 0, 0.7, 0.8, matPlinth);
        addBox(model, 18, 16, 14, 0, 9.4, -0.5, matStoneCastle);
        addPitchedRoof(model, 18, 14, 17.4, 3.0, matRoofDark, matTrim);
        // Deep stone archway surround + warm subterranean glow
        addBox(model, 8.2, 10.2, 1.6, 0, 6.5, 6.8, matStoneDark);
        addBox(model, 5.4, 8.2, 0.8, 0, 5.5, 7.35, sotterraneaGlowMat);
        addCyl(model, 0.65, 1.5, -4.6, 8.2, 7.7, lanternMat, true);
        addCyl(model, 0.65, 1.5, 4.6, 8.2, 7.7, lanternMat, true);
        // Upper barred historic windows
        addBox(model, 2.8, 3.4, 0.5, -5.2, 13.8, 6.55, windowAmberMat);
        addBox(model, 2.8, 3.4, 0.5, 5.2, 13.8, 6.55, windowAmberMat);
      } else if (spot.cat === "Pizza") {
        // ---- Pizzerias (Da Michele, Sorbillo, 50 Kalò, Starita, Concettina) ----
        const wallMat = pizzeriaPalette[pIdx++ % pizzeriaPalette.length];
        const awningPrimary = spot.id === "kalo" ? matTealAwning : matCopper;
        addBox(model, 22, 1.4, 19, 0, 0.7, 1.4, matPlinth);
        // Main warm Neapolitan palazzo facade
        addBox(model, 18.5, 18, 14, 0, 10.4, -0.8, wallMat);
        addPitchedRoof(model, 18.5, 14, 19.4, 3.6, matRoof, matTrim);
        // Striped canvas awning
        addStripedAwning(model, 16.8, 9.6, 6.2, 6, awningPrimary, matCreamAwning);
        // Glowing amber arched shop windows + warm entrance doorway
        addBox(model, 4.0, 5.4, 0.55, -5.4, 4.6, 6.25, windowAmberMat);
        addBox(model, 4.0, 5.4, 0.55, 5.4, 4.6, 6.25, windowAmberMat);
        addBox(model, 3.6, 6.4, 0.55, 0, 4.6, 6.25, doorwayGlowMat);
        // Upper palazzo windows with copper trim
        for (const ux of [-5.2, 0, 5.2]) {
          addBox(model, 2.8, 4.2, 0.5, ux, 14.4, 6.25, windowAmberMat);
          addBox(model, 3.4, 0.5, 0.85, ux, 12.2, 6.4, matTrim);
        }
        // Outdoor sidewalk bistro tables
        addBistroTable(model, -5.5, 1.4, 8.8, matParchment, matIron, matCopper);
        addBistroTable(model, 5.5, 1.4, 8.8, matParchment, matIron, matCopper);
        // Wood-fired oven brick chimney flue + animated steam wisps!
        addBox(model, 2.4, 6.2, 2.4, 5.8, 24.0, -3.5, matRoofDark);
        addBox(model, 2.9, 0.7, 2.9, 5.8, 27.3, -3.5, matTrim);
        addSteamStack(model, steams, 5.8, 28.4, -3.5, 3, 9.5, 1.55, steamMat);
      } else if (spot.cat === "Coffee") {
        // ---- Coffee & Pastry bars (Mexico, Sansone, Diaz, Venti, Attanasio, Poppella, Esterina) ----
        const wallMat = coffeePalette[cIdx++ % coffeePalette.length];
        addBox(model, 20, 1.4, 18, 0, 0.7, 1.2, matPlinth);
        addBox(model, 17, 16.5, 13.5, 0, 9.65, -0.8, wallMat);
        addPitchedRoof(model, 17, 13.5, 17.9, 3.0, matRoof, matTrim);
        // Scalloped espresso-bar awning (copper & warm cream)
        addStripedAwning(model, 15.2, 9.2, 6.0, 5, matWood, matCreamAwning);
        // Brass-framed backlit glass display window + espresso counter glow
        addBox(model, 13.8, 5.8, 0.5, 0, 4.7, 6.0, matBrass);
        addBox(model, 5.0, 4.8, 0.6, -3.8, 4.7, 6.1, windowAmberMat);
        addBox(model, 3.4, 5.6, 0.6, 1.4, 4.4, 6.1, doorwayGlowMat);
        addBox(model, 2.8, 4.6, 0.6, 5.2, 4.7, 6.1, windowAmberMat);
        // Upper windows
        for (const ux of [-4.4, 0, 4.4]) {
          addBox(model, 2.5, 3.6, 0.45, ux, 13.4, 6.0, windowAmberMat);
        }
        // Sidewalk café bistro tables
        addBistroTable(model, -4.8, 1.4, 8.4, matCreamAwning, matIron, matWood);
        addBistroTable(model, 4.8, 1.4, 8.4, matCreamAwning, matIron, matWood);
        // Subtle rising coffee steam wisps
        addSteamStack(model, steams, 1.4, 10.6, 7.2, 2, 6.2, 1.05, steamMat);
      } else {
        // ---- Trattorias (Mattonella, Tandem, Da Maria, Da Carmela) ----
        const wallMat = trattoriaPalette[tIdx++ % trattoriaPalette.length];
        addBox(model, 21, 1.4, 18.5, 0, 0.7, 1.2, matPlinth);
        addBox(model, 18, 18, 14, 0, 10.4, -0.8, wallMat);
        addPitchedRoof(model, 18, 14, 19.4, 3.4, matRoof, matTrim);
        // Carved wooden double doors + warm interior glow
        addBox(model, 5.0, 6.8, 0.7, 0, 4.8, 6.25, matWood);
        addBox(model, 3.6, 5.6, 0.85, 0, 4.8, 6.3, doorwayGlowMat);
        // Glowing brass lantern sconces flanking entrance
        addCyl(model, 0.52, 1.35, -3.5, 7.0, 6.75, lanternMat, true);
        addCyl(model, 0.52, 1.35, 3.5, 7.0, 6.75, lanternMat, true);
        // Ground-floor windows + louvered olive shutters
        for (const wx of [-5.8, 5.8]) {
          addBox(model, 3.2, 4.6, 0.5, wx, 5.0, 6.25, windowAmberMat);
          addBox(model, 0.9, 4.8, 0.65, wx - 2.0, 5.0, 6.35, matShutter);
          addBox(model, 0.9, 4.8, 0.65, wx + 2.0, 5.0, 6.35, matShutter);
        }
        // Upper shuttered palazzo windows
        for (const ux of [-5.2, 0, 5.2]) {
          addBox(model, 2.6, 4.0, 0.5, ux, 14.2, 6.25, windowAmberMat);
          addBox(model, 0.8, 4.2, 0.6, ux - 1.7, 14.2, 6.35, matShutter);
          addBox(model, 0.8, 4.2, 0.6, ux + 1.7, 14.2, 6.35, matShutter);
        }
        // Rustic outdoor dining tables
        addBistroTable(model, -5.4, 1.4, 8.6, matOchre, matIron, matWood);
        addBistroTable(model, 5.4, 1.4, 8.6, matOchre, matIron, matWood);
      }

      scene.add(root);
      const entry: BuildingEntry = {
        id: spot.id,
        spot,
        root,
        model,
        halo,
        haloMat,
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
    if (!ambientLight || !hemiLight || !sunLight || !fillLight || !windowAmberMat || !doorwayGlowMat || !lanternMat || !sotterraneaGlowMat || !vesuviusConeMat) {
      return;
    }
    if (state.mood === "evening") {
      // Deep twilight atmosphere with rich warm amber storefront windows and glowing lanterns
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

      sotterraneaGlowMat.emissiveIntensity = 2.75;
      vesuviusConeMat.color.setHex(0x524c54);
    } else if (state.rainy) {
      // Cooler overcast ambient, while shopfront windows and lanterns glow warm and cosy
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
      windowAmberMat.emissiveIntensity = 0.62;

      doorwayGlowMat.color.setHex(0xffe0a8);
      doorwayGlowMat.emissive.setHex(0xff9830);
      doorwayGlowMat.emissiveIntensity = 0.72;

      lanternMat.emissive.setHex(0xffb84d);
      lanternMat.emissiveIntensity = 1.05;

      sotterraneaGlowMat.emissiveIntensity = 0.9;
      vesuviusConeMat.color.setHex(0x9c6e4c);
    }
  }

  const layer: CustomLayerInterface = {
    id: "hero-storefronts",
    type: "custom",
    renderingMode: "3d",

    onAdd(map: MLMap, gl: WebGL2RenderingContext) {
      mapRef = map;
      renderer = new THREE.WebGLRenderer({
        canvas: map.getCanvas(),
        context: gl,
        antialias: true,
      });
      renderer.autoClear = false;
      buildScene();
      applyLightingMood();
    },

    render(_gl: WebGL2RenderingContext, options: CustomRenderMethodInput) {
      if (!renderer || !scene || !camera || !mapRef) return;

      const zoom = mapRef.getZoom();
      const now = performance.now() * 0.001;
      const reduced = !!reducedMotionQuery?.matches;
      const cityLod = smoothstep(13.2, 14.9, zoom);
      const dayTripLod = smoothstep(9.2, 10.6, zoom);
      // Miniature architectural diorama scale at close street zoom so facades, awnings & tables stand proud of OSM blocks
      const cityZoomScale = cityLod * (1.28 + 0.34 * smoothstep(15.2, 17.2, zoom));
      // Regional landmark scale for Vesuvius & Pompeii eases down as you zoom closer
      const dayTripScale = dayTripLod * (1.0 + 1.15 * (1 - smoothstep(10.5, 13.8, zoom)));

      let needsContinue = false;

      for (let i = 0; i < entries.length; i++) {
        const e = entries[i];
        const sBase = e.isDayTrip ? dayTripScale : cityZoomScale;
        if (sBase < 0.01) {
          e.root.visible = false;
          continue;
        }
        e.root.visible = true;

        const isActive = state.selectedId === e.id || state.hoveredId === e.id;
        const isRainPromoted = state.rainy && e.id === "sotterranea";
        const targetH = isActive ? 1 : isRainPromoted ? 0.55 : 0;
        const diff = targetH - e.currentHighlight;
        if (Math.abs(diff) > 0.005) {
          e.currentHighlight += diff * 0.16;
          needsContinue = true;
        } else {
          e.currentHighlight = targetH;
        }

        const isDimmed =
          (state.dayFilter !== "all" && state.dayMatchIds !== null && !state.dayMatchIds.has(e.id) && !isActive) ||
          (state.rainy && e.id === "vesuvius");
        const dimFactor = isDimmed ? 0.78 : 1.0;

        const liftScale = 1 + e.currentHighlight * 0.12;
        e.model.scale.setScalar(sBase * dimFactor * liftScale);

        if (e.currentHighlight > 0.01) {
          e.halo.visible = true;
          const pulse = reduced ? 1 : 1 + Math.sin(now * 2.6) * 0.06;
          e.halo.scale.setScalar((e.isDayTrip ? 235 : 18.5) * sBase * pulse);
          e.haloMat.opacity = e.currentHighlight * (state.rainy ? 0.62 : 0.48);
        } else {
          e.halo.visible = false;
        }

        // Animate wood-fired oven / espresso / volcanic steam wisps when visible
        if (e.steams.length > 0 && (!e.isDayTrip ? zoom >= 14.5 : zoom >= 10.5)) {
          for (let j = 0; j < e.steams.length; j++) {
            const st = e.steams[j];
            const t = reduced ? 0.35 : ((now * st.speed + st.phase) % 1);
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

      // Gate continuous repaint strictly to close zoom with steam or active transitions
      const animateSteam = !reduced && !document.hidden && zoom >= 14.5;
      if (animateSteam || needsContinue) {
        mapRef.triggerRepaint();
      }
    },

    onRemove() {
      renderer?.dispose();
      renderer = null;
      scene = null;
      camera = null;
      mapRef = null;
    },
  };

  function setState(next: Partial<HeroStorefrontState>) {
    const moodChanged =
      (next.rainy !== undefined && next.rainy !== state.rainy) ||
      (next.mood !== undefined && next.mood !== state.mood);
    Object.assign(state, next);
    if (moodChanged) applyLightingMood();
    mapRef?.triggerRepaint();
  }

  return { layer, setState };
}
