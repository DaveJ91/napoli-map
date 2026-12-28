import { useEffect, useRef, useState } from "react";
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

function disposeScene(scene: THREE.Scene) {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  const texs = new Set<THREE.Texture>();
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) geos.add(m.geometry);
    const mat = (m as THREE.Mesh).material;
    if (mat) {
      for (const mm of Array.isArray(mat) ? mat : [mat]) {
        mats.add(mm);
        for (const v of Object.values(mm)) if (v instanceof THREE.Texture) texs.add(v);
      }
    }
    if (o instanceof THREE.Light && (o as THREE.DirectionalLight).shadow) {
      (o as THREE.DirectionalLight).shadow.dispose();
    }
  });
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
  texs.forEach((t) => t.dispose());
}

export default function SpotDiorama({ spotId, cat, active }: Props) {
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

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    setReady(false);
    setFailed(false);
    let cancelled = false;
    let cleanupFn: (() => void) | null = null;
    const initTimer = window.setTimeout(() => {
      if (cancelled) return;
      requestAnimationFrame(() => {
        if (cancelled) return;
        cleanupFn = mountDiorama(host);
      });
    }, 105);
    return () => {
      cancelled = true;
      window.clearTimeout(initTimer);
      cleanupFn?.();
    };

    function mountDiorama(hostEl: HTMLDivElement): () => void {
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "low-power", preserveDrawingBuffer: true });
    } catch {
      setFailed(true);
      return () => {};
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
    canvas.style.opacity = "0";
    canvas.setAttribute("aria-label", "3D wooden cutaway diorama. Drag to rotate.");
    hostEl.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf4ece0);
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);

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

    let d: ReturnType<typeof buildDiorama>;
    try {
      d = buildDiorama(spotId, cat);
    } catch {
      setFailed(true);
      renderer.dispose();
      canvas.remove();
      return () => {};
    }
    scene.add(d.group);

    // Soft ground shadow catcher under the plinth.
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.22 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0.0;
    ground.receiveShadow = true;
    scene.add(ground);

    let theta = 0.62;
    let phi = 1.02;
    let goalTheta = theta;
    let goalPhi = phi;
    let radius = d.radius;
    let lastInteract = -10;
    let raf = 0;
    let running = false;
    let last = performance.now();
    let elapsed = 0;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const place = () => {
      const sp = Math.sin(phi);
      camera.position.set(
        d.target.x + radius * sp * Math.sin(theta),
        d.target.y + radius * Math.cos(phi),
        d.target.z + radius * sp * Math.cos(theta),
      );
      camera.lookAt(d.target);
    };

    const resize = () => {
      const w = hostEl.clientWidth || 1;
      const h = hostEl.clientHeight || 1;
      if (canvas.width === Math.floor(w * renderer.getPixelRatio()) && canvas.height === Math.floor(h * renderer.getPixelRatio())) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Fit the plinth on narrow frames.
      radius = d.radius * (camera.aspect < 1.5 ? 1 + (1.5 - camera.aspect) * 0.55 : 1);
      camera.updateProjectionMatrix();
      place();
      renderer.render(scene, camera);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(hostEl);

    const frame = (now: number) => {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;
      if (!reduceMotion && elapsed - lastInteract > 2.2) goalTheta += dt * 0.16;
      if (pid === null && Math.abs(velocity) > 0.01 && !reduceMotion) {
        goalTheta += velocity * dt;
        velocity *= Math.exp(-dt * 3.2);
      }
      theta += (goalTheta - theta) * Math.min(1, dt * 9);
      phi += (goalPhi - phi) * Math.min(1, dt * 9);
      place();
      d.update?.(elapsed, dt);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    };
    const sync = () => {
      const should = activeRef.current && !document.hidden;
      if (should && !running) {
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      } else if (!should && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    };
    syncRef.current = sync;
    const onVis = () => sync();
    document.addEventListener("visibilitychange", onVis);

    // Drag to orbit. Horizontal swipes stay on the canvas (touch-action: none).
    let velocity = 0;
    let lastMoveT = 0;
    let pid: number | null = null;
    let lx = 0;
    let ly = 0;
    const down = (e: PointerEvent) => {
      pid = e.pointerId;
      lx = e.clientX;
      ly = e.clientY;
      canvas.setPointerCapture?.(e.pointerId);
      lastInteract = elapsed;
      velocity = 0;
      lastMoveT = performance.now();
    };
    const move = (e: PointerEvent) => {
      if (pid !== e.pointerId) return;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
      if (Math.abs(dx) + Math.abs(dy) > 1) setDragged(true);
      goalTheta -= dx * 0.009;
      const nowT = performance.now();
      const dtm = Math.max(8, nowT - (lastMoveT || nowT - 16));
      velocity = (-dx * 0.009) / (dtm / 1000);
      lastMoveT = nowT;
      goalPhi = Math.max(MIN_PHI, Math.min(MAX_PHI, goalPhi - dy * 0.007));
      lastInteract = elapsed;
    };
    const up = (e: PointerEvent) => {
      if (pid !== e.pointerId) return;
      pid = null;
      lastInteract = elapsed;
      if (performance.now() - lastMoveT > 80) velocity = 0;
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    const onLost = (e: Event) => {
      e.preventDefault();
      setFailed(true);
    };
    canvas.addEventListener("webglcontextlost", onLost);

    place();
    renderer.render(scene, camera);
    sync();
    // Fade in smoothly after first painted frame
    requestAnimationFrame(() => {
      if (!cancelled) {
        canvas.style.opacity = "1";
        setReady(true);
      }
    });

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      syncRef.current = () => undefined;
      document.removeEventListener("visibilitychange", onVis);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("webglcontextlost", onLost);
      disposeScene(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    };
    }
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
