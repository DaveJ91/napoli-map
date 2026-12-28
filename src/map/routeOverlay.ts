import {
  LngLatBounds,
  Marker,
  type ExpressionSpecification,
  type Map as MLMap,
  type SkySpecification,
} from "maplibre-gl";
import type { LightingMood, Player, WalkRoute } from "../coupleFeatures";
import { GOLDEN_SKY, napoliStyle, overviewLayerColor } from "../mapStyle";
import { RUN_ROUTES } from "../runsAndTours";
import { SPOT_BY_ID, SPOTS, type Spot } from "../spots";
import { computeDayWalkSummary } from "./walkingRoutes";

export const TILT_3D = 55;
// Building hues for Rainy, Morning Espresso and Evening Lanterns lighting moods.
export const RAIN_BUILDING = "#B9AA98";
export const MORNING_BUILDING = "#EDE0CC";
export const EVENING_BUILDING = "#444B5C";

/** Procida "Island Detour", Ale's sunny-Sunday alternate plan. */
export const PROCIDA_IDS = ["molo_beverello", "corricella", "caracale"];
export const PROCIDA_STOPS: { id: string; n: number; time: string; label: string }[] = [
  { id: "molo_beverello", n: 1, time: "09:00", label: "Hydrofoil from Molo Beverello" },
  { id: "corricella", n: 2, time: "10:00", label: "Terra Murata & Marina Corricella" },
  { id: "caracale", n: 3, time: "12:30", label: "Caracalé seafood lunch" },
  { id: "molo_beverello", n: 4, time: "15:00", label: "Boat back to Naples" },
];

export const PROCIDA_STOP_BY_ID: ReadonlyMap<string, (typeof PROCIDA_STOPS)[number]> = new Map(
  PROCIDA_STOPS.map((p) => [p.id, p]),
);

export function isMobile(): boolean {
  return window.innerWidth < 760;
}

export function zoomForSpan(map: MLMap, span: number, lat: number): number {
  const w = map.getContainer().clientWidth || 800;
  const mpp0 = 156543.03392 * Math.cos((lat * Math.PI) / 180);
  return Math.max(9, Math.min(17.5, Math.log2((mpp0 * w) / span)));
}

// "All Napoli" frames the city spots (with room for pins and labels) so the view stays close enough for 3D buildings.
export function fitAllSpots(map: MLMap, animate: boolean, pitch: number, bearing: number): void {
  const b = new LngLatBounds();
  for (const s of SPOTS) if (!s.dayTrip && !s.regional) b.extend([s.lng, s.lat]);
  const mobile = isMobile();
  map.fitBounds(b, {
    padding: mobile
      ? { top: 176, bottom: 40, left: 22, right: 22 }
      : { top: 150, bottom: 50, left: 60, right: 70 },
    pitch,
    bearing,
    maxZoom: 15.2,
    duration: animate ? 1800 : 0,
    essential: true,
  });
}

// Editorial serif area names drawn as HTML labels, because the free glyph
// server only offers Noto Sans. Positions are label anchors, not spot data.
const AREA_LABELS: { name: string; lng: number; lat: number; kind: "area" | "street" }[] = [
  { name: "Centro Storico", lng: 14.2596, lat: 40.8518, kind: "area" },
  { name: "Quartieri Spagnoli", lng: 14.2462, lat: 40.8418, kind: "area" },
  { name: "Vomero", lng: 14.2305, lat: 40.8462, kind: "area" },
  { name: "Chiaia", lng: 14.2385, lat: 40.8338, kind: "area" },
  { name: "Santa Lucia", lng: 14.2538, lat: 40.8306, kind: "area" },
  { name: "Lungomare", lng: 14.2405, lat: 40.8296, kind: "area" },
  { name: "Spaccanapoli", lng: 14.2535, lat: 40.8479, kind: "street" },
];

export function addAreaLabels(map: MLMap): void {
  for (const a of AREA_LABELS) {
    const el = document.createElement("div");
    el.className = "area-label area-label-" + a.kind;
    el.textContent = a.name;
    el.setAttribute("aria-hidden", "true");
    new Marker({ element: el, anchor: "center", pitchAlignment: "viewport", rotationAlignment: "viewport" })
      .setLngLat([a.lng, a.lat])
      .addTo(map);
  }
}

