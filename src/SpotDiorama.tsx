import { memo, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { buildDiorama } from "./dioramaLandmarks";
import type { Cat } from "./spots";

type Props = {
  spotId: string;
  cat: Cat;
  active: boolean;
};

const MIN_PHI = 0.42;
const MAX_PHI = 1.32;

function disposeObject(root: THREE.Object3D) {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  const texs = new Set<THREE.Texture>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) geos.add(m.geometry);
    const mat = m.material;
    if (mat) {
      for (const mm of Array.isArray(mat) ? mat : [mat]) {
        mats.add(mm);
        for (const v of Object.values(mm)) {
          if (v instanceof THREE.Texture) texs.add(v);
        }
      }
    }
  });
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
  texs.forEach((t) => t.dispose());
}

// Module-level pooled Three.js renderer + lights + ground catcher: created ONCE per session,
// never torn down when switching spots or closing/reopening cards.
type PooledEngine = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  currentGroup: THREE.Group | null;
  currentSpotKey: string | null;
  radius: number;
  target: THREE.Vector3;
};

let pooled: PooledEngine | null = null;
let poolFailed = false;

function getPooledEngine(): PooledEngine | null {
  if (pooled) return pooled;
  if (poolFailed) return null;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: true,
    });
  } catch {
    poolFailed = true;
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0xf4ece0, 1);

  const canvas = renderer.domElement;
  canvas.className = "diorama-canvas";
  canvas.setAttribute("aria-label", "3D wooden cutaway diorama. Drag to rotate.");

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf4ece0);
  const camera = new THREE.PerspectiveCamera(32, 16 / 10, 0.1, 60);

  scene.add(new THREE.HemisphereLight(0xfff6e8, 0x9c7a58, 0.75));
  const key = new THREE.DirectionalLight(0xfff1d6, 2.4);
  key.position.set(3.5, 6, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(768, 768);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 20;
  key.shadow.camera.left = -4;
  key.shadow.camera.right = 4;
  key.shadow.camera.top = 4;
  key.shadow.camera.bottom = -4;
  key.shadow.bias = -0.0008;
  key.shadow.radius = 4;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x6fafb4, 0.9);
  rim.position.set(-4, 3, -4);
  scene.add(rim);

  const interiorGlow = new THREE.PointLight(0xffb86b, 1.35, 7.5, 1.6);
  interiorGlow.position.set(0.1, 1.65, 0.45);
  scene.add(interiorGlow);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 20),
    new THREE.ShadowMaterial({ color: 0x3b2618, opacity: 0.15 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.01;
  ground.receiveShadow = true;
  scene.add(ground);

  pooled = {
    renderer,
    scene,
    camera,
    currentGroup: null,
    currentSpotKey: null,
    radius: 5.2,
    target: new THREE.Vector3(0, 0.9, 0),
  };
  return pooled;
}

function SpotDioramaInner({ spotId, cat, active }: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef(active);
  const syncRef = useRef<() => void>(() => undefined);
  const [dragged, setDragged] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    activeRef.current = active;
    syncRef.current();
  }, [active]);

  // Attach pooled canvas once on mount, detach (never destroy) on unmount
  useEffect(() => {
    const hostEl = hostRef.current;
    if (!hostEl) return;
    const eng = getPooledEngine();
    if (!eng) {
      setFailed(true);
      return;
    }

    const canvas = eng.renderer.domElement;
    if (canvas.parentElement !== hostEl) {
      hostEl.appendChild(canvas);
    }

    let theta = Math.PI * 0.22;
    let phi = 1.02;
    let dragging = false;
    let pointerId: number | null = null;
    let lastX = 0;
    let lastY = 0;
    let lastDragAt = 0;
    let raf = 0;
    let lastT = performance.now();
    let elapsed = 0;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const placeCamera = () => {
      const r = eng.radius;
      const t = eng.target;
      eng.camera.position.set(
        t.x + r * Math.sin(phi) * Math.sin(theta),
        t.y + r * Math.cos(phi),
        t.z + r * Math.sin(phi) * Math.cos(theta),
      );
      eng.camera.lookAt(t);
    };

    const resize = () => {
      const w = Math.max(1, hostEl.clientWidth);
      const h = Math.max(1, hostEl.clientHeight);
      eng.camera.aspect = w / h;
      eng.camera.updateProjectionMatrix();
      eng.renderer.setSize(w, h, false);
      placeCamera();
      eng.renderer.render(eng.scene, eng.camera);
    };

    const renderOne = () => {
      placeCamera();
      eng.renderer.render(eng.scene, eng.camera);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(hostEl);

    const onDown = (e: PointerEvent) => {
      dragging = true;
      pointerId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      setDragged(true);
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      e.stopPropagation();
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pointerId) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      theta -= dx * 0.011;
      phi = Math.max(MIN_PHI, Math.min(MAX_PHI, phi - dy * 0.008));
      lastDragAt = performance.now();
      renderOne();
      e.stopPropagation();
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pointerId) return;
      dragging = false;
      pointerId = null;
      lastDragAt = performance.now();
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    const isMapMoving = () => !!(window as unknown as { __napoliMapMoving?: boolean }).__napoliMapMoving;

    const tick = (now: number) => {
      raf = 0;
      if (!activeRef.current || document.hidden || isMapMoving()) return;
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      elapsed += dt;
      if (!reduced && !dragging && now - lastDragAt > 1800) {
        theta += dt * 0.22;
      }
      renderOne();
      raf = requestAnimationFrame(tick);
    };

    const sync = () => {
      if (activeRef.current && !document.hidden && !isMapMoving()) {
        if (!raf) {
          lastT = performance.now();
          raf = requestAnimationFrame(tick);
        }
      } else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    syncRef.current = sync;
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("napoli-map-move", sync);

    resize();
    sync();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      syncRef.current = () => undefined;
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("napoli-map-move", sync);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      if (canvas.parentElement === hostEl) hostEl.removeChild(canvas);
    };
  }, []);

  // Swap ONLY the diorama THREE.Group when spotId changes (zero WebGL context recreation!)
  useEffect(() => {
    const eng = getPooledEngine();
    if (!eng) return;
    const spotKey = spotId + ":" + cat;
    if (eng.currentSpotKey !== spotKey) {
      if (eng.currentGroup) {
        eng.scene.remove(eng.currentGroup);
        disposeObject(eng.currentGroup);
        eng.currentGroup = null;
      }
      try {
        const d = buildDiorama(spotId, cat);
        eng.scene.add(d.group);
        eng.currentGroup = d.group;
        eng.currentSpotKey = spotKey;
        eng.radius = d.radius;
        eng.target.copy(d.target);
        setFailed(false);
      } catch {
        setFailed(true);
        return;
      }
    }
    const hostEl = hostRef.current;
    if (hostEl) {
      const w = Math.max(1, hostEl.clientWidth);
      const h = Math.max(1, hostEl.clientHeight);
      eng.camera.aspect = w / h;
      eng.camera.updateProjectionMatrix();
      eng.renderer.setSize(w, h, false);
    }
    const r = eng.radius;
    const t = eng.target;
    const theta = Math.PI * 0.22;
    const phi = 1.02;
    eng.camera.position.set(
      t.x + r * Math.sin(phi) * Math.sin(theta),
      t.y + r * Math.cos(phi),
      t.z + r * Math.sin(phi) * Math.cos(theta),
    );
    eng.camera.lookAt(t);
    eng.renderer.render(eng.scene, eng.camera);
    setReady(true);
    setDragged(false);
    syncRef.current();
  }, [spotId, cat]);

  return (
    <div ref={hostRef} className={"diorama" + (ready ? " is-ready" : " is-loading")} data-diorama={spotId} data-active={active ? "1" : "0"}>
      {failed && <p className="diorama-fallback">3D view unavailable on this device</p>}
      <span className={"diorama-hint" + (dragged ? " is-faded" : "")} aria-hidden="true">
        Drag to rotate
      </span>
    </div>
  );
}

export default memo(SpotDioramaInner);
