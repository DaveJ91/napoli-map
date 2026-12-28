import type { Spot } from "./spots";

export type LatLng = { lat: number; lng: number };

/** Great-circle distance in metres. */
export function haversineM(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

/** Walking minutes at about 4.5 km/h (75 m per minute), minimum 1. */
export function walkMinutes(metres: number): number {
  return Math.max(1, Math.round(metres / 75));
}

export function formatDistance(metres: number): string {
  if (metres < 950) return Math.round(metres / 10) * 10 + " m";
  return (metres / 1000).toFixed(1) + " km";
}

export function nearestOf<T extends LatLng>(from: LatLng, list: T[]): { item: T; metres: number } | null {
  let best: { item: T; metres: number } | null = null;
  for (const item of list) {
    const m = haversineM(from, item);
    if (!best || m < best.metres) best = { item, metres: m };
  }
  return best;
}

// ---------- Custom pins ----------
export type CustomCategory = "pizza" | "coffee" | "eats" | "sight";

export type CustomPin = {
  id: string;
  title: string;
  category: CustomCategory;
  lat: number;
  lng: number;
  note?: string;
  photo?: string;
  createdBy?: "david" | "ale";
};

export const CUSTOM_PINS_STORE_KEY = "napoli-map:customPins:v1";
export const CUSTOM_CATEGORIES: { id: CustomCategory; label: string }[] = [
  { id: "pizza", label: "Pizza" },
  { id: "coffee", label: "Coffee" },
  { id: "eats", label: "Eats" },
  { id: "sight", label: "Sight" },
];

export function isCustomCategory(v: unknown): v is CustomCategory {
  return v === "pizza" || v === "coffee" || v === "eats" || v === "sight";
}

export function loadCustomPins(): Record<string, CustomPin> {
  try {
    const raw = localStorage.getItem(CUSTOM_PINS_STORE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object") return parsed as Record<string, CustomPin>;
  } catch {
    /* storage unavailable */
  }
  return {};
}

export function saveCustomPinsLocal(pins: Record<string, CustomPin>) {
  try {
    localStorage.setItem(CUSTOM_PINS_STORE_KEY, JSON.stringify(pins));
  } catch {
    /* storage unavailable */
  }
}

export function customPinMapsUrl(p: CustomPin): string {
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(p.lat + "," + p.lng);
}

/** Compress an image file to a JPEG data URL, max 700px wide, quality 0.72. */
export async function compressPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("Could not read that photo."));
      i.src = url;
    });
    const scale = Math.min(1, 700 / Math.max(1, img.naturalWidth));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not process that photo.");
    ctx.fillStyle = "#fbf7f0";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    let q = 0.72;
    let out = canvas.toDataURL("image/jpeg", q);
    while (out.length > 170000 && q > 0.4) {
      q -= 0.08;
      out = canvas.toDataURL("image/jpeg", q);
    }
    if (out.length > 178000) throw new Error("That photo is too detailed to save. Try a smaller one.");
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Hammered-copper custom pin badge with a small plus, distinct from the spot pins. */
export function customPinSvg(): string {
  return (
    '<svg class="pin-svg custom-pin-svg" viewBox="0 0 32 42" aria-hidden="true">' +
    '<path d="M16 41C16 41 4.5 27.6 4.5 16.5a11.5 11.5 0 0 1 23 0C27.5 27.6 16 41 16 41Z" fill="#C76E3B" stroke="#7E3F1C" stroke-width="1.4"/>' +
    '<path d="M16 38.2C16 38.2 6.6 26.6 6.6 16.6a9.4 9.4 0 0 1 18.8 0c0 10-9.4 21.6-9.4 21.6Z" fill="none" stroke="#E8A06A" stroke-width="0.8" opacity="0.8"/>' +
    '<circle cx="16" cy="16.3" r="6.6" fill="#FBF4E6" stroke="#A85326" stroke-width="1"/>' +
    '<path d="M16 12.6v7.4M12.3 16.3h7.4" stroke="#A85326" stroke-width="1.9" stroke-linecap="round"/>' +
    "</svg>"
  );
}

// ---------- Weather (Open-Meteo) ----------
export type NaplesWeather = { temp: number; code: number; precipitation: number };

export function weatherLabel(code: number): string {
  if (code === 0) return "Clear";
  if (code === 1) return "Mostly clear";
  if (code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Fog";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 61 && code <= 67) return "Rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Showers";
  if (code >= 85 && code <= 86) return "Snow showers";
  if (code >= 95) return "Storm";
  return "Cloudy";
}

export function isRainyWeather(w: NaplesWeather): boolean {
  return w.precipitation > 0 || w.code >= 51;
}

export function isClearWeather(w: NaplesWeather): boolean {
  return w.code <= 1 && w.precipitation <= 0;
}

export async function fetchNaplesWeather(): Promise<NaplesWeather | null> {
  try {
    const res = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=40.8518&longitude=14.2681&current=temperature_2m,weather_code,precipitation",
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { current?: { temperature_2m?: number; weather_code?: number; precipitation?: number } };
    const c = data.current;
    if (!c || typeof c.temperature_2m !== "number" || typeof c.weather_code !== "number") return null;
    return { temp: c.temperature_2m, code: c.weather_code, precipitation: typeof c.precipitation === "number" ? c.precipitation : 0 };
  } catch {
    return null;
  }
}

export type { Spot };
