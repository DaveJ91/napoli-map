import * as THREE from "three";

export type SignStyle =
  | "heritage-green"   // Da Michele: dark forest green + gold serif
  | "modern-dark"      // 50 Kalo: matte charcoal + crisp white sans
  | "vintage-red"      // Concettina, Starita, Zia Esterina: deep crimson + cream/gold
  | "burgundy-marble"  // Sorbillo: burgundy marble + gold
  | "neon-trattoria"   // Da Carmela: dark backing + glowing warm red/cream neon
  | "chalkboard"       // Tandem, casual bars: slate chalkboard + hand-lettered cream
  | "navy-steel"       // Caffe Mexico: deep navy + brushed silver/gold
  | "belle-epoque"     // Gambrinus, Scaturchio: gilded cream + antique gold
  | "sky-pastry"       // Poppella: Sanita sky blue + white
  | "sea-market"       // Pescheria Azzurra: vibrant Mediterranean azzurro + white
  | "brass-plaque";    // Default historic Naples trattoria/cafe/wine bar

export type WindowStyle =
  | "pizza-oven"       // Glowing brick dome oven + warm tiled pizzeria interior
  | "modern-dining"    // Sleek dark-framed glass + warm pendant lights + red chairs
  | "trattoria-warm"   // Warm dining room + red/yellow checkered curtains + bottles
  | "majolica-tile"    // Blue & yellow painted Neapolitan riggiole tiles + tables
  | "espresso-bar"     // Steel & brass espresso machine + coffee bar glow
  | "pastry-vitrine"   // Illuminated glass display packed with golden sfogliatelle / white fiocchi
  | "wine-cellar"      // Warm arched wine bottle shelves + candlelight
  | "seafood-counter"; // Bright tiled fish market + crushed ice seafood counter

export type WallStyle =
  | "neapolitan-ochre"   // Warm weathered ochre plaster + subtle masonry courses
  | "pale-travertine"    // Light cream-limestone stone blocks + cornice detail
  | "terracotta-stucco"  // Warm Neapolitan terracotta-apricot plaster
  | "modern-anthracite"  // Clean matte dark slate architectural cladding (50 Kalo)
  | "azzurro-tile"       // Bright Mediterranean blue ceramic wall tiles (Pescheria Azzurra)
  | "sky-plaster"        // Soft Sanita sky-blue & cream facade (Poppella)
  | "burgundy-stone"     // Deep wine-red marble portal base (Sorbillo)
  | "belle-epoque-cream";// Classical fluted cream stone (Gambrinus)

export type AwningStyle =
  | "red-cream"
  | "teal-cream"
  | "navy-white"
  | "azzurro-white"
  | "slate-modern"
  | "crimson-solid"
  | "yellow-check";

export type DioramaMood = "morning" | "golden" | "evening";

export type DioramaTextureAtlas = {
  wallMat: (style: WallStyle) => THREE.MeshStandardMaterial;
  awningMat: (style: AwningStyle) => THREE.MeshStandardMaterial;
  windowMat: (style: WindowStyle) => THREE.MeshStandardMaterial;
  signMat: (title: string, subtitle: string | undefined, style: SignStyle) => THREE.MeshStandardMaterial;
  setMood: (mood: DioramaMood, rainy: boolean) => void;
  dispose: () => void;
};

type CanvasPair = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
};

const SERIF_FONT = '"Cormorant Garamond", Georgia, "Times New Roman", serif';
const SANS_FONT = '"DM Sans", "Helvetica Neue", Arial, sans-serif';
const SCRIPT_FONT = '"Brush Script MT", "Cormorant Garamond", Georgia, serif';

function createRng(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(width: number, height: number): CanvasPair | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  return { canvas, ctx };
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeat: boolean,
  textures: THREE.Texture[],
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  textures.push(tex);
  return tex;
}

function paintPlasterGrain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  rng: () => number,
  lightHex: string,
  darkHex: string,
  density: number,
): void {
  // Soft mottled limewash patches
  for (let i = 0; i < 42; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 14 + rng() * 36;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    const isLight = rng() > 0.48;
    g.addColorStop(0, isLight ? lightHex : darkHex);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.08 + rng() * 0.09;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Fine stucco speckles
  for (let i = 0; i < density; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const sz = 1 + rng() * 1.8;
    ctx.globalAlpha = 0.06 + rng() * 0.1;
    ctx.fillStyle = rng() > 0.5 ? lightHex : darkHex;
    ctx.fillRect(x, y, sz, sz);
  }
  ctx.globalAlpha = 1;
}

function paintLimestonePlinth(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  topY: number,
  baseColor: string,
  mortarColor: string,
  rng: () => number,
): void {
  const plinthH = h - topY;
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, topY, w, plinthH);

  // Beveled cap molding shadow
  ctx.fillStyle = "rgba(35,24,16,0.28)";
  ctx.fillRect(0, topY, w, 3);
  ctx.fillStyle = "rgba(255,250,240,0.32)";
  ctx.fillRect(0, topY + 3, w, 2);

  // Ashlar stone joints
  const blockW = 64;
  ctx.strokeStyle = mortarColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, topY + Math.floor(plinthH * 0.52));
  ctx.lineTo(w, topY + Math.floor(plinthH * 0.52));
  for (let x = 0; x <= w; x += blockW) {
    ctx.moveTo(x, topY + 4);
    ctx.lineTo(x, topY + Math.floor(plinthH * 0.52));
  }
  for (let x = blockW / 2; x <= w; x += blockW) {
    ctx.moveTo(x, topY + Math.floor(plinthH * 0.52));
    ctx.lineTo(x, h);
  }
  ctx.stroke();

  // Subtle street-level weathering along bottom edge
  const damp = ctx.createLinearGradient(0, h - 18, 0, h);
  damp.addColorStop(0, "rgba(28,22,18,0)");
  damp.addColorStop(1, "rgba(28,22,18,0.22)");
  ctx.fillStyle = damp;
  ctx.fillRect(0, h - 18, w, 18);

  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(30,22,15,0.1)";
    ctx.fillRect(rng() * w, topY + rng() * plinthH, 2, 1.5);
  }
}

