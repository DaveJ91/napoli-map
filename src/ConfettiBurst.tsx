import { useEffect, useRef } from "react";

type Piece = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  w: number;
  h: number;
  color: string;
  alpha: number;
};

const PALETTE = ["#E6B44C", "#F4D37A", "#C76E3B", "#FBF7F0", "#2F6D72", "#D9953B"];

/**
 * Lightweight pointer-events-none warm gold confetti burst for World Pizza Day
 * (Concettina ai Tre Santi). Respects prefers-reduced-motion.
 */
export default function ConfettiBurst({ trigger }: { trigger: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (trigger <= 0) return;
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const originX = w * 0.5;
    const originY = h * 0.36;
    const pieces: Piece[] = Array.from({ length: 84 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 84 + (Math.random() - 0.5) * 0.35;
      const speed = 3.2 + Math.random() * 7.8;
      return {
        x: originX + (Math.random() - 0.5) * 40,
        y: originY + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4.2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.24,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 4,
        color: PALETTE[i % PALETTE.length],
        alpha: 1,
      };
    });

    const start = performance.now();
    const duration = 2600;
    let raf = 0;

    const step = (now: number) => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, w, h);
      if (elapsed >= duration) return;

      const fade = elapsed > 1700 ? Math.max(0, 1 - (elapsed - 1700) / 900) : 1;
      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + 0.19;
        p.rot += p.vrot;
        p.alpha = fade;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      raf = window.requestAnimationFrame(step);
    };

    raf = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, w, h);
    };
  }, [trigger]);

  if (trigger <= 0) return null;
  return <canvas ref={ref} className="confetti-canvas" aria-hidden="true" />;
}
