import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  LngLatBounds,
  Map as MLMap,
  Marker,
  setWorkerUrl,
  type StyleSpecification,
} from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";
import { BookOpen, List, LocateFixed, Plus, X } from "lucide-react";
import {
  DAY_STOP_ORDER,
  DEFAULT_DAY,
  PRESETS,
  SPOT_BY_ID,
  SPOTS,
  TRIP_DAYS,
  type Cat,
  type Preset,
  type Spot,
  type TripDay,
} from "./spots";
import { createOverviewLayerSpec, napoliStyle, OVERVIEW_BUILDINGS_URL } from "./mapStyle";
import type { HeroStorefrontState } from "./heroStorefronts";
import { pinSvg } from "./pinIcons";
import { RUN_ROUTES } from "./runsAndTours";
import storiesData from "./stories.json";
import type { CustomPinDraft } from "./CustomPinModal";
import type { GuideKind } from "./GuideModal";
import {
  CENTRO_STORICO_CENTER,
  distanceMeters,
  getRightNowPicks,
  getSpotOpenStatus,
  type OpenStatus,
} from "./openingHours";
import { customPinSvg, isClearWeather, isRainyWeather, nearestOf } from "./pass6";
import { isLightingMood, isPlayer, type LightingMood, type Player, type WalkRoute } from "./coupleFeatures";
import { useTripSync } from "./hooks/useTripSync";
import { useDeviceServices } from "./hooks/useDeviceServices";
import {
  EVENING_BUILDING,
  MORNING_BUILDING,
  PROCIDA_IDS,
  PROCIDA_STOP_BY_ID,
  RAIN_BUILDING,
  TILT_3D,
  addAreaLabels,
  applyMapAtmosphere,
  createRouteOverlay,
  fitAllSpots,
  isMobile,
  renderRouteOverlay,
  zoomForSpan,
  type RouteOverlay,
  type RouteRenderState,
} from "./map/routeOverlay";
import CustomPinCard from "./components/CustomPinCard";
import ExploreDrawer, { type LayerToggles } from "./components/ExploreDrawer";
import { GuestAvatarIcon } from "./components/icons";
import MapControls from "./components/MapControls";
import SpotCard from "./components/SpotCard";
import StatusBanners from "./components/StatusBanners";
import StoryCard, { type StoryPin } from "./components/StoryCard";
import TopBar, { type DayFilter, type DrawerTab } from "./components/TopBar";
import "./App.css";

const RainCanvas = lazy(() => import("./RainCanvas"));
const CheatSheet = lazy(() => import("./CheatSheet"));
const WrappedModal = lazy(() => import("./WrappedModal"));
const CustomPinModal = lazy(() => import("./CustomPinModal"));
const GuideModal = lazy(() => import("./GuideModal"));

// MapLibre v6 loads its worker from a separate file; bundle it through Vite so it
// resolves correctly under the GitHub Pages base path.
setWorkerUrl(workerUrl);

const IS_GUEST =
  typeof window !== "undefined" &&
  (new URLSearchParams(window.location.search).get("guest") === "1" ||
    new URLSearchParams(window.location.search).get("mode") === "guest");

const WEATHER_STORE_KEY = "napoli-map:weather:v1";
const MOOD_STORE_KEY = "napoli-map:mood:v1";
const PLAYER_STORE_KEY = "napoli-map:player:v1";
const STORY_PINS = storiesData as StoryPin[];

const INITIAL_LAYERS: LayerToggles = {
  stories: false,
  shops: false,
  runParks: false,
  novelties: false,
  cosy: false,
  viewpoints: false,
  curiosities: false,
  dioramas: false,
  protein: false,
};