function paintWallCanvas(style: WallStyle): HTMLCanvasElement | null {
  const size = 256;
  const pair = makeCanvas(size, size);
  if (!pair) return null;
  const { canvas, ctx } = pair;
  const rng = createRng(`wall:${style}`);

  if (style === "neapolitan-ochre") {
    const bg = ctx.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0, "#e5bc7d");
    bg.addColorStop(0.55, "#dca965");
    bg.addColorStop(1, "#cfa05c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    paintPlasterGrain(ctx, size, size, rng, "#f7e0b5", "#8a5a2b", 480);

    // Subtle horizontal Neapolitan rustication seams
    for (let y = 26; y < 210; y += 30) {
      ctx.fillStyle = "rgba(105,68,32,0.16)";
      ctx.fillRect(0, y, size, 1.5);
      ctx.fillStyle = "rgba(255,244,218,0.18)";
      ctx.fillRect(0, y + 1.5, size, 1);
    }
    // Top cornice shadow
    const topGrad = ctx.createLinearGradient(0, 0, 0, 22);
    topGrad.addColorStop(0, "rgba(74,48,24,0.3)");
    topGrad.addColorStop(0.45, "rgba(246,232,202,0.35)");
    topGrad.addColorStop(1, "rgba(74,48,24,0)");
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, size, 22);

    paintLimestonePlinth(ctx, size, size, 214, "#cfc3ad", "rgba(92,80,64,0.35)", rng);
  } else if (style === "pale-travertine") {
    const bg = ctx.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0, "#efe7d6");
    bg.addColorStop(1, "#dfd3bc");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Staggered limestone blocks
    const rowH = 32;
    const colW = 64;
    for (let row = 0; row < 7; row++) {
      const y = 18 + row * rowH;
      const offset = (row % 2) * (colW / 2);
      for (let col = -1; col < 5; col++) {
        const x = col * colW + offset;
        const shade = (rng() - 0.5) * 12;
        ctx.fillStyle = `rgb(${Math.round(234 + shade)}, ${Math.round(224 + shade)}, ${Math.round(204 + shade)})`;
        ctx.fillRect(x + 1, y + 1, colW - 2, rowH - 2);
      }
      ctx.fillStyle = "rgba(115,100,80,0.28)";
      ctx.fillRect(0, y, size, 1.5);
      ctx.fillStyle = "rgba(255,252,245,0.45)";
      ctx.fillRect(0, y + 1.5, size, 1);
    }
    // Vertical mortar lines
    ctx.fillStyle = "rgba(115,100,80,0.22)";
    for (let row = 0; row < 7; row++) {
      const y = 18 + row * rowH;
      const offset = (row % 2) * (colW / 2);
      for (let x = offset; x < size; x += colW) {
        ctx.fillRect(x, y, 1.5, rowH);
      }
    }
    paintPlasterGrain(ctx, size, size, rng, "#fffdf8", "#8f7d65", 320);

    // Top dentil cornice strip
    ctx.fillStyle = "#d9ccb4";
    ctx.fillRect(0, 0, size, 18);
    ctx.fillStyle = "rgba(95,82,66,0.34)";
    for (let x = 4; x < size; x += 16) {
      ctx.fillRect(x, 6, 8, 8);
    }
    ctx.fillStyle = "rgba(95,82,66,0.25)";
    ctx.fillRect(0, 17, size, 2);

    paintLimestonePlinth(ctx, size, size, 218, "#c7bba6", "rgba(84,74,60,0.35)", rng);
  } else if (style === "terracotta-stucco") {
    const bg = ctx.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0, "#df9670");
    bg.addColorStop(0.55, "#d27f59");
    bg.addColorStop(1, "#c16f4c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    paintPlasterGrain(ctx, size, size, rng, "#f4c3a4", "#7c3c24", 540);

    // Faint vertical Mediterranean rain-wash streaks under cornice
    for (let i = 0; i < 18; i++) {
      const x = rng() * size;
      const streakH = 26 + rng() * 54;
      const g = ctx.createLinearGradient(0, 10, 0, 10 + streakH);
      g.addColorStop(0, "rgba(92,42,24,0.16)");
      g.addColorStop(1, "rgba(92,42,24,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x, 10, 3 + rng() * 5, streakH);
    }
    // Pale cornice trim
    ctx.fillStyle = "#e8d3bc";
    ctx.fillRect(0, 0, size, 12);
    ctx.fillStyle = "rgba(85,40,22,0.26)";
    ctx.fillRect(0, 12, size, 3);

    paintLimestonePlinth(ctx, size, size, 214, "#b89f84", "rgba(76,56,42,0.36)", rng);
  } else if (style === "modern-anthracite") {
    // Sleek matte dark slate cladding (50 Kalo)
    const bg = ctx.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0, "#31363d");
    bg.addColorStop(0.5, "#282c33");
    bg.addColorStop(1, "#22252b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Subtle mineral matte texture
    paintPlasterGrain(ctx, size, size, rng, "#525964", "#121417", 420);

    // Clean architectural cladding panel reveals
    ctx.strokeStyle = "rgba(12,14,18,0.65)";
    ctx.lineWidth = 2;
    for (let y = 32; y < 224; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(0, y + 1, size, 1);
    }
    for (let x = 64; x < size; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 16);
      ctx.lineTo(x, 228);
      ctx.stroke();
    }
    // Anodized dark aluminum trim top & kickplate bottom
    ctx.fillStyle = "#3f454f";
    ctx.fillRect(0, 0, size, 10);
    ctx.fillStyle = "#16181c";
    ctx.fillRect(0, 228, size, 28);
    ctx.fillStyle = "rgba(255,255,255,0.1)";
    ctx.fillRect(0, 228, size, 1.5);
  } else if (style === "azzurro-tile") {
    // Pescheria Azzurra vibrant Mediterranean ceramic wall tiles
    ctx.fillStyle = "#e6f2fa";
    ctx.fillRect(0, 0, size, size);

    const tile = 32;
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 8; col++) {
        const x = col * tile;
        const y = row * tile;
        // Top decorative white-and-blue frieze row
        if (row === 0) {
          ctx.fillStyle = "#f2f8fc";
          ctx.fillRect(x + 1.5, y + 1.5, tile - 3, tile - 3);
          ctx.fillStyle = "#1d7cc0";
          ctx.beginPath();
          ctx.arc(x + tile / 2, y + tile / 2, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#f2f8fc";
          ctx.beginPath();
          ctx.arc(x + tile / 2, y + tile / 2, 3, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }
        const v = (rng() - 0.5) * 20;
        const r = Math.max(15, Math.min(80, Math.round(36 + v * 0.6)));
        const g = Math.max(105, Math.min(182, Math.round(138 + v)));
        const b = Math.max(165, Math.min(232, Math.round(204 + v * 0.8)));
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x + 1.5, y + 1.5, tile - 3, tile - 3);

        // Glazed ceramic sheen highlight
        const sheen = ctx.createLinearGradient(x, y, x + tile, y + tile);
        sheen.addColorStop(0, "rgba(255,255,255,0.22)");
        sheen.addColorStop(0.5, "rgba(255,255,255,0)");
        sheen.addColorStop(1, "rgba(8,36,68,0.16)");
        ctx.fillStyle = sheen;
        ctx.fillRect(x + 1.5, y + 1.5, tile - 3, tile - 3);
      }
    }
    paintLimestonePlinth(ctx, size, size, 224, "#9cb2c2", "rgba(42,64,82,0.38)", rng);
  } else if (style === "sky-plaster") {
    // Sanita soft sky-blue & cream facade (Poppella)
    const bg = ctx.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0, "#cfe0ec");
    bg.addColorStop(0.6, "#bfd4e3");
    bg.addColorStop(1, "#b4cad9");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    paintPlasterGrain(ctx, size, size, rng, "#f2f8fc", "#6d889c", 360);

    // Refined horizontal Sanita facade groove lines (matches Poppella exterior photo)
    for (let y = 28; y < 214; y += 36) {
      ctx.fillStyle = "rgba(84,106,124,0.28)";
      ctx.fillRect(0, y, size, 2);
      ctx.fillStyle = "rgba(255,255,255,0.42)";
      ctx.fillRect(0, y + 2, size, 1.5);
    }
    // Crisp cream neoclassical cornice
    ctx.fillStyle = "#f4efe4";
    ctx.fillRect(0, 0, size, 16);
    ctx.fillStyle = "rgba(92,110,126,0.25)";
    ctx.fillRect(0, 16, size, 2.5);

    // Dark grey piperno stone base
    paintLimestonePlinth(ctx, size, size, 218, "#6f7780", "rgba(38,42,48,0.45)", rng);
  } else if (style === "burgundy-stone") {
    // Sorbillo deep wine-red veined marble portal base
    const bg = ctx.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0, "#662028");
    bg.addColorStop(0.5, "#571a21");
    bg.addColorStop(1, "#451319");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Marble mineral veining
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      let x = rng() * size;
      let y = rng() * size;
      ctx.moveTo(x, y);
      const steps = 6 + Math.floor(rng() * 6);
      for (let s = 0; s < steps; s++) {
        x += (rng() - 0.3) * 38;
        y += (rng() - 0.4) * 28;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle =
        rng() > 0.35
          ? `rgba(235,204,196,${0.08 + rng() * 0.14})`
          : `rgba(38,8,12,${0.2 + rng() * 0.18})`;
      ctx.lineWidth = 0.8 + rng() * 2.2;
      ctx.stroke();
    }

    // Beveled stone slab joints
    ctx.strokeStyle = "rgba(26,6,9,0.5)";
    ctx.lineWidth = 2;
    for (let y = 44; y < 224; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,220,210,0.1)";
      ctx.fillRect(0, y + 1.5, size, 1);
    }
    for (let x = 64; x < size; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 224);
      ctx.stroke();
    }
    // Antique brass molding line + dark basalt base
    ctx.fillStyle = "#b89452";
    ctx.fillRect(0, 0, size, 6);
    paintLimestonePlinth(ctx, size, size, 224, "#36181c", "rgba(18,6,8,0.5)", rng);
  } else {
    // belle-epoque-cream (Gran Caffe Gambrinus classical fluted cream stone)
    const bg = ctx.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0, "#f1ead9");
    bg.addColorStop(0.55, "#e8dec9");
    bg.addColorStop(1, "#dcd0b8");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Subtle classical horizontal channels + fine vertical fluting accents
    for (let y = 26; y < 214; y += 26) {
      ctx.fillStyle = "rgba(122,110,92,0.24)";
      ctx.fillRect(0, y, size, 2);
      ctx.fillStyle = "rgba(255,253,246,0.5)";
      ctx.fillRect(0, y + 2, size, 1.2);
    }
    // Subtle classical fluted pilaster bands on left and right edges
    for (const bandStart of [6, 222]) {
      for (let f = 0; f < 4; f++) {
        const fx = bandStart + f * 7;
        const fg = ctx.createLinearGradient(fx, 0, fx + 6, 0);
        fg.addColorStop(0, "rgba(120,108,88,0.16)");
        fg.addColorStop(0.5, "rgba(255,252,244,0.22)");
        fg.addColorStop(1, "rgba(120,108,88,0.16)");
        ctx.fillStyle = fg;
        ctx.fillRect(fx, 24, 6, 188);
      }
    }
    paintPlasterGrain(ctx, size, size, rng, "#fffdf8", "#9a8c74", 280);

    // Neoclassical cornice + gilded accent hairline
    ctx.fillStyle = "#e3d8c2";
    ctx.fillRect(0, 0, size, 20);
    ctx.fillStyle = "#c9a45c";
    ctx.fillRect(0, 15, size, 2.5);
    ctx.fillStyle = "rgba(100,88,70,0.32)";
    ctx.fillRect(0, 19, size, 2.5);

    paintLimestonePlinth(ctx, size, size, 214, "#cfc4ae", "rgba(92,82,68,0.36)", rng);
  }

  return canvas;
}

function paintAwningCanvas(style: AwningStyle): HTMLCanvasElement | null {
  const size = 256;
  const pair = makeCanvas(size, size);
  if (!pair) return null;
  const { canvas, ctx } = pair;
  const rng = createRng(`awning:${style}`);

  const stripeW = 32;

  if (style === "yellow-check") {
    // Iconic Trattoria da Carmela yellow-and-white gingham check
    const cell = 16;
    for (let y = 0; y < size; y += cell) {
      for (let x = 0; x < size; x += cell) {
        const rx = (x / cell) % 2;
        const ry = (y / cell) % 2;
        if (rx === 0 && ry === 0) {
          ctx.fillStyle = "#fff8e4";
        } else if (rx === 1 && ry === 1) {
          ctx.fillStyle = "#e8a820";
        } else {
          ctx.fillStyle = "#f7cf68";
        }
        ctx.fillRect(x, y, cell, cell);
      }
    }
  } else if (style === "slate-modern") {
    ctx.fillStyle = "#323740";
    ctx.fillRect(0, 0, size, size);
    for (let x = 0; x < size; x += 64) {
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.fillRect(x, 0, 2, size);
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(x + 2, 0, 2, size);
    }
  } else if (style === "crimson-solid") {
    ctx.fillStyle = "#8e1f26";
    ctx.fillRect(0, 0, size, size);
    for (let x = 0; x < size; x += 64) {
      ctx.fillStyle = "rgba(45,6,10,0.22)";
      ctx.fillRect(x, 0, 2, size);
      ctx.fillStyle = "rgba(255,210,190,0.08)";
      ctx.fillRect(x + 2, 0, 1.5, size);
    }
  } else {
    const palettes: Record<
      Exclude<AwningStyle, "yellow-check" | "slate-modern" | "crimson-solid">,
      [string, string]
    > = {
      "red-cream": ["#b42c28", "#f6eedc"],
      "teal-cream": ["#225f66", "#f5eddc"],
      "navy-white": ["#1b3152", "#f5f7fa"],
      "azzurro-white": ["#1c7ec4", "#f5f9fd"],
    };
    const [primary, secondary] = palettes[style];
    for (let x = 0; x < size; x += stripeW) {
      const idx = Math.floor(x / stripeW);
      ctx.fillStyle = idx % 2 === 0 ? primary : secondary;
      ctx.fillRect(x, 0, stripeW, size);
      // Subtle seam highlight between woven panels
      ctx.fillStyle = "rgba(0,0,0,0.09)";
      ctx.fillRect(x, 0, 1.5, size);
    }
  }

  // Woven canvas thread texture
  ctx.fillStyle = "rgba(255,255,255,0.045)";
  for (let y = 0; y < size; y += 4) {
    ctx.fillRect(0, y, size, 1);
  }
  ctx.fillStyle = "rgba(0,0,0,0.05)";
  for (let x = 0; x < size; x += 4) {
    ctx.fillRect(x, 0, 1, size);
  }
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.05)";
    ctx.fillRect(rng() * size, rng() * size, 2, 2);
  }

  // Subtle top sun-highlight and lower slope shading
  const slopeGrad = ctx.createLinearGradient(0, 0, 0, size);
  slopeGrad.addColorStop(0, "rgba(255,255,245,0.14)");
  slopeGrad.addColorStop(0.72, "rgba(0,0,0,0.02)");
  slopeGrad.addColorStop(0.86, "rgba(0,0,0,0.16)");
  slopeGrad.addColorStop(1, "rgba(0,0,0,0.28)");
  ctx.fillStyle = slopeGrad;
  ctx.fillRect(0, 0, size, size);

  // Stitching trim line above scalloped bottom valence
  const valenceY = 220;
  ctx.fillStyle =
    style === "crimson-solid" || style === "navy-white"
      ? "rgba(224,186,104,0.8)"
      : style === "slate-modern"
        ? "rgba(200,208,218,0.55)"
        : "rgba(255,250,240,0.6)";
  ctx.fillRect(0, valenceY, size, 2.5);
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.fillRect(0, valenceY + 2.5, size, 2.5);

  // Scalloped bottom hem shadow seam
  const scallopW = 32;
  ctx.fillStyle = "rgba(18,14,12,0.44)";
  ctx.beginPath();
  ctx.moveTo(0, size);
  for (let x = 0; x < size; x += scallopW) {
    ctx.lineTo(x, size - 14);
    ctx.quadraticCurveTo(x + scallopW / 2, size + 2, x + scallopW, size - 14);
  }
  ctx.lineTo(size, size);
  ctx.closePath();
  ctx.fill();

  // Scallop trim piping
  ctx.strokeStyle =
    style === "crimson-solid" || style === "navy-white"
      ? "rgba(232,196,118,0.85)"
      : "rgba(255,252,244,0.75)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x < size; x += scallopW) {
    ctx.moveTo(x, size - 14);
    ctx.quadraticCurveTo(x + scallopW / 2, size + 1, x + scallopW, size - 14);
  }
  ctx.stroke();

  return canvas;
}

