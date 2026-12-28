import type { Spot, TripDay } from "./spots";

export type Player = "david" | "ale";
export type LightingMood = "morning" | "golden" | "evening";

export type SpotRecord = {
  visited?: boolean;
  day?: TripDay;
  davidScore?: number;
  aleScore?: number;
  davidTag?: string;
  aleTag?: string;
  polaroidPhoto?: string;
  polaroidNote?: string;
  polaroidBy?: Player;
};

export const ALL_QUEST_IDS = [
  "pedamentina",
  "maradona",
  "espresso",
  "ricciaFrolla",
  "lego",
  "lungomare_sunrise_5k",
  "beat_the_funicular",
  "capodimonte_woodland_run",
  "break_out_of_naples_english",
  "daily_step_gelato_duel",
  "sleep_score_coffee_bet",
  "quest_caffe_sospeso",
  "quest_cornicello",
  "quest_board_game",
  "quest_cioccolata_calda",
  "quest_scarpetta",
  "quest_banksy_hunt",
  "quest_build_mini_napoli",
  "quest_protein_day",
] as const;

export type QuestId = (typeof ALL_QUEST_IDS)[number];
export type Quests = QuestState;

export type QuestState = Partial<Record<QuestId, boolean>>;

export type MiniQuest = {
  id: QuestId;
  title: string;
  detail: string;
  spotId?: string;
};

export const MINI_QUESTS: MiniQuest[] = [
  {
    id: "pedamentina",
    title: "400+ Pedamentina steps",
    detail: "Walk down from Castel Sant'Elmo after sunset",
    spotId: "elmo",
  },
  {
    id: "maradona",
    title: "Restored Maradona mural",
    detail: "Largo Maradona in Quartieri Spagnoli",
    spotId: "maradona",
  },
  {
    id: "espresso",
    title: "Passalacqua vs Diaz espresso showdown",
    detail: "Classic counter shot vs single-origin",
    spotId: "diaz",
  },
  {
    id: "ricciaFrolla",
    title: "Riccia vs Frolla",
    detail: "Hot sfogliatelle taste test at Attanasio",
    spotId: "attanasio",
  },
  {
    id: "lego",
    title: "LEGO Store Vomero",
    detail: "Via Alessandro Scarlatti 110",
    spotId: "lego",
  },
];

export type WalkPoint = { lat: number; lng: number };

export type WalkRoute = {
  points: WalkPoint[];
  totalKm: number;
  fileName: string;
};

export function isPlayer(v: unknown): v is Player {
  return v === "david" || v === "ale";
}

export function isLightingMood(v: unknown): v is LightingMood {
  return v === "morning" || v === "golden" || v === "evening";
}

export function playerLabel(p: Player): string {
  return p === "david" ? "David" : "Ale";
}

export function playerAvatar(p: Player): string {
  const base = import.meta.env.BASE_URL;
  return p === "david" ? `${base}avatars/david.jpg` : `${base}avatars/ale.jpg`;
}

const PASTRY_SPOT_IDS = new Set(["attanasio", "poppella", "esterina"]);

export function quickTagsForSpot(spot: Spot): string[] {
  if (PASTRY_SPOT_IDS.has(spot.id)) {
    return ["Riccia", "Frolla", "Best Pastry", "Must Return"];
  }
  switch (spot.cat) {
    case "Pizza":
      return ["Best Margherita", "Best Fried", "Best Crust", "Must Return"];
    case "Coffee":
      return ["Best Espresso", "Best Tiramisu", "Must Return"];
    case "Gelato":
      return ["Best Gelato", "Creamiest", "Top Flavour", "Must Return"];
    case "Markets":
      return ["Best Mango", "Fresh Citrus", "Great Vibe", "Must Return"];
    case "Wine":
      return ["Best Wine", "Best Prosciutto", "Top Board", "Must Return"];
    case "Spas":
      return ["Most Relaxing", "Best Sauna", "Thermal Bliss", "Must Return"];
    case "Viewpoints":
      return ["Best View", "Golden Hour", "Top Selfie", "Must Return"];
    case "Eats":
      return ["Best Pasta", "Best Pastry", "Hidden Gem", "Must Return"];
    case "Sights":
      return ["Best View", "Unforgettable", "Hidden Gem", "Must Return"];
  }
}

export type ChampionEntry = {
  spot: Spot;
  davidScore: number;
  aleScore: number;
  avg: number;
  davidTag?: string;
  aleTag?: string;
};

export type NapoliChampions = {
  overall: ChampionEntry | null;
  pizza: ChampionEntry | null;
  coffee: ChampionEntry | null;
  eats: ChampionEntry | null;
  leaderboard: ChampionEntry[];
};

export function computeChampions(
  records: Record<string, SpotRecord>,
  spots: Spot[],
): NapoliChampions {
  const revealed: ChampionEntry[] = [];
  for (const spot of spots) {
    const rec = records[spot.id];
    if (
      rec &&
      typeof rec.davidScore === "number" &&
      typeof rec.aleScore === "number" &&
      rec.davidScore >= 1 &&
      rec.aleScore >= 1
    ) {
      revealed.push({
        spot,
        davidScore: rec.davidScore,
        aleScore: rec.aleScore,
        avg: Math.round(((rec.davidScore + rec.aleScore) / 2) * 10) / 10,
        davidTag: rec.davidTag,
        aleTag: rec.aleTag,
      });
    }
  }

  revealed.sort((a, b) => b.avg - a.avg || a.spot.name.localeCompare(b.spot.name));

  return {
    overall: revealed[0] ?? null,
    pizza: revealed.find((e) => e.spot.cat === "Pizza") ?? null,
    coffee: revealed.find((e) => e.spot.cat === "Coffee") ?? null,
    eats: revealed.find((e) => e.spot.cat === "Eats") ?? null,
    leaderboard: revealed,
  };
}

