import { useEffect, useRef } from "react";

type Drop = { x: number; y: number; len: number; speed: number; drift: number; alpha: number; w: number };
type Splash = { x: number; y: number; r: number; life: number };

/** Lightweight animated rain over the map. Never intercepts pointer events. */
export default function RainCanvas({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!active || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    if (reduce) {
      // Reduced motion: a still, cool mist with a few faint streaks, no animation.
      const draw = () => {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = "rgba(120, 140, 150, 0.10)";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "rgba(236, 244, 246, 0.28)";
        ctx.lineWidth = 1;
        for (let i = 0; i < Math.round((w * h) / 9000); i++) {
          const x = ((i * 97.3) % w);
          const y = ((i * 53.7) % h);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - 3, y + 12);
          ctx.stroke();
        }
      };
      draw();
      const onResize = () => window.setTimeout(draw, 0);
      window.addEventListener("resize", onResize);
      return () => {
        ro.disconnect();
        window.removeEventListener("resize", onResize);
      };
    }

    const count = Math.round(Math.min(420, Math.max(120, (w * h) / 5200)));
    const drops: Drop[] = Array.from({ length: count }, () => ({
      x: Math.random() * (w + 80) - 40,
      y: Math.random() * h,
      len: 9 + Math.random() * 14,
      speed: 520 + Math.random() * 380,
      drift: 0.22,
      alpha: 0.22 + Math.random() * 0.38,
      w: 0.8 + Math.random() * 0.7,
    }));
    const splashes: Splash[] = [];
    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, w, h);
      // faint cool mist
      ctx.fillStyle = "rgba(96, 118, 130, 0.12)";
      ctx.fillRect(0, 0, w, h);
      ctx.lineCap = "round";
      for (const d of drops) {
        d.y += d.speed * dt;
        d.x -= d.speed * d.drift * dt;
        if (d.y > h + 10) {
          if (Math.random() < 0.18 && splashes.length < 40) splashes.push({ x: d.x, y: h - Math.random() * h * 0.6, r: 1, life: 0 });
          d.y = -d.len - Math.random() * 40;
          d.x = Math.random() * (w + 80);
        }
        ctx.strokeStyle = "rgba(226, 238, 244," + Math.min(0.85, d.alpha + 0.25).toFixed(2) + ")";
        ctx.lineWidth = d.w;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.len * d.drift, d.y - d.len);
        ctx.stroke();
      }
      for (let i = splashes.length - 1; i >= 0; i--) {
        const s = splashes[i];
        s.life += dt * 1.8;
        s.r += dt * 16;
        if (s.life >= 1) {
          splashes.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = "rgba(240, 246, 248," + (0.45 * (1 - s.life)).toFixed(2) + ")";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, s.r, s.r * 0.38, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [active]);

  if (!active) return null;
  return <canvas ref={ref} className="rain-canvas" aria-hidden="true" />;
}