export default function App() {
  const mapNode = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MLMap | null>(null);
  const appRef = useRef<HTMLDivElement | null>(null);
  const compassRef = useRef<HTMLSpanElement | null>(null);
  const markersRef = useRef<Map<string, { marker: Marker; el: HTMLButtonElement }>>(new Map());
  const customMarkersRef = useRef<Map<string, Marker>>(new Map());
  const storyMarkersRef = useRef<Marker[]>([]);
  const gpsMarkerRef = useRef<Marker | null>(null);
  const watchRef = useRef<number | null>(null);
  const routeOverlayRef = useRef<RouteOverlay | null>(null);
  const heroLayerRef = useRef<{ setState: (next: Partial<HeroStorefrontState>) => void } | null>(null);
  const hoveredRef = useRef<string | null>(null);

  const [ready, setReady] = useState(false);
  const [curtainHidden, setCurtainHidden] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"All" | Cat>("All");
  const [preset, setPreset] = useState<string>("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [dayFilter, setDayFilter] = useState<DayFilter>("all");
  const [is3D, setIs3D] = useState(true);
  const [drawer, setDrawer] = useState<DrawerTab | null>(null);
  const [gpsState, setGpsState] = useState<"off" | "locating" | "on">("off");
  const [gpsPos, setGpsPos] = useState<{ lat: number; lng: number } | null>(null);
  const [procida, setProcida] = useState(false);
  const [dropMode, setDropMode] = useState(false);
  const [pendingDrop, setPendingDrop] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedCustom, setSelectedCustom] = useState<string | null>(null);
  const [selectedStory, setSelectedStory] = useState<StoryPin | null>(null);
  const [weatherChipDismissed, setWeatherChipDismissed] = useState<string | null>(null);
  const [cheatOpen, setCheatOpen] = useState(false);
  const [guide, setGuide] = useState<GuideKind | null>(null);
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const [logFocusSignal, setLogFocusSignal] = useState(0);
  const [showRoutes, setShowRoutes] = useState(true);
  const [activeRunIds, setActiveRunIds] = useState<string[]>([]);
  const [layers, setLayers] = useState<LayerToggles>(INITIAL_LAYERS);
  const [guestLinkCopied, setGuestLinkCopied] = useState(false);
  const [journalSubTab, setJournalSubTab] = useState<"game" | "journal" | "runs">("game");

  const [rainy, setRainy] = useState<boolean>(() => {
    try {
      return localStorage.getItem(WEATHER_STORE_KEY) === "rainy";
    } catch {
      return false;
    }
  });
  const [mood, setMood] = useState<LightingMood>(() => {
    try {
      const saved = localStorage.getItem(MOOD_STORE_KEY);
      return isLightingMood(saved) ? saved : "golden";
    } catch {
      return "golden";
    }
  });
  const [player, setPlayer] = useState<Player>(() => {
    try {
      const saved = localStorage.getItem(PLAYER_STORE_KEY);
      return isPlayer(saved) ? saved : "david";
    } catch {
      return "david";
    }
  });

  const { online, offlineReady, swReady, offlineLabel, weather, nowTick, sunsetInfo, toast, showToast } =
    useDeviceServices();

  const trip = useTripSync({ isGuest: IS_GUEST, player, showToast });
  const {
    visited,
    dayOverrides,
    records,
    quests,
    routes,
    bookings,
    customPins,
    loggedPlaces,
    vitals,
    cipher,
    sync,
  } = trip;

  useEffect(() => {
    document.title = IS_GUEST ? "Sogni di Napoli · 3D Map & Guide" : "Sogni di Napoli · David & Ale";
  }, []);

  // Global Escape-to-close for modals, cards, drawer, and drop-pin mode.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (document.querySelector(".lightbox")) return;
      if (pendingDrop) {
        setPendingDrop(null);
      } else if (cheatOpen) {
        setCheatOpen(false);
      } else if (guide) {
        setGuide(null);
      } else if (wrappedOpen) {
        setWrappedOpen(false);
      } else if (selected) {
        setSelected(null);
      } else if (selectedCustom) {
        setSelectedCustom(null);
      } else if (selectedStory) {
        setSelectedStory(null);
      } else if (drawer) {
        setDrawer(null);
      } else if (dropMode) {
        setDropMode(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pendingDrop, cheatOpen, guide, wrappedOpen, selected, selectedCustom, selectedStory, drawer, dropMode]);

  useEffect(() => {
    try {
      if (!IS_GUEST) localStorage.setItem(WEATHER_STORE_KEY, rainy ? "rainy" : "sunny");
    } catch {
      /* ignore */
    }
  }, [rainy]);

  useEffect(() => {
    try {
      if (!IS_GUEST) localStorage.setItem(MOOD_STORE_KEY, mood);
    } catch {
      /* ignore */
    }
  }, [mood]);

  useEffect(() => {
    try {
      if (!IS_GUEST) localStorage.setItem(PLAYER_STORE_KEY, player);
    } catch {
      /* ignore */
    }
  }, [player]);

  const selectedSpot = selected ? (SPOT_BY_ID.get(selected) ?? null) : null;
  const visitedCount = useMemo(() => SPOTS.reduce((n, s) => n + (visited[s.id] ? 1 : 0), 0), [visited]);

  const openStatusMap = useMemo(() => {
    const now = new Date(nowTick);
    const map: Record<string, OpenStatus> = {};
    for (const s of SPOTS) {
      const st = getSpotOpenStatus(s.id, now);
      if (st) map[s.id] = st;
    }
    return map;
  }, [nowTick]);

  const rightNowData = useMemo(() => {
    const nearNaples =
      gpsPos &&
      distanceMeters(gpsPos.lat, gpsPos.lng, CENTRO_STORICO_CENTER[1], CENTRO_STORICO_CENTER[0]) <= 30_000
        ? ([gpsPos.lng, gpsPos.lat] as [number, number])
        : null;
    return getRightNowPicks(SPOTS, { userLngLat: nearNaples, rainy, now: new Date(nowTick) });
  }, [gpsPos, rainy, nowTick]);

  const sortedLoggedPlaces = useMemo(
    () => Object.values(loggedPlaces).sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)),
    [loggedPlaces],
  );

  // Day a spot is planned for, from the itinerary or a manual reassignment.
  const plannedDay = useCallback(
    (id: string): TripDay | undefined => dayOverrides[id] ?? DEFAULT_DAY[id],
    [dayOverrides],
  );

  // Active day, after the rainy-day swap: Vesuvius drops out of Saturday and
  // Napoli Sotterranea (the rainy backup) joins it.
  const dayOf = useCallback(
    (id: string): TripDay | undefined => {
      const planned = plannedDay(id);
      if (!rainy) return planned;
      if (id === "vesuvius" && planned === "sat") return undefined;
      const s = SPOT_BY_ID.get(id);
      if (s?.rainyBackup && planned === undefined) return "sat";
      return planned;
    },
    [plannedDay, rainy],
  );

  const stopsForDay = useCallback(
    (day: TripDay): Spot[] => {
      const orderIds = DAY_STOP_ORDER[day];
      const orderSet = new Set(orderIds);
      const ordered = orderIds
        .map((id) => SPOT_BY_ID.get(id))
        .filter((s): s is Spot => !!s && dayOf(s.id) === day);
      const extras = SPOTS.filter((s) => !orderSet.has(s.id) && dayOf(s.id) === day);
      return [...ordered, ...extras];
    },
    [dayOf],
  );

  const routeStops = useMemo(
    () => (dayFilter === "all" ? [] : stopsForDay(dayFilter)),
    [dayFilter, stopsForDay],
  );

  const routeStateRef = useRef<RouteRenderState>({
    routeStops,
    routes,
    showRoutes,
    procida,
    activeRunIds,
  });

  const redrawRoutes = useCallback(() => {
    const map = mapRef.current;
    const overlay = routeOverlayRef.current;
    if (map && overlay) renderRouteOverlay(map, overlay, routeStateRef.current);
  }, []);

  useEffect(() => {
    routeStateRef.current = { routeStops, routes, showRoutes, procida, activeRunIds };
    redrawRoutes();
  }, [routeStops, routes, showRoutes, procida, activeRunIds, ready, redrawRoutes]);

  const flyToSpot = useCallback((s: Spot) => {
    const map = mapRef.current;
    if (!map) return;
    const mobile = isMobile();
    const padding = mobile
      ? { top: 120, bottom: 330, left: 0, right: 0 }
      : { top: 110, bottom: 0, left: 0, right: 440 };
    const targetZoom = s.id === "vesuvius" || s.id === "pompeii" ? 13.5 : 16.8;
    const c = map.getCenter();
    const distKm = Math.hypot((s.lat - c.lat) * 111, (s.lng - c.lng) * 84);
    if (distKm < 3.8 && s.id !== "vesuvius" && s.id !== "pompeii") {
      map.easeTo({
        center: [s.lng, s.lat],
        zoom: Math.max(map.getZoom(), 15.6),
        pitch: map.getPitch() > 5 ? Math.max(map.getPitch(), 56) : 58,
        duration: 700,
        easing: (t) => 1 - Math.pow(1 - t, 3),
        padding,
        essential: true,
      });
    } else {
      map.flyTo({
        center: [s.lng, s.lat],
        zoom: targetZoom,
        pitch: 60,
        bearing: -12,
        duration: 850,
        curve: 1.18,
        easing: (t) => 1 - Math.pow(1 - t, 3),
        padding,
        essential: true,
      });
    }
  }, []);

  const selectSpot = useCallback(
    (id: string, fly = true) => {
      const s = SPOT_BY_ID.get(id);
      if (!s) return;
      setSelected(id);
      setSelectedCustom(null);
      setSelectedStory(null);
      setPreset("");
      if (filter !== "All" && s.cat !== filter) setFilter("All");
      if (fly) flyToSpot(s);
    },
    [filter, flyToSpot],
  );

  // Refs synced in effects (never mutated during render) for stable MapLibre DOM listeners.
  const callbacksRef = useRef({
    selectSpot,
    dropMode,
    rainy,
    mood,
  });
  useEffect(() => {
    callbacksRef.current = { selectSpot, dropMode, rainy, mood };
  }, [selectSpot, dropMode, rainy, mood]);

  // Create the MapLibre map once.
  useEffect(() => {
    if (!mapNode.current || mapRef.current) return;
    const all = PRESETS[0];
    let map: MLMap;
    try {
      map = new MLMap({
        container: mapNode.current,
        style: napoliStyle as StyleSpecification,
        maxTileCacheSize: 250,
        maxTileCacheZoomLevels: 6,
        center: [all.lng, all.lat],
        zoom: 11.5,
        pitch: all.pitch,
        bearing: all.bearing,
        maxPitch: 70,
        minZoom: 10.6,
        maxBounds: [
          [13.94, 40.68],
          [14.56, 40.94],
        ],
        maxZoom: 19,
        attributionControl: { compact: true },
        canvasContextAttributes: { antialias: true },
      });
    } catch (e) {
      queueMicrotask(() => setMapError("This browser could not start the 3D map (WebGL unavailable)."));
      console.error(e);
      return;
    }
    mapRef.current = map;
    (window as unknown as { __napoliMap?: MLMap }).__napoliMap = map;

    const curtainFallback = window.setTimeout(() => setCurtainHidden(true), 2200);
    let overviewTimer: number | null = null;
    let overviewRaf = 0;

    map.on("load", () => {
      setReady(true);
      map.setLight({ anchor: "map", color: "#FFD9A6", intensity: 0.42, position: [1.15, 245, 28] });
      try {
        map.setTerrain({ source: "naples-dem", exaggeration: 1.35 });
      } catch (err) {
        console.warn("3D DEM terrain unavailable:", err);
      }
      fitAllSpots(map, false, all.pitch, all.bearing);
      addAreaLabels(map);

      // Lazily load Three.js 3D hero storefronts layer after initial paint so three.js never blocks mobile boot.
      import("./heroStorefronts")
        .then(({ createHeroStorefrontsLayer }) => {
          if (!mapRef.current) return;
          const hero = createHeroStorefrontsLayer(SPOTS);
          heroLayerRef.current = hero;
          const beforeLabel = map.getLayer("road-label-minor") ? "road-label-minor" : undefined;
          if (!map.getLayer(hero.layer.id)) map.addLayer(hero.layer, beforeLabel);
        })
        .catch((err) => {
          console.warn("Hero storefronts layer unavailable:", err);
        });

      // Dismiss warm-parchment curtain once first full frame is idle, then warm central Naples z=14 vector tiles.
      map.once("idle", () => {
        window.clearTimeout(curtainFallback);
        setCurtainHidden(true);
        const warmCentralTiles = () => {
          try {
            const src = map.getSource("openmaptiles") as unknown as { tiles?: string[] } | undefined;
            const tpl = src?.tiles?.[0];
            if (!tpl || !tpl.includes("{z}")) return;
            const z = 14;
            const n = 1 << z;
            const cx = Math.floor(((14.245 + 180) / 360) * n);
            const latRad = (40.842 * Math.PI) / 180;
            const cy = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n);
            for (let dx = -1; dx <= 1; dx++) {
              for (let dy = -1; dy <= 1; dy++) {
                const url = tpl.replace("{z}", String(z)).replace("{x}", String(cx + dx)).replace("{y}", String(cy + dy));
                fetch(url, { mode: "cors", credentials: "omit" }).catch(() => undefined);
              }
            }
          } catch {
            // ignore silent warm-up failure
          }
        };
        const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void }).requestIdleCallback;
        if (ric) ric(warmCentralTiles, { timeout: 2000 });
        else window.setTimeout(warmCentralTiles, 900);
      });

      // Defer loading overview 3D buildings until after first paint, then fade smoothly in.
      overviewRaf = window.requestAnimationFrame(() => {
        overviewTimer = window.setTimeout(() => {
          if (!mapRef.current || map.getSource("overview")) return;
          map.addSource("overview", {
            type: "geojson",
            data: OVERVIEW_BUILDINGS_URL,
            attribution: "",
          });
          const before3d = map.getLayer("building-3d") ? "building-3d" : undefined;
          const { mood: curMood, rainy: curRainy } = callbacksRef.current;
          const initBuilding =
            curMood === "evening"
              ? EVENING_BUILDING
              : curRainy
                ? RAIN_BUILDING
                : curMood === "morning"
                  ? MORNING_BUILDING
                  : undefined;
          map.addLayer(createOverviewLayerSpec(initBuilding) as never, before3d);
          window.requestAnimationFrame(() => {
            if (mapRef.current && map.getLayer("building-3d-overview")) {
              map.setPaintProperty("building-3d-overview", "fill-extrusion-opacity", 0.92);
            }
          });
        }, 120);
      });

      if (!routeOverlayRef.current) {
        routeOverlayRef.current = createRouteOverlay(map);
        renderRouteOverlay(map, routeOverlayRef.current, routeStateRef.current);
      }
    });

    const syncZoomClasses = () => {
      const el = appRef.current;
      if (!el) return;
      const z = map.getZoom();
      el.classList.toggle("is-wide-zoom", z < 14.5);
      el.classList.toggle("is-area-hidden", z < 12.5);
    };
    const syncCompass = () => {
      if (compassRef.current) {
        compassRef.current.style.transform = `rotate(${-map.getBearing()}deg)`;
      }
    };
    map.on("rotate", syncCompass);
    map.on("zoom", syncZoomClasses);
    syncZoomClasses();
    syncCompass();

    const declutter = () => {
      const pins = [...markersRef.current.values()].map((m) => m.el);
      pins.forEach((el) => el.classList.remove("label-collide"));
      if (map.getZoom() < 14.5) return;
      const placed: DOMRect[] = [];
      const order = pins
        .filter((el) => el.classList.contains("show-label"))
        .concat(pins.filter((el) => !el.classList.contains("show-label")));
      for (const el of order) {
        if (el.classList.contains("is-hidden")) continue;
        const lab = el.querySelector<HTMLElement>(".pin-label");
        if (!lab) continue;
        const r = lab.getBoundingClientRect();
        if (!r.width) continue;
        const hit = placed.some((q) => r.left < q.right + 4 && r.right > q.left - 4 && r.top < q.bottom + 3 && r.bottom > q.top - 3);
        if (hit && !el.classList.contains("show-label")) el.classList.add("label-collide");
        else placed.push(r);
      }
    };

    const setMoving = (moving: boolean) => {
      (window as unknown as { __napoliMapMoving?: boolean }).__napoliMapMoving = moving;
      window.dispatchEvent(new Event("napoli-map-move"));
    };
    map.on("movestart", () => setMoving(true));
    map.on("moveend", () => {
      setMoving(false);
      declutter();
    });
    map.on("zoomend", declutter);
    const declutterTimer = window.setTimeout(declutter, 1500);

    map.on("pitchend", () => setIs3D(map.getPitch() > 5));
    map.on("error", (e) => {
      console.warn("Map error:", e.error?.message ?? e);
    });
    map.on("dragstart", () => setPreset(""));
    map.on("render", () => {
      if (routeOverlayRef.current) renderRouteOverlay(map, routeOverlayRef.current, routeStateRef.current);
    });

    // Spot pins
    const markers = markersRef.current;
    for (const s of SPOTS) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "pin";
      el.dataset.spot = s.id;
      el.dataset.cat = s.cat;
      el.setAttribute("aria-label", s.name);
      el.innerHTML =
        '<span class="pin-day-ring"></span>' +
        '<span class="pin-ground"></span>' +
        '<span class="pin-shadow"></span>' +
        '<span class="pin-body">' + pinSvg(s) + "</span>" +
        (s.id === "lego" ? '<span class="pin-lego-tag">LEGO</span>' : "") +
        (s.id === "vesuvius" ? '<span class="pin-rain-badge" aria-hidden="true"><svg viewBox="0 0 12 12"><path d="M6 1.2C6 1.2 2.4 5.4 2.4 7.6a3.6 3.6 0 0 0 7.2 0C9.6 5.4 6 1.2 6 1.2Z"/></svg></span>' : "") +
        '<span class="pin-label"></span>';
      if (s.id === "lego") el.classList.add("pin-lego");
      if (s.cat !== "Sights" || s.id === "sotterranea" || s.id === "lego") el.classList.add("pin-indoor");
      (el.querySelector(".pin-label") as HTMLElement).textContent = s.name;
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        callbacksRef.current.selectSpot(s.id);
      });
      el.addEventListener("mouseenter", () => {
        hoveredRef.current = s.id;
        heroLayerRef.current?.setState({ hoveredId: s.id });
      });
      el.addEventListener("mouseleave", () => {
        if (hoveredRef.current === s.id) {
          hoveredRef.current = null;
          heroLayerRef.current?.setState({ hoveredId: null });
        }
      });
      const marker = new Marker({ element: el, anchor: "bottom" }).setLngLat([s.lng, s.lat]).addTo(map);
      markers.set(s.id, { marker, el });
    }

    map.on("click", (e) => {
      if (!IS_GUEST && callbacksRef.current.dropMode) {
        setPendingDrop({ lat: e.lngLat.lat, lng: e.lngLat.lng });
        setDropMode(false);
        return;
      }
      setSelected(null);
      setSelectedCustom(null);
    });

    // Long-press (~550 ms) on the map canvas drops a spontaneous pin (disabled in Guest Mode).
    const canvas = map.getCanvas();
    let pressTimer: number | null = null;
    let pressStart: { x: number; y: number } | null = null;
    const cancelPress = () => {
      if (pressTimer !== null) window.clearTimeout(pressTimer);
      pressTimer = null;
      pressStart = null;
    };
    if (!IS_GUEST) {
      canvas.addEventListener("pointerdown", (ev) => {
        if (ev.pointerType === "mouse" && ev.button !== 0) return;
        cancelPress();
        pressStart = { x: ev.clientX, y: ev.clientY };
        pressTimer = window.setTimeout(() => {
          if (!pressStart) return;
          const rect = canvas.getBoundingClientRect();
          const ll = map.unproject([pressStart.x - rect.left, pressStart.y - rect.top]);
          pressTimer = null;
          pressStart = null;
          setDropMode(false);
          setPendingDrop({ lat: ll.lat, lng: ll.lng });
        }, 550);
      });
      canvas.addEventListener("pointermove", (ev) => {
        if (pressStart && Math.hypot(ev.clientX - pressStart.x, ev.clientY - pressStart.y) > 9) cancelPress();
      });
      canvas.addEventListener("pointerup", cancelPress);
      canvas.addEventListener("pointercancel", cancelPress);
      canvas.addEventListener("contextmenu", (ev) => ev.preventDefault());
      map.on("movestart", cancelPress);
    }

    const customMarkers = customMarkersRef.current;
    return () => {
      cancelPress();
      window.clearTimeout(curtainFallback);
      window.clearTimeout(declutterTimer);
      if (overviewTimer !== null) window.clearTimeout(overviewTimer);
      if (overviewRaf) window.cancelAnimationFrame(overviewRaf);
      if (watchRef.current !== null && "geolocation" in navigator) {
        navigator.geolocation.clearWatch(watchRef.current);
        watchRef.current = null;
      }
      markers.clear();
      customMarkers.clear();
      storyMarkersRef.current = [];
      routeOverlayRef.current = null;
      heroLayerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Reflect filter, optional layers, selection, day filter, and visited state on pins.
  useEffect(() => {
    const dayStopIndex = new Map<string, number>();
    if (dayFilter !== "all") {
      stopsForDay(dayFilter).forEach((s, idx) => dayStopIndex.set(s.id, idx + 1));
    }
    markersRef.current.forEach(({ el }, id) => {
      const s = SPOT_BY_ID.get(id);
      if (!s) return;
      const hidden =
        (filter !== "All" && s.cat !== filter) ||
        (!!s.rainyOnly && !rainy && selected !== id) ||
        (!!s.runPark && !layers.runParks && selected !== id) ||
        (!!s.shopGallery && !layers.shops && selected !== id) ||
        (!!s.novelty && !layers.novelties && selected !== id) ||
        (!!s.cosyOnly && !layers.cosy && !rainy && selected !== id) ||
        (!!s.viewpoint && !layers.viewpoints && filter !== "Viewpoints" && selected !== id) ||
        (!!s.curiosity && !layers.curiosities && !(rainy && !!s.rainyBackup) && selected !== id) ||
        (!!s.dioramaModel && !layers.dioramas && !rainy && selected !== id) ||
        (!!s.proteinFitness && !layers.protein && selected !== id);
      el.classList.toggle("is-hidden", hidden);
      el.classList.toggle("is-selected", selected === id);
      el.classList.toggle("is-visited", !!visited[id]);
      el.classList.toggle("show-label", selected === id);
      const onDay = dayFilter !== "all";
      const match = onDay && dayOf(id) === dayFilter;
      el.classList.toggle("is-rain-closed", rainy && id === "vesuvius" && plannedDay(id) === "sat");
      el.classList.toggle("is-rain-promoted", rainy && !!s.rainyBackup && dayOf(id) === "sat");
      el.classList.toggle("is-day-match", match);
      el.classList.toggle("is-day-dim", onDay && !match);
      const stopNo = match ? (dayStopIndex.get(id) ?? 0) : 0;
      el.dataset.stop = stopNo ? String(stopNo) : "";

      const procidaStop = PROCIDA_STOP_BY_ID.get(id);
      el.classList.toggle("is-procida-stop", procida && !!procidaStop);
      if (procida && procidaStop) el.dataset.stop = String(procidaStop.n);
      else if (procida) el.classList.add("is-day-dim");
    });
  }, [filter, selected, visited, ready, dayFilter, dayOf, plannedDay, stopsForDay, rainy, procida, layers]);

  // Sync selection, hover, day filter, lighting mood, and rainy state into the Three.js hero storefronts layer.
  useEffect(() => {
    const dayMatchIds = procida
      ? new Set(PROCIDA_IDS)
      : dayFilter === "all"
        ? null
        : new Set(stopsForDay(dayFilter).map((s) => s.id));
    heroLayerRef.current?.setState({
      selectedId: selected,
      hoveredId: hoveredRef.current,
      rainy,
      mood,
      dayFilter: procida ? "procida" : dayFilter,
      dayMatchIds,
    });
  }, [selected, rainy, mood, dayFilter, stopsForDay, ready, procida]);

  // Lighting mood + Rainy weather shift on MapLibre layers.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    applyMapAtmosphere(map, mood, rainy);
  }, [rainy, mood, ready]);

  // Render custom pins as hammered-copper markers.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const markers = customMarkersRef.current;
    const ids = new Set(Object.keys(customPins));
    markers.forEach((m, id) => {
      if (!ids.has(id)) {
        m.remove();
        markers.delete(id);
      }
    });
    for (const pin of Object.values(customPins)) {
      let marker = markers.get(pin.id);
      if (!marker) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "pin pin-custom";
        el.dataset.custom = pin.id;
        el.innerHTML = '<span class="pin-ground"></span><span class="pin-shadow"></span><span class="pin-body">' + customPinSvg() + "</span>";
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          setSelected(null);
          setSelectedStory(null);
          setSelectedCustom(pin.id);
        });
        marker = new Marker({ element: el, anchor: "bottom" }).setLngLat([pin.lng, pin.lat]).addTo(map);
        markers.set(pin.id, marker);
      } else {
        marker.setLngLat([pin.lng, pin.lat]);
      }
      const el = marker.getElement();
      el.setAttribute("aria-label", pin.title);
      el.classList.toggle("is-selected", selectedCustom === pin.id);
    }
  }, [customPins, ready, selectedCustom]);

  // Opt-in Naples Story Pins layer (OFF by default so sunny map stays calm).
  useEffect(() => {
    for (const m of storyMarkersRef.current) m.remove();
    storyMarkersRef.current = [];
    const map = mapRef.current;
    if (!map || !ready || !layers.stories) return;
    for (const st of STORY_PINS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "story-pin";
      btn.setAttribute("aria-label", "Story: " + st.title);
      btn.innerHTML =
        '<span class="story-pin-dot" aria-hidden="true">✦</span>' +
        '<span class="story-pin-label">' + st.title + "</span>";
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        setSelected(null);
        setSelectedCustom(null);
        setSelectedStory(st);
        map.flyTo({
          center: [st.lng, st.lat],
          zoom: Math.max(map.getZoom(), 15.8),
          pitch: map.getPitch() > 5 ? 48 : 0,
          duration: 780,
          curve: 1.18,
          easing: (t) => 1 - Math.pow(1 - t, 3),
          essential: true,
        });
      });
      const marker = new Marker({ element: btn, anchor: "bottom" }).setLngLat([st.lng, st.lat]).addTo(map);
      storyMarkersRef.current.push(marker);
    }
    return () => {
      for (const m of storyMarkersRef.current) m.remove();
      storyMarkersRef.current = [];
    };
  }, [layers.stories, ready]);

  const frameDay = useCallback(
    (day: TripDay) => {
      const map = mapRef.current;
      if (!map) return;
      const stops = stopsForDay(day);
      if (!stops.length) return;
      const b = new LngLatBounds();
      for (const s of stops) b.extend([s.lng, s.lat]);
      const mobile = isMobile();
      const wide = stops.some((s) => s.dayTrip);
      map.fitBounds(b, {
        padding: mobile
          ? { top: wide ? 250 : 230, bottom: wide ? 90 : 70, left: wide ? 48 : 40, right: wide ? 60 : 56 }
          : { top: wide ? 230 : 210, bottom: wide ? 100 : 70, left: wide ? 110 : 80, right: wide ? 120 : 90 },
        pitch: is3D ? (wide ? 40 : 48) : 0,
        maxZoom: wide ? 15 : 16.2,
        duration: 1600,
        essential: true,
      });
    },
    [stopsForDay, is3D],
  );

  const frameProcida = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const b = new LngLatBounds();
    for (const id of PROCIDA_IDS) {
      const sp = SPOT_BY_ID.get(id);
      if (sp) b.extend([sp.lng, sp.lat]);
    }
    const mobile = isMobile();
    map.fitBounds(b, {
      padding: mobile
        ? { top: 300, bottom: 120, left: 46, right: 96 }
        : { top: 250, bottom: 170, left: 120, right: 130 },
      pitch: is3D ? 28 : 0,
      bearing: 0,
      maxZoom: 13,
      duration: 1800,
      essential: true,
    });
  }, [is3D]);

  const setRainyMode = useCallback(
    (next: boolean) => {
      setRainy(next);
      // Rainy mode: the Procida detour is a sunny-Sunday plan only.
      if (next && procida) setProcida(false);
      if (dayFilter !== "all" && !selected) {
        window.setTimeout(() => frameDay(dayFilter), 0);
      }
    },
    [procida, dayFilter, selected, frameDay],
  );

  const goPreset = useCallback(
    (p: Preset) => {
      const map = mapRef.current;
      if (!map) return;
      setPreset(p.id);
      setSelected(null);
      const pitch = is3D ? p.pitch : 0;
      if (p.id === "all") {
        fitAllSpots(map, true, pitch, p.bearing);
        return;
      }
      map.flyTo({
        center: [p.lng, p.lat],
        zoom: zoomForSpan(map, p.span, p.lat),
        pitch,
        bearing: p.bearing,
        duration: 1800,
        padding: { top: 0, bottom: 0, left: 0, right: 0 },
        essential: true,
      });
    },
    [is3D],
  );

  const chooseDay = useCallback(
    (d: DayFilter) => {
      setProcida(false);
      setDayFilter(d);
      setSelected(null);
      setPreset("");
      if (d === "all") {
        const map = mapRef.current;
        if (map) fitAllSpots(map, true, is3D ? PRESETS[0].pitch : 0, PRESETS[0].bearing);
      } else {
        frameDay(d);
      }
    },
    [frameDay, is3D],
  );

  const toggleProcida = useCallback(() => {
    if (rainy) return;
    const next = !procida;
    setProcida(next);
    setSelected(null);
    if (next) {
      setDayFilter("all");
      setPreset("");
      window.setTimeout(() => frameProcida(), 0);
    } else {
      const map = mapRef.current;
      if (map) fitAllSpots(map, true, is3D ? PRESETS[0].pitch : 0, PRESETS[0].bearing);
    }
  }, [rainy, procida, frameProcida, is3D]);

  const jumpProcida = useCallback((id: string) => {
    setSelected(id);
    const sp = SPOT_BY_ID.get(id);
    const map = mapRef.current;
    if (!sp || !map) return;
    map.flyTo({
      center: [sp.lng, sp.lat],
      zoom: 16.4,
      pitch: 58,
      bearing: -12,
      duration: 1600,
      curve: 1.3,
      padding: isMobile()
        ? { top: 120, bottom: 330, left: 0, right: 0 }
        : { top: 110, bottom: 0, left: 0, right: 440 },
      essential: true,
    });
  }, []);

  const toggle3D = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const next = !is3D;
    setIs3D(next);
    try {
      map.setTerrain(next ? { source: "naples-dem", exaggeration: 1.35 } : null);
    } catch {
      /* ignore */
    }
    map.easeTo({ pitch: next ? TILT_3D : 0, duration: 680, easing: (t) => 1 - Math.pow(1 - t, 3), essential: true });
  }, [is3D]);

  const resetNorth = useCallback(() => {
    mapRef.current?.easeTo({ bearing: 0, duration: 520, easing: (t) => 1 - Math.pow(1 - t, 3), essential: true });
  }, []);

  const zoomIn = useCallback(() => mapRef.current?.zoomIn({ duration: 300 }), []);
  const zoomOut = useCallback(() => mapRef.current?.zoomOut({ duration: 300 }), []);

  const toggleGps = useCallback(() => {
    if (gpsState === "on") {
      if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
      gpsMarkerRef.current?.remove();
      gpsMarkerRef.current = null;
      setGpsPos(null);
      setGpsState("off");
      return;
    }
    if (!("geolocation" in navigator)) {
      showToast("Location is not available in this browser.");
      return;
    }
    setGpsState("locating");
    let first = true;
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const map = mapRef.current;
        if (!map) return;
        const ll: [number, number] = [pos.coords.longitude, pos.coords.latitude];
        if (!gpsMarkerRef.current) {
          const el = document.createElement("div");
          el.className = "gps-dot";
          el.innerHTML = '<span class="gps-pulse"></span><span class="gps-core"></span>';
          gpsMarkerRef.current = new Marker({ element: el }).setLngLat(ll).addTo(map);
        } else {
          gpsMarkerRef.current.setLngLat(ll);
        }
        setGpsState("on");
        setGpsPos({ lat: ll[1], lng: ll[0] });
        if (first) {
          first = false;
          map.flyTo({
            center: ll,
            zoom: Math.max(map.getZoom(), 16),
            duration: 850,
            curve: 1.18,
            easing: (t) => 1 - Math.pow(1 - t, 3),
            essential: true,
          });
        }
      },
      (err) => {
        setGpsState("off");
        watchRef.current = null;
        if (err.code === err.PERMISSION_DENIED) {
          showToast("Location permission denied. Allow location access to see where you are.");
        } else {
          showToast("Could not get your location right now. Try again in a moment.");
        }
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
    );
  }, [gpsState, showToast]);

  const handleToggleVisited = useCallback(
    (id: string) => {
      const stamped = trip.toggleVisited(id);
      if (stamped) {
        const markerEl = markersRef.current.get(id)?.el;
        if (markerEl) {
          markerEl.classList.remove("pin-just-stamped");
          void markerEl.offsetWidth;
          markerEl.classList.add("pin-just-stamped");
          window.setTimeout(() => markerEl.classList.remove("pin-just-stamped"), 650);
        }
      }
    },
    [trip],
  );

  const handleUploadRoute = useCallback(
    (who: Player, route: WalkRoute) => {
      trip.saveRoute(who, route);
      setShowRoutes(true);
      const map = mapRef.current;
      if (map && route.points.length >= 2) {
        const b = new LngLatBounds();
        for (const p of route.points) b.extend([p.lng, p.lat]);
        map.fitBounds(b, {
          padding: isMobile()
            ? { top: 210, bottom: 80, left: 40, right: 50 }
            : { top: 180, bottom: 80, left: 80, right: 440 },
          maxZoom: 16.5,
          duration: 1200,
          essential: true,
        });
      }
    },
    [trip],
  );

  const handleSaveCustomPin = useCallback(
    (draft: CustomPinDraft) => {
      if (!pendingDrop) return;
      const id = trip.saveCustomPin(pendingDrop, draft);
      setPendingDrop(null);
      if (id) setSelectedCustom(id);
    },
    [pendingDrop, trip],
  );

  const handleDeleteCustomPin = useCallback(
    (id: string) => {
      setSelectedCustom(null);
      trip.deleteCustomPin(id);
    },
    [trip],
  );

  const handleLogProtein = useCallback(
    (grams: number, dishName: string) => {
      trip.logProteinGrams(grams, dishName, dayFilter !== "all" ? dayFilter : "fri");
    },
    [trip, dayFilter],
  );

  const toggleLayer = useCallback((key: keyof LayerToggles) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const toggleRun = useCallback(
    (runId: string) => {
      const wasOn = activeRunIds.includes(runId);
      setActiveRunIds((prev) => (prev.includes(runId) ? prev.filter((id) => id !== runId) : [...prev, runId]));
      if (!wasOn) {
        setLayers((prev) => (prev.runParks ? prev : { ...prev, runParks: true }));
        const r = RUN_ROUTES.find((x) => x.id === runId);
        const map = mapRef.current;
        if (r && map && r.coords.length >= 2) {
          const b = new LngLatBounds();
          for (const [lng, lat] of r.coords) b.extend([lng, lat]);
          map.fitBounds(b, {
            padding: isMobile()
              ? { top: 120, bottom: 110, left: 40, right: 40 }
              : { top: 120, bottom: 90, left: 100, right: 120 },
            pitch: is3D ? 44 : 0,
            maxZoom: 15.2,
            duration: 1200,
            essential: true,
          });
          if (isMobile()) setDrawer(null);
        }
      }
    },
    [activeRunIds, is3D],
  );

  const flyToLocation = useCallback(
    (lng: number, lat: number, spotId?: string) => {
      setDrawer(null);
      if (spotId) {
        const sp = SPOT_BY_ID.get(spotId);
        if (sp?.runPark) setLayers((prev) => (prev.runParks ? prev : { ...prev, runParks: true }));
        if (sp?.rainyOnly) setRainyMode(true);
        selectSpot(spotId);
        return;
      }
      const map = mapRef.current;
      if (map) {
        map.flyTo({
          center: [lng, lat],
          zoom: 16.2,
          pitch: is3D ? 48 : 0,
          duration: 820,
          curve: 1.18,
          easing: (t) => 1 - Math.pow(1 - t, 3),
          essential: true,
        });
      }
    },
    [is3D, selectSpot, setRainyMode],
  );

  const openFromList = useCallback(
    (id: string) => {
      setDrawer(null);
      selectSpot(id);
    },
    [selectSpot],
  );

  const openLogPlace = useCallback(() => {
    setSelected(null);
    setDrawer("journal");
    setJournalSubTab("journal");
    setLogFocusSignal((n) => n + 1);
  }, []);

  const copyGuestLink = useCallback(() => {
    const url = window.location.origin + window.location.pathname + "?guest=1";
    navigator.clipboard?.writeText(url).catch(() => undefined);
    setGuestLinkCopied(true);
    showToast("Guest link copied (read-only, no personal names)");
    window.setTimeout(() => setGuestLinkCopied(false), 2400);
  }, [showToast]);

  const nearestInfo = useMemo(() => {
    if (!gpsPos) return null;
    const unvisited = SPOTS.filter((sp) => !visited[sp.id]);
    const nearest = nearestOf(gpsPos, unvisited);
    let nextDay: { item: Spot; metres: number } | null = null;
    if (dayFilter !== "all" && !procida) {
      const stop = stopsForDay(dayFilter).find((sp) => !visited[sp.id]);
      if (stop) nextDay = { item: stop, metres: nearestOf(gpsPos, [stop])!.metres };
    }
    return { nearest, nextDay };
  }, [gpsPos, visited, dayFilter, procida, stopsForDay]);

  const weatherChip = useMemo<{ id: "rain" | "clear"; text: string } | null>(() => {
    if (!weather) return null;
    if (isRainyWeather(weather) && !rainy) return { id: "rain", text: "Raining in Naples now · Switch to Rainy Mode" };
    if (isClearWeather(weather) && dayFilter === "sun" && !procida && !rainy) {
      return { id: "clear", text: "Clear skies in Naples · Try Procida Detour" };
    }
    return null;
  }, [weather, rainy, dayFilter, procida]);

  type ActiveChip = { kind: "filter" | "day" | "preset" | "rainy" | "procida"; label: string };
  const activeChips = useMemo<ActiveChip[]>(() => {
    const chips: ActiveChip[] = [];
    if (filter !== "All") chips.push({ kind: "filter", label: filter });
    if (dayFilter !== "all") {
      chips.push({ kind: "day", label: TRIP_DAYS.find((d) => d.id === dayFilter)?.pill ?? dayFilter });
    }
    if (preset && preset !== "all") {
      chips.push({ kind: "preset", label: PRESETS.find((p) => p.id === preset)?.label ?? preset });
    }
    if (rainy) chips.push({ kind: "rainy", label: "Rainy" });
    if (procida) chips.push({ kind: "procida", label: "Procida" });
    return chips;
  }, [filter, dayFilter, preset, rainy, procida]);

  const clearActiveChip = useCallback(
    (kind: ActiveChip["kind"]) => {
      switch (kind) {
        case "filter":
          setFilter("All");
          break;
        case "day":
          chooseDay("all");
          break;
        case "preset":
          goPreset(PRESETS[0]);
          break;
        case "rainy":
          setRainyMode(false);
          break;
        case "procida":
          toggleProcida();
          break;
      }
    },
    [chooseDay, goPreset, setRainyMode, toggleProcida],
  );

  const handleToggleExplore = useCallback(() => {
    setDrawer((cur) => (cur ? null : "directory"));
  }, []);

  const handleToggleDrawerTab = useCallback((tab: DrawerTab) => {
    setDrawer((cur) => (cur === tab ? null : tab));
  }, []);

  const handleAcceptWeatherChip = useCallback(
    (id: "rain" | "clear") => {
      if (id === "rain") setRainyMode(true);
      else if (!rainy) toggleProcida();
      setWeatherChipDismissed(id);
    },
    [rainy, setRainyMode, toggleProcida],
  );

  return (
    <div
      ref={appRef}
      className={
        "app" +
        (selectedSpot ? " has-card" : "") +
        (drawer ? " has-drawer" : "") +
        " is-wide-zoom" +
        (rainy ? " is-rainy" : "") +
        " is-mood-" +
        mood
      }
    >
      <div ref={mapNode} className="map" />
      {rainy && (
        <Suspense fallback={null}>
          <RainCanvas active={rainy} />
        </Suspense>
      )}
      {mapError && <div className="map-error">{mapError}</div>}

      <div className={"load-curtain" + (curtainHidden ? " is-hidden" : "")} aria-hidden={curtainHidden}>
        <div className="load-curtain-inner">
          {IS_GUEST ? (
            <GuestAvatarIcon size={72} className="load-curtain-avatar load-curtain-avatar-guest" />
          ) : (
            <img
              className="load-curtain-avatar"
              src={import.meta.env.BASE_URL + "avatars/couple.jpg"}
              alt=""
              width={72}
              height={72}
            />
          )}
          <span className="load-curtain-title">Sogni di Napoli</span>
        </div>
      </div>

      <TopBar
        isGuest={IS_GUEST}
        weather={weather}
        online={online}
        drawer={drawer}
        hasActiveChips={activeChips.length > 0}
        filter={filter}
        visitedCount={visitedCount}
        sync={sync}
        offlineReady={offlineReady}
        preset={preset}
        dayFilter={dayFilter}
        procida={procida}
        rainy={rainy}
        onToggleExplore={handleToggleExplore}
        onToggleDrawerTab={handleToggleDrawerTab}
        onSelectFilter={setFilter}
        onSelectPreset={goPreset}
        onSelectDay={chooseDay}
        onToggleProcida={toggleProcida}
      />

      <StatusBanners
        dropMode={dropMode}
        onCancelDrop={() => setDropMode(false)}
        showGpsPill={gpsState === "on" && !!gpsPos && !selectedSpot && !selectedCustom}
        nearestInfo={nearestInfo}
        dayFilter={dayFilter}
        onFlyToGpsTarget={selectSpot}
        weatherChip={weatherChip}
        weatherChipDismissed={weatherChipDismissed}
        onAcceptWeatherChip={handleAcceptWeatherChip}
        onDismissWeatherChip={setWeatherChipDismissed}
        procida={procida}
        onCloseProcida={toggleProcida}
        onJumpProcida={jumpProcida}
        rainy={rainy}
        sunsetText={sunsetInfo.text}
      />

      <nav className="dock" aria-label="Quick actions" data-dock>
        <button type="button" className="dock-btn dock-spots" data-dock-spots onClick={() => setDrawer((d) => (d ? null : "directory"))}>
          <List size={16} strokeWidth={2} />
          <span>{IS_GUEST ? "Explore Spots" : "Spots & Days"}</span>
        </button>
        {IS_GUEST ? (
          <button type="button" className="dock-btn dock-log" data-dock-guide onClick={() => setCheatOpen(true)}>
            <BookOpen size={16} strokeWidth={2} />
            <span>Ordering Guide</span>
          </button>
        ) : (
          <button type="button" className="dock-btn dock-log" data-dock-log onClick={openLogPlace}>
            <Plus size={16} strokeWidth={2.2} />
            <span>Log a place</span>
          </button>
        )}
        <button
          type="button"
          className={"dock-btn dock-gps ctl-gps" + (gpsState === "on" ? " is-active" : "")}
          data-dock-gps
          aria-label="Locate me"
          onClick={toggleGps}
        >
          <LocateFixed size={17} strokeWidth={2} />
        </button>
      </nav>

      {activeChips.length > 0 && !drawer && (
        <div className="active-chip-row" data-active-chip>
          <span className="active-chip">
            {activeChips[0].label}
            {activeChips.length > 1 && <span className="active-chip-more">+{activeChips.length - 1}</span>}
            <button
              type="button"
              className="active-chip-x"
              aria-label={"Clear " + activeChips[0].label}
              onClick={() => clearActiveChip(activeChips[0].kind)}
            >
              <X size={12} strokeWidth={2.4} />
            </button>
          </span>
        </div>
      )}

      <MapControls
        isGuest={IS_GUEST}
        mood={mood}
        rainy={rainy}
        procida={procida}
        weather={weather}
        online={online}
        dropMode={dropMode}
        is3D={is3D}
        gpsState={gpsState}
        compassRef={compassRef}
        onSelectMood={setMood}
        onSelectRainy={setRainyMode}
        onToggleProcida={toggleProcida}
        onToggleDropMode={() => setDropMode((v) => !v)}
        onToggle3D={toggle3D}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onResetNorth={resetNorth}
        onToggleGps={toggleGps}
      />

      {selectedCustom && customPins[selectedCustom] && (
        <CustomPinCard
          pin={customPins[selectedCustom]}
          isGuest={IS_GUEST}
          onClose={() => setSelectedCustom(null)}
          onDelete={handleDeleteCustomPin}
        />
      )}

      <Suspense fallback={null}>
        {pendingDrop && (
          <CustomPinModal
            lat={pendingDrop.lat}
            lng={pendingDrop.lng}
            onCancel={() => setPendingDrop(null)}
            onSave={handleSaveCustomPin}
            onError={showToast}
          />
        )}
        {cheatOpen && <CheatSheet onClose={() => setCheatOpen(false)} />}
        {guide && <GuideModal kind={guide} isGuest={IS_GUEST} onClose={() => setGuide(null)} />}
        {wrappedOpen && (
          <WrappedModal
            visited={visited}
            records={records}
            routes={routes}
            vitals={vitals}
            onClose={() => setWrappedOpen(false)}
            onError={showToast}
          />
        )}
      </Suspense>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}

      {selectedStory && !selectedSpot && (
        <StoryCard story={selectedStory} onClose={() => setSelectedStory(null)} />
      )}

      {selectedSpot && (
        <SpotCard
          key={selectedSpot.id}
          spot={selectedSpot}
          isGuest={IS_GUEST}
          visited={!!visited[selectedSpot.id]}
          openStatus={openStatusMap[selectedSpot.id]}
          plannedDay={plannedDay(selectedSpot.id)}
          activeDay={dayOf(selectedSpot.id)}
          rainy={rainy}
          sunsetText={sunsetInfo.text}
          record={records[selectedSpot.id]}
          player={player}
          appElRef={appRef}
          onClose={() => setSelected(null)}
          onAssignDay={trip.assignDay}
          onToggleVisited={handleToggleVisited}
          onLogProtein={handleLogProtein}
          onPlayerChange={setPlayer}
          onSaveScore={trip.saveScore}
          onSavePolaroid={trip.savePolaroid}
          onRemovePolaroid={trip.removePolaroid}
          onError={showToast}
        />
      )}

      {drawer && (
        <ExploreDrawer
          drawer={drawer}
          isGuest={IS_GUEST}
          online={online}
          swReady={swReady}
          offlineLabel={offlineLabel}
          hasActiveChips={activeChips.length > 0}
          visitedCount={visitedCount}
          visited={visited}
          openStatusMap={openStatusMap}
          rightNowData={rightNowData}
          preset={preset}
          dayFilter={dayFilter}
          procida={procida}
          rainy={rainy}
          mood={mood}
          is3D={is3D}
          dropMode={dropMode}
          guestLinkCopied={guestLinkCopied}
          layers={layers}
          bookings={bookings}
          player={player}
          records={records}
          quests={quests}
          routes={routes}
          showRoutes={showRoutes}
          vitals={vitals}
          cipher={cipher}
          activeRunIds={activeRunIds}
          journalSubTab={journalSubTab}
          loggedPlaces={sortedLoggedPlaces}
          logFocusSignal={logFocusSignal}
          plannedDay={plannedDay}
          onClose={() => setDrawer(null)}
          onSelectTab={setDrawer}
          onSelectFilter={setFilter}
          onSelectPreset={goPreset}
          onSelectDay={chooseDay}
          onToggleProcida={toggleProcida}
          onSelectRainy={setRainyMode}
          onSelectMood={setMood}
          onToggleLayer={toggleLayer}
          onToggle3D={toggle3D}
          onToggleDropMode={() => setDropMode((v) => !v)}
          onResetNorth={resetNorth}
          onCopyGuestLink={copyGuestLink}
          onOpenSpot={openFromList}
          onOpenLogPlace={openLogPlace}
          onOpenGuide={setGuide}
          onOpenCheatSheet={() => setCheatOpen(true)}
          onOpenRuns={() => {
            setDrawer("journal");
            setJournalSubTab("runs");
          }}
          onOpenWrapped={() => setWrappedOpen(true)}
          onSaveBooking={trip.saveBooking}
          onPlayerChange={setPlayer}
          onToggleQuest={trip.toggleQuest}
          onToggleShowRoutes={() => setShowRoutes((v) => !v)}
          onUploadRoute={handleUploadRoute}
          onClearRoute={trip.clearRoute}
          onSaveVital={trip.saveVital}
          onSolveClue={trip.solveCipherClue}
          onSaveSecretNote={trip.saveCipherSecretNote}
          onToggleRun={toggleRun}
          onFlyTo={flyToLocation}
          onJournalSubTabChange={setJournalSubTab}
          onSaveLogged={trip.saveLoggedPlace}
          onDeleteLogged={trip.deleteLoggedPlace}
          onToast={showToast}
        />
      )}
    </div>
  );
}
