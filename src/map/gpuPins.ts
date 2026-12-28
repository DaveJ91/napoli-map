import {
  Marker,
  type GeoJSONSource,
  type Map as MLMap,
  type MapLayerMouseEvent,
} from "maplibre-gl";
import type { LightingMood } from "../coupleFeatures";
import { pinSvg } from "../pinIcons";
import { SPOTS, type Cat, type Spot, type TripDay } from "../spots";
import type { LayerToggles } from "../components/ExploreDrawer";
import type { DayFilter } from "../components/TopBar";
import { PROCIDA_STOP_BY_ID } from "./routeOverlay";

export const GPU_PINS_SOURCE_ID = "spots-gpu";
export const GPU_DAY_RING_LAYER_ID = "spots-day-ring";
export const GPU_PINS_LAYER_ID = "spots-pins";
export const GPU_BADGE_LAYER_ID = "spots-stop-badge";

const SPRITE_DPR = 2;
const PIN_W = 44;
const PIN_H = 48;
const PIN_OFFSET_X = 6;
const PIN_OFFSET_Y = 6;

const BADGE_SIZE = 22;

type PinKind =
  | "pizza"
  | "coffee"
  | "gelato"
  | "eats"
  | "markets"
  | "wine"
  | "spas"
  | "viewpoints"
  | "sights"
  | "vesuvius"
  | "lego";

const ALL_PIN_KINDS: PinKind[] = [
  "pizza",
  "coffee",
  "gelato",
  "eats",
  "markets",
  "wine",
  "spas",
  "viewpoints",
  "sights",
  "vesuvius",
  "lego",
];

export type GpuPinsCallbacks = {
  onSelect: (spotId: string) => void;
  onHover: (spotId: string | null) => void;
  isDropMode: () => boolean;
};

export type GpuPinsState = {
  filter: "All" | Cat;
  selected: string | null;
  visited: Record<string, boolean>;
  dayFilter: DayFilter;
  rainy: boolean;
  mood: LightingMood;
  procida: boolean;
  layers: LayerToggles;
  dayOf: (id: string) => TripDay | undefined;
  plannedDay: (id: string) => TripDay | undefined;
  stopsForDay: (day: TripDay) => Spot[];
};

type GpuPinFeature = {
  type: "Feature";
  geometry: {
    type: "Point";
    coordinates: [number, number];
  };
  properties: {
    id: string;
    name: string;
    cat: Cat;
    icon: string;
    opacity: number;
    labelOpacity: number;
    selected: boolean;
    dayMatch: boolean;
    procidaStop: boolean;
    rainPromoted: boolean;
    rainIndoor: boolean;
    stopLabel: string;
    badgeIcon: string;
    sortKey: number;
  };
};

type GpuPinCollection = {
  type: "FeatureCollection";
  features: GpuPinFeature[];
};

type GpuPinsController = {
  callbacks: GpuPinsCallbacks;
  hoveredId: string | null;
  selectedMarker: Marker | null;
  selectedId: string | null;
  lastMood: LightingMood | null;
  cleanup: () => void;
};

const controllers = new WeakMap<MLMap, GpuPinsController>();

function spotPinKind(spot: Spot): PinKind {
  if (spot.id === "lego") return "lego";
  if (spot.id === "vesuvius") return "vesuvius";
  switch (spot.cat) {
    case "Pizza":
      return "pizza";
    case "Coffee":
      return "coffee";
    case "Gelato":
      return "gelato";
    case "Eats":
      return "eats";
    case "Markets":
      return "markets";
    case "Wine":
      return "wine";
    case "Spas":
      return "spas";
    case "Viewpoints":
      return "viewpoints";
    default:
      return "sights";
  }
}