const MORNING_SKY: SkySpecification = {
  "sky-color": "#6EAAD6",
  "sky-horizon-blend": 0.58,
  "horizon-color": "#E9F1F2",
  "horizon-fog-blend": 0.75,
  "fog-color": "#F3EFE4",
  "fog-ground-blend": 0.68,
};

const EVENING_SKY: SkySpecification = {
  "sky-color": "#111A30",
  "sky-horizon-blend": 0.62,
  "horizon-color": "#2C3B5E",
  "horizon-fog-blend": 0.78,
  "fog-color": "#1E283D",
  "fog-ground-blend": 0.58,
};

const EVENING_RAIN_SKY: SkySpecification = {
  "sky-color": "#141D2D",
  "sky-horizon-blend": 0.68,
  "horizon-color": "#28364A",
  "horizon-fog-blend": 0.84,
  "fog-color": "#1D2634",
  "fog-ground-blend": 0.46,
};

const RAINY_SKY: SkySpecification = {
  "sky-color": "#7E949E",
  "sky-horizon-blend": 0.72,
  "horizon-color": "#BCC9CC",
  "horizon-fog-blend": 0.85,
  "fog-color": "#CBD4D4",
  "fog-ground-blend": 0.44,
};

function shadowOpacity(peak: number): ExpressionSpecification {
  return ["interpolate", ["linear"], ["zoom"], 13.5, 0, 15.5, peak];
}

export function applyMapAtmosphere(map: MLMap, mood: LightingMood, rainy: boolean): void {
  const setPaint = (layer: string, prop: string, value: unknown) => {
    if (map.getLayer(layer)) map.setPaintProperty(layer, prop as never, value as never);
  };
  const restoreOriginal = (layerId: string, prop: string) => {
    const st = napoliStyle.layers.find((l) => l.id === layerId);
    if (st && "paint" in st && st.paint && prop in st.paint) {
      setPaint(layerId, prop, (st.paint as Record<string, unknown>)[prop]);
    }
  };
  if (mood === "evening") {
    map.setSky(rainy ? EVENING_RAIN_SKY : EVENING_SKY);
    map.setLight({ anchor: "map", color: "#8BA3C7", intensity: 0.3, position: [1.25, 210, 48] });
    setPaint("background", "background-color", rainy ? "#222731" : "#272B36");
    setPaint("landuse-built", "fill-color", "#2E3340");
    setPaint("piazza", "fill-color", "#353B49");
    setPaint("park", "fill-color", "#253738");
    setPaint("landcover-green", "fill-color", "#233436");
    setPaint("road-major", "line-color", "#3C4252");
    setPaint("road-minor", "line-color", "#363C4B");
    setPaint("lane-footway", "line-color", "#323846");
    setPaint("water", "fill-color", "#142B38");
    setPaint("shore-deep-band", "line-color", "#173242");
    setPaint("shore-shallow", "line-color", "#1E3F50");
    setPaint("shore-shallow-wide", "line-color", "#193544");
    setPaint("shore-edge", "line-color", "#384A5C");
    setPaint("pier", "fill-color", "#343B4B");
    setPaint("pier-outline", "line-color", "#4F5D73");
    setPaint("pier-line", "line-color", "#343B4B");
    setPaint("building-shadow", "fill-color", "#0B101A");
    setPaint("building-shadow", "fill-opacity", shadowOpacity(0.32));
    setPaint("building-shadow", "fill-translate", [2, 3.5]);
    setPaint("building-3d", "fill-extrusion-color", EVENING_BUILDING);
    setPaint("building-3d-overview", "fill-extrusion-color", EVENING_BUILDING);
    return;
  }

  restoreOriginal("landuse-built", "fill-color");
  restoreOriginal("piazza", "fill-color");
  restoreOriginal("park", "fill-color");
  restoreOriginal("landcover-green", "fill-color");
  restoreOriginal("road-major", "line-color");
  restoreOriginal("road-minor", "line-color");
  restoreOriginal("lane-footway", "line-color");
  restoreOriginal("shore-deep-band", "line-color");
  restoreOriginal("shore-shallow", "line-color");
  restoreOriginal("shore-shallow-wide", "line-color");
  restoreOriginal("shore-edge", "line-color");
  restoreOriginal("pier", "fill-color");
  restoreOriginal("pier-outline", "line-color");
  restoreOriginal("pier-line", "line-color");

  if (rainy) {
    map.setSky(RAINY_SKY);
    map.setLight({ anchor: "map", color: "#D6DEE3", intensity: 0.3, position: [1.3, 200, 62] });
    setPaint("background", "background-color", "#DCD8CC");
    setPaint("water", "fill-color", "#3F6F76");
    setPaint("building-shadow", "fill-color", "#4B555B");
    setPaint("building-shadow", "fill-opacity", shadowOpacity(0.06));
    setPaint("building-shadow", "fill-translate", [1.5, 2.5]);
    setPaint("building-3d", "fill-extrusion-color", RAIN_BUILDING);
    setPaint("building-3d-overview", "fill-extrusion-color", RAIN_BUILDING);
  } else if (mood === "morning") {
    map.setSky(MORNING_SKY);
    map.setLight({ anchor: "map", color: "#FFF7E8", intensity: 0.52, position: [1.1, 125, 42] });
    setPaint("background", "background-color", "#F1E9DB");
    setPaint("water", "fill-color", "#357B82");
    setPaint("building-shadow", "fill-color", "#6B5744");
    setPaint("building-shadow", "fill-opacity", shadowOpacity(0.14));
    setPaint("building-shadow", "fill-translate", [-2.5, 3.5]);
    setPaint("building-3d", "fill-extrusion-color", MORNING_BUILDING);
    setPaint("building-3d-overview", "fill-extrusion-color", MORNING_BUILDING);
  } else {
    map.setSky(GOLDEN_SKY);
    map.setLight({ anchor: "map", color: "#FFD9A6", intensity: 0.54, position: [1.15, 242, 26] });
    setPaint("background", "background-color", "#EADFCC");
    restoreOriginal("water", "fill-color");
    setPaint("building-shadow", "fill-color", "#5A3D28");
    setPaint("building-shadow", "fill-opacity", shadowOpacity(0.16));
    setPaint("building-shadow", "fill-translate", [3.5, 4]);
    restoreOriginal("building-3d", "fill-extrusion-color");
    setPaint("building-3d-overview", "fill-extrusion-color", overviewLayerColor);
  }
}

