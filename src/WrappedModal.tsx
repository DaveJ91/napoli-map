import { useEffect, useRef, useState } from "react";
import { Download, Share2, X } from "lucide-react";
import { SPOTS } from "./spots";
import { computeChampions, type SpotRecord, type WalkRoute, type Player } from "./coupleFeatures";
import { computeCoupleProgress, type VitalsMap } from "./vitals";

type Props = {
  visited: Record<string, boolean>;
  records: Record<string, SpotRecord>;
  routes: Partial<Record<Player, WalkRoute>>;
  vitals?: VitalsMap;
  onClose: () => void;
  onError: (msg: string) => void;
};

const W = 1080;
const H = 1350;
const SERIF = '"Cormorant Garamond", Georgia, "Times New Roman", serif';
const SANS = '"DM Sans", "Avenir Next", "Segoe UI", system-ui, sans-serif';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? cur + " " + w : w;
    if (ctx.measureText(next).width <= maxWidth) cur = next;
    else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const cut = lines.slice(0, maxLines);
    cut[maxLines - 1] = cut[maxLines - 1].replace(/[.,;:]?$/, "") + "...";
    return cut;
  }
  return lines;
}

async function drawWrapped(
  canvas: HTMLCanvasElement,
  visited: Record<string, boolean>,
  records: Record<string, SpotRecord>,
  routes: Partial<Record<Player, WalkRoute>>,
  vitals: VitalsMap,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;
  try {
    await (document as Document & { fonts?: FontFaceSet }).fonts?.ready;
  } catch {
    /* fonts optional */
  }
  const base = import.meta.env.BASE_URL;
  const [couple, david, ale] = await Promise.all([
    loadImage(base + "avatars/couple.jpg"),
    loadImage(base + "avatars/david.jpg"),
    loadImage(base + "avatars/ale.jpg"),
  ]);

  // Parchment background with a warm vignette
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#FBF6EC");
  bg.addColorStop(1, "#EFE3D0");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const vg = ctx.createRadialGradient(W / 2, H * 0.35, 200, W / 2, H * 0.5, 900);
  vg.addColorStop(0, "rgba(255, 252, 246, 0)");
  vg.addColorStop(1, "rgba(158, 119, 79, 0.16)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  // Sea-glass bay band at the bottom
  ctx.fillStyle = "#2F6D73";
  ctx.beginPath();
  ctx.moveTo(0, H - 70);
  ctx.bezierCurveTo(W * 0.3, H - 110, W * 0.7, H - 30, W, H - 80);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // Copper frame
  ctx.strokeStyle = "#C76E3B";
  ctx.lineWidth = 6;
  roundRect(ctx, 34, 34, W - 68, H - 68, 36);
  ctx.stroke();
  ctx.strokeStyle = "rgba(168, 83, 38, 0.35)";
  ctx.lineWidth = 2;
  roundRect(ctx, 50, 50, W - 100, H - 100, 28);
  ctx.stroke();

  // Couple medallion in a hammered copper ring
  const cx = W / 2;
  const cy = 215;
  const R = 118;
  ctx.save();
  ctx.shadowColor = "rgba(90, 58, 34, 0.28)";
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  const ring = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
  ring.addColorStop(0, "#E8A06A");
  ring.addColorStop(0.5, "#C76E3B");
  ring.addColorStop(1, "#8E4520");
  ctx.fillStyle = ring;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (couple) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R - 16, 0, Math.PI * 2);
    ctx.clip();
    const side = Math.min(couple.naturalWidth, couple.naturalHeight);
    ctx.drawImage(couple, (couple.naturalWidth - side) / 2, (couple.naturalHeight - side) / 2, side, side, cx - R + 16, cy - R + 16, (R - 16) * 2, (R - 16) * 2);
    ctx.restore();
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "#3B2618";
  ctx.font = "700 104px " + SERIF;
  ctx.fillText("Sogni di Napoli", cx, 440);
  ctx.fillStyle = "#5C4332";
  ctx.font = "500 36px " + SANS;
  ctx.fillText("David & Ale · 15 to 18 Jan 2027", cx, 492);

  // Divider
  ctx.strokeStyle = "rgba(199, 110, 59, 0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 180, 524);
  ctx.lineTo(cx + 180, 524);
  ctx.stroke();

  // Stats
  const km = (routes.david?.totalKm ?? 0) + (routes.ale?.totalKm ?? 0);
  const visitedSpots = SPOTS.filter((s) => visited[s.id]);
  const pizzas = visitedSpots.filter((s) => s.cat === "Pizza").length;
  const coffees = visitedSpots.filter((s) => s.cat === "Coffee").length;
  const prog = computeCoupleProgress(visited, records, {}, vitals);
  const vitalsSummary =
    prog.avgSleep != null || prog.avgStress != null
      ? `Sleep ${prog.avgSleep ?? "-"} · Stress ${prog.avgStress ?? "-"}`
      : coffees + " espresso stops";
  const stats: { label: string; value: string; small?: boolean }[] = [
    { label: "Active calories", value: prog.totalActiveKcal > 0 ? prog.totalActiveKcal.toLocaleString() + " kcal" : (km > 0 ? km.toFixed(1) + " km" : "Log Garmin"), small: prog.totalActiveKcal <= 0 && km <= 0 },
    { label: "Spots visited", value: visitedSpots.length + " / " + SPOTS.length },
    { label: "Pizzas & Gelato", value: String(pizzas + visitedSpots.filter((s) => s.cat === "Gelato").length) },
    { label: prog.avgSleep != null ? "Avg Garmin vitals" : "Espresso stops", value: vitalsSummary, small: prog.avgSleep != null || prog.avgStress != null },
  ];
  const gx = 80;
  const gw = (W - 160 - 24) / 2;
  const gh = 132;
  stats.forEach((s, i) => {
    const x = gx + (i % 2) * (gw + 24);
    const y = 556 + Math.floor(i / 2) * (gh + 20);
    ctx.fillStyle = "rgba(255, 252, 246, 0.86)";
    roundRect(ctx, x, y, gw, gh, 22);
    ctx.fill();
    ctx.strokeStyle = "rgba(158, 119, 79, 0.38)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#A85326";
    ctx.font = (s.small ? "600 40px " : "700 72px ") + SERIF;
    ctx.fillText(s.value, x + gw / 2, y + (s.small ? 82 : 92));
    ctx.fillStyle = "#5C4332";
    ctx.font = "600 26px " + SANS;
    ctx.fillText(s.label.toUpperCase(), x + gw / 2, y + 128);
  });

  // Champions
  const champs = computeChampions(records, SPOTS);
  const chy = 906;
  ctx.fillStyle = "#2B5B63";
  ctx.font = "700 46px " + SERIF;
  ctx.fillText("Blind Taste-Test Champions", cx, chy);
  const rows: { label: string; name: string; score: string }[] = [];
  if (champs.overall) rows.push({ label: "Overall", name: champs.overall.spot.name, score: champs.overall.avg.toFixed(1) });
  if (champs.pizza && champs.pizza !== champs.overall) rows.push({ label: "Best pizza", name: champs.pizza.spot.name, score: champs.pizza.avg.toFixed(1) });
  if (champs.coffee) rows.push({ label: "Best espresso", name: champs.coffee.spot.name, score: champs.coffee.avg.toFixed(1) });
  if (rows.length === 0) {
    ctx.fillStyle = "#5C4332";
    ctx.font = "italic 500 34px " + SERIF;
    ctx.fillText("Rate spots together to crown champions", cx, chy + 58);
  } else {
    rows.slice(0, 3).forEach((r, i) => {
      const y = chy + 52 + i * 46;
      ctx.textAlign = "left";
      ctx.fillStyle = "#A85326";
      ctx.font = "600 28px " + SANS;
      ctx.fillText(r.label, 150, y);
      ctx.fillStyle = "#3B2618";
      ctx.font = "600 36px " + SERIF;
      ctx.fillText(r.name, 360, y);
      ctx.textAlign = "right";
      ctx.fillStyle = "#2B5B63";
      ctx.font = "700 34px " + SANS;
      ctx.fillText(r.score, W - 150, y);
    });
    ctx.textAlign = "center";
  }
  // small avatars flanking champions title
  const avatarDot = (img: HTMLImageElement | null, x: number) => {
    if (!img) return;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, chy - 14, 26, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, x - 26, chy - 40, 52, 52);
    ctx.restore();
  };
  avatarDot(david, 150);
  avatarDot(ale, W - 150);

  // Polaroid
  const polaroidEntry = Object.entries(records).find(([, r]) => typeof r.polaroidPhoto === "string" && r.polaroidPhoto.length > 0);
  const polaroidImg = polaroidEntry ? await loadImage(polaroidEntry[1].polaroidPhoto!) : null;
  const pw = 340;
  const ph = 226;
  const py = 1024;
  ctx.save();
  ctx.translate(cx, py + ph / 2);
  ctx.rotate(-0.035);
  ctx.shadowColor = "rgba(59, 38, 24, 0.25)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = "#FFFDF8";
  ctx.fillRect(-pw / 2, -ph / 2, pw, ph + 10);
  ctx.shadowColor = "transparent";
  if (polaroidImg) {
    const iw = pw - 28;
    const ih = ph - 70;
    const s = Math.max(iw / polaroidImg.naturalWidth, ih / polaroidImg.naturalHeight);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-iw / 2, -ph / 2 + 14, iw, ih);
    ctx.clip();
    ctx.drawImage(polaroidImg, (-polaroidImg.naturalWidth * s) / 2, -ph / 2 + 14 + (ih - polaroidImg.naturalHeight * s) / 2, polaroidImg.naturalWidth * s, polaroidImg.naturalHeight * s);
    ctx.restore();
  } else {
    ctx.fillStyle = "#F1E5D2";
    ctx.fillRect(-pw / 2 + 14, -ph / 2 + 14, pw - 28, ph - 70);
    ctx.strokeStyle = "rgba(199, 110, 59, 0.5)";
    ctx.setLineDash([8, 7]);
    ctx.lineWidth = 2;
    ctx.strokeRect(-pw / 2 + 14, -ph / 2 + 14, pw - 28, ph - 70);
    ctx.setLineDash([]);
    ctx.fillStyle = "#A85326";
    ctx.font = "600 26px " + SANS;
    ctx.fillText("Your Polaroid here", 0, -6);
  }
  ctx.fillStyle = "#5C4332";
  ctx.font = "italic 500 24px " + SERIF;
  const spotName = polaroidEntry ? SPOTS.find((s) => s.id === polaroidEntry[0])?.name ?? "" : "";
  const caption = polaroidEntry ? polaroidEntry[1].polaroidNote || spotName : "Stamp a Polaroid on any spot";
  const lines = wrapText(ctx, caption, pw - 30, 1);
  ctx.fillText(lines[0] ?? "", 0, ph / 2 - 14);
  ctx.restore();
}