/**
 * Mid-January Naples sunset is ~17:00 CET (Europe/Rome).
 * Shows a live countdown when before 17:00 Naples time, otherwise golden-hour time.
 */
export function getNaplesSunsetLabel(now = new Date()): { text: string; isCountdown: boolean } {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Rome",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);
    const h = Number(parts.find((p) => p.type === "hour")?.value ?? 17);
    const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
    const minsNow = h * 60 + m;
    const sunsetMins = 17 * 60;
    if (minsNow >= 5 * 60 && minsNow < sunsetMins) {
      const diff = sunsetMins - minsNow;
      const dh = Math.floor(diff / 60);
      const dm = diff % 60;
      const span = dh > 0 ? `${dh}h ${dm}m` : `${dm}m`;
      return { text: `Sunset in ${span} · 17:00 CET`, isCountdown: true };
    }
  } catch {
    /* fallback below */
  }
  return { text: "Golden hour ~17:00 CET", isCountdown: false };
}

/**
 * Compress and center-crop a photo client-side into a JPEG data URL
 * guaranteed to fit inside Firestore's 180,000 char rule limit.
 */
export async function compressPolaroidImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read image file."));
      el.src = url;
    });

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) throw new Error("Empty image.");

    // Warm Polaroid 4:3 crop centered on the frame, max 640px wide
    const targetRatio = 4 / 3;
    const srcRatio = srcW / srcH;
    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;
    if (srcRatio > targetRatio) {
      sw = Math.round(srcH * targetRatio);
      sx = Math.round((srcW - sw) / 2);
    } else if (srcRatio < targetRatio) {
      sh = Math.round(srcW / targetRatio);
      sy = Math.round((srcH - sh) / 2);
    }

    const outW = Math.min(640, sw);
    const outH = Math.round(outW / targetRatio);
    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable.");

    ctx.fillStyle = "#F6F0E4";
    ctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

    for (const q of [0.78, 0.64, 0.5, 0.38]) {
      const dataUrl = canvas.toDataURL("image/jpeg", q);
      if (dataUrl.length <= 170000) return dataUrl;
    }

    // Final fallback: slightly smaller dimensions
    canvas.width = 480;
    canvas.height = 360;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 480, 360);
    return canvas.toDataURL("image/jpeg", 0.55);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function haversineKm(a: WalkPoint, b: WalkPoint): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function perpDistance(p: WalkPoint, a: WalkPoint, b: WalkPoint): number {
  const dx = b.lng - a.lng;
  const dy = b.lat - a.lat;
  if (dx === 0 && dy === 0) {
    return Math.hypot(p.lng - a.lng, p.lat - a.lat);
  }
  const t = Math.max(
    0,
    Math.min(1, ((p.lng - a.lng) * dx + (p.lat - a.lat) * dy) / (dx * dx + dy * dy)),
  );
  return Math.hypot(p.lng - (a.lng + t * dx), p.lat - (a.lat + t * dy));
}

function douglasPeucker(pts: WalkPoint[], epsilon: number): WalkPoint[] {
  if (pts.length <= 2) return pts;
  let maxDist = 0;
  let index = 0;
  const end = pts.length - 1;
  for (let i = 1; i < end; i++) {
    const d = perpDistance(pts[i], pts[0], pts[end]);
    if (d > maxDist) {
      maxDist = d;
      index = i;
    }
  }
  if (maxDist > epsilon) {
    const left = douglasPeucker(pts.slice(0, index + 1), epsilon);
    const right = douglasPeucker(pts.slice(index), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [pts[0], pts[end]];
}

/**
 * Parse a Garmin Connect (or standard) GPX XML file client-side, compute exact
 * Haversine distance on raw trackpoints, and simplify to <= 600 points for Firestore.
 */
export function parseGpx(xmlText: string, fileName: string): WalkRoute {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, "application/xml");
  if (doc.querySelector("parsererror")) {
    throw new Error("Could not parse GPX file.");
  }

  let nodes = Array.from(doc.getElementsByTagName("trkpt"));
  if (nodes.length < 2) {
    nodes = Array.from(doc.getElementsByTagName("rtept"));
  }
  const raw: WalkPoint[] = [];
  for (const el of nodes) {
    const lat = Number(el.getAttribute("lat"));
    const lng = Number(el.getAttribute("lon"));
    if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      raw.push({ lat, lng });
    }
  }

  if (raw.length < 2) {
    throw new Error("No track points found in this GPX file.");
  }

  let totalKm = 0;
  for (let i = 1; i < raw.length; i++) {
    totalKm += haversineKm(raw[i - 1], raw[i]);
  }

  let simplified = raw;
  let eps = 0.00004; // ~4m
  while (simplified.length > 600 && eps < 0.01) {
    simplified = douglasPeucker(raw, eps);
    eps *= 1.65;
  }
  if (simplified.length > 600) {
    const step = (simplified.length - 1) / 599;
    const sampled: WalkPoint[] = [];
    for (let i = 0; i < 600; i++) {
      sampled.push(simplified[Math.round(i * step)]);
    }
    simplified = sampled;
  }

  const rounded = simplified.map((p) => ({
    lat: Math.round(p.lat * 100000) / 100000,
    lng: Math.round(p.lng * 100000) / 100000,
  }));

  return {
    points: rounded,
    totalKm: Math.round(totalKm * 100) / 100,
    fileName: fileName.slice(0, 110) || "napoli-walk.gpx",
  };
}