export type RouteOverlay = {
  svg: SVGSVGElement;
  dayCasing: SVGPathElement;
  dayLine: SVGPathElement;
  ferryCasing: SVGPathElement;
  ferryLine: SVGPathElement;
  walk: Record<Player, { glow: SVGPathElement; line: SVGPathElement }>;
  runs: { id: string; color: string; coords: [number, number][]; casing: SVGPathElement; line: SVGPathElement }[];
};

function makePath(svg: SVGSVGElement, cls: string): SVGPathElement {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("class", cls);
  svg.appendChild(path);
  return path;
}

/**
 * Route overlay sits inside the map container, above the canvas but before the markers,
 * so pins and labels stay on top of the dashed lines. Element refs are cached once to
 * avoid DOM queries on every 60fps MapLibre render frame.
 */
export function createRouteOverlay(map: MLMap): RouteOverlay {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "day-route");
  svg.setAttribute("aria-hidden", "true");

  const walk: RouteOverlay["walk"] = {
    david: {
      glow: makePath(svg, "walk-route-david-glow"),
      line: makePath(svg, "walk-route-david"),
    },
    ale: {
      glow: makePath(svg, "walk-route-ale-glow"),
      line: makePath(svg, "walk-route-ale"),
    },
  };
  const dayCasing = makePath(svg, "day-route-casing");
  const dayLine = makePath(svg, "day-route-line");
  const ferryCasing = makePath(svg, "ferry-route-casing");
  const ferryLine = makePath(svg, "ferry-route-line");
  const runs = RUN_ROUTES.map((r) => {
    const casing = makePath(svg, `run-route-${r.id}-casing`);
    const line = makePath(svg, `run-route-${r.id}-line`);
    line.style.stroke = r.color;
    return { id: r.id, color: r.color, coords: r.coords, casing, line };
  });

  const firstMarker = map.getContainer().querySelector(".maplibregl-marker");
  if (firstMarker?.parentElement) firstMarker.parentElement.insertBefore(svg, firstMarker);
  else map.getContainer().appendChild(svg);

  return { svg, dayCasing, dayLine, ferryCasing, ferryLine, walk, runs };
}