function drawWindowFrame(
  ctx: CanvasRenderingContext2D,
  emCtx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frameColor: string,
  trimColor: string,
  mullionXs: number[],
  transomY: number | null,
): void {
  // Outer recessed frame
  ctx.strokeStyle = frameColor;
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, w - 18, h - 18);

  // Inner metallic/wood trim bevel
  ctx.strokeStyle = trimColor;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(19, 19, w - 38, h - 38);

  // Mullions
  ctx.fillStyle = frameColor;
  for (const mx of mullionXs) {
    ctx.fillRect(mx - 5, 14, 10, h - 28);
    ctx.fillStyle = trimColor;
    ctx.fillRect(mx - 1, 16, 2, h - 32);
    ctx.fillStyle = frameColor;
  }
  if (transomY !== null) {
    ctx.fillRect(14, transomY - 5, w - 28, 10);
    ctx.fillStyle = trimColor;
    ctx.fillRect(16, transomY - 1, w - 32, 2);
  }

  // Sill ledge at bottom
  ctx.fillStyle = frameColor;
  ctx.fillRect(0, h - 18, w, 18);
  ctx.fillStyle = trimColor;
  ctx.fillRect(0, h - 18, w, 3);

  // Diagonal architectural glass sheen on diffuse canvas only
  ctx.save();
  ctx.beginPath();
  ctx.rect(18, 18, w - 36, h - 36);
  ctx.clip();
  const sheen = ctx.createLinearGradient(0, 0, w * 0.75, h);
  sheen.addColorStop(0, "rgba(255,255,255,0.16)");
  sheen.addColorStop(0.22, "rgba(255,255,255,0.03)");
  sheen.addColorStop(0.55, "rgba(255,255,255,0)");
  sheen.addColorStop(0.7, "rgba(255,255,255,0.09)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(18, 18, w - 36, h - 36);
  ctx.restore();

  // Mask out frame & mullions in emissive map so frames stay crisp dark wood/metal at night
  emCtx.strokeStyle = "#000000";
  emCtx.lineWidth = 20;
  emCtx.strokeRect(10, 10, w - 20, h - 20);
  emCtx.fillStyle = "#000000";
  for (const mx of mullionXs) {
    emCtx.fillRect(mx - 5, 12, 10, h - 24);
  }
  if (transomY !== null) {
    emCtx.fillRect(12, transomY - 5, w - 24, 10);
  }
  emCtx.fillRect(0, h - 19, w, 19);
}

