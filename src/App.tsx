import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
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
  type Spot,
  type TripDay,
} from "./spots";
import { createOverviewLayerSpec, napoliStyle, OVERVIEW_BUILDINGS_URL } from "./mapStyle";
import type { HeroStorefrontsController } from "./heroStorefronts";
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
import { useMapCamera, warmKeyPresetTiles } from "./hooks/useMapCamera";
import { estimateWalkBetween } from "./map/walkingRoutes";
import {
  EVENING_BUILDING,
  MORNING_BUILDING,
  PROCIDA_IDS,
  RAIN_BUILDING,
  addAreaLabels,
  applyMapAtmosphere,
  createRouteOverlay,
  fitAllSpots,
  isMobile,
  renderRouteOverlay,
  type RouteOverlay,
  type RouteRenderState,
} from "./map/routeOverlay";
import {
  hasGpuPinAtPoint,
  initGpuPins,
  pulseSelectedGpuPin,
  syncGpuPins,
  type GpuPinsState,
} from "./map/gpuPins";
import CustomPinCard from "./components/CustomPinCard";
import type { LayerToggles } from "./components/ExploreDrawer";
import { GuestAvatarIcon } from "./components/icons";
import MapControls from "./components/MapControls";
import SpotCard from "./components/SpotCard";
import StatusBanners from "./components/StatusBanners";
import StoryCard, { type StoryPin } from "./components/StoryCard";
import TopBar, { type DayFilter, type DrawerTab } from "./components/TopBar";
import UpNextPill from "./components/UpNextPill";
import "./App.css";

const RainCanvas = lazy(() => import("./RainCanvas"));
const CheatSheet = lazy(() => import("./CheatSheet"));
const WrappedModal = lazy(() => import("./WrappedModal"));
const CustomPinModal = lazy(() => import("./CustomPinModal"));
const GuideModal = lazy(() => import("./GuideModal"));
const ExploreDrawer = lazy(() => import("./components/ExploreDrawer"));
const SearchModal = lazy(() => import("./components/SearchModal"));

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

function hasActiveRoutes(state: RouteRenderState): boolean {
  return (
    state.routeStops.length > 1 ||
    state.procida ||
    state.activeRunIds.length > 0 ||
    (state.showRoutes && Boolean(state.routes.david || state.routes.ale))
  );
}

type UpNextInfo = {
  key: string;
  spot: Spot;
  dayLabel: string;
  distanceKm: number | null;
  walkMinutes: number | null;
  hillWarning: string | null;
};

function computeUpNext(
  dayFilter: DayFilter,
  stopsForDay: (day: TripDay) => Spot[],
  visited: Record<string, boolean>,
  gpsOrigin: { lat: number; lng: number } | null,
): UpNextInfo | null {
  const candidateDays: TripDay[] = dayFilter === "all" ? ["fri", "sat", "sun", "mon"] : [dayFilter];
  for (const d of candidateDays) {
    const stops = stopsForDay(d);
    const nextIdx = stops.findIndex((s) => !visited[s.id]);
    if (nextIdx === -1) continue;
    const spot = stops[nextIdx];
    const dayLabel = TRIP_DAYS.find((td) => td.id === d)?.pill ?? d;
    const origin =
      gpsOrigin ?? (nextIdx > 0 ? { lng: stops[nextIdx - 1].lng, lat: stops[nextIdx - 1].lat } : null);
    const est = origin ? estimateWalkBetween(origin, spot) : null;
    return {
      key: `${d}:${spot.id}`,
      spot,
      dayLabel,
      distanceKm: est ? est.distanceKm : null,
      walkMinutes: est ? est.walkMinutes : null,
      hillWarning: est ? est.hillWarning : null,
    };
  }
  return null;
}

function enableLayersForSpot(prev: LayerToggles, spot: Spot): LayerToggles {
  const next: LayerToggles = {
    ...prev,
    runParks: prev.runParks || !!spot.runPark,
    shops: prev.shops || !!spot.shopGallery,
    novelties: prev.novelties || !!spot.novelty,
    cosy: prev.cosy || !!spot.cosyOnly,
    viewpoints: prev.viewpoints || !!spot.viewpoint,
    curiosities: prev.curiosities || !!spot.curiosity,
    dioramas: prev.dioramas || !!spot.dioramaModel,
    protein: prev.protein || !!spot.proteinFitness,
  };
  return (Object.keys(prev) as (keyof LayerToggles)[]).every((k) => prev[k] === next[k]) ? prev : next;
}