export type RouteRenderState = {
  routeStops: Spot[];
  routes: Partial<Record<Player, WalkRoute>>;
  showRoutes: boolean;
  procida: boolean;
  activeRunIds: string[];
};

type DayPolylineCache = {
  stopsRef: Spot[];
  key: string;
  polyline: [number, number][];
};

const dayPolylineCache = new WeakMap<RouteOverlay, DayPolylineCache>();

function stopsKey(stops: Spot[]): string {
  let k = "";
  for (let i = 0; i < stops.length; i++) {
    const s = stops[i];
    if (i > 0) k += "|";
    k += `${s.id}:${s.lng},${s.lat}`;
  }
  return k;
}

function getCachedDayPolyline(overlay: RouteOverlay, routeStops: Spot[]): [number, number][] {
  if (routeStops.length <= 1) return [];
  const cached = dayPolylineCache.get(overlay);
  if (cached && cached.stopsRef === routeStops) {
    return cached.polyline;
  }
  const key = stopsKey(routeStops);
  if (cached && cached.key === key) {
    cached.stopsRef = routeStops;
    return cached.polyline;
  }
  const polyline = computeDayWalkSummary(routeStops).polyline;
  dayPolylineCache.set(overlay, { stopsRef: routeStops, key, polyline });
  return polyline;
}

function projectPolylineToPath(map: MLMap, coords: [number, number][]): string {
  if (coords.length < 2) return "";
  let d = "";
  for (let i = 0; i < coords.length; i++) {
    const p = map.project(coords[i]);
    d += (i === 0 ? "M" : " L") + p.x.toFixed(1) + " " + p.y.toFixed(1);
  }
  return d;
}

export function renderRouteOverlay(map: MLMap, overlay: RouteOverlay, state: RouteRenderState): void {
  const dayPolyline = getCachedDayPolyline(overlay, state.routeStops);
  const dayD = projectPolylineToPath(map, dayPolyline);
  overlay.dayCasing.setAttribute("d", dayD);
  overlay.dayLine.setAttribute("d", dayD);

  for (const who of ["david", "ale"] as Player[]) {
    const rt = state.showRoutes ? state.routes[who] : undefined;
    let walkD = "";
    if (rt && rt.points.length >= 2) {
      walkD = rt.points
        .map((pt, i) => {
          const p = map.project([pt.lng, pt.lat]);
          return (i ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1);
        })
        .join(" ");
    }
    overlay.walk[who].glow.setAttribute("d", walkD);
    overlay.walk[who].line.setAttribute("d", walkD);
  }

  let ferryD = "";
  if (state.procida) {
    const molo = SPOT_BY_ID.get("molo_beverello");
    const corr = SPOT_BY_ID.get("corricella");
    const cara = SPOT_BY_ID.get("caracale");
    if (molo && corr && cara) {
      const a = map.project([molo.lng, molo.lat]);
      const b = map.project([corr.lng, corr.lat]);
      const c = map.project([cara.lng, cara.lat]);
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      let nx = -dy / len;
      let ny = dx / len;
      if (ny < 0) {
        nx = -nx;
        ny = -ny;
      }
      const bow = len * 0.16;
      ferryD =
        "M" + a.x.toFixed(1) + " " + a.y.toFixed(1) +
        "Q" + (mx + nx * bow).toFixed(1) + " " + (my + ny * bow).toFixed(1) + " " + b.x.toFixed(1) + " " + b.y.toFixed(1) +
        "L" + c.x.toFixed(1) + " " + c.y.toFixed(1);
    }
  }
  overlay.ferryCasing.setAttribute("d", ferryD);
  overlay.ferryLine.setAttribute("d", ferryD);

  const activeSet = state.activeRunIds.length ? new Set(state.activeRunIds) : null;
  for (const r of overlay.runs) {
    let dStr = "";
    if (activeSet?.has(r.id) && r.coords.length >= 2) {
      dStr = r.coords
        .map(([lng, lat], i) => {
          const p = map.project([lng, lat]);
          return (i ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1);
        })
        .join(" ");
    }
    r.casing.setAttribute("d", dStr);
    r.line.setAttribute("d", dStr);
  }
}

/** Alias for renderRouteOverlay for callers referencing syncRouteOverlay. */
export const syncRouteOverlay = renderRouteOverlay;