function spriteId(kind: PinKind, visited: boolean, rainClosed: boolean): string {
  if (kind === "vesuvius" && rainClosed) {
    return visited ? "pin-vesuvius-visited-rain" : "pin-vesuvius-rain";
  }
  return visited ? `pin-${kind}-visited` : `pin-${kind}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawStem(ctx: CanvasRenderingContext2D, startY: number, color: string, width = 2.8): void {
  ctx.save();
  ctx.strokeStyle = "#FBF7F0";
  ctx.lineWidth = width + 1.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(16, startY);
  ctx.lineTo(16, 41.2);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(16, startY);
  ctx.lineTo(16, 41.2);
  ctx.stroke();
  ctx.restore();
}

function drawGroundGlow(ctx: CanvasRenderingContext2D, kind: PinKind, visited: boolean): void {
  ctx.save();
  const cx = PIN_W / 2;
  const cy = PIN_H - 1.6;

  // Warm ambient ground glow centered at the pin tip
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, 0.36);
  const grad = ctx.createRadialGradient(0, 0, 0.5, 0, 0, 14);
  const alphaScale = visited ? 0.52 : 1;
  if (kind === "lego") {
    grad.addColorStop(0, `rgba(255, 130, 110, ${0.85 * alphaScale})`);
    grad.addColorStop(0.45, `rgba(209, 43, 43, ${0.42 * alphaScale})`);
    grad.addColorStop(1, "rgba(184, 29, 29, 0)");
  } else if (kind === "spas") {
    grad.addColorStop(0, `rgba(130, 210, 212, ${0.82 * alphaScale})`);
    grad.addColorStop(0.45, `rgba(47, 109, 114, ${0.42 * alphaScale})`);
    grad.addColorStop(1, "rgba(47, 109, 114, 0)");
  } else {
    grad.addColorStop(0, `rgba(255, 198, 140, ${0.88 * alphaScale})`);
    grad.addColorStop(0.45, `rgba(228, 149, 95, ${0.45 * alphaScale})`);
    grad.addColorStop(1, "rgba(199, 110, 59, 0)");
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Tight dark contact shadow under tip
  ctx.save();
  ctx.translate(cx, cy + 0.4);
  ctx.scale(1, 0.36);
  const shadowGrad = ctx.createRadialGradient(0, 0, 0.2, 0, 0, 6);
  shadowGrad.addColorStop(0, "rgba(59, 38, 24, 0.44)");
  shadowGrad.addColorStop(1, "rgba(59, 38, 24, 0)");
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawPinShape(ctx: CanvasRenderingContext2D, kind: PinKind, rainClosed: boolean): void {
  switch (kind) {
    case "pizza": {
      drawStem(ctx, 32.5, "#A85326");
      ctx.beginPath();
      ctx.moveTo(4.2, 11.4);
      ctx.quadraticCurveTo(16, 4.8, 27.8, 11.4);
      ctx.lineTo(16, 33.4);
      ctx.closePath();
      ctx.fillStyle = "#C95932";
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#FBF7F0";
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(7.2, 13.4);
      ctx.quadraticCurveTo(16, 9.2, 24.8, 13.4);
      ctx.lineTo(16, 30.2);
      ctx.closePath();
      ctx.fillStyle = "#FBF2DE";
      ctx.fill();

      const crustGrad = ctx.createLinearGradient(4, 6, 28, 13);
      crustGrad.addColorStop(0, "#E59A5C");
      crustGrad.addColorStop(1, "#B85C2B");
      ctx.beginPath();
      ctx.moveTo(4.4, 11.4);
      ctx.quadraticCurveTo(16, 4.8, 27.6, 11.4);
      ctx.strokeStyle = crustGrad;
      ctx.lineWidth = 4.4;
      ctx.lineCap = "round";
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(5.6, 10.6);
      ctx.quadraticCurveTo(16, 5.0, 26.4, 10.6);
      ctx.strokeStyle = "rgba(246, 200, 148, 0.85)";
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.fillStyle = "#C7542E";
      for (const [x, y, r] of [
        [12.6, 16.4, 1.9],
        [19.5, 16.8, 1.7],
        [15.8, 23.4, 1.7],
      ]) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(16.3, 19.1);
      ctx.rotate((-24 * Math.PI) / 180);
      ctx.fillStyle = "#638756";
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.2, 1.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }
    case "coffee": {
      drawStem(ctx, 31.5, "#A85326");
      // Steam wisps
      for (const [stroke, width] of [
        ["rgba(251, 246, 236, 0.95)", 1.7],
        ["rgba(199, 110, 59, 0.85)", 0.95],
      ] as [string, number][]) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        for (const [x, topY] of [
          [12.3, 7.3],
          [16.2, 6.4],
          [20.0, 8.0],
        ]) {
          ctx.beginPath();
          ctx.moveTo(x, 11.4);
          ctx.bezierCurveTo(x - 1.2, 10.0, x + 1.1, 8.9, x - 0.1, topY);
          ctx.stroke();
        }
      }
      // Cup handle
      for (const [stroke, width] of [
        ["#FBF7F0", 3.4],
        ["#C76E3B", 1.8],
      ] as [string, number][]) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(22.2, 17.2);
        ctx.lineTo(24.2, 17.2);
        ctx.arc(24.2, 20.0, 2.8, -Math.PI / 2, Math.PI / 2);
        ctx.lineTo(21.8, 22.8);
        ctx.stroke();
      }
      // Saucer
      ctx.beginPath();
      ctx.ellipse(15.8, 29.4, 11.2, 3.1, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#C76E3B";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#FBF7F0";
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(15.8, 28.8, 8.2, 1.7, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(228, 149, 95, 0.72)";
      ctx.fill();

      // Cup body
      ctx.beginPath();
      ctx.moveTo(7.6, 15.6);
      ctx.lineTo(22.8, 15.6);
      ctx.lineTo(22.8, 22.2);
      ctx.arc(15.2, 22.2, 7.6, 0, Math.PI);
      ctx.closePath();
      ctx.fillStyle = "#FBF6EC";
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "#C76E3B";
      ctx.stroke();

      // Espresso rim
      ctx.beginPath();
      ctx.ellipse(15.2, 15.6, 7.6, 2.3, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#5A331E";
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = "#FBF7F0";
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(14.2, 15.3, 3.3, 0.9, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(154, 91, 50, 0.8)";
      ctx.fill();
      break;
    }
    case "gelato": {
      drawStem(ctx, 32.8, "#A86B38");
      // Waffle cone
      ctx.beginPath();
      ctx.moveTo(9.6, 19.6);
      ctx.lineTo(22.4, 19.6);
      ctx.lineTo(16, 34);
      ctx.closePath();
      ctx.fillStyle = "#D59A5A";
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#FBF7F0";
      ctx.stroke();

      // Three scoops
      for (const [cx, cy, r, fill] of [
        [12.5, 15.8, 4.9, "#FFF3D8"],
        [19.5, 15.8, 4.9, "#A9C995"],
        [16.0, 11.2, 4.7, "#E89A8C"],
      ] as [number, number, number, string][]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "#FBF7F0";
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(14.7, 9.7, 1.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 249, 238, 0.9)";
      ctx.fill();
      break;
    }
    case "eats": {
      drawStem(ctx, 31.8, "#A85326");
      ctx.beginPath();
      ctx.arc(16, 20.2, 11.8, 0, Math.PI * 2);
      ctx.fillStyle = "#C76E3B";
      ctx.fill();
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = "#FBF7F0";
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(16, 20.2, 8.6, 0, Math.PI * 2);
      ctx.fillStyle = "#FBF5E8";
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "#E4955F";
      ctx.stroke();

      // Fork
      ctx.strokeStyle = "#7A3C1C";
      ctx.lineCap = "round";
      ctx.lineWidth = 1.2;
      for (const x of [11.6, 13.1, 14.6]) {
        ctx.beginPath();
        ctx.moveTo(x, 14.3);
        ctx.lineTo(x, 17.4);
        ctx.stroke();
      }
      ctx.fillStyle = "#7A3C1C";
      ctx.beginPath();
      ctx.arc(13.1, 17.3, 2.0, 0, Math.PI);
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(13.1, 19.1);
      ctx.lineTo(13.1, 25.8);
      ctx.stroke();

      // Knife
      ctx.beginPath();
      ctx.moveTo(19.0, 14.3);
      ctx.quadraticCurveTo(21.1, 16.5, 20.0, 20.1);
      ctx.lineTo(19.0, 20.1);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(19.2, 14.3);
      ctx.lineTo(19.2, 25.8);
      ctx.stroke();
      break;
    }
    case "markets": {
      drawStem(ctx, 32.2, "#4D7538");
      drawRoundedRect(ctx, 6.2, 13.8, 19.6, 18.2, 3.2);
      ctx.fillStyle = "#F4A63B";
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "#FBF7F0";
      ctx.stroke();

      // Awning
      ctx.beginPath();
      ctx.moveTo(5.4, 15.2);
      ctx.lineTo(8.2, 9.4);
      ctx.lineTo(23.8, 9.4);
      ctx.lineTo(26.6, 15.2);
      ctx.closePath();
      ctx.fillStyle = "#C95932";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#FBF7F0";
      ctx.stroke();

      ctx.strokeStyle = "#FBF7F0";
      ctx.lineWidth = 1.5;
      for (const x of [11, 16, 21]) {
        ctx.beginPath();
        ctx.moveTo(x, 9.6);
        ctx.lineTo(x, 15.0);
        ctx.stroke();
      }

      // Mangoes
      ctx.beginPath();
      ctx.ellipse(13.5, 24.2, 4.2, 3.3, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#FFD15C";
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "#9B4D18";
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(19.2, 23.6, 3.7, 3.1, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#E57A35";
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(14.5, 20.6);
      ctx.quadraticCurveTo(16.6, 18.8, 18.5, 19.8);
      ctx.strokeStyle = "#3F7A44";
      ctx.lineWidth = 1.6;
      ctx.lineCap = "round";
      ctx.stroke();
      break;
    }
    case "wine": {
      drawStem(ctx, 32.4, "#782736");
      ctx.beginPath();
      ctx.moveTo(9.4, 9.2);
      ctx.lineTo(22.6, 9.2);
      ctx.lineTo(21.4, 19.8);
      ctx.arc(16, 19.8, 5.4, 0, Math.PI);
      ctx.closePath();
      ctx.fillStyle = "#8C2D40";
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#FBF7F0";
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(10.5, 15.2);
      ctx.lineTo(21.5, 15.2);
      ctx.lineTo(20.9, 19.6);
      ctx.arc(16, 19.6, 4.9, 0, Math.PI);
      ctx.closePath();
      ctx.fillStyle = "#B53D52";
      ctx.fill();

      // Stem and base
      ctx.lineCap = "round";
      for (const [stroke, width] of [
        ["#FBF7F0", 2.4],
        ["#782736", 1.3],
      ] as [string, number][]) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(16, 25.4);
        ctx.lineTo(16, 31.6);
        ctx.moveTo(11.8, 31.6);
        ctx.lineTo(20.2, 31.6);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(13.4, 13.2, 1.1, 2.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 243, 232, 0.6)";
      ctx.fill();
      break;
    }
    case "spas": {
      drawStem(ctx, 32.2, "#245C66");
      ctx.strokeStyle = "#FBF7F0";
      ctx.lineWidth = 1.6;
      ctx.lineCap = "round";
      for (const [x, topY] of [
        [11.5, 10.1],
        [16.0, 9.2],
        [20.5, 10.1],
      ]) {
        ctx.beginPath();
        ctx.moveTo(x, 14.5);
        ctx.bezierCurveTo(x - 1.1, 13.0, x + 0.9, 11.7, x, topY);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(6.2, 19.2);
      ctx.lineTo(25.8, 19.2);
      ctx.arc(16, 19.2, 9.8, 0, Math.PI);
      ctx.closePath();
      ctx.fillStyle = "#2C6A70";
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "#FBF7F0";
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(16, 19.2, 9.1, 2.4, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#6BB8B9";
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = "#FBF7F0";
      ctx.stroke();
      break;
    }
    case "viewpoints": {
      drawStem(ctx, 32.2, "#9E6A28");
      ctx.beginPath();
      ctx.moveTo(11.2, 13.2);
      ctx.lineTo(12.8, 9.8);
      ctx.lineTo(19.2, 9.8);
      ctx.lineTo(20.8, 13.2);
      ctx.closePath();
      ctx.fillStyle = "#B87A24";
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#FBF7F0";
      ctx.stroke();

      drawRoundedRect(ctx, 5.4, 13.2, 21.2, 16.6, 3.8);
      ctx.fillStyle = "#D4963A";
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "#FBF7F0";
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(16, 21.5, 4.8, 0, Math.PI * 2);
      ctx.fillStyle = "#2C6A70";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#FBF7F0";
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(16, 21.5, 2.1, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(251, 247, 240, 0.88)";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(22.8, 16.8, 1.2, 0, Math.PI * 2);
      ctx.fillStyle = "#FFF3D6";
      ctx.fill();
      break;
    }
    case "vesuvius": {
      drawStem(ctx, 31.2, rainClosed ? "#6B747C" : "#8C4A27");
      // Steam wisps
      ctx.strokeStyle = rainClosed ? "rgba(218, 228, 236, 0.8)" : "#FBF6EC";
      ctx.lineWidth = 1.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(15.2, 10.6);
      ctx.bezierCurveTo(13.8, 9.3, 16.3, 8.1, 15.0, 6.5);
      ctx.moveTo(18.2, 11.2);
      ctx.bezierCurveTo(17.2, 10.1, 19.0, 9.2, 18.2, 7.9);
      ctx.stroke();

      // Cone
      ctx.beginPath();
      ctx.moveTo(4.2, 31.2);
      ctx.lineTo(12.1, 14.2);
      ctx.lineTo(14.5, 14.2);
      ctx.lineTo(16.0, 16.6);
      ctx.lineTo(17.5, 14.2);
      ctx.lineTo(19.9, 14.2);
      ctx.lineTo(27.8, 31.2);
      ctx.closePath();
      ctx.fillStyle = rainClosed ? "#757E86" : "#9E5734";
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#FBF7F0";
      ctx.stroke();

      // Sunlit facet
      ctx.beginPath();
      ctx.moveTo(16.0, 16.6);
      ctx.lineTo(17.5, 14.2);
      ctx.lineTo(19.9, 14.2);
      ctx.lineTo(26.4, 30.4);
      ctx.lineTo(16.0, 30.4);
      ctx.closePath();
      ctx.fillStyle = rainClosed ? "rgba(155, 166, 175, 0.65)" : "rgba(199, 110, 59, 0.65)";
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(16, 14.9, 3.4, 1.1, 0, 0, Math.PI * 2);
      ctx.fillStyle = rainClosed ? "#B0BDC4" : "#F2A65A";
      ctx.fill();
      break;
    }
    case "lego": {
      drawStem(ctx, 30.5, "#B81D1D", 3);
      // Left front face
      ctx.beginPath();
      ctx.moveTo(3.5, 15.2);
      ctx.lineTo(23, 19.6);
      ctx.lineTo(23, 31.4);
      ctx.lineTo(3.5, 27);
      ctx.closePath();
      ctx.fillStyle = "#D12B2B";
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#FBF7F0";
      ctx.stroke();

      // Right side face
      ctx.beginPath();
      ctx.moveTo(23, 19.6);
      ctx.lineTo(29, 15.6);
      ctx.lineTo(29, 27.4);
      ctx.lineTo(23, 31.4);
      ctx.closePath();
      ctx.fillStyle = "#A81C20";
      ctx.fill();
      ctx.stroke();

      // Top face
      ctx.beginPath();
      ctx.moveTo(3.5, 15.2);
      ctx.lineTo(9.5, 11.2);
      ctx.lineTo(29, 15.6);
      ctx.lineTo(23, 19.6);
      ctx.closePath();
      ctx.fillStyle = "#E23A36";
      ctx.fill();
      ctx.stroke();

      // Four studs
      for (const [cx, cy] of [
        [15.2, 12.9],
        [21.4, 14.3],
        [11.2, 14.2],
        [17.4, 15.6],
      ]) {
        ctx.beginPath();
        ctx.ellipse(cx, cy + 1.1, 3.0, 1.65, 0, 0, Math.PI * 2);
        ctx.fillStyle = "#A3161A";
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(cx, cy, 3.0, 1.65, 0, 0, Math.PI * 2);
        ctx.fillStyle = "#F04A45";
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(cx - 0.7, cy - 0.4, 1.25, 0.55, 0, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 138, 128, 0.85)";
        ctx.fill();
      }
      break;
    }
    case "sights":
    default: {
      drawStem(ctx, 31.2, "#A85326");
      ctx.beginPath();
      ctx.moveTo(6.6, 11.2);
      ctx.lineTo(10.8, 11.2);
      ctx.lineTo(10.8, 14.2);
      ctx.lineTo(13.9, 14.2);
      ctx.lineTo(13.9, 11.2);
      ctx.lineTo(18.1, 11.2);
      ctx.lineTo(18.1, 14.2);
      ctx.lineTo(21.2, 14.2);
      ctx.lineTo(21.2, 11.2);
      ctx.lineTo(25.4, 11.2);
      ctx.lineTo(25.4, 17.4);
      ctx.lineTo(23.9, 18.8);
      ctx.lineTo(23.9, 31.2);
      ctx.lineTo(8.1, 31.2);
      ctx.lineTo(8.1, 18.8);
      ctx.lineTo(6.6, 17.4);
      ctx.closePath();
      ctx.fillStyle = "#C76E3B";
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#FBF7F0";
      ctx.stroke();

      drawRoundedRect(ctx, 9.4, 18.6, 13.2, 1.5, 0.6);
      ctx.fillStyle = "rgba(251, 247, 240, 0.78)";
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(12.7, 31.2);
      ctx.lineTo(12.7, 25.1);
      ctx.arc(16, 25.1, 3.3, Math.PI, 0);
      ctx.lineTo(19.3, 31.2);
      ctx.closePath();
      ctx.fillStyle = "#4A2A18";
      ctx.fill();
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = "#FBF7F0";
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(16, 25.8, 1.4, 0, Math.PI * 2);
      ctx.fillStyle = "#FFD38A";
      ctx.fill();
      break;
    }
  }
}

function drawVisitedCheckBadge(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(24.5, 9.5, 5.6, 0, Math.PI * 2);
  ctx.fillStyle = "#2C6A70";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#FBF7F0";
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(21.8, 9.6);
  ctx.lineTo(23.6, 11.4);
  ctx.lineTo(27.2, 7.6);
  ctx.strokeStyle = "#FFFAF2";
  ctx.lineWidth = 2.0;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
}

function drawRainClosedBadge(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(25.2, 9.2, 6.2, 0, Math.PI * 2);
  ctx.fillStyle = "#2F6D72";
  ctx.fill();
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = "#F3FAF8";
  ctx.stroke();

  // Water droplet silhouette
  ctx.beginPath();
  ctx.moveTo(25.2, 5.4);
  ctx.bezierCurveTo(25.2, 5.4, 22.3, 8.7, 22.3, 10.5);
  ctx.arc(25.2, 10.5, 2.9, Math.PI, 0, true);
  ctx.bezierCurveTo(28.1, 8.7, 25.2, 5.4, 25.2, 5.4);
  ctx.closePath();
  ctx.fillStyle = "#F3FAF8";
  ctx.fill();
  ctx.restore();
}

function drawLegoMiniPill(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  drawRoundedRect(ctx, 18.5, 2.2, 23.5, 10.2, 5.1);
  ctx.fillStyle = "#C8232A";
  ctx.fill();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = "#FBEEDD";
  ctx.stroke();

  ctx.fillStyle = "#FFF8EE";
  ctx.font = "700 6.8px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("LEGO", 30.25, 7.5);
  ctx.restore();
}

function renderPinSprite(kind: PinKind, visited: boolean, rainClosed: boolean): ImageData | null {
  const canvas = document.createElement("canvas");
  canvas.width = PIN_W * SPRITE_DPR;
  canvas.height = PIN_H * SPRITE_DPR;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.scale(SPRITE_DPR, SPRITE_DPR);

  // Ground glow & contact shadow
  drawGroundGlow(ctx, kind, visited);

  // Pin artwork translated into 32x42 coordinate system so tip sits at (22, 47.2)
  ctx.save();
  ctx.translate(PIN_OFFSET_X, PIN_OFFSET_Y);
  if (visited) {
    ctx.globalAlpha = 0.86;
  }
  ctx.shadowColor = "rgba(59, 38, 24, 0.28)";
  ctx.shadowBlur = 2.6;
  ctx.shadowOffsetY = 1.2;
  drawPinShape(ctx, kind, rainClosed);
  ctx.restore();

  // Overlays without shadow blur so edges stay razor-sharp
  if (kind === "lego") {
    drawLegoMiniPill(ctx);
  }
  ctx.save();
  ctx.translate(PIN_OFFSET_X, PIN_OFFSET_Y);
  if (rainClosed) {
    drawRainClosedBadge(ctx);
  } else if (visited) {
    drawVisitedCheckBadge(ctx);
  }
  ctx.restore();

  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

function renderStopBadgeSprite(procida: boolean): ImageData | null {
  const canvas = document.createElement("canvas");
  canvas.width = BADGE_SIZE * SPRITE_DPR;
  canvas.height = BADGE_SIZE * SPRITE_DPR;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.scale(SPRITE_DPR, SPRITE_DPR);
  const c = BADGE_SIZE / 2;

  ctx.save();
  ctx.shadowColor = "rgba(59, 38, 24, 0.28)";
  ctx.shadowBlur = 2.5;
  ctx.shadowOffsetY = 1;
  ctx.beginPath();
  ctx.arc(c, c, 8.6, 0, Math.PI * 2);
  ctx.fillStyle = procida ? "#EEF7F7" : "#FBF4E6";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = procida ? "#2F6D72" : "#A85326";
  ctx.stroke();
  ctx.restore();

  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

function registerSprites(map: MLMap): void {
  for (const kind of ALL_PIN_KINDS) {
    for (const visited of [false, true]) {
      const id = spriteId(kind, visited, false);
      if (!map.hasImage(id)) {
        const img = renderPinSprite(kind, visited, false);
        if (img) map.addImage(id, img, { pixelRatio: SPRITE_DPR });
      }
    }
  }
  for (const visited of [false, true]) {
    const id = spriteId("vesuvius", visited, true);
    if (!map.hasImage(id)) {
      const img = renderPinSprite("vesuvius", visited, true);
      if (img) map.addImage(id, img, { pixelRatio: SPRITE_DPR });
    }
  }
  for (const [id, procida] of [
    ["pin-stop-badge", false],
    ["pin-stop-badge-procida", true],
  ] as [string, boolean][]) {
    if (!map.hasImage(id)) {
      const img = renderStopBadgeSprite(procida);
      if (img) map.addImage(id, img, { pixelRatio: SPRITE_DPR });
    }
  }
}

function createSelectedMarkerElement(spot: Spot, callbacks: GpuPinsCallbacks): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "pin is-selected show-label";
  el.dataset.spot = spot.id;
  el.dataset.cat = spot.cat;
  el.setAttribute("aria-label", spot.name);
  el.innerHTML =
    '<span class="pin-day-ring"></span>' +
    '<span class="pin-ground"></span>' +
    '<span class="pin-shadow"></span>' +
    '<span class="pin-body">' +
    pinSvg(spot) +
    "</span>" +
    (spot.id === "lego" ? '<span class="pin-lego-tag">LEGO</span>' : "") +
    (spot.id === "vesuvius"
      ? '<span class="pin-rain-badge" aria-hidden="true"><svg viewBox="0 0 12 12"><path d="M6 1.2C6 1.2 2.4 5.4 2.4 7.6a3.6 3.6 0 0 0 7.2 0C9.6 5.4 6 1.2 6 1.2Z"/></svg></span>'
      : "") +
    '<span class="pin-label"></span>';
  if (spot.id === "lego") el.classList.add("pin-lego");
  if (spot.cat !== "Sights" || spot.id === "sotterranea" || spot.id === "lego") el.classList.add("pin-indoor");
  const label = el.querySelector(".pin-label");
  if (label) label.textContent = spot.name;

  el.addEventListener("click", (ev) => {
    ev.stopPropagation();
    if (!callbacks.isDropMode()) callbacks.onSelect(spot.id);
  });
  el.addEventListener("mouseenter", () => callbacks.onHover(spot.id));
  el.addEventListener("mouseleave", () => callbacks.onHover(null));
  return el;
}

function updateSelectedMarkerClasses(
  el: HTMLButtonElement,
  spot: Spot,
  state: GpuPinsState,
  dayStopIndex: Map<string, number>,
): void {
  const onDay = state.dayFilter !== "all";
  const match = onDay && state.dayOf(spot.id) === state.dayFilter;
  const procidaStop = PROCIDA_STOP_BY_ID.get(spot.id);
  const stopNo = match ? (dayStopIndex.get(spot.id) ?? 0) : 0;

  el.classList.add("is-selected", "show-label");
  el.classList.toggle("is-visited", !!state.visited[spot.id]);
  el.classList.toggle("is-rain-closed", state.rainy && spot.id === "vesuvius" && state.plannedDay(spot.id) === "sat");
  el.classList.toggle("is-rain-promoted", state.rainy && !!spot.rainyBackup && state.dayOf(spot.id) === "sat");
  el.classList.toggle("is-day-match", match);
  el.classList.toggle("is-procida-stop", state.procida && !!procidaStop);
  el.classList.toggle("is-day-dim", (onDay && !match) || (state.procida && !procidaStop));

  if (state.procida && procidaStop) el.dataset.stop = String(procidaStop.n);
  else el.dataset.stop = stopNo ? String(stopNo) : "";
}

function isSpotHidden(s: Spot, state: GpuPinsState): boolean {
  return (
    (state.filter !== "All" && s.cat !== state.filter) ||
    (!!s.rainyOnly && !state.rainy && state.selected !== s.id) ||
    (!!s.runPark && !state.layers.runParks && state.selected !== s.id) ||
    (!!s.shopGallery && !state.layers.shops && state.selected !== s.id) ||
    (!!s.novelty && !state.layers.novelties && state.selected !== s.id) ||
    (!!s.cosyOnly && !state.layers.cosy && !state.rainy && state.selected !== s.id) ||
    (!!s.viewpoint && !state.layers.viewpoints && state.filter !== "Viewpoints" && state.selected !== s.id) ||
    (!!s.curiosity && !state.layers.curiosities && !(state.rainy && !!s.rainyBackup) && state.selected !== s.id) ||
    (!!s.dioramaModel && !state.layers.dioramas && !state.rainy && state.selected !== s.id) ||
    (!!s.proteinFitness && !state.layers.protein && state.selected !== s.id)
  );
}

/**
 * Registers GPU pin sprites, GeoJSON source `spots-gpu`, layers (`spots-day-ring`,
 * `spots-pins`, `spots-stop-badge`), and pointer interactions on a loaded MapLibre map.
 * Returns a cleanup callback that removes listeners and the selected DOM marker.
 */
export function initGpuPins(map: MLMap, callbacks: GpuPinsCallbacks): () => void {
  const existing = controllers.get(map);
  if (existing) {
    existing.callbacks = callbacks;
    return existing.cleanup;
  }

  registerSprites(map);

  if (!map.getSource(GPU_PINS_SOURCE_ID)) {
    const empty: GpuPinCollection = { type: "FeatureCollection", features: [] };
    map.addSource(GPU_PINS_SOURCE_ID, { type: "geojson", data: empty });
  }

  if (!map.getLayer(GPU_DAY_RING_LAYER_ID)) {
    map.addLayer({
      id: GPU_DAY_RING_LAYER_ID,
      type: "circle",
      source: GPU_PINS_SOURCE_ID,
      filter: [
        "all",
        ["!=", ["get", "selected"], true],
        [
          "any",
          ["==", ["get", "dayMatch"], true],
          ["==", ["get", "procidaStop"], true],
          ["==", ["get", "rainPromoted"], true],
          ["==", ["get", "rainIndoor"], true],
        ],
      ],
      paint: {
        "circle-pitch-alignment": "map",
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 10.5, 7, 14, 12, 17, 17],
        "circle-color": [
          "case",
          ["==", ["get", "procidaStop"], true],
          "rgba(47, 109, 114, 0.22)",
          ["==", ["get", "rainIndoor"], true],
          "rgba(240, 150, 80, 0.26)",
          "rgba(228, 149, 95, 0.24)",
        ],
        "circle-stroke-width": [
          "case",
          [
            "any",
            ["==", ["get", "dayMatch"], true],
            ["==", ["get", "procidaStop"], true],
            ["==", ["get", "rainPromoted"], true],
          ],
          2,
          0,
        ],
        "circle-stroke-color": ["case", ["==", ["get", "procidaStop"], true], "#2F6D72", "#C76E3B"],
        "circle-stroke-opacity": 0.85,
        "circle-blur": 0.25,
      },
    });
  }

  if (!map.getLayer(GPU_PINS_LAYER_ID)) {
    map.addLayer({
      id: GPU_PINS_LAYER_ID,
      type: "symbol",
      source: GPU_PINS_SOURCE_ID,
      filter: ["!=", ["get", "selected"], true],
      layout: {
        "icon-image": ["get", "icon"],
        "icon-anchor": "bottom",
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
        "icon-size": ["interpolate", ["linear"], ["zoom"], 10.5, 0.72, 13.5, 0.88, 15.5, 1.0, 18, 1.12],
        "symbol-sort-key": ["get", "sortKey"],
        "text-field": ["step", ["zoom"], "", 14.5, ["get", "name"]],
        "text-font": ["Noto Sans Regular"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 14.5, 11.5, 17.5, 13],
        "text-anchor": "top",
        "text-offset": [0, 0.35],
        "text-max-width": 11,
        "text-optional": true,
        "text-allow-overlap": false,
        "text-padding": 4,
      },
      paint: {
        "icon-opacity": ["get", "opacity"],
        "icon-opacity-transition": { duration: 180, delay: 0 },
        "text-color": "#3B2618",
        "text-halo-color": "#FBF7F0",
        "text-halo-width": 1.8,
        "text-halo-blur": 0.4,
        "text-opacity": ["interpolate", ["linear"], ["zoom"], 14.5, 0, 14.9, ["get", "labelOpacity"]],
        "text-opacity-transition": { duration: 180, delay: 0 },
      },
    });
  }

  if (!map.getLayer(GPU_BADGE_LAYER_ID)) {
    map.addLayer({
      id: GPU_BADGE_LAYER_ID,
      type: "symbol",
      source: GPU_PINS_SOURCE_ID,
      filter: ["all", ["!=", ["get", "selected"], true], ["!=", ["get", "stopLabel"], ""]],
      layout: {
        "icon-image": ["get", "badgeIcon"],
        "icon-anchor": "center",
        "icon-offset": [11, -36],
        "icon-size": 1,
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
        "text-field": ["get", "stopLabel"],
        "text-font": ["Noto Sans Regular"],
        "text-size": 10,
        "text-anchor": "center",
        "text-offset": [1.1, -3.6],
        "text-allow-overlap": true,
        "text-ignore-placement": true,
      },
      paint: {
        "text-color": ["case", ["==", ["get", "procidaStop"], true], "#1D4E52", "#A85326"],
      },
    });
  }

  const ctrl: GpuPinsController = {
    callbacks,
    hoveredId: null,
    selectedMarker: null,
    selectedId: null,
    lastMood: null,
    cleanup: () => undefined,
  };

  const onPinClick = (e: MapLayerMouseEvent) => {
    if (ctrl.callbacks.isDropMode()) return;
    const rawId = e.features?.[0]?.properties?.id;
    if (typeof rawId !== "string") return;
    e.preventDefault();
    ctrl.callbacks.onSelect(rawId);
  };

  const onPinHover = (e: MapLayerMouseEvent) => {
    map.getCanvas().style.cursor = "pointer";
    const rawId = e.features?.[0]?.properties?.id;
    const nextId = typeof rawId === "string" ? rawId : null;
    if (nextId !== ctrl.hoveredId) {
      ctrl.hoveredId = nextId;
      ctrl.callbacks.onHover(nextId);
    }
  };

  const onPinLeave = () => {
    map.getCanvas().style.cursor = "";
    if (ctrl.hoveredId !== null) {
      ctrl.hoveredId = null;
      ctrl.callbacks.onHover(null);
    }
  };

  map.on("click", GPU_PINS_LAYER_ID, onPinClick);
  map.on("click", GPU_BADGE_LAYER_ID, onPinClick);
  map.on("mouseenter", GPU_PINS_LAYER_ID, onPinHover);
  map.on("mousemove", GPU_PINS_LAYER_ID, onPinHover);
  map.on("mouseleave", GPU_PINS_LAYER_ID, onPinLeave);

  ctrl.cleanup = () => {
    map.off("click", GPU_PINS_LAYER_ID, onPinClick);
    map.off("click", GPU_BADGE_LAYER_ID, onPinClick);
    map.off("mouseenter", GPU_PINS_LAYER_ID, onPinHover);
    map.off("mousemove", GPU_PINS_LAYER_ID, onPinHover);
    map.off("mouseleave", GPU_PINS_LAYER_ID, onPinLeave);
    ctrl.selectedMarker?.remove();
    ctrl.selectedMarker = null;
    ctrl.selectedId = null;
    controllers.delete(map);
  };

  controllers.set(map, ctrl);
  return ctrl.cleanup;
}

/**
 * Returns true if the given screen point hits any rendered GPU spot pin or stop badge.
 * Used by the general map click listener so clicking a GPU pin never clears selection.
 */
export function hasGpuPinAtPoint(map: MLMap, point: { x: number; y: number }): boolean {
  const layers: string[] = [];
  if (map.getLayer(GPU_PINS_LAYER_ID)) layers.push(GPU_PINS_LAYER_ID);
  if (map.getLayer(GPU_BADGE_LAYER_ID)) layers.push(GPU_BADGE_LAYER_ID);
  if (!layers.length) return false;
  return map.queryRenderedFeatures([point.x, point.y], { layers }).length > 0;
}

/**
 * Syncs all visible spots into the GPU GeoJSON source and keeps at most ONE lightweight
 * DOM Marker mounted for the currently selected spot (for pulse ring, label, and stamp FX).
 */
export function syncGpuPins(map: MLMap, state: GpuPinsState): void {
  const source = map.getSource(GPU_PINS_SOURCE_ID) as GeoJSONSource | undefined;
  const ctrl = controllers.get(map);
  if (!source || !ctrl) return;

  const dayStopIndex = new Map<string, number>();
  if (state.dayFilter !== "all") {
    state.stopsForDay(state.dayFilter).forEach((s, idx) => dayStopIndex.set(s.id, idx + 1));
  }

  const onDay = state.dayFilter !== "all";
  const features: GpuPinFeature[] = [];
  let selectedSpot: Spot | null = null;

  for (const s of SPOTS) {
    if (isSpotHidden(s, state)) continue;
    const isSelected = state.selected === s.id;
    if (isSelected) selectedSpot = s;

    const match = onDay && state.dayOf(s.id) === state.dayFilter;
    const procidaStop = PROCIDA_STOP_BY_ID.get(s.id);
    const isProcidaStop = state.procida && !!procidaStop;
    const isRainClosed = state.rainy && s.id === "vesuvius" && state.plannedDay(s.id) === "sat";
    const isRainPromoted = state.rainy && !!s.rainyBackup && state.dayOf(s.id) === "sat";
    const isIndoor = s.cat !== "Sights" || s.id === "sotterranea" || s.id === "lego";
    const isRainIndoor = state.rainy && isIndoor && !isRainClosed;
    const dimmed = (onDay && !match) || (state.procida && !isProcidaStop);

    const stopNo = match ? (dayStopIndex.get(s.id) ?? 0) : 0;
    const stopLabel = isProcidaStop ? String(procidaStop.n) : stopNo ? String(stopNo) : "";
    const badgeIcon = isProcidaStop ? "pin-stop-badge-procida" : stopNo ? "pin-stop-badge" : "";

    const opacity = isRainClosed ? 0.58 : dimmed ? 0.34 : 1;
    const labelOpacity = isRainClosed ? 0.5 : dimmed ? 0.34 : 1;
    const sortKey = isProcidaStop || match || isRainPromoted ? 20 : isRainIndoor ? 14 : dimmed ? 1 : 10;

    features.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: [s.lng, s.lat] },
      properties: {
        id: s.id,
        name: s.name,
        cat: s.cat,
        icon: spriteId(spotPinKind(s), !!state.visited[s.id], isRainClosed),
        opacity,
        labelOpacity,
        selected: isSelected,
        dayMatch: match,
        procidaStop: isProcidaStop,
        rainPromoted: isRainPromoted,
        rainIndoor: isRainIndoor,
        stopLabel,
        badgeIcon,
        sortKey,
      },
    });
  }

  source.setData({ type: "FeatureCollection", features });

  // Adapt GPU label contrast smoothly for evening twilight vs daytime moods.
  if (ctrl.lastMood !== state.mood && map.getLayer(GPU_PINS_LAYER_ID)) {
    ctrl.lastMood = state.mood;
    const evening = state.mood === "evening";
    map.setPaintProperty(GPU_PINS_LAYER_ID, "text-color", evening ? "#FBF4E6" : "#3B2618");
    map.setPaintProperty(GPU_PINS_LAYER_ID, "text-halo-color", evening ? "rgba(28, 33, 45, 0.92)" : "#FBF7F0");
  }

  // Mount at most 1 lightweight DOM Marker for the currently selected spot.
  if (!selectedSpot) {
    if (ctrl.selectedMarker) {
      ctrl.selectedMarker.remove();
      ctrl.selectedMarker = null;
      ctrl.selectedId = null;
    }
    return;
  }

  if (ctrl.selectedId !== selectedSpot.id || !ctrl.selectedMarker) {
    ctrl.selectedMarker?.remove();
    const el = createSelectedMarkerElement(selectedSpot, ctrl.callbacks);
    updateSelectedMarkerClasses(el, selectedSpot, state, dayStopIndex);
    ctrl.selectedMarker = new Marker({ element: el, anchor: "bottom" })
      .setLngLat([selectedSpot.lng, selectedSpot.lat])
      .addTo(map);
    ctrl.selectedId = selectedSpot.id;
  } else {
    const el = ctrl.selectedMarker.getElement() as HTMLButtonElement;
    updateSelectedMarkerClasses(el, selectedSpot, state, dayStopIndex);
  }
}

/** Triggers the rubber-stamp bounce animation on the currently selected DOM pin marker. */
export function pulseSelectedGpuPin(map: MLMap, spotId: string): void {
  const ctrl = controllers.get(map);
  if (!ctrl?.selectedMarker || ctrl.selectedId !== spotId) return;
  const el = ctrl.selectedMarker.getElement();
  el.classList.remove("pin-just-stamped");
  void el.offsetWidth;
  el.classList.add("pin-just-stamped");
  window.setTimeout(() => el.classList.remove("pin-just-stamped"), 650);
}