function paintWindowCanvases(style: WindowStyle): {
  color: HTMLCanvasElement;
  emissive: HTMLCanvasElement;
} | null {
  const w = 512;
  const h = 256;
  const colPair = makeCanvas(w, h);
  const emPair = makeCanvas(w, h);
  if (!colPair || !emPair) return null;
  const { canvas: colCanvas, ctx } = colPair;
  const { canvas: emCanvas, ctx: em } = emPair;
  const rng = createRng(`window:${style}`);

  if (style === "pizza-oven") {
    // Warm tiled pizzeria interior with glowing brick dome oven
    const bg = ctx.createRadialGradient(256, 150, 20, 256, 136, 260);
    bg.addColorStop(0, "#ffd28a");
    bg.addColorStop(0.45, "#c97438");
    bg.addColorStop(1, "#4d2316");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subway tile backdrop
    ctx.strokeStyle = "rgba(255,232,195,0.16)";
    ctx.lineWidth = 1;
    for (let y = 24; y < 190; y += 16) {
      ctx.beginPath();
      ctx.moveTo(20, y);
      ctx.lineTo(w - 20, y);
      ctx.stroke();
    }

    // Domed brick Neapolitan pizza oven
    const domeGrad = ctx.createRadialGradient(256, 152, 18, 256, 140, 140);
    domeGrad.addColorStop(0, "#cc5628");
    domeGrad.addColorStop(0.65, "#9c3c1e");
    domeGrad.addColorStop(1, "#5c2012");
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.arc(256, 188, 128, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    // Brick courses across dome
    ctx.strokeStyle = "rgba(248,205,152,0.28)";
    ctx.lineWidth = 1.5;
    for (let r = 68; r <= 122; r += 16) {
      ctx.beginPath();
      ctx.arc(256, 188, r, Math.PI + 0.08, -0.08);
      ctx.stroke();
    }

    // Glowing oven mouth
    const fireGrad = ctx.createRadialGradient(256, 170, 6, 256, 168, 56);
    fireGrad.addColorStop(0, "#fffbe0");
    fireGrad.addColorStop(0.35, "#ffbd38");
    fireGrad.addColorStop(0.75, "#f05a18");
    fireGrad.addColorStop(1, "#6b1808");
    ctx.fillStyle = fireGrad;
    ctx.beginPath();
    ctx.arc(256, 184, 52, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    // Stylized dancing flame tongues
    ctx.fillStyle = "#fff5c2";
    for (const [fx, fh, fw] of [
      [240, 34, 10],
      [256, 44, 13],
      [272, 32, 10],
    ]) {
      ctx.beginPath();
      ctx.moveTo(fx - fw, 184);
      ctx.quadraticCurveTo(fx - 2, 184 - fh, fx, 184 - fh - 4);
      ctx.quadraticCurveTo(fx + 5, 184 - fh * 0.7, fx + fw, 184);
      ctx.closePath();
      ctx.fill();
    }

    // White marble pizzaiolo prep counter + pizza discs
    ctx.fillStyle = "#ede4d3";
    ctx.fillRect(20, 184, w - 40, 52);
    ctx.fillStyle = "#c9baa2";
    ctx.fillRect(20, 194, w - 40, 4);
    for (const px of [96, 152, 366, 418]) {
      ctx.fillStyle = "#e8be76";
      ctx.beginPath();
      ctx.ellipse(px, 190, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#c93822";
      ctx.beginPath();
      ctx.ellipse(px, 189, 15, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hanging warm pendant lamps
    for (const lx of [104, 408]) {
      ctx.fillStyle = "#2b201a";
      ctx.fillRect(lx - 1.5, 16, 3, 40);
      ctx.fillStyle = "#ffe8a6";
      ctx.beginPath();
      ctx.arc(lx, 62, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Emissive map: glowing oven mouth + warm interior + pendants
    em.fillStyle = "#522814";
    em.fillRect(0, 0, w, h);
    const emFire = em.createRadialGradient(256, 170, 10, 256, 165, 145);
    emFire.addColorStop(0, "#ffffff");
    emFire.addColorStop(0.28, "#ffba40");
    emFire.addColorStop(0.65, "#c45418");
    emFire.addColorStop(1, "#38180c");
    em.fillStyle = emFire;
    em.fillRect(0, 0, w, h);
    for (const lx of [104, 408]) {
      const g = em.createRadialGradient(lx, 62, 4, lx, 62, 56);
      g.addColorStop(0, "#fff4cc");
      g.addColorStop(0.4, "#d48a34");
      g.addColorStop(1, "rgba(0,0,0,0)");
      em.fillStyle = g;
      em.fillRect(lx - 56, 6, 112, 112);
    }

    drawWindowFrame(ctx, em, w, h, "#1e3a2b", "#b89652", [176, 336], 62);
  } else if (style === "modern-dining") {
    // 50 Kalo sleek contemporary dining room with warm pendant glow & red chairs
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#242224");
    bg.addColorStop(0.4, "#4b3828");
    bg.addColorStop(0.8, "#6e4e34");
    bg.addColorStop(1, "#2a201b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Back wall architectural wood slats
    ctx.fillStyle = "rgba(255,210,150,0.08)";
    for (let x = 24; x < w - 24; x += 14) {
      ctx.fillRect(x, 42, 4, 150);
    }

    // Warm brass dome pendant lights + light cones
    const lamps = [96, 204, 308, 416];
    for (const lx of lamps) {
      const cone = ctx.createRadialGradient(lx, 84, 6, lx, 140, 100);
      cone.addColorStop(0, "rgba(255,232,175,0.72)");
      cone.addColorStop(0.45, "rgba(240,178,96,0.28)");
      cone.addColorStop(1, "rgba(240,178,96,0)");
      ctx.fillStyle = cone;
      ctx.fillRect(lx - 100, 56, 200, 165);

      ctx.fillStyle = "#1b1c20";
      ctx.fillRect(lx - 1.5, 16, 3, 48);
      ctx.fillStyle = "#d4a652";
      ctx.beginPath();
      ctx.arc(lx, 74, 18, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fff4d2";
      ctx.beginPath();
      ctx.ellipse(lx, 76, 13, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sleek tables & signature 50 Kalo red chairs
    for (const tx of [96, 256, 416]) {
      // Red chairs flanking each table
      ctx.fillStyle = "#c82d2d";
      ctx.fillRect(tx - 54, 166, 20, 42);
      ctx.fillRect(tx + 34, 166, 20, 42);
      ctx.fillStyle = "#911d1d";
      ctx.fillRect(tx - 54, 184, 20, 28);
      ctx.fillRect(tx + 34, 184, 20, 28);
      // Marble tabletop & glowing wine glasses
      ctx.fillStyle = "#efe9dc";
      ctx.fillRect(tx - 32, 178, 64, 8);
      ctx.fillStyle = "#26262a";
      ctx.fillRect(tx - 4, 186, 8, 48);
      ctx.fillStyle = "#fff0c4";
      ctx.fillRect(tx - 16, 168, 4, 10);
      ctx.fillRect(tx + 12, 168, 4, 10);
    }

    // Emissive map
    em.fillStyle = "#3a2818";
    em.fillRect(0, 0, w, h);
    for (const lx of lamps) {
      const g = em.createRadialGradient(lx, 78, 5, lx, 128, 110);
      g.addColorStop(0, "#fff8dc");
      g.addColorStop(0.35, "#f0b458");
      g.addColorStop(1, "rgba(0,0,0,0)");
      em.fillStyle = g;
      em.fillRect(lx - 110, 18, 220, 210);
    }

    drawWindowFrame(ctx, em, w, h, "#1e2126", "#464c56", [172, 340], null);
  } else if (style === "trattoria-warm") {
    // Cozy Neapolitan trattoria with checkered curtains, shelves of bottles, warm glow
    const bg = ctx.createRadialGradient(256, 124, 20, 256, 128, 250);
    bg.addColorStop(0, "#ffe4a8");
    bg.addColorStop(0.55, "#c9833e");
    bg.addColorStop(1, "#5c3018");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Wooden shelves & wine bottle silhouettes in back
    for (const sy of [78, 130]) {
      ctx.fillStyle = "#5a321a";
      ctx.fillRect(88, sy, w - 176, 6);
      for (let bx = 104; bx < w - 104; bx += 22) {
        const bh = 24 + (rng() > 0.5 ? 8 : 0);
        ctx.fillStyle = rng() > 0.35 ? "#2e4a28" : "#6e241c";
        ctx.fillRect(bx, sy - bh, 11, bh);
        ctx.fillRect(bx + 3, sy - bh - 8, 5, 8);
      }
    }

    // Foreground table & candlelight
    ctx.fillStyle = "#b82824";
    ctx.fillRect(148, 188, 216, 48);
    ctx.fillStyle = "#f7ebd2";
    ctx.fillRect(160, 188, 192, 10);
    ctx.fillStyle = "#fff6cc";
    ctx.beginPath();
    ctx.arc(256, 174, 8, 0, Math.PI * 2);
    ctx.fill();

    // Draped red-and-yellow checkered trattoria curtains on left & right
    const drawCurtain = (side: "left" | "right") => {
      ctx.save();
      ctx.beginPath();
      if (side === "left") {
        ctx.moveTo(18, 18);
        ctx.lineTo(138, 18);
        ctx.quadraticCurveTo(120, 130, 68, 176);
        ctx.quadraticCurveTo(96, 206, 98, 238);
        ctx.lineTo(18, 238);
      } else {
        ctx.moveTo(w - 18, 18);
        ctx.lineTo(w - 138, 18);
        ctx.quadraticCurveTo(w - 120, 130, w - 68, 176);
        ctx.quadraticCurveTo(w - 96, 206, w - 98, 238);
        ctx.lineTo(w - 18, 238);
      }
      ctx.closePath();
      ctx.clip();

      const cell = 12;
      for (let y = 16; y < 240; y += cell) {
        for (let x = 16; x < w - 16; x += cell) {
          const odd = ((Math.floor(x / cell) + Math.floor(y / cell)) % 2) === 0;
          ctx.fillStyle = odd ? "#f7ce5e" : "#c8322a";
          ctx.fillRect(x, y, cell, cell);
        }
      }
      // Curtain fold shading
      const fold = ctx.createLinearGradient(side === "left" ? 18 : w - 138, 0, side === "left" ? 138 : w - 18, 0);
      fold.addColorStop(0, "rgba(60,18,12,0.28)");
      fold.addColorStop(0.5, "rgba(255,244,210,0.12)");
      fold.addColorStop(1, "rgba(60,18,12,0.34)");
      ctx.fillStyle = fold;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    };
    drawCurtain("left");
    drawCurtain("right");

    // Emissive map: bright center interior, softer glow through curtains
    const emBg = em.createRadialGradient(256, 128, 24, 256, 128, 235);
    emBg.addColorStop(0, "#fff3cc");
    emBg.addColorStop(0.5, "#e09a44");
    emBg.addColorStop(1, "#663616");
    em.fillStyle = emBg;
    em.fillRect(0, 0, w, h);

    drawWindowFrame(ctx, em, w, h, "#4d2c1b", "#b07f48", [256], 66);
  } else if (style === "majolica-tile") {
    // Osteria della Mattonella hand-painted blue & yellow Neapolitan riggiole tiles
    ctx.fillStyle = "#f4ebd4";
    ctx.fillRect(0, 0, w, h);

    const tile = 32;
    for (let y = 16; y < 192; y += tile) {
      for (let x = 16; x < w - 16; x += tile) {
        ctx.fillStyle = "#f5eedc";
        ctx.fillRect(x + 1, y + 1, tile - 2, tile - 2);

        // Classic Neapolitan cobalt blue diamond & yellow floral center
        const cx = x + tile / 2;
        const cy = y + tile / 2;
        ctx.fillStyle = "#1f539c";
        ctx.beginPath();
        ctx.moveTo(cx, y + 3);
        ctx.lineTo(x + tile - 3, cy);
        ctx.lineTo(cx, y + tile - 3);
        ctx.lineTo(x + 3, cy);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#f2c230";
        ctx.beginPath();
        ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#f5eedc";
        ctx.beginPath();
        ctx.arc(cx, cy, 2.4, 0, Math.PI * 2);
        ctx.fill();

        // Corner cobalt dots
        ctx.fillStyle = "#2b67b5";
        ctx.fillRect(x + 2, y + 2, 4, 4);
        ctx.fillRect(x + tile - 6, y + 2, 4, 4);
        ctx.fillRect(x + 2, y + tile - 6, 4, 4);
        ctx.fillRect(x + tile - 6, y + tile - 6, 4, 4);
      }
    }

    // Warm chandelier overhead glow across tiles
    const glow = ctx.createRadialGradient(256, 74, 12, 256, 118, 240);
    glow.addColorStop(0, "rgba(255,232,160,0.52)");
    glow.addColorStop(0.6, "rgba(255,196,105,0.18)");
    glow.addColorStop(1, "rgba(42,24,14,0.42)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Wooden wine shelf & checkered trattoria table in foreground
    ctx.fillStyle = "#4d2a18";
    ctx.fillRect(20, 178, w - 40, 10);
    for (let x = 32; x < w - 32; x += 14) {
      ctx.fillStyle = ((x / 14) % 2 === 0) ? "#c82d28" : "#f7f0e0";
      ctx.fillRect(x, 188, 14, 50);
    }

    // Emissive map preserves vivid tile illumination
    em.drawImage(colCanvas, 0, 0);
    const emWash = em.createRadialGradient(256, 86, 16, 256, 128, 250);
    emWash.addColorStop(0, "rgba(255,238,185,0.48)");
    emWash.addColorStop(1, "rgba(28,16,8,0.52)");
    em.fillStyle = emWash;
    em.fillRect(0, 0, w, h);

    drawWindowFrame(ctx, em, w, h, "#4b2b1a", "#c89b4c", [174, 338], 58);
  } else if (style === "espresso-bar") {
    // Caffe Mexico / historic Naples gleaming steel & brass espresso bar
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#3b2416");
    bg.addColorStop(0.5, "#6b4326");
    bg.addColorStop(1, "#2a1910");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Retro golden-brown geometric coffee-shop shelves & colorful Passalacqua coffee tins
    for (const sy of [64, 104]) {
      ctx.fillStyle = "#c99a4a";
      ctx.fillRect(24, sy, w - 48, 4);
      for (let tx = 36; tx < w - 46; tx += 30) {
        const tinColors = ["#e8be38", "#c8322a", "#1e4b7a", "#f2e8d2"];
        ctx.fillStyle = tinColors[Math.floor(rng() * tinColors.length)];
        ctx.fillRect(tx, sy - 22, 18, 22);
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.fillRect(tx + 3, sy - 18, 4, 14);
      }
    }

    // Gleaming stainless steel & brass multi-group espresso machine center
    const machGrad = ctx.createLinearGradient(148, 120, 364, 194);
    machGrad.addColorStop(0, "#cfd6de");
    machGrad.addColorStop(0.35, "#f7f9fc");
    machGrad.addColorStop(0.65, "#9aa4b0");
    machGrad.addColorStop(1, "#6b7480");
    ctx.fillStyle = machGrad;
    ctx.fillRect(148, 126, 216, 66);

    // Brass eagle/crest rail & stacked white espresso cups on top
    ctx.fillStyle = "#d4a64a";
    ctx.fillRect(146, 120, 220, 8);
    for (let cx = 166; cx <= 340; cx += 24) {
      ctx.fillStyle = "#faf6ee";
      ctx.fillRect(cx, 108, 14, 12);
      ctx.fillStyle = "#d9cfc0";
      ctx.fillRect(cx + 2, 101, 10, 7);
    }

    // Group heads & espresso stream accents
    for (const gx of [186, 232, 278, 324]) {
      ctx.fillStyle = "#363c44";
      ctx.fillRect(gx - 8, 152, 16, 14);
      ctx.fillStyle = "#d4a64a";
      ctx.fillRect(gx - 5, 166, 10, 6);
      ctx.fillStyle = "#faf6ee";
      ctx.fillRect(gx - 6, 179, 12, 11);
    }

    // Marble espresso bar counter
    ctx.fillStyle = "#e6dfd2";
    ctx.fillRect(20, 192, w - 40, 44);
    ctx.fillStyle = "#b59a68";
    ctx.fillRect(20, 192, w - 40, 5);

    // Emissive map: warm backlit bar glow
    const emG = em.createRadialGradient(256, 116, 20, 256, 130, 250);
    emG.addColorStop(0, "#fff2c6");
    emG.addColorStop(0.5, "#d89844");
    emG.addColorStop(1, "#452612");
    em.fillStyle = emG;
    em.fillRect(0, 0, w, h);

    drawWindowFrame(ctx, em, w, h, "#202e44", "#c8d0da", [126, 386], 54);
  } else if (style === "pastry-vitrine") {
    // Illuminated Neapolitan pasticceria showcase packed with sfogliatelle, baba & fiocchi di neve
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#fff8e6");
    bg.addColorStop(0.5, "#f7e2b8");
    bg.addColorStop(1, "#d8b482");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Warm overhead LED light strips & glass shelf tiers
    const shelves = [96, 152, 206];
    for (let s = 0; s < shelves.length; s++) {
      const sy = shelves[s];
      // Shelf glow strip
      ctx.fillStyle = "#fffdf2";
      ctx.fillRect(24, sy - 42, w - 48, 5);

      // Glass shelf bar
      ctx.fillStyle = "#d6b068";
      ctx.fillRect(24, sy, w - 48, 6);
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.fillRect(24, sy, w - 48, 2);

      // Pastries on each tier
      for (let px = 46; px < w - 46; px += 38) {
        if (s === 0) {
          // Snowy white Poppella fiocchi di neve brioche mounds
          ctx.fillStyle = "#f2d29b";
          ctx.beginPath();
          ctx.ellipse(px, sy - 9, 15, 11, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fffdf9";
          ctx.beginPath();
          ctx.ellipse(px, sy - 13, 13, 8, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (s === 1) {
          // Golden flaky ridged sfogliatelle
          ctx.fillStyle = "#d4842c";
          ctx.beginPath();
          ctx.moveTo(px - 15, sy - 2);
          ctx.quadraticCurveTo(px, sy - 28, px + 15, sy - 2);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "#f5d08a";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, sy - 6, 9, Math.PI, 0);
          ctx.stroke();
          // Powdered sugar dust
          ctx.fillStyle = "rgba(255,255,255,0.72)";
          ctx.fillRect(px - 7, sy - 18, 14, 3);
        } else {
          // Rum baba & zeppole with cherry
          ctx.fillStyle = "#c97426";
          ctx.beginPath();
          ctx.arc(px, sy - 12, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fff0b2";
          ctx.beginPath();
          ctx.ellipse(px, sy - 19, 9, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#b81d2a";
          ctx.beginPath();
          ctx.arc(px, sy - 22, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Emissive map: bright inviting pastry vitrine glow
    em.drawImage(colCanvas, 0, 0);
    const emBoost = em.createLinearGradient(0, 0, 0, h);
    emBoost.addColorStop(0, "rgba(255,248,220,0.4)");
    emBoost.addColorStop(1, "rgba(220,175,105,0.2)");
    em.fillStyle = emBoost;
    em.fillRect(0, 0, w, h);

    drawWindowFrame(ctx, em, w, h, "#46301f", "#d6ae5e", [174, 338], null);
  } else if (style === "wine-cellar") {
    // Warm arched wine bottle shelves & candlelight
    const bg = ctx.createRadialGradient(256, 140, 14, 256, 136, 250);
    bg.addColorStop(0, "#d4843a");
    bg.addColorStop(0.55, "#6b341c");
    bg.addColorStop(1, "#2a120a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Tuff-stone arch framing interior
    ctx.strokeStyle = "#8a6244";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(256, 178, 198, Math.PI, 0);
    ctx.stroke();

    // Timber wine bottle shelves
    for (const sy of [82, 134, 186]) {
      ctx.fillStyle = "#3f2212";
      ctx.fillRect(42, sy, w - 84, 7);
      for (let bx = 54; bx < w - 54; bx += 18) {
        ctx.fillStyle = rng() > 0.3 ? "#1e3a20" : "#5e1820";
        ctx.fillRect(bx, sy - 30, 11, 30);
        ctx.fillRect(bx + 3.5, sy - 40, 4, 10);
        // Cream wine label
        ctx.fillStyle = "#efe2c4";
        ctx.fillRect(bx + 1.5, sy - 20, 8, 9);
      }
    }

    // Glowing candles in lower foreground
    for (const cx of [146, 256, 366]) {
      const cGlow = ctx.createRadialGradient(cx, 198, 2, cx, 198, 36);
      cGlow.addColorStop(0, "rgba(255,245,195,0.95)");
      cGlow.addColorStop(0.4, "rgba(255,168,54,0.45)");
      cGlow.addColorStop(1, "rgba(255,168,54,0)");
      ctx.fillStyle = cGlow;
      ctx.fillRect(cx - 36, 162, 72, 72);
      ctx.fillStyle = "#f7eed6";
      ctx.fillRect(cx - 4, 204, 8, 28);
    }

    // Emissive map
    em.fillStyle = "#36180a";
    em.fillRect(0, 0, w, h);
    const emC = em.createRadialGradient(256, 148, 20, 256, 140, 210);
    emC.addColorStop(0, "#ffb856");
    emC.addColorStop(0.55, "#8f421a");
    emC.addColorStop(1, "#260e06");
    em.fillStyle = emC;
    em.fillRect(0, 0, w, h);
    for (const cx of [146, 256, 366]) {
      const cg = em.createRadialGradient(cx, 198, 2, cx, 198, 42);
      cg.addColorStop(0, "#fff8d6");
      cg.addColorStop(0.5, "#f09c32");
      cg.addColorStop(1, "rgba(0,0,0,0)");
      em.fillStyle = cg;
      em.fillRect(cx - 42, 156, 84, 84);
    }

    drawWindowFrame(ctx, em, w, h, "#331e14", "#9c7442", [176, 336], 62);
  } else {
    // seafood-counter (Pescheria Azzurra tiled market + crushed ice display)
    ctx.fillStyle = "#e6f5fc";
    ctx.fillRect(0, 0, w, h);

    // Bright Mediterranean sea-blue & white tiled back wall
    const tile = 24;
    for (let y = 16; y < 148; y += tile) {
      for (let x = 16; x < w - 16; x += tile) {
        const isBlue = ((Math.floor(x / tile) + Math.floor(y / tile)) % 2) === 0;
        ctx.fillStyle = isBlue ? "#3a9ad9" : "#f2f9fd";
        ctx.fillRect(x + 1, y + 1, tile - 2, tile - 2);
      }
    }

    // Overhead bright market lamps
    for (const lx of [120, 256, 392]) {
      ctx.fillStyle = "#263646";
      ctx.fillRect(lx - 1.5, 16, 3, 28);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(lx, 50, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Stainless steel counter & shimmering crushed-ice bed
    ctx.fillStyle = "#8ea0ae";
    ctx.fillRect(20, 146, w - 40, 90);
    const iceGrad = ctx.createLinearGradient(0, 150, 0, 212);
    iceGrad.addColorStop(0, "#ffffff");
    iceGrad.addColorStop(0.6, "#d9eef8");
    iceGrad.addColorStop(1, "#b2d3e6");
    ctx.fillStyle = iceGrad;
    ctx.fillRect(24, 152, w - 48, 56);

    // Arranged Mediterranean fish, pink shrimp, and Sorrento lemons on ice
    for (const fx of [72, 134, 198, 316, 382, 442]) {
      ctx.fillStyle = fx % 3 === 0 ? "#d96858" : "#6c8ea8";
      ctx.beginPath();
      ctx.ellipse(fx, 178, 22, 8, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#dbe8f2";
      ctx.beginPath();
      ctx.ellipse(fx - 3, 176, 13, 3.5, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    // Coral shrimp cluster center
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = "#f07c64";
      ctx.beginPath();
      ctx.arc(236 + (i % 4) * 14, 170 + Math.floor(i / 4) * 13, 6, 0, Math.PI * 1.4);
      ctx.fill();
    }
    // Bright yellow Sorrento lemons
    for (const lx of [98, 258, 412]) {
      ctx.fillStyle = "#f7d434";
      ctx.beginPath();
      ctx.ellipse(lx, 194, 8, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Emissive map: clean cool-white market illumination
    em.drawImage(colCanvas, 0, 0);
    const emIce = em.createLinearGradient(0, 0, 0, h);
    emIce.addColorStop(0, "rgba(230,248,255,0.45)");
    emIce.addColorStop(1, "rgba(180,224,248,0.22)");
    em.fillStyle = emIce;
    em.fillRect(0, 0, w, h);

    drawWindowFrame(ctx, em, w, h, "#175a8c", "#d6e8f4", [174, 338], null);
  }

  return { color: colCanvas, emissive: emCanvas };
}

function splitIntoBalancedLines(text: string): [string, string] | null {
  const words = text.trim().split(/\s+/);
  if (words.length < 2) return null;
  let bestSplit = 1;
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const l1 = words.slice(0, i).join(" ");
    const l2 = words.slice(i).join(" ");
    const diff = Math.abs(l1.length - l2.length);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestSplit = i;
    }
  }
  return [words.slice(0, bestSplit).join(" "), words.slice(bestSplit).join(" ")];
}

function fitTitleLines(
  ctx: CanvasRenderingContext2D,
  rawTitle: string,
  fontWeight: string,
  fontFamily: string,
  maxWidth: number,
  maxSize: number,
  minSingleLineSize: number,
): { lines: string[]; fontSize: number } {
  const title = rawTitle.trim();
  let size = maxSize;
  while (size >= minSingleLineSize) {
    ctx.font = `${fontWeight} ${size}px ${fontFamily}`;
    if (ctx.measureText(title).width <= maxWidth) {
      return { lines: [title], fontSize: size };
    }
    size -= 2;
  }

  const split = splitIntoBalancedLines(title);
  if (split) {
    let twoLineSize = Math.min(maxSize - 8, 46);
    while (twoLineSize >= 24) {
      ctx.font = `${fontWeight} ${twoLineSize}px ${fontFamily}`;
      const w1 = ctx.measureText(split[0]).width;
      const w2 = ctx.measureText(split[1]).width;
      if (Math.max(w1, w2) <= maxWidth) {
        return { lines: split, fontSize: twoLineSize };
      }
      twoLineSize -= 2;
    }
    return { lines: split, fontSize: 24 };
  }

  // Fallback shrink for a single very long word
  while (size >= 22) {
    ctx.font = `${fontWeight} ${size}px ${fontFamily}`;
    if (ctx.measureText(title).width <= maxWidth) {
      return { lines: [title], fontSize: size };
    }
    size -= 2;
  }
  return { lines: [title], fontSize: 22 };
}

function drawCornerRivets(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  inset: number,
  color: string,
  radius = 4,
): void {
  ctx.fillStyle = color;
  for (const [x, y] of [
    [inset, inset],
    [w - inset, inset],
    [inset, h - inset],
    [w - inset, h - inset],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintSignCanvases(
  title: string,
  subtitle: string | undefined,
  style: SignStyle,
): { color: HTMLCanvasElement; emissive: HTMLCanvasElement } | null {
  const w = 512;
  const h = 256;
  const colPair = makeCanvas(w, h);
  const emPair = makeCanvas(w, h);
  if (!colPair || !emPair) return null;
  const { canvas: colCanvas, ctx } = colPair;
  const { canvas: emCanvas, ctx: em } = emPair;
  const rng = createRng(`sign:${style}:${title}:${subtitle ?? ""}`);

  const cleanSub = subtitle?.trim() || undefined;
  const hasSub = Boolean(cleanSub);

  // Helper to paint aligned title + optional subtitle onto a target context
  const drawTypography = (
    target: CanvasRenderingContext2D,
    cfg: {
      titleColor: string;
      subColor: string;
      titleShadow?: string;
      shadowBlur?: number;
      shadowOffsetY?: number;
      fontFamily: string;
      subFontFamily?: string;
      fontWeight: string;
      maxTitleSize: number;
      uppercase?: boolean;
      neonHaloColor?: string;
    },
  ) => {
    const displayTitle = cfg.uppercase ? title.toUpperCase() : title;
    const fitted = fitTitleLines(
      target,
      displayTitle,
      cfg.fontWeight,
      cfg.fontFamily,
      432,
      hasSub ? cfg.maxTitleSize : cfg.maxTitleSize + 8,
      34,
    );

    target.textAlign = "center";
    target.textBaseline = "middle";
    target.font = `${cfg.fontWeight} ${fitted.fontSize}px ${cfg.fontFamily}`;

    const lineGap = fitted.fontSize * 1.06;
    const baseY = hasSub ? (fitted.lines.length === 2 ? 98 : 106) : 128;

    const renderLines = (fill: string, blur: number, offsetY: number, shadowCol: string) => {
      target.save();
      target.fillStyle = fill;
      target.shadowColor = shadowCol;
      target.shadowBlur = blur;
      target.shadowOffsetX = 0;
      target.shadowOffsetY = offsetY;
      if (fitted.lines.length === 1) {
        target.fillText(fitted.lines[0], w / 2, baseY);
      } else {
        target.fillText(fitted.lines[0], w / 2, baseY - lineGap * 0.48);
        target.fillText(fitted.lines[1], w / 2, baseY + lineGap * 0.52);
      }
      target.restore();
    };

    if (cfg.neonHaloColor) {
      renderLines(cfg.neonHaloColor, 26, 0, cfg.neonHaloColor);
      renderLines(cfg.neonHaloColor, 12, 0, cfg.neonHaloColor);
    }
    renderLines(
      cfg.titleColor,
      cfg.shadowBlur ?? 4,
      cfg.shadowOffsetY ?? 2,
      cfg.titleShadow ?? "rgba(0,0,0,0.45)",
    );

    if (cleanSub) {
      const subText = cleanSub.toUpperCase();
      let subSize = 23;
      const subFont = cfg.subFontFamily ?? SANS_FONT;
      while (subSize > 14) {
        target.font = `600 ${subSize}px ${subFont}`;
        if (target.measureText(subText).width <= 380) break;
        subSize -= 1;
      }
      const subY = fitted.lines.length === 2 ? 196 : 184;
      target.save();
      target.fillStyle = cfg.subColor;
      target.shadowColor = cfg.neonHaloColor ?? "rgba(0,0,0,0.35)";
      target.shadowBlur = cfg.neonHaloColor ? 12 : 2;
      target.fillText(subText, w / 2, subY);
      target.restore();
    }
  };

  if (style === "heritage-green") {
    // Da Michele: dark forest green enamel + gold serif + molded frame
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#1c4a34");
    bg.addColorStop(0.5, "#143726");
    bg.addColorStop(1, "#0d261a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Molded dark bronze outer bezel & double gold border
    ctx.strokeStyle = "#2b1f14";
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.strokeStyle = "#d9b45c";
    ctx.lineWidth = 3;
    ctx.strokeRect(19, 19, w - 38, h - 38);
    ctx.strokeStyle = "rgba(217,180,92,0.55)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(27, 27, w - 54, h - 54);
    drawCornerRivets(ctx, w, h, 27, "#e5c573", 4.5);

    if (hasSub) {
      ctx.fillStyle = "rgba(217,180,92,0.65)";
      ctx.fillRect(166, 155, 180, 1.5);
    }

    drawTypography(ctx, {
      titleColor: "#f3d88c",
      subColor: "#f6ebd0",
      fontFamily: SERIF_FONT,
      fontWeight: "700",
      maxTitleSize: 58,
      uppercase: true,
    });

    // Subtle warm fascia light + glowing gold lettering in emissive map
    const emBg = em.createRadialGradient(w / 2, 72, 24, w / 2, 128, 275);
    emBg.addColorStop(0, "#2c4c3a");
    emBg.addColorStop(1, "#0a1710");
    em.fillStyle = emBg;
    em.fillRect(0, 0, w, h);
    em.strokeStyle = "#b8964a";
    em.lineWidth = 2;
    em.strokeRect(19, 19, w - 38, h - 38);
    drawTypography(em, {
      titleColor: "#ffe49e",
      subColor: "#f5e8c8",
      fontFamily: SERIF_FONT,
      fontWeight: "700",
      maxTitleSize: 58,
      uppercase: true,
      shadowBlur: 8,
      titleShadow: "rgba(255,212,110,0.45)",
    });
  } else if (style === "modern-dark") {
    // 50 Kalo: matte charcoal architectural fascia + backlit crisp white sans
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#282c33");
    bg.addColorStop(1, "#181a1f");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle brushed architectural fascia bezel
    ctx.strokeStyle = "#454c57";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = "#c8362e";
    ctx.fillRect(34, 214, w - 68, 3.5);
    // Minimal vertical accent ticks like 50 Kalo's real sign
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fillRect(42, 84, 2.5, 88);
    ctx.fillRect(w - 44.5, 84, 2.5, 88);

    drawTypography(ctx, {
      titleColor: "#ffffff",
      subColor: "#d6dce4",
      fontFamily: SANS_FONT,
      fontWeight: "700",
      maxTitleSize: 56,
      uppercase: true,
    });

    // Crisp backlit LED lettering on dark backing
    em.fillStyle = "#08090c";
    em.fillRect(0, 0, w, h);
    em.fillStyle = "#e04438";
    em.fillRect(34, 214, w - 68, 3.5);
    drawTypography(em, {
      titleColor: "#ffffff",
      subColor: "#e8eef5",
      fontFamily: SANS_FONT,
      fontWeight: "700",
      maxTitleSize: 56,
      uppercase: true,
      neonHaloColor: "rgba(255,248,232,0.7)",
    });
  } else if (style === "vintage-red") {
    // Concettina, Starita, Zia Esterina: deep crimson + cream/gold serif
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#941e25");
    bg.addColorStop(0.55, "#7b161d");
    bg.addColorStop(1, "#5c1015");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "#3a1214";
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.strokeStyle = "#f4e6c8";
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.strokeStyle = "#d9b05c";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(26, 26, w - 52, h - 52);
    drawCornerRivets(ctx, w, h, 26, "#f4e6c8", 4);

    drawTypography(ctx, {
      titleColor: "#fcf2dc",
      subColor: "#f0cc7a",
      fontFamily: SERIF_FONT,
      fontWeight: "700",
      maxTitleSize: 56,
      uppercase: true,
    });

    const emBg = em.createRadialGradient(w / 2, 92, 20, w / 2, 128, 270);
    emBg.addColorStop(0, "#6e1c20");
    emBg.addColorStop(1, "#220608");
    em.fillStyle = emBg;
    em.fillRect(0, 0, w, h);
    em.strokeStyle = "#e5cb94";
    em.lineWidth = 2;
    em.strokeRect(18, 18, w - 36, h - 36);
    drawTypography(em, {
      titleColor: "#fff4dc",
      subColor: "#f7d484",
      fontFamily: SERIF_FONT,
      fontWeight: "700",
      maxTitleSize: 56,
      uppercase: true,
      shadowBlur: 8,
      titleShadow: "rgba(255,216,130,0.45)",
    });
  } else if (style === "burgundy-marble") {
    // Sorbillo: burgundy veined marble + inlaid antique gold
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#5e1c24");
    bg.addColorStop(0.5, "#4a141b");
    bg.addColorStop(1, "#380e14");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle marble veining
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      let x = rng() * w;
      let y = rng() * h;
      ctx.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += (rng() - 0.35) * 65;
        y += (rng() - 0.45) * 38;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(240,210,202,0.12)";
      ctx.lineWidth = 1.2 + rng() * 1.6;
      ctx.stroke();
    }

    ctx.strokeStyle = "#c9a050";
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.strokeStyle = "rgba(235,204,132,0.6)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(22, 22, w - 44, h - 44);
    drawCornerRivets(ctx, w, h, 22, "#e5c272", 4.5);

    drawTypography(ctx, {
      titleColor: "#f2d184",
      subColor: "#f2e2be",
      fontFamily: SERIF_FONT,
      fontWeight: "700",
      maxTitleSize: 58,
      uppercase: true,
    });

    const emBg = em.createRadialGradient(w / 2, 100, 18, w / 2, 128, 260);
    emBg.addColorStop(0, "#4e1820");
    emBg.addColorStop(1, "#160508");
    em.fillStyle = emBg;
    em.fillRect(0, 0, w, h);
    em.strokeStyle = "#c9a050";
    em.lineWidth = 3;
    em.strokeRect(14, 14, w - 28, h - 28);
    drawTypography(em, {
      titleColor: "#ffe096",
      subColor: "#f5e4be",
      fontFamily: SERIF_FONT,
      fontWeight: "700",
      maxTitleSize: 58,
      uppercase: true,
      shadowBlur: 10,
      titleShadow: "rgba(255,208,100,0.5)",
    });
  } else if (style === "neon-trattoria") {
    // Da Carmela: dark burgundy backing + luminous warm golden-cream/red neon
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#381214");
    bg.addColorStop(1, "#220a0c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Outer neon border tube
    ctx.save();
    ctx.strokeStyle = "#ff5c42";
    ctx.shadowColor = "#ff4d2e";
    ctx.shadowBlur = 16;
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.strokeStyle = "#ffcab8";
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.restore();

    drawTypography(ctx, {
      titleColor: "#fff8d6",
      subColor: "#ffd478",
      fontFamily: SCRIPT_FONT,
      subFontFamily: SANS_FONT,
      fontWeight: "700",
      maxTitleSize: 60,
      uppercase: false,
      neonHaloColor: "#ffae2b",
    });

    // High-contrast emissive map so neon tubes blaze at night
    em.fillStyle = "#120405";
    em.fillRect(0, 0, w, h);
    em.save();
    em.strokeStyle = "#ff6844";
    em.shadowColor = "#ff4422";
    em.shadowBlur = 22;
    em.lineWidth = 5;
    em.strokeRect(18, 18, w - 36, h - 36);
    em.restore();

    drawTypography(em, {
      titleColor: "#ffffff",
      subColor: "#ffe292",
      fontFamily: SCRIPT_FONT,
      subFontFamily: SANS_FONT,
      fontWeight: "700",
      maxTitleSize: 60,
      uppercase: false,
      neonHaloColor: "#ff9d24",
    });
  } else if (style === "chalkboard") {
    // Tandem & casual bars: dark matte slate + wooden frame + hand-lettered cream
    ctx.fillStyle = "#262c30";
    ctx.fillRect(0, 0, w, h);

    // Chalk dust smudges
    for (let i = 0; i < 30; i++) {
      const x = 24 + rng() * (w - 48);
      const y = 24 + rng() * (h - 48);
      const r = 12 + rng() * 32;
      const g = ctx.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, "rgba(240,242,235,0.06)");
      g.addColorStop(1, "rgba(240,242,235,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // Warm rustic wood outer frame
    ctx.strokeStyle = "#6e4628";
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, w - 18, h - 18);
    ctx.strokeStyle = "#472c18";
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    // Dashed hand-drawn chalk border
    ctx.save();
    ctx.strokeStyle = "rgba(245,238,218,0.65)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(28, 28, w - 56, h - 56);
    ctx.restore();

    drawTypography(ctx, {
      titleColor: "#f7f1de",
      subColor: "#e8c878",
      fontFamily: SERIF_FONT,
      fontWeight: "700",
      maxTitleSize: 56,
      uppercase: true,
    });

    em.fillStyle = "#161a1d";
    em.fillRect(0, 0, w, h);
    drawTypography(em, {
      titleColor: "#f5efdc",
      subColor: "#edd084",
      fontFamily: SERIF_FONT,
      fontWeight: "700",
      maxTitleSize: 56,
      uppercase: true,
      shadowBlur: 4,
      titleShadow: "rgba(255,244,210,0.3)",
    });
  } else if (style === "navy-steel") {
    // Caffe Mexico: brushed steel bevel + deep Art Deco navy + bright yellow/gold lettering
    const steel = ctx.createLinearGradient(0, 0, w, h);
    steel.addColorStop(0, "#cfd6de");
    steel.addColorStop(0.45, "#8b96a3");
    steel.addColorStop(0.75, "#e2e7ed");
    steel.addColorStop(1, "#6f7a87");
    ctx.fillStyle = steel;
    ctx.fillRect(0, 0, w, h);

    // Inner deep navy Art Deco marquee panel
    const navy = ctx.createLinearGradient(0, 14, 0, h - 14);
    navy.addColorStop(0, "#1c365c");
    navy.addColorStop(1, "#10203a");
    ctx.fillStyle = navy;
    ctx.fillRect(16, 16, w - 32, h - 32);

    ctx.strokeStyle = "#e6c35a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(24, 24, w - 48, h - 48);

    // Art Deco flank speedlines
    ctx.fillStyle = "#e6c35a";
    for (let i = 0; i < 3; i++) {
      const ly = 114 + i * 12;
      ctx.fillRect(34, ly, 26 - i * 5, 3);
      ctx.fillRect(w - 60 + i * 5, ly, 26 - i * 5, 3);
    }

    drawTypography(ctx, {
      titleColor: "#f7dc52",
      subColor: "#f5f7fa",
      fontFamily: SANS_FONT,
      fontWeight: "700",
      maxTitleSize: 58,
      uppercase: true,
    });

    em.fillStyle = "#0a1426";
    em.fillRect(0, 0, w, h);
    em.strokeStyle = "#f0ce64";
    em.lineWidth = 2;
    em.strokeRect(24, 24, w - 48, h - 48);
    drawTypography(em, {
      titleColor: "#ffe466",
      subColor: "#ffffff",
      fontFamily: SANS_FONT,
      fontWeight: "700",
      maxTitleSize: 58,
      uppercase: true,
      neonHaloColor: "rgba(255,214,76,0.55)",
    });
  } else if (style === "belle-epoque") {
    // Gambrinus & Scaturchio: gilded cream entablature + antique gold serif
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#f5eedc");
    bg.addColorStop(0.5, "#ece0c6");
    bg.addColorStop(1, "#dfd0b0");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "#a8813c";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.strokeStyle = "#c9a24e";
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.strokeStyle = "rgba(168,129,60,0.45)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(26, 26, w - 52, h - 52);

    // Ornamental filigree divider bar
    ctx.fillStyle = "#b89042";
    ctx.fillRect(148, 38, 216, 2);
    ctx.fillRect(148, 216, 216, 2);
    drawCornerRivets(ctx, w, h, 26, "#b89042", 4.5);

    drawTypography(ctx, {
      titleColor: "#8c6422",
      subColor: "#6e4e1c",
      titleShadow: "rgba(255,250,235,0.85)",
      shadowBlur: 2,
      shadowOffsetY: 1,
      fontFamily: SERIF_FONT,
      fontWeight: "700",
      maxTitleSize: 54,
      uppercase: true,
    });

    // Warm gallery uplight glow across gilded cream stone
    const emBg = em.createRadialGradient(w / 2, 70, 20, w / 2, 128, 280);
    emBg.addColorStop(0, "#ffeec8");
    emBg.addColorStop(0.65, "#c4a46a");
    emBg.addColorStop(1, "#665232");
    em.fillStyle = emBg;
    em.fillRect(0, 0, w, h);
    drawTypography(em, {
      titleColor: "#6a4814",
      subColor: "#543a12",
      fontFamily: SERIF_FONT,
      fontWeight: "700",
      maxTitleSize: 54,
      uppercase: true,
    });
  } else if (style === "sky-pastry") {
    // Poppella: Sanita sky blue & pure white pastry boutique
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#75b6dc");
    bg.addColorStop(1, "#4c93bf");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Crisp white inner boutique panel
    ctx.fillStyle = "#f9fcfe";
    ctx.fillRect(18, 18, w - 36, h - 36);
    ctx.strokeStyle = "#4c93bf";
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 26, w - 52, h - 52);
    ctx.strokeStyle = "#d4b064";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(32, 32, w - 64, h - 64);

    drawTypography(ctx, {
      titleColor: "#1d4b6e",
      subColor: "#4684ad",
      titleShadow: "rgba(255,255,255,0.6)",
      shadowBlur: 1,
      shadowOffsetY: 1,
      fontFamily: SERIF_FONT,
      fontWeight: "700",
      maxTitleSize: 58,
      uppercase: true,
    });

    em.fillStyle = "#c8e0f0";
    em.fillRect(0, 0, w, h);
    em.fillStyle = "#eef7fc";
    em.fillRect(18, 18, w - 36, h - 36);
    drawTypography(em, {
      titleColor: "#1a4262",
      subColor: "#3a7399",
      fontFamily: SERIF_FONT,
      fontWeight: "700",
      maxTitleSize: 58,
      uppercase: true,
    });
  } else if (style === "sea-market") {
    // Pescheria Azzurra: vibrant Mediterranean azzurro + crisp white
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#1d8ad2");
    bg.addColorStop(1, "#12639c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // White & sea-blue maritime border
    ctx.strokeStyle = "#f5fbff";
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.strokeStyle = "#f7d44c";
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, w - 48, h - 48);

    drawTypography(ctx, {
      titleColor: "#ffffff",
      subColor: "#ffe478",
      fontFamily: SANS_FONT,
      fontWeight: "700",
      maxTitleSize: 54,
      uppercase: true,
    });

    em.fillStyle = "#124e7d";
    em.fillRect(0, 0, w, h);
    em.strokeStyle = "#e6f5ff";
    em.lineWidth = 4;
    em.strokeRect(14, 14, w - 28, h - 28);
    drawTypography(em, {
      titleColor: "#ffffff",
      subColor: "#ffe888",
      fontFamily: SANS_FONT,
      fontWeight: "700",
      maxTitleSize: 54,
      uppercase: true,
      shadowBlur: 8,
      titleShadow: "rgba(180,235,255,0.5)",
    });
  } else {
    // brass-plaque: historic brushed antique brass Naples plaque
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#cca65a");
    bg.addColorStop(0.35, "#dfbe76");
    bg.addColorStop(0.7, "#b38a3e");
    bg.addColorStop(1, "#8f6a28");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Brushed metallic micro-streaks
    ctx.fillStyle = "rgba(255,250,230,0.08)";
    for (let y = 0; y < h; y += 3) {
      ctx.fillRect(0, y, w, 1);
    }

    ctx.strokeStyle = "#3b2610";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.strokeStyle = "#4d3216";
    ctx.lineWidth = 3;
    ctx.strokeRect(19, 19, w - 38, h - 38);
    drawCornerRivets(ctx, w, h, 28, "#4d3216", 5);

    drawTypography(ctx, {
      titleColor: "#2b1a0c",
      subColor: "#462c14",
      titleShadow: "rgba(255,238,192,0.55)",
      shadowBlur: 1,
      shadowOffsetY: 1,
      fontFamily: SERIF_FONT,
      fontWeight: "700",
      maxTitleSize: 54,
      uppercase: true,
    });

    const emBg = em.createRadialGradient(w / 2, 90, 20, w / 2, 128, 270);
    emBg.addColorStop(0, "#e5be6a");
    emBg.addColorStop(1, "#6b4d1e");
    em.fillStyle = emBg;
    em.fillRect(0, 0, w, h);
    drawTypography(em, {
      titleColor: "#241509",
      subColor: "#3a2410",
      fontFamily: SERIF_FONT,
      fontWeight: "700",
      maxTitleSize: 54,
      uppercase: true,
    });
  }

  return { color: colCanvas, emissive: emCanvas };
}

function windowEmissiveForMood(style: WindowStyle, mood: DioramaMood, rainy: boolean): number {
  const isEvening = mood === "evening";
  const isMorning = mood === "morning";
  let base: number;
  if (isEvening) {
    base = 1.62;
  } else if (rainy) {
    base = 1.48;
  } else if (isMorning) {
    base = 0.28;
  } else {
    base = 0.78;
  }

  if (style === "pizza-oven") return base * 1.24;
  if (style === "pastry-vitrine") return base * 1.15;
  if (style === "seafood-counter") return base * 0.96;
  if (style === "wine-cellar") return base * 1.08;
  return base;
}

function signEmissiveForMood(style: SignStyle, mood: DioramaMood, rainy: boolean): number {
  const isEvening = mood === "evening";
  const isMorning = mood === "morning";

  if (style === "neon-trattoria") {
    if (isEvening) return 2.25;
    if (rainy) return 1.9;
    if (isMorning) return 0.52;
    return 1.15;
  }
  if (style === "modern-dark") {
    if (isEvening) return 1.75;
    if (rainy) return 1.5;
    if (isMorning) return 0.34;
    return 0.85;
  }
  if (style === "sky-pastry" || style === "sea-market" || style === "chalkboard") {
    if (isEvening) return 0.82;
    if (rainy) return 0.72;
    if (isMorning) return 0.14;
    return 0.36;
  }
  if (isEvening) return 1.02;
  if (rainy) return 0.86;
  if (isMorning) return 0.18;
  return 0.44;
}

const WALL_FALLBACK: Record<WallStyle, { color: number; roughness: number; metalness: number }> = {
  "neapolitan-ochre": { color: 0xdca965, roughness: 0.86, metalness: 0.02 },
  "pale-travertine": { color: 0xe6dcc8, roughness: 0.82, metalness: 0.02 },
  "terracotta-stucco": { color: 0xd27f59, roughness: 0.88, metalness: 0.02 },
  "modern-anthracite": { color: 0x2b2f36, roughness: 0.58, metalness: 0.16 },
  "azzurro-tile": { color: 0x268ac8, roughness: 0.34, metalness: 0.08 },
  "sky-plaster": { color: 0xc2d6e4, roughness: 0.82, metalness: 0.02 },
  "burgundy-stone": { color: 0x5c1d24, roughness: 0.42, metalness: 0.1 },
  "belle-epoque-cream": { color: 0xebe2ce, roughness: 0.78, metalness: 0.03 },
};

const AWNING_FALLBACK: Record<AwningStyle, number> = {
  "red-cream": 0xc8463e,
  "teal-cream": 0x346f75,
  "navy-white": 0x284066,
  "azzurro-white": 0x2c89c9,
  "slate-modern": 0x343a44,
  "crimson-solid": 0x8e1f26,
  "yellow-check": 0xf2c248,
};

const WINDOW_FALLBACK: Record<WindowStyle, { color: number; emissive: number }> = {
  "pizza-oven": { color: 0xffe2b0, emissive: 0xffa838 },
  "modern-dining": { color: 0xffdfad, emissive: 0xffb85c },
  "trattoria-warm": { color: 0xffe2aa, emissive: 0xffae44 },
  "majolica-tile": { color: 0xf4ecd6, emissive: 0xffd286 },
  "espresso-bar": { color: 0xf6dfc0, emissive: 0xffbe68 },
  "pastry-vitrine": { color: 0xfff5dd, emissive: 0xffe6b0 },
  "wine-cellar": { color: 0xe6b47e, emissive: 0xff9a38 },
  "seafood-counter": { color: 0xe6f6ff, emissive: 0xdaf2ff },
};

const SIGN_FALLBACK: Record<SignStyle, { color: number; roughness: number; metalness: number }> = {
  "heritage-green": { color: 0x163b28, roughness: 0.45, metalness: 0.14 },
  "modern-dark": { color: 0x1f2228, roughness: 0.42, metalness: 0.18 },
  "vintage-red": { color: 0x7e181f, roughness: 0.46, metalness: 0.12 },
  "burgundy-marble": { color: 0x4f171e, roughness: 0.36, metalness: 0.18 },
  "neon-trattoria": { color: 0x2a0e10, roughness: 0.48, metalness: 0.12 },
  "chalkboard": { color: 0x262c30, roughness: 0.88, metalness: 0.02 },
  "navy-steel": { color: 0x162b4a, roughness: 0.36, metalness: 0.32 },
  "belle-epoque": { color: 0xede2ca, roughness: 0.44, metalness: 0.16 },
  "sky-pastry": { color: 0x62a8d2, roughness: 0.5, metalness: 0.06 },
  "sea-market": { color: 0x187ec2, roughness: 0.44, metalness: 0.08 },
  "brass-plaque": { color: 0xc29a4e, roughness: 0.34, metalness: 0.55 },
};

export function createDioramaTextureAtlas(): DioramaTextureAtlas {
  let currentMood: DioramaMood = "golden";
  let currentRainy = false;
  let disposed = false;

  const textures: THREE.Texture[] = [];
  const wallCache = new Map<WallStyle, { mat: THREE.MeshStandardMaterial; baseRoughness: number }>();
  const awningCache = new Map<AwningStyle, THREE.MeshStandardMaterial>();
  const windowCache = new Map<WindowStyle, THREE.MeshStandardMaterial>();
  const signCache = new Map<string, { mat: THREE.MeshStandardMaterial; style: SignStyle }>();

  function wallMat(style: WallStyle): THREE.MeshStandardMaterial {
    const cached = wallCache.get(style);
    if (cached) return cached.mat;

    const spec = WALL_FALLBACK[style];
    const canvas = paintWallCanvas(style);
    const map = canvas ? configureTexture(canvas, true, textures) : null;
    const roughness = currentRainy ? Math.max(0.22, spec.roughness - 0.14) : spec.roughness;

    const mat = new THREE.MeshStandardMaterial({
      color: map ? 0xffffff : spec.color,
      map,
      roughness,
      metalness: spec.metalness,
    });
    wallCache.set(style, { mat, baseRoughness: spec.roughness });
    return mat;
  }

  function awningMat(style: AwningStyle): THREE.MeshStandardMaterial {
    const cached = awningCache.get(style);
    if (cached) return cached;

    const canvas = paintAwningCanvas(style);
    const map = canvas ? configureTexture(canvas, true, textures) : null;

    const mat = new THREE.MeshStandardMaterial({
      color: map ? 0xffffff : AWNING_FALLBACK[style],
      map,
      roughness: currentRainy ? 0.72 : 0.86,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    awningCache.set(style, mat);
    return mat;
  }

  function windowMat(style: WindowStyle): THREE.MeshStandardMaterial {
    const cached = windowCache.get(style);
    if (cached) return cached;

    const spec = WINDOW_FALLBACK[style];
    const canvases = paintWindowCanvases(style);
    const map = canvases ? configureTexture(canvases.color, false, textures) : null;
    const emissiveMap = canvases ? configureTexture(canvases.emissive, false, textures) : null;

    const mat = new THREE.MeshStandardMaterial({
      color: map ? 0xffffff : spec.color,
      map,
      emissive: new THREE.Color(emissiveMap ? 0xffffff : spec.emissive),
      emissiveMap,
      emissiveIntensity: windowEmissiveForMood(style, currentMood, currentRainy),
      roughness: 0.22,
      metalness: 0.12,
    });
    windowCache.set(style, mat);
    return mat;
  }

  function signMat(
    title: string,
    subtitle: string | undefined,
    style: SignStyle,
  ): THREE.MeshStandardMaterial {
    const key = `${style}|${title}|${subtitle ?? ""}`;
    const cached = signCache.get(key);
    if (cached) return cached.mat;

    const spec = SIGN_FALLBACK[style];
    const canvases = paintSignCanvases(title, subtitle, style);
    const map = canvases ? configureTexture(canvases.color, false, textures) : null;
    const emissiveMap = canvases ? configureTexture(canvases.emissive, false, textures) : null;

    const mat = new THREE.MeshStandardMaterial({
      color: map ? 0xffffff : spec.color,
      map,
      emissive: new THREE.Color(emissiveMap ? 0xffffff : spec.color),
      emissiveMap,
      emissiveIntensity: signEmissiveForMood(style, currentMood, currentRainy),
      roughness: spec.roughness,
      metalness: spec.metalness,
    });
    signCache.set(key, { mat, style });
    return mat;
  }

  function setMood(mood: DioramaMood, rainy: boolean): void {
    currentMood = mood;
    currentRainy = rainy;

    for (const [style, mat] of windowCache) {
      mat.emissiveIntensity = windowEmissiveForMood(style, mood, rainy);
    }
    for (const entry of signCache.values()) {
      entry.mat.emissiveIntensity = signEmissiveForMood(entry.style, mood, rainy);
    }
    for (const entry of wallCache.values()) {
      entry.mat.roughness = rainy ? Math.max(0.22, entry.baseRoughness - 0.14) : entry.baseRoughness;
    }
    for (const mat of awningCache.values()) {
      mat.roughness = rainy ? 0.72 : 0.86;
    }
  }

  function dispose(): void {
    if (disposed) return;
    disposed = true;

    for (const tex of textures) {
      tex.dispose();
    }
    textures.length = 0;

    for (const entry of wallCache.values()) {
      entry.mat.dispose();
    }
    wallCache.clear();

    for (const mat of awningCache.values()) {
      mat.dispose();
    }
    awningCache.clear();

    for (const mat of windowCache.values()) {
      mat.dispose();
    }
    windowCache.clear();

    for (const entry of signCache.values()) {
      entry.mat.dispose();
    }
    signCache.clear();
  }

  return {
    wallMat,
    awningMat,
    windowMat,
    signMat,
    setMood,
    dispose,
  };
}