function PerfHud({
  mapRef,
  ready,
  onClose,
}: {
  mapRef: RefObject<MLMap | null>;
  ready: boolean;
  onClose: () => void;
}) {
  const [stats, setStats] = useState<{ fps: number; frameMs: number; glMs: number | null }>({
    fps: 60,
    frameMs: 16.7,
    glMs: null,
  });

  useEffect(() => {
    let rafId = 0;
    let frames = 0;
    let windowStart = performance.now();
    let prevTs = windowStart;
    let deltaSum = 0;

    let lastRenderTs = 0;
    let glDeltaSum = 0;
    let glCount = 0;

    const map = mapRef.current;
    const onMapRender = () => {
      const now = performance.now();
      if (lastRenderTs > 0) {
        const dt = now - lastRenderTs;
        if (dt > 0 && dt < 120) {
          glDeltaSum += dt;
          glCount += 1;
        }
      }
      lastRenderTs = now;
    };
    if (map) map.on("render", onMapRender);

    const tick = (now: number) => {
      frames += 1;
      const dt = now - prevTs;
      prevTs = now;
      if (dt > 0 && dt < 250) deltaSum += dt;

      const elapsed = now - windowStart;
      if (elapsed >= 400) {
        const fps = Math.max(1, Math.round((frames * 1000) / elapsed));
        const frameMs = frames > 0 ? deltaSum / frames : 16.7;
        const activeGl = glCount > 0 && now - lastRenderTs < 650 ? glDeltaSum / glCount : null;
        setStats({ fps, frameMs, glMs: activeGl });
        frames = 0;
        deltaSum = 0;
        glDeltaSum = 0;
        glCount = 0;
        windowStart = now;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (map) map.off("render", onMapRender);
    };
  }, [mapRef, ready]);

  const tier = stats.fps >= 50 ? "good" : stats.fps >= 30 ? "warn" : "low";

  return (
    <div className="perf-hud" data-perf-hud aria-live="off">
      <span className={"perf-hud-dot is-" + tier} aria-hidden="true" />
      <span className="perf-hud-fps">{stats.fps} FPS</span>
      <span className="perf-hud-sep" aria-hidden="true">
        ·
      </span>
      <span className="perf-hud-ms">
        {stats.glMs !== null ? `${stats.glMs.toFixed(1)} ms GL` : `${stats.frameMs.toFixed(1)} ms`}
      </span>
      <button type="button" className="perf-hud-close" aria-label="Hide FPS HUD" onClick={onClose}>
        <X size={12} strokeWidth={2.2} />
      </button>
    </div>
  );
}

export default function App() {
  const mapNode = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MLMap | null>(null);
  const appRef = useRef<HTMLDivElement | null>(null);
  const compassRef = useRef<HTMLSpanElement | null>(null);
  const customMarkersRef = useRef<Map<string, Marker>>(new Map());
  const storyMarkersRef = useRef<Marker[]>([]);
  const gpsMarkerRef = useRef<Marker | null>(null);
  const watchRef = useRef<number | null>(null);
  const routeOverlayRef = useRef<RouteOverlay | null>(null);
  const heroLayerRef = useRef<HeroStorefrontsController | null>(null);
  const hoveredRef = useRef<string | null>(null);

  const [ready, setReady] = useState(false);
  const [curtainHidden, setCurtainHidden] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"All" | Cat>("All");
  const [preset, setPreset] = useState<string>("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [dayFilter, setDayFilter] = useState<DayFilter>("all");
  const [drawer, setDrawer] = useState<DrawerTab | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [upNextDismissedKey, setUpNextDismissedKey] = useState<string | null>(null);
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
  const [showPerfHud, setShowPerfHud] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    const p = new URLSearchParams(window.location.search).get("perf");
    return p === "1" || p === "true";
  });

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

  // Global keyboard shortcuts: / and Cmd/Ctrl+K open search; Escape closes modals, cards, drawer, or drop mode.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
        return;
      }
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const isTyping =
          !!target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.tagName === "SELECT" ||
            target.isContentEditable);
        if (!isTyping && !document.querySelector(".lightbox")) {
          e.preventDefault();
          setSearchOpen(true);
        }
        return;
      }
      if (e.key !== "Escape") return;
      if (document.querySelector(".lightbox")) return;
      if (searchOpen) {
        setSearchOpen(false);
      } else if (pendingDrop) {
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
  }, [searchOpen, pendingDrop, cheatOpen, guide, wrappedOpen, selected, selectedCustom, selectedStory, drawer, dropMode]);

  useEffect(() => {
    if (IS_GUEST) return;
    try {
      localStorage.setItem(WEATHER_STORE_KEY, rainy ? "rainy" : "sunny");
      localStorage.setItem(MOOD_STORE_KEY, mood);
      localStorage.setItem(PLAYER_STORE_KEY, player);
    } catch {
      /* ignore */
    }
  }, [rainy, mood, player]);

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

  const clearSelection = useCallback(() => setSelected(null), []);

  const {
    is3D,
    setIs3D,
    isOrbiting3D,
    stopOrbit3D,
    closeUpSpot3D,
    toggleOrbit3D,
    flyToSpot,
    frameDay,
    frameProcida,
    frameAll,
    goPreset,
    flyToProcidaSpot,
    flyToCoords,
    fitCoordsBounds,
    toggle3D,
    resetNorth,
    zoomIn,
    zoomOut,
  } = useMapCamera({
    mapRef,
    heroLayerRef,
    selectedId: selected,
    stopsForDay,
    onPresetChange: setPreset,
    onClearSelection: clearSelection,
  });

  const selectSpot = useCallback(
    (id: string, fly = true) => {
      const s = SPOT_BY_ID.get(id);
      if (!s) return;
      stopOrbit3D();
      setSelected(id);
      setSelectedCustom(null);
      setSelectedStory(null);
      setPreset("");
      if (filter !== "All" && s.cat !== filter) setFilter("All");
      if (fly) flyToSpot(s);
    },
    [filter, flyToSpot, stopOrbit3D],
  );

  // Refs synced in effects (never mutated during render) for stable MapLibre DOM listeners.
  const callbacksRef = useRef({
    selectSpot,
    setIs3D,
    stopOrbit3D,
    dropMode,
    rainy,
    mood,
  });
  useEffect(() => {
    callbacksRef.current = { selectSpot, setIs3D, stopOrbit3D, dropMode, rainy, mood };
  }, [selectSpot, setIs3D, stopOrbit3D, dropMode, rainy, mood]);

  const gpuPinsState = useMemo<GpuPinsState>(
    () => ({ filter, selected, visited, dayFilter, rainy, mood, procida, layers, dayOf, plannedDay, stopsForDay }),
    [filter, selected, visited, dayFilter, rainy, mood, procida, layers, dayOf, plannedDay, stopsForDay],
  );
  const gpuPinsStateRef = useRef<GpuPinsState>(gpuPinsState);
  useEffect(() => {
    gpuPinsStateRef.current = gpuPinsState;
  }, [gpuPinsState]);

  // Create the MapLibre map once.
  useEffect(() => {
    if (!mapNode.current || mapRef.current) return;
    const all = PRESETS[0];
    let map: MLMap;
    try {
      map = new MLMap({
        container: mapNode.current,
        style: napoliStyle as StyleSpecification,
        pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
        fadeDuration: 180,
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
    let cleanupGpuPins: (() => void) | null = null;

    map.on("load", () => {
      setReady(true);
      try {
        map.setTerrain({ source: "naples-dem", exaggeration: 1.35 });
      } catch (err) {
        console.warn("3D DEM terrain unavailable:", err);
      }
      fitAllSpots(map, false, all.pitch, all.bearing);
      addAreaLabels(map);

      // Register GPU WebGL pin sprites, GeoJSON source, symbol layers, and hover/click handlers.
      cleanupGpuPins = initGpuPins(map, {
        onSelect: (id) => callbacksRef.current.selectSpot(id),
        onHover: (id) => {
          hoveredRef.current = id;
          heroLayerRef.current?.setState({ hoveredId: id });
        },
        isDropMode: () => !IS_GUEST && callbacksRef.current.dropMode,
      });
      syncGpuPins(map, gpuPinsStateRef.current);

      // Lazily load Three.js 3D hero storefronts layer after initial paint so three.js never blocks mobile boot.
      import("./heroStorefronts")
        .then(({ createHeroStorefrontsLayer }) => {
          if (!mapRef.current) return;
          const hero = createHeroStorefrontsLayer(SPOTS);
          heroLayerRef.current = hero;
          const beforeLabel = map.getLayer("road-label-minor") ? "road-label-minor" : undefined;
          if (!map.getLayer(hero.layer.id)) map.addLayer(hero.layer, beforeLabel);
          if (map.getZoom() >= 13.5) hero.warmUp();
        })
        .catch((err) => {
          console.warn("Hero storefronts layer unavailable:", err);
        });

      // Dismiss warm-parchment curtain once first full frame is idle, then lightly warm key preset tiles.
      map.once("idle", () => {
        window.clearTimeout(curtainFallback);
        setCurtainHidden(true);
        const warm = () => warmKeyPresetTiles(map);
        const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void }).requestIdleCallback;
        if (ric) ric(warm, { timeout: 2000 });
        else window.setTimeout(warm, 900);
      });

      // Defer loading overview 3D buildings until after first paint; preserves zoom-interpolated fade-out.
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
        }, 120);
      });

      if (!routeOverlayRef.current) {
        routeOverlayRef.current = createRouteOverlay(map);
        if (hasActiveRoutes(routeStateRef.current)) {
          renderRouteOverlay(map, routeOverlayRef.current, routeStateRef.current);
        }
      }
    });

    const syncZoomClasses = () => {
      const el = appRef.current;
      if (!el) return;
      const z = map.getZoom();
      el.classList.toggle("is-wide-zoom", z < 14.5);
      el.classList.toggle("is-area-hidden", z < 12.5);
      if (z >= 13.5) {
        heroLayerRef.current?.warmUp?.();
      }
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

    const setMoving = (moving: boolean) => {
      (window as unknown as { __napoliMapMoving?: boolean }).__napoliMapMoving = moving;
      window.dispatchEvent(new Event("napoli-map-move"));
    };
    map.on("movestart", () => setMoving(true));
    map.on("moveend", () => setMoving(false));

    map.on("pitchend", () => callbacksRef.current.setIs3D(map.getPitch() > 5));
    map.on("error", (e) => {
      console.warn("Map error:", e.error?.message ?? e);
    });
    map.on("dragstart", () => setPreset(""));
    map.on("render", () => {
      if (routeOverlayRef.current && hasActiveRoutes(routeStateRef.current)) {
        renderRouteOverlay(map, routeOverlayRef.current, routeStateRef.current);
      }
    });

    map.on("click", (e) => {
      if (!IS_GUEST && callbacksRef.current.dropMode) {
        setPendingDrop({ lat: e.lngLat.lat, lng: e.lngLat.lng });
        setDropMode(false);
        return;
      }
      if (e.defaultPrevented || hasGpuPinAtPoint(map, e.point)) return;
      callbacksRef.current.stopOrbit3D();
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
      if (overviewTimer !== null) window.clearTimeout(overviewTimer);
      if (overviewRaf) window.cancelAnimationFrame(overviewRaf);
      if (watchRef.current !== null && "geolocation" in navigator) {
        navigator.geolocation.clearWatch(watchRef.current);
        watchRef.current = null;
      }
      cleanupGpuPins?.();
      customMarkers.clear();
      storyMarkersRef.current = [];
      routeOverlayRef.current = null;
      heroLayerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Sync filter, optional layers, selection, day filter, mood, and visited state into GPU pins.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    syncGpuPins(map, gpuPinsState);
  }, [gpuPinsState, ready]);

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
        flyToCoords(st.lng, st.lat, 15.8, { minZoom: true, duration: 780, curve: 1.18, pitch: map.getPitch() > 5 ? 48 : 0 });
      });
      const marker = new Marker({ element: btn, anchor: "bottom" }).setLngLat([st.lng, st.lat]).addTo(map);
      storyMarkersRef.current.push(marker);
    }
    return () => {
      for (const m of storyMarkersRef.current) m.remove();
      storyMarkersRef.current = [];
    };
  }, [layers.stories, ready, flyToCoords]);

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

  const chooseDay = useCallback(
    (d: DayFilter) => {
      stopOrbit3D();
      setProcida(false);
      setDayFilter(d);
      setSelected(null);
      setPreset("");
      if (d === "all") frameAll();
      else frameDay(d);
    },
    [frameDay, frameAll, stopOrbit3D],
  );

  const toggleProcida = useCallback(() => {
    if (rainy) return;
    stopOrbit3D();
    const next = !procida;
    setProcida(next);
    setSelected(null);
    if (next) {
      setDayFilter("all");
      setPreset("");
      window.setTimeout(() => frameProcida(), 0);
    } else {
      frameAll();
    }
  }, [rainy, procida, frameProcida, frameAll, stopOrbit3D]);

  const jumpProcida = useCallback(
    (id: string) => {
      setSelected(id);
      const sp = SPOT_BY_ID.get(id);
      if (sp) flyToProcidaSpot(sp);
    },
    [flyToProcidaSpot],
  );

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
          flyToCoords(ll[0], ll[1], 16, { minZoom: true, duration: 850 });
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
  }, [gpsState, showToast, flyToCoords]);

  const handleToggleVisited = useCallback(
    (id: string) => {
      const stamped = trip.toggleVisited(id);
      if (stamped && mapRef.current) {
        pulseSelectedGpuPin(mapRef.current, id);
      }
    },
    [trip],
  );

  const handleUploadRoute = useCallback(
    (who: Player, route: WalkRoute) => {
      trip.saveRoute(who, route);
      setShowRoutes(true);
      if (route.points.length >= 2) {
        fitCoordsBounds(
          route.points.map((p): [number, number] => [p.lng, p.lat]),
          {
            mobilePadding: { top: 210, bottom: 80, left: 40, right: 50 },
            desktopPadding: { top: 180, bottom: 80, left: 80, right: 440 },
            maxZoom: 16.5,
          },
        );
      }
    },
    [trip, fitCoordsBounds],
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
        if (r && r.coords.length >= 2) {
          fitCoordsBounds(r.coords, {
            mobilePadding: { top: 120, bottom: 110, left: 40, right: 40 },
            desktopPadding: { top: 120, bottom: 90, left: 100, right: 120 },
            pitch: 44,
            maxZoom: 15.2,
          });
          if (isMobile()) setDrawer(null);
        }
      }
    },
    [activeRunIds, fitCoordsBounds],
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
      flyToCoords(lng, lat);
    },
    [flyToCoords, selectSpot, setRainyMode],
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

  const handleOpenSearch = useCallback(() => setSearchOpen(true), []);
  const handleCloseSearch = useCallback(() => setSearchOpen(false), []);
  const handleCloseSpotCard = useCallback(() => {
    stopOrbit3D();
    setSelected(null);
  }, [stopOrbit3D]);

  const handleSelectFromSearch = useCallback(
    (spot: Spot) => {
      setSearchOpen(false);
      setDrawer(null);
      setLayers((prev) => enableLayersForSpot(prev, spot));
      if (spot.rainyOnly) setRainyMode(true);
      selectSpot(spot.id, true);
    },
    [selectSpot, setRainyMode],
  );

  const handleSelectUpNext = useCallback((spot: Spot) => selectSpot(spot.id, true), [selectSpot]);

  const gpsOrigin = gpsState === "on" ? gpsPos : null;
  const upNext = useMemo(
    () => computeUpNext(dayFilter, stopsForDay, visited, gpsOrigin),
    [dayFilter, stopsForDay, visited, gpsOrigin],
  );

  const showUpNext =
    !!upNext &&
    upNextDismissedKey !== upNext.key &&
    !selectedSpot &&
    !selectedCustom &&
    !selectedStory &&
    !drawer &&
    !searchOpen &&
    !cheatOpen &&
    !guide &&
    !wrappedOpen &&
    !pendingDrop &&
    !dropMode &&
    !procida;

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
        onOpenSearch={handleOpenSearch}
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

      {showUpNext && upNext && (
        <UpNextPill
          spot={upNext.spot}
          dayLabel={upNext.dayLabel}
          distanceKm={upNext.distanceKm}
          walkMinutes={upNext.walkMinutes}
          hillWarning={upNext.hillWarning}
          onSelect={handleSelectUpNext}
          onDismiss={() => setUpNextDismissedKey(upNext.key)}
        />
      )}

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
        {searchOpen && (
          <SearchModal
            open
            onClose={handleCloseSearch}
            onSelectSpot={handleSelectFromSearch}
            visited={visited}
          />
        )}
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

      {showPerfHud && <PerfHud mapRef={mapRef} ready={ready} onClose={() => setShowPerfHud(false)} />}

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
          onClose={handleCloseSpotCard}
          onAssignDay={trip.assignDay}
          onToggleVisited={handleToggleVisited}
          onLogProtein={handleLogProtein}
          onPlayerChange={setPlayer}
          onSaveScore={trip.saveScore}
          onSavePolaroid={trip.savePolaroid}
          onRemovePolaroid={trip.removePolaroid}
          onError={showToast}
          onCloseUp3D={closeUpSpot3D}
          isOrbiting3D={isOrbiting3D}
          onToggleOrbit3D={toggleOrbit3D}
        />
      )}

      {drawer && (
        <Suspense fallback={null}>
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
            dayStops={routeStops}
            procida={procida}
            rainy={rainy}
            mood={mood}
            is3D={is3D}
            dropMode={dropMode}
            showPerfHud={showPerfHud}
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
            onTogglePerfHud={() => setShowPerfHud((v) => !v)}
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
        </Suspense>
      )}
    </div>
  );
}