export default function WrappedModal({ visited, records, routes, vitals = {}, onClose, onError }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    return () => prev?.focus();
  }, []);

  useEffect(() => {
    let alive = true;
    const c = canvasRef.current;
    if (!c) return;
    drawWrapped(c, visited, records, routes, vitals).then(() => {
      if (alive) setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [visited, records, routes, vitals]);

  const toBlob = () =>
    new Promise<Blob | null>((resolve) => {
      const c = canvasRef.current;
      if (!c) return resolve(null);
      c.toBlob((b) => resolve(b), "image/png");
    });

  const download = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sogni-di-napoli-wrapped.png";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const save = async () => {
    const blob = await toBlob();
    if (!blob) return onError("Could not create the image.");
    download(blob);
  };

  const share = async () => {
    const blob = await toBlob();
    if (!blob) return onError("Could not create the image.");
    const file = new File([blob], "sogni-di-napoli-wrapped.png", { type: "image/png" });
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (nav.share && (!nav.canShare || nav.canShare({ files: [file] }))) {
      try {
        await nav.share({ files: [file], title: "Sogni di Napoli" });
        return;
      } catch (e) {
        if ((e as DOMException)?.name === "AbortError") return;
      }
    }
    download(blob);
  };

  return (
    <div className="modal-scrim" onClick={onClose}>
      <section className="sheet-modal wrapped-modal" role="dialog" aria-modal="true" aria-label="Napoli Wrapped keepsake" data-wrapped onClick={(e) => e.stopPropagation()}>
        <div className="sheet-modal-head">
          <div>
            <h2>Napoli Wrapped</h2>
            <p>Your trip keepsake, ready to save or share</p>
          </div>
          <button ref={closeRef} type="button" className="card-close in-flow" aria-label="Close Napoli Wrapped" onClick={onClose}>
            <X size={17} strokeWidth={2} />
          </button>
        </div>
        <div className="wrapped-preview">
          <canvas ref={canvasRef} className="wrapped-canvas" data-wrapped-canvas data-ready={ready ? "1" : "0"} width={W} height={H} />
        </div>
        <div className="wrapped-actions">
          <button type="button" className="btn btn-primary" data-wrapped-save onClick={save} disabled={!ready}>
            <Download size={15} strokeWidth={2} />
            Save image
          </button>
          <button type="button" className="btn" data-wrapped-share onClick={share} disabled={!ready}>
            <Share2 size={15} strokeWidth={2} />
            Share
          </button>
        </div>
      </section>
    </div>
  );
}
