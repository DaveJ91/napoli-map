import { CENTRO_STORICO_CENTER, distanceMeters, getSpotOpenStatus, getRightNowPicks } from "./openingHours";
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
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Coffee,
  Compass,
  Footprints,
  IceCreamCone,
  Camera,
  Landmark,
  Link2,
  Mountain,
  Store,
  Waves,
  Wine,
  List,
  LocateFixed,
  MapPin,
  Minus,
  Navigation,
  Pizza,
  Plus,
  SlidersHorizontal,
  Ticket,
  TrainFront,
  Stamp,
  SunMedium,
  Sunset,
  Trophy,
  UtensilsCrossed,
  X,
  Clock,
  WifiOff,
  ExternalLink,
} from "lucide-react";
import {
  CATS,
  DAY_STOP_ORDER,
  OPENING_NOTES,
  PRESETS,
  SPOTS,
  TRIP_DAYS,
  isTripDay,
  mapsUrl,
  type Cat,
  type Preset,
  type Spot,
  type TripDay,
} from "./spots";
import { db, TRIP_CUSTOM_PINS_PATH, TRIP_LOGGED_PLACES_PATH, TRIP_BOOKINGS_PATH, TRIP_QUESTS_PATH, TRIP_ROUTES_PATH, TRIP_SPOTS_PATH } from "./firebase";
import PhotoGallery from "./PhotoGallery";
import { collection, deleteDoc, deleteField, doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { createOverviewLayerSpec, napoliStyle, OVERVIEW_BUILDINGS_URL, overviewLayerColor } from "./mapStyle";
import type { HeroStorefrontState } from "./heroStorefronts";
import { pinSvg } from "./pinIcons";
const RainCanvas = lazy(() => import("./RainCanvas"));
import { RUN_ROUTES } from "./runsAndTours";
import SignatureMenu from "./SignatureMenu";
import storiesData from "./stories.json";
import {
  DAILY_PROTEIN_GOAL,
  PROTEIN_LOG_MAX,
  TRIP_VITALS_PATH,
  newProteinLogId,
  loadLocalProtein,
  mergeProteinFromLocal,
  parseProteinLog,
  saveLocalProtein,
  vitalDocId,
  withoutProteinLog,
  type LocalProteinMap,
  type ProteinLogItem,
  type VitalEntry,
  type VitalsMap,
} from "./vitals";
import menusData from "./menus.json";

/** Spots whose Signature Menu has at least one item with 25g+ protein. */
export const HIGH_PROTEIN_MIN = 25;
const HIGH_PROTEIN_SPOTS: Set<string> = new Set(
  Object.entries(menusData as unknown as Record<string, { items?: { proteinGrams?: number }[] }>)
    .filter(([id, menu]) => id !== "_meta" && Array.isArray(menu?.items) && menu.items.some((it) => (it.proteinGrams ?? 0) >= HIGH_PROTEIN_MIN))
    .map(([id]) => id),
);
import type { CipherKey, CipherState } from "./NapoliCipher";
import type { CustomPinDraft } from "./CustomPinModal";
import type { GuideKind } from "./GuideModal";
const SpotCouplePanel = lazy(() => import("./SpotCouplePanel"));
const JournalTab = lazy(() => import("./JournalTab"));
const RunsToursPanel = lazy(() => import("./RunsToursPanel"));
const CheatSheet = lazy(() => import("./CheatSheet"));
const WrappedModal = lazy(() => import("./WrappedModal"));
const CustomPinModal = lazy(() => import("./CustomPinModal"));
const GuideModal = lazy(() => import("./GuideModal"));
import {
  isLoggedCategory,
  loadLoggedPlaces,
  saveLoggedPlacesLocal,
  type LoggedCategory,
  type LoggedPlace,
} from "./loggedPlaces";
import {
  customPinMapsUrl,
  customPinSvg,
  fetchNaplesWeather,
  formatDistance,
  isClearWeather,
  isCustomCategory,
  isRainyWeather,
  loadCustomPins,
  nearestOf,
  saveCustomPinsLocal,
  walkMinutes,
  weatherLabel,
  type CustomPin,
  type NaplesWeather,
} from "./pass6";
import BookingsTab, {
  BOOKINGS_STORE_KEY,
  bookedCount,
  loadBookings,
  type BookingState,
} from "./BookingsTab";
import {
  getNaplesSunsetLabel,
  isLightingMood,
  isPlayer,
  type LightingMood,
  type Player,
  type QuestId,
  type QuestState,
  type SpotRecord,
  type WalkPoint,
  type WalkRoute,
} from "./coupleFeatures";
import "./App.css";

// MapLibre v6 loads its worker from a separate file; bundle it through Vite so it
// resolves correctly under the GitHub Pages base path.
setWorkerUrl(workerUrl);

const IS_GUEST =
  typeof window !== "undefined" &&
  (new URLSearchParams(window.location.search).get("guest") === "1" ||
    new URLSearchParams(window.location.search).get("mode") === "guest");

const STORE_KEY = "napoli-map:visited:v1";
const DAY_STORE_KEY = "napoli-map:days:v1";
const WEATHER_STORE_KEY = "napoli-map:weather:v1";
const MOOD_STORE_KEY = "napoli-map:mood:v1";
const PLAYER_STORE_KEY = "napoli-map:player:v1";
const TILT_3D = 55;
// Building hues for Rainy, Morning Espresso and Evening Lanterns lighting moods.
const RAIN_BUILDING = "#B9AA98";
const MORNING_BUILDING = "#EDE0CC";
const EVENING_BUILDING = "#444B5C";

type Visited = Record<string, boolean>;
/** Day reassignments that differ from the draft itinerary in spots.ts. */
type DayOverrides = Record<string, TripDay>;
type DayFilter = "all" | TripDay;
type StoryPin = {
  id: string;
  title: string;
  neighborhood: string;
  lat: number;
  lng: number;
  era: string;
  hook: string;
  story: string;
  tryIt: string;
};
const STORY_PINS = storiesData as StoryPin[];

type DrawerTab = "directory" | "journal" | "bookings" | "days";
type SyncState = "connecting" | "live" | "offline";

const spotsCollection = () => collection(db, ...TRIP_SPOTS_PATH);
type VisitFilter = "all" | "todo" | "done";

function loadVisited(): Visited {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object") return parsed as Visited;
  } catch {
    /* storage unavailable */
  }
  return {};
}

function loadDays(): DayOverrides {
  try {
    const raw = localStorage.getItem(DAY_STORE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object") {
      const out: DayOverrides = {};
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) if (isTripDay(v)) out[k] = v;
      return out;
    }
  } catch {
    /* storage unavailable */
  }
  return {};
}

/** Procida "Island Detour", Ale's sunny-Sunday alternate plan. */
const PROCIDA_IDS = ["molo_beverello", "corricella", "caracale"];
const PROCIDA_STOPS: { id: string; n: number; time: string; label: string }[] = [
  { id: "molo_beverello", n: 1, time: "08:55", label: "Caremar hydrofoil from Molo Beverello" },
  { id: "corricella", n: 2, time: "10:00", label: "Terra Murata & Marina Corricella" },
  { id: "caracale", n: 3, time: "12:30", label: "Caracalé seafood lunch" },
  { id: "molo_beverello", n: 4, time: "14:55", label: "Caremar boat back to Naples" },
];

const DEFAULT_DAY: Record<string, TripDay | undefined> = Object.fromEntries(SPOTS.map((s) => [s.id, s.day]));

function dayBadge(day: TripDay | undefined): string {
  return TRIP_DAYS.find((d) => d.id === day)?.badge ?? "No day";
}

function catIcon(cat: Cat, size = 14) {
  switch (cat) {
    case "Pizza":
      return <Pizza size={size} strokeWidth={1.8} />;
    case "Coffee":
      return <Coffee size={size} strokeWidth={1.8} />;
    case "Gelato":
      return <IceCreamCone size={size} strokeWidth={1.8} />;
    case "Eats":
      return <UtensilsCrossed size={size} strokeWidth={1.8} />;
    case "Markets":
      return <Store size={size} strokeWidth={1.8} />;
    case "Wine":
      return <Wine size={size} strokeWidth={1.8} />;
    case "Spas":
      return <Waves size={size} strokeWidth={1.8} />;
    case "Viewpoints":
      return <Camera size={size} strokeWidth={1.8} />;
    case "Sights":
      return <Landmark size={size} strokeWidth={1.8} />;
  }
}

function zoomForSpan(map: MLMap, span: number, lat: number) {
  const w = map.getContainer().clientWidth || 800;
  const mpp0 = 156543.03392 * Math.cos((lat * Math.PI) / 180);
  return Math.max(9, Math.min(17.5, Math.log2((mpp0 * w) / span)));
}

// "All Napoli" frames the 19 spots (with room for pins and labels) instead of
// the prototype's wide framing, so the view stays close enough for 3D buildings.
function fitAllSpots(map: MLMap, animate: boolean, pitch: number, bearing: number) {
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

function isMobile() {
  return window.innerWidth < 760;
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

function addAreaLabels(map: MLMap) {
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

export default function App() {
  const mapNode = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MLMap | null>(null);
  const markersRef = useRef<Map<string, { marker: Marker; el: HTMLButtonElement }>>(new Map());
  const gpsMarkerRef = useRef<Marker | null>(null);
  const watchRef = useRef<number | null>(null);

  const heroLayerRef = useRef<{ setState: (next: Partial<HeroStorefrontState>) => void } | null>(null);
  const [ready, setReady] = useState(false);
  const [curtainHidden, setCurtainHidden] = useState(false);
  const hoveredRef = useRef<string | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"All" | Cat>("All");
  const [preset, setPreset] = useState<string>("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [visited, setVisited] = useState<Visited>(() => loadVisited());
  const [dayOverrides, setDayOverrides] = useState<DayOverrides>(() => loadDays());
  const [dayFilter, setDayFilter] = useState<DayFilter>("all");
  const [dayPickerOpen, setDayPickerOpen] = useState(false);
  const [is3D, setIs3D] = useState(true);
  const compassRef = useRef<HTMLSpanElement | null>(null);
  const [drawer, setDrawer] = useState<DrawerTab | null>(null);
  const [visitFilter, setVisitFilter] = useState<VisitFilter>("all");
  const [dirCat, setDirCat] = useState<"All" | Cat>("All");
  const [gpsState, setGpsState] = useState<"off" | "locating" | "on">("off");
  const [toast, setToast] = useState<string | null>(null);
  const [procida, setProcida] = useState(false);
  const [gpsPos, setGpsPos] = useState<{ lat: number; lng: number } | null>(null);
  const [customPins, setCustomPins] = useState<Record<string, CustomPin>>(() => loadCustomPins());
  const [dropMode, setDropMode] = useState(false);
  const [pendingDrop, setPendingDrop] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedCustom, setSelectedCustom] = useState<string | null>(null);
  const [weather, setWeather] = useState<NaplesWeather | null>(null);
  const [weatherChipDismissed, setWeatherChipDismissed] = useState<string | null>(null);
  const [cheatOpen, setCheatOpen] = useState(false);
  const [guide, setGuide] = useState<GuideKind | null>(null);
  const [loggedPlaces, setLoggedPlaces] = useState<Record<string, LoggedPlace>>(() => loadLoggedPlaces());
  const [logFocusSignal, setLogFocusSignal] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [atmoOpen, setAtmoOpen] = useState(false);
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const customMarkersRef = useRef<Map<string, Marker>>(new Map());
  const dropModeRef = useRef(false);
  dropModeRef.current = dropMode;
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
  const [records, setRecords] = useState<Record<string, SpotRecord>>({});
  const [quests, setQuests] = useState<QuestState>({});
  const [routes, setRoutes] = useState<Partial<Record<Player, WalkRoute>>>({});
  const [bookings, setBookings] = useState<BookingState>(() => loadBookings());
  const [online, setOnline] = useState<boolean>(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  const [offlineReady, setOfflineReady] = useState(false);
  const [swReady, setSwReady] = useState(false);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [rightNowOpen, setRightNowOpen] = useState<boolean>(false);

  const openStatusMap = useMemo(() => {
    const now = new Date(nowTick);
    const map: Record<string, ReturnType<typeof getSpotOpenStatus>> = {};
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
  const [showRoutes, setShowRoutes] = useState<boolean>(true);
  // Local protein mirror (see vitals.ts): keeps logged items and totals on this phone when
  // the live rules reject proteinLog or the phone is offline. Never read or written in Guest Mode.
  const localProteinRef = useRef<LocalProteinMap>(IS_GUEST ? {} : loadLocalProtein());
  const [vitals, setVitals] = useState<VitalsMap>(() =>
    IS_GUEST ? {} : mergeProteinFromLocal({}, localProteinRef.current, {}),
  );
  const rememberProtein = (docId: string, proteinGrams: number | undefined, proteinLog: ProteinLogItem[] | undefined) => {
    if (IS_GUEST) return;
    localProteinRef.current = {
      ...localProteinRef.current,
      [docId]: { proteinGrams, ...(proteinLog ? { proteinLog } : {}), at: Date.now() },
    };
    saveLocalProtein(localProteinRef.current);
  };
  // Writes a vitals doc; if the live rules reject proteinLog, retries without it so the
  // protein total still syncs. The itemised log stays in the local mirror either way.
  const writeVitalDoc = (docId: string, payload: Record<string, unknown>) => {
    const ref = doc(db, ...TRIP_VITALS_PATH, docId);
    setDoc(ref, payload, { merge: true }).catch((err: unknown) => {
      const code = err && typeof err === "object" && "code" in err ? String((err as { code: unknown }).code) : "";
      if (code.includes("permission-denied") && "proteinLog" in payload) {
        setDoc(ref, withoutProteinLog(payload), { merge: true }).catch(() => setSync("offline"));
        return;
      }
      setSync("offline");
    });
  };
  const [activeRunIds, setActiveRunIds] = useState<string[]>([]);
  const [showRunParks, setShowRunParks] = useState(false);
  const [showStories, setShowStories] = useState(false);
  const [selectedStory, setSelectedStory] = useState<StoryPin | null>(null);
  const [showShops, setShowShops] = useState(false);
  const [showNovelties, setShowNovelties] = useState(false);
  const [showCosy, setShowCosy] = useState(false);
  const [showViewpoints, setShowViewpoints] = useState(false);
  const [showCuriosities, setShowCuriosities] = useState(false);
  const [showDioramas, setShowDioramas] = useState(false);
  const [showProtein, setShowProtein] = useState(false);
  // Drawer-only "High protein (25g+)" list filter; never changes the map.
  const [highProteinOnly, setHighProteinOnly] = useState(false);
  const [guestLinkCopied, setGuestLinkCopied] = useState(false);

  useEffect(() => {
    document.title = IS_GUEST ? "Sogni di Napoli · 3D Map & Guide" : "Sogni di Napoli · David & Ale";
  }, []);
  const [cipher, setCipher] = useState<CipherState>({});
  const storyMarkersRef = useRef<Marker[]>([]);
  const [journalSubTab, setJournalSubTab] = useState<"game" | "journal" | "runs">("game");
  const [journalSubSignal, setJournalSubSignal] = useState(0);
  const [drawerSnap, setDrawerSnap] = useState<"peek" | "full">("full");
  const [cardDragY, setCardDragY] = useState(0);
  const cardDragRef = useRef<number | null>(null);
  const drawerDragRef = useRef<number | null>(null);
  const [sunsetInfo, setSunsetInfo] = useState(() => getNaplesSunsetLabel());

  const rainyRef = useRef(rainy);
  rainyRef.current = rainy;
  const moodRef = useRef(mood);
  moodRef.current = mood;
  const selectedSpot = SPOTS.find((s) => s.id === selected) ?? null;
  const cardRef = useRef<HTMLElement | null>(null);
  const routeRef = useRef<SVGSVGElement | null>(null);
  const appRef = useRef<HTMLDivElement | null>(null);

  // Track the bottom sheet height so mobile map controls can sit just above it.
  useEffect(() => {
    const card = cardRef.current;
    const app = appRef.current;
    if (!card || !app) return;
    const update = () => app.style.setProperty("--card-h", card.offsetHeight + "px");
    update();
    const ro = new ResizeObserver(update);
    ro.observe(card);
    return () => ro.disconnect();
  }, [selected]);
  const visitedCount = SPOTS.filter((s) => visited[s.id]).length;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 4200);
  }, []);

  const copyGuestLink = useCallback(() => {
    const url = window.location.origin + window.location.pathname + "?guest=1";
    navigator.clipboard?.writeText(url).catch(() => undefined);
    setGuestLinkCopied(true);
    showToast("Guest link copied (read-only, no personal names)");
    window.setTimeout(() => setGuestLinkCopied(false), 2400);
  }, [showToast]);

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
      const s = SPOTS.find((q) => q.id === id);
      if (s?.rainyBackup && planned === undefined) return "sat";
      return planned;
    },
    [plannedDay, rainy],
  );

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

  useEffect(() => {
    const id = window.setInterval(() => setSunsetInfo(getNaplesSunsetLabel()), 30000);
    return () => window.clearInterval(id);
  }, []);

  // Stops for a day, in draft order, with spots moved onto the day appended.
  const stopsForDay = useCallback(
    (day: TripDay): Spot[] => {
      const ordered = DAY_STOP_ORDER[day].map((id) => SPOTS.find((s) => s.id === id)).filter((s): s is Spot => !!s);
      const extras = SPOTS.filter((s) => !DAY_STOP_ORDER[day].includes(s.id) && dayOf(s.id) === day);
      return [...ordered.filter((s) => dayOf(s.id) === day), ...extras];
    },
    [dayOf],
  );

  // Persist visited stamps.
  useEffect(() => {
    try {
      if (!IS_GUEST) localStorage.setItem(STORE_KEY, JSON.stringify(visited));
    } catch {
      /* ignore */
    }
  }, [visited]);

  // Persist day reassignments on this phone.
  useEffect(() => {
    try {
      if (!IS_GUEST) localStorage.setItem(DAY_STORE_KEY, JSON.stringify(dayOverrides));
    } catch {
      /* ignore */
    }
  }, [dayOverrides]);

  useEffect(() => {
    setDayPickerOpen(false);
  }, [selected]);

  const flyToSpot = useCallback((s: Spot) => {
    const map = mapRef.current;
    if (!map) return;
    const mobile = isMobile();
    const padding = mobile ? { top: 120, bottom: 330, left: 0, right: 0 } : { top: 110, bottom: 0, left: 0, right: 440 };
    const targetZoom = s.id === "vesuvius" || s.id === "pompeii" ? 13.5 : 16.8;
    const c = map.getCenter();
    const dLat = (s.lat - c.lat) * 111;
    const dLng = (s.lng - c.lng) * 84;
    const distKm = Math.hypot(dLat, dLng);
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
      const s = SPOTS.find((q) => q.id === id);
      if (!s) return;
      setSelected(id);
      cardRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      setPreset("");
      if (filter !== "All" && s.cat !== filter) setFilter("All");
      if (fly) flyToSpot(s);
    },
    [filter, flyToSpot],
  );
  const selectRef = useRef(selectSpot);
  selectRef.current = selectSpot;

  // Create the map once.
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
      setMapError("This browser could not start the 3D map (WebGL unavailable).");
      console.error(e);
      return;
    }
    mapRef.current = map;
    (window as unknown as { __napoliMap?: MLMap }).__napoliMap = map;

    // Fallback timer so slow networks never leave the loading curtain stuck.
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

      // Dismiss warm-parchment curtain once the first full frame is idle, then gently warm central Naples z=14 vector tiles.
      map.once("idle", () => {
        window.clearTimeout(curtainFallback);
        setCurtainHidden(true);
        const warmCentralTiles = () => {
          try {
            const src = map.getSource("openmaptiles") as unknown as { tiles?: string[] } | undefined;
            const tpl = src?.tiles?.[0];
            if (!tpl || !tpl.includes("{z}")) return;
            // Central Naples z=14 grid covering Centro Storico, Chiaia, Vomero, and Lungomare (3x3 = 9 tiles)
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
          const initBuilding =
            moodRef.current === "evening"
              ? EVENING_BUILDING
              : rainyRef.current
                ? RAIN_BUILDING
                : moodRef.current === "morning"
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
      // Route overlay sits inside the map container, above the canvas but before the markers,
      // so pins and labels stay on top of the dashed line.
      if (!routeRef.current) {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("class", "day-route");
        svg.setAttribute("aria-hidden", "true");
        for (const cls of [
          "walk-route-david-glow",
          "walk-route-david",
          "walk-route-ale-glow",
          "walk-route-ale",
          "day-route-casing",
          "day-route-line",
          "ferry-route-casing",
          "ferry-route-line",
          ...RUN_ROUTES.flatMap((r) => [`run-route-${r.id}-casing`, `run-route-${r.id}-line`]),
        ]) {
          const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
          path.setAttribute("class", cls);
          svg.appendChild(path);
        }
        const firstMarker = map.getContainer().querySelector(".maplibregl-marker");
        if (firstMarker?.parentElement) firstMarker.parentElement.insertBefore(svg, firstMarker);
        else map.getContainer().appendChild(svg);
        routeRef.current = svg;
        drawRouteRef.current();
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
    // Close zoom: hide spot labels that would overlap one already placed (selected first).
    const declutter = () => {
      const pins = [...markersRef.current.values()].map((m) => m.el);
      pins.forEach((el) => el.classList.remove("label-collide"));
      if (map.getZoom() < 14.5) return;
      const placed: DOMRect[] = [];
      const order = pins.filter((el) => el.classList.contains("show-label")).concat(pins.filter((el) => !el.classList.contains("show-label")));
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
    window.setTimeout(declutter, 1500);

    map.on("pitchend", () => setIs3D(map.getPitch() > 5));
    map.on("error", (e) => {
      console.warn("Map error:", e.error?.message ?? e);
    });
    map.on("dragstart", () => setPreset(""));

    // Pins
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
        selectRef.current(s.id);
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
      markersRef.current.set(s.id, { marker, el });
    }

    map.on("click", (e) => {
      if (dropModeRef.current) {
        setPendingDrop({ lat: e.lngLat.lat, lng: e.lngLat.lng });
        setDropMode(false);
        return;
      }
      setSelected(null);
      setSelectedCustom(null);
    });

    // Long-press (~550 ms) on the map canvas drops a spontaneous pin; drags and pans cancel it.
    const canvas = map.getCanvas();
    let pressTimer: number | null = null;
    let pressStart: { x: number; y: number } | null = null;
    const cancelPress = () => {
      if (pressTimer !== null) window.clearTimeout(pressTimer);
      pressTimer = null;
      pressStart = null;
    };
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

    return () => {
      window.clearTimeout(curtainFallback);
      if (overviewTimer !== null) window.clearTimeout(overviewTimer);
      if (overviewRaf) window.cancelAnimationFrame(overviewRaf);
      heroLayerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Reflect filter, selection and visited state on pins.
  useEffect(() => {
    markersRef.current.forEach(({ el }, id) => {
      const s = SPOTS.find((q) => q.id === id)!;
      const hiddenByCat = filter !== "All" && s.cat !== filter;
      const hiddenByRainOnly = !!s.rainyOnly && !rainy && selected !== id;
      const hiddenByRunPark = !!s.runPark && !showRunParks && selected !== id;
      const hiddenByShop = !!s.shopGallery && !showShops && selected !== id;
      const hiddenByNovelty = !!s.novelty && !showNovelties && selected !== id;
      const hiddenByCosyOnly = !!s.cosyOnly && !showCosy && !rainy && selected !== id;
      const hiddenByViewpoint = !!s.viewpoint && !showViewpoints && filter !== "Viewpoints" && selected !== id;
      const hiddenByCuriosity = !!s.curiosity && !showCuriosities && !(rainy && !!s.rainyBackup) && selected !== id;
      const hiddenByDiorama = !!s.dioramaModel && !showDioramas && !rainy && selected !== id;
      const hiddenByProtein = !!s.proteinFitness && !showProtein && selected !== id;
      const hidden = hiddenByCat || hiddenByRainOnly || hiddenByRunPark || hiddenByShop || hiddenByNovelty || hiddenByCosyOnly || hiddenByViewpoint || hiddenByCuriosity || hiddenByDiorama || hiddenByProtein;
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
      const stopNo = match ? stopsForDay(dayFilter).findIndex((s) => s.id === id) + 1 : 0;
      el.dataset.stop = stopNo ? String(stopNo) : "";
    });
    markersRef.current.forEach(({ el }, id) => {
      const stop = PROCIDA_STOPS.find((p) => p.id === id);
      el.classList.toggle("is-procida-stop", procida && !!stop);
      if (procida && stop) el.dataset.stop = String(stop.n);
      else if (procida) el.classList.add("is-day-dim");
    });
  }, [filter, selected, visited, ready, dayFilter, dayOf, plannedDay, stopsForDay, rainy, procida, showRunParks, showShops, showNovelties, showCosy]);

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

  // Lighting mood (Morning Espresso / Golden Hour / Evening Lanterns) + Rainy weather shift.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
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
      map.setLight({ anchor: "map", color: "#8BA3C7", intensity: 0.28, position: [1.25, 210, 48] });
      setPaint("background", "background-color", rainy ? "#222731" : "#272B36");
      setPaint("landuse-built", "fill-color", "#2E3340");
      setPaint("piazza", "fill-color", "#353B49");
      setPaint("park", "fill-color", "#253738");
      setPaint("landcover-green", "fill-color", "#233436");
      setPaint("road-major", "line-color", "#3C4252");
      setPaint("road-minor", "line-color", "#363C4B");
      setPaint("lane-footway", "line-color", "#323846");
      setPaint("water", "fill-color", "#142B38");
      setPaint("shore-shallow", "line-color", "#1E3F50");
      setPaint("shore-shallow-wide", "line-color", "#193544");
      setPaint("building-3d", "fill-extrusion-color", EVENING_BUILDING);
      setPaint("building-3d-overview", "fill-extrusion-color", EVENING_BUILDING);
    } else {
      restoreOriginal("landuse-built", "fill-color");
      restoreOriginal("piazza", "fill-color");
      restoreOriginal("park", "fill-color");
      restoreOriginal("landcover-green", "fill-color");
      restoreOriginal("road-major", "line-color");
      restoreOriginal("road-minor", "line-color");
      restoreOriginal("lane-footway", "line-color");
      restoreOriginal("shore-shallow", "line-color");
      restoreOriginal("shore-shallow-wide", "line-color");
      if (rainy) {
        map.setLight({ anchor: "map", color: "#D6DEE3", intensity: 0.3, position: [1.3, 200, 62] });
        setPaint("background", "background-color", "#DCD8CC");
        setPaint("water", "fill-color", "#3F6F76");
        setPaint("building-3d", "fill-extrusion-color", RAIN_BUILDING);
        setPaint("building-3d-overview", "fill-extrusion-color", RAIN_BUILDING);
      } else if (mood === "morning") {
        map.setLight({ anchor: "map", color: "#FFF7E8", intensity: 0.48, position: [1.1, 125, 42] });
        setPaint("background", "background-color", "#F1E9DB");
        setPaint("water", "fill-color", "#357B82");
        setPaint("building-3d", "fill-extrusion-color", MORNING_BUILDING);
        setPaint("building-3d-overview", "fill-extrusion-color", MORNING_BUILDING);
      } else {
        map.setLight({ anchor: "map", color: "#FFD9A6", intensity: 0.42, position: [1.15, 245, 28] });
        setPaint("background", "background-color", "#EADFCC");
        setPaint("water", "fill-color", "#2C6A70");
        restoreOriginal("building-3d", "fill-extrusion-color");
        setPaint("building-3d-overview", "fill-extrusion-color", overviewLayerColor);
      }
    }
  }, [rainy, mood, ready]);

  const goPreset = (p: Preset) => {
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
  };

  const toggle3D = () => {
    const map = mapRef.current;
    if (!map) return;
    const next = !is3D;
    setIs3D(next);
    try {
      map.setTerrain(next ? { source: "naples-dem", exaggeration: 1.35 } : null);
    } catch { /* ignore */ }
    map.easeTo({ pitch: next ? TILT_3D : 0, duration: 680, easing: (t) => 1 - Math.pow(1 - t, 3), essential: true });
  };

  const resetNorth = () => {
    mapRef.current?.easeTo({ bearing: 0, duration: 520, easing: (t) => 1 - Math.pow(1 - t, 3), essential: true });
  };

  const toggleGps = () => {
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
          map.flyTo({ center: ll, zoom: Math.max(map.getZoom(), 16), duration: 850, curve: 1.18, easing: (t) => 1 - Math.pow(1 - t, 3), essential: true });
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
  };

  const [sync, setSync] = useState<SyncState>("connecting");
  const migratedRef = useRef(false);
  // Stamps stored on this phone before live sync existed, captured before snapshots can rewrite localStorage.
  const initialLocalRef = useRef<Visited>(loadVisited());

  // Live sync: mirror the shared trip collection into local state.
  useEffect(() => {
    if (IS_GUEST) return;
    const unsub = onSnapshot(
      spotsCollection(),
      { includeMetadataChanges: true },
      (snap) => {
        const remote: Visited = {};
        const remoteDays: DayOverrides = {};
        const remoteRecords: Record<string, SpotRecord> = {};
        const seen = new Set<string>();
        snap.forEach((d) => {
          seen.add(d.id);
          const data = d.data();
          remote[d.id] = data.visited === true;
          const rd = data.day;
          if (isTripDay(rd) && rd !== DEFAULT_DAY[d.id]) remoteDays[d.id] = rd;
          remoteRecords[d.id] = {
            visited: data.visited === true,
            day: isTripDay(rd) ? rd : undefined,
            davidScore: typeof data.davidScore === "number" ? data.davidScore : undefined,
            aleScore: typeof data.aleScore === "number" ? data.aleScore : undefined,
            davidTag: typeof data.davidTag === "string" ? data.davidTag : undefined,
            aleTag: typeof data.aleTag === "string" ? data.aleTag : undefined,
            polaroidPhoto: typeof data.polaroidPhoto === "string" ? data.polaroidPhoto : undefined,
            polaroidNote: typeof data.polaroidNote === "string" ? data.polaroidNote : undefined,
            polaroidBy: isPlayer(data.polaroidBy) ? data.polaroidBy : undefined,
          };
        });
        if (!(snap.metadata.fromCache && snap.empty)) {
          setRecords(remoteRecords);
        }
        setDayOverrides((prev) => {
          // Before the first server answer, keep day changes saved on this phone.
          if (snap.metadata.fromCache && snap.empty) return prev;
          const next: DayOverrides = { ...remoteDays };
          // Offline local changes not yet on the server stay until the server answers.
          if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) {
            for (const [k, v] of Object.entries(prev)) if (!seen.has(k)) next[k] = v;
          }
          return next;
        });
        setVisited((prev) => {
          const next: Visited = { ...prev };
          for (const s of SPOTS) next[s.id] = seen.has(s.id) ? remote[s.id] : false;
          // Before the first server answer, keep any local-only stamps visible.
          if (snap.metadata.fromCache && snap.empty) return prev;
          return next;
        });
        if (!snap.metadata.fromCache) {
          setSync("live");
          // One-time migration: push stamps made locally before sync existed.
          if (!migratedRef.current) {
            migratedRef.current = true;
            const local = initialLocalRef.current;
            for (const s of SPOTS) {
              if (local[s.id] && !seen.has(s.id)) {
                setDoc(doc(db, ...TRIP_SPOTS_PATH, s.id), { visited: true, updatedAt: serverTimestamp() }, { merge: true }).catch(
                  () => undefined,
                );
              }
            }
          }
        } else if (!navigator.onLine) {
          setSync("offline");
        }
      },
      () => setSync("offline"),
    );
    const goOnline = () => setSync((v) => (v === "offline" ? "connecting" : v));
    const goOffline = () => setSync("offline");
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    if (!navigator.onLine) setSync("offline");
    return () => {
      unsub();
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  // Live sync: spontaneous custom pins.
  useEffect(() => {
    if (IS_GUEST) return;
    const unsub = onSnapshot(
      collection(db, ...TRIP_CUSTOM_PINS_PATH),
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.metadata.fromCache && snap.empty) return;
        const next: Record<string, CustomPin> = {};
        snap.forEach((d) => {
          const data = d.data();
          if (typeof data.title !== "string" || typeof data.lat !== "number" || typeof data.lng !== "number") return;
          next[d.id] = {
            id: d.id,
            title: data.title,
            category: isCustomCategory(data.category) ? data.category : "eats",
            lat: data.lat,
            lng: data.lng,
            note: typeof data.note === "string" && data.note ? data.note : undefined,
            photo: typeof data.photo === "string" && data.photo ? data.photo : undefined,
            createdBy: isPlayer(data.createdBy) ? data.createdBy : undefined,
          };
        });
        setCustomPins(next);
        saveCustomPinsLocal(next);
      },
      () => undefined,
    );
    return unsub;
  }, []);

  // Live sync: places logged along the way.
  useEffect(() => {
    if (IS_GUEST) return;
    const unsub = onSnapshot(
      collection(db, ...TRIP_LOGGED_PLACES_PATH),
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.metadata.fromCache && snap.empty) return;
        const next: Record<string, LoggedPlace> = {};
        snap.forEach((d) => {
          const data = d.data();
          if (typeof data.name !== "string" || !data.name) return;
          const ts = data.createdAt && typeof data.createdAt.toMillis === "function" ? data.createdAt.toMillis() : undefined;
          next[d.id] = {
            id: d.id,
            name: data.name,
            note: typeof data.note === "string" && data.note ? data.note : undefined,
            category: isLoggedCategory(data.category) ? data.category : undefined,
            rating: typeof data.rating === "number" ? data.rating : undefined,
            loggedBy: data.loggedBy === "david" || data.loggedBy === "ale" ? data.loggedBy : undefined,
            createdAt: ts,
          };
        });
        setLoggedPlaces(next);
        saveLoggedPlacesLocal(next);
      },
      () => undefined,
    );
    return unsub;
  }, []);

  const saveLoggedPlace = (input: { name: string; note?: string; category?: LoggedCategory; rating?: number }) => {
    if (IS_GUEST) return;
    const id = "lp-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
    const place: LoggedPlace = { id, ...input, loggedBy: player, createdAt: Date.now() };
    setLoggedPlaces((prev) => {
      const next = { ...prev, [id]: place };
      saveLoggedPlacesLocal(next);
      return next;
    });
    const payload: Record<string, unknown> = {
      id,
      name: input.name,
      loggedBy: player,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.note) payload.note = input.note;
    if (input.category) payload.category = input.category;
    if (typeof input.rating === "number") payload.rating = input.rating;
    setDoc(doc(db, ...TRIP_LOGGED_PLACES_PATH, id), payload).catch(() => setSync("offline"));
    showToast("Logged: " + input.name);
  };

  const deleteLoggedPlace = (id: string) => {
    if (IS_GUEST) return;
    setLoggedPlaces((prev) => {
      const next = { ...prev };
      delete next[id];
      saveLoggedPlacesLocal(next);
      return next;
    });
    deleteDoc(doc(db, ...TRIP_LOGGED_PLACES_PATH, id)).catch(() => setSync("offline"));
    showToast("Logged place deleted");
  };

  const openLogPlace = () => {
    setSelected(null);
    setDrawer("journal");
    setLogFocusSignal((n) => n + 1);
  };

  // Live Naples weather from Open-Meteo (free, no key). Hidden when offline or unavailable.
  useEffect(() => {
    let alive = true;
    const load = () => {
      if (!navigator.onLine) {
        setWeather(null);
        return;
      }
      fetchNaplesWeather().then((w) => {
        if (alive) setWeather(w);
      });
    };
    load();
    const id = window.setInterval(load, 15 * 60 * 1000);
    window.addEventListener("online", load);
    window.addEventListener("offline", load);
    return () => {
      alive = false;
      window.clearInterval(id);
      window.removeEventListener("online", load);
      window.removeEventListener("offline", load);
    };
  }, []);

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

  const saveCustomPin = (draft: CustomPinDraft) => {
    if (IS_GUEST) return;
    if (!pendingDrop) return;
    const id = "pin_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const pin: CustomPin = {
      id,
      title: draft.title,
      category: draft.category,
      lat: Math.round(pendingDrop.lat * 1e6) / 1e6,
      lng: Math.round(pendingDrop.lng * 1e6) / 1e6,
      note: draft.note || undefined,
      photo: draft.photo,
      createdBy: player,
    };
    setCustomPins((prev) => {
      const next = { ...prev, [id]: pin };
      saveCustomPinsLocal(next);
      return next;
    });
    const payload: Record<string, unknown> = {
      id,
      title: pin.title,
      category: pin.category,
      lat: pin.lat,
      lng: pin.lng,
      createdBy: player,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (pin.note) payload.note = pin.note;
    if (pin.photo) payload.photo = pin.photo;
    setDoc(doc(db, ...TRIP_CUSTOM_PINS_PATH, id), payload).catch(() => setSync("offline"));
    setPendingDrop(null);
    setSelectedCustom(id);
    showToast("Pin dropped: " + pin.title);
  };

  const deleteCustomPin = (id: string) => {
    if (IS_GUEST) return;
    setCustomPins((prev) => {
      const next = { ...prev };
      delete next[id];
      saveCustomPinsLocal(next);
      return next;
    });
    setSelectedCustom(null);
    deleteDoc(doc(db, ...TRIP_CUSTOM_PINS_PATH, id)).catch(() => setSync("offline"));
    showToast("Pin deleted");
  };

  // Nearest spots from the live GPS position.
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

  const flyToGpsTarget = (id: string) => {
    setSelectedCustom(null);
    selectSpot(id);
  };

  const weatherChip = (() => {
    if (!weather) return null;
    if (isRainyWeather(weather) && !rainy) return { id: "rain", text: "Raining in Naples now · Switch to Rainy Mode" };
    if (isClearWeather(weather) && dayFilter === "sun" && !procida && !rainy)
      return { id: "clear", text: "Clear skies in Naples · Try Procida Detour" };
    return null;
  })();

  // Offline status for the tiny drawer footer label.
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);

  useEffect(() => {
    const tickId = window.setInterval(() => setNowTick(Date.now()), 60_000);
    if (!("serviceWorker" in navigator)) return () => window.clearInterval(tickId);
    const onMessage = (e: MessageEvent) => {
      const d = e.data as { type?: string; cached?: number; total?: number } | undefined;
      if (d && d.type === "PHOTOS_STATUS" && typeof d.cached === "number" && typeof d.total === "number") {
        setOfflineReady(d.total > 0 && d.cached >= d.total);
      }
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    navigator.serviceWorker.ready
      .then((reg) => {
        setSwReady(true);
        reg.active?.postMessage({ type: "PHOTOS_STATUS" });
      })
      .catch(() => undefined);
    return () => { window.clearInterval(tickId); navigator.serviceWorker.removeEventListener("message", onMessage); };
  }, []);

  // Live sync: bookings and tickets.
  useEffect(() => {
    if (IS_GUEST) return;
    const unsub = onSnapshot(
      collection(db, ...TRIP_BOOKINGS_PATH),
      { includeMetadataChanges: true },
      (snap) => {
        // Before the first server answer with nothing cached, keep what this phone saved.
        if (snap.metadata.fromCache && snap.empty) return;
        const next: BookingState = {};
        snap.forEach((d) => {
          const data = d.data();
          next[d.id] = {
            booked: typeof data.booked === "boolean" ? data.booked : undefined,
            ref: typeof data.ref === "string" && data.ref ? data.ref : undefined,
            note: typeof data.note === "string" && data.note ? data.note : undefined,
          };
        });
        setBookings(next);
        try {
          if (!IS_GUEST) localStorage.setItem(BOOKINGS_STORE_KEY, JSON.stringify(next));
        } catch {
          /* storage unavailable */
        }
      },
      () => undefined,
    );
    return unsub;
  }, []);

  const saveBooking = (spotId: string, patch: { booked?: boolean; ref?: string; note?: string }) => {
    setBookings((prev) => {
      const cur = { ...prev[spotId] };
      if (patch.booked !== undefined) cur.booked = patch.booked;
      if (patch.ref !== undefined) cur.ref = patch.ref || undefined;
      if (patch.note !== undefined) cur.note = patch.note || undefined;
      const next = { ...prev, [spotId]: cur };
      try {
        if (!IS_GUEST) localStorage.setItem(BOOKINGS_STORE_KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
      return next;
    });
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.booked !== undefined) payload.booked = patch.booked;
    if (patch.ref !== undefined) payload.ref = patch.ref ? patch.ref : deleteField();
    if (patch.note !== undefined) payload.note = patch.note ? patch.note : deleteField();
    setDoc(doc(db, ...TRIP_BOOKINGS_PATH, spotId), payload, { merge: true }).catch(() => setSync("offline"));
  };

  const offlineLabel = !online ? "Offline mode, changes saved on this phone" : offlineReady ? "Offline ready" : null;

  // Live sync: couple mini-quests.
  useEffect(() => {
    if (IS_GUEST) return;
    const unsub = onSnapshot(
      doc(db, ...TRIP_QUESTS_PATH),
      (snap) => {
        if (!snap.exists()) {
          setQuests({});
          return;
        }
        const data = snap.data();
        setQuests({
          pedamentina: data.pedamentina === true,
          maradona: data.maradona === true,
          espresso: data.espresso === true,
          ricciaFrolla: data.ricciaFrolla === true,
          lego: data.lego === true,
        });
      },
      () => undefined,
    );
    return unsub;
  }, []);

  // Live sync: walked Garmin GPX trails for David and Ale.
  useEffect(() => {
    if (IS_GUEST) return;
    const unsub = onSnapshot(
      collection(db, ...TRIP_ROUTES_PATH),
      (snap) => {
        const next: Partial<Record<Player, WalkRoute>> = {};
        snap.forEach((d) => {
          if (!isPlayer(d.id)) return;
          const data = d.data();
          if (Array.isArray(data.points) && typeof data.totalKm === "number") {
            const pts: WalkPoint[] = data.points.filter(
              (pt: unknown): pt is WalkPoint =>
                !!pt &&
                typeof pt === "object" &&
                typeof (pt as WalkPoint).lat === "number" &&
                typeof (pt as WalkPoint).lng === "number",
            );
            if (pts.length >= 2) {
              next[d.id] = {
                points: pts,
                totalKm: data.totalKm,
                fileName: typeof data.fileName === "string" ? data.fileName : "walk.gpx",
              };
            }
          }
        });
        setRoutes(next);
      },
      () => undefined,
    );
    return unsub;
  }, []);

  // Opt-in Naples Story Pins layer (OFF by default so sunny map stays calm)
  useEffect(() => {
    for (const m of storyMarkersRef.current) m.remove();
    storyMarkersRef.current = [];
    const map = mapRef.current;
    if (!map || !ready || !showStories) return;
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
        map.flyTo({ center: [st.lng, st.lat], zoom: Math.max(map.getZoom(), 15.8), pitch: map.getPitch() > 5 ? 48 : 0, duration: 780, curve: 1.18, easing: (t) => 1 - Math.pow(1 - t, 3), essential: true });
      });
      const marker = new Marker({ element: btn, anchor: "bottom" }).setLngLat([st.lng, st.lat]).addTo(map);
      storyMarkersRef.current.push(marker);
    }
    return () => {
      for (const m of storyMarkersRef.current) m.remove();
      storyMarkersRef.current = [];
    };
  }, [showStories, ready]);

  useEffect(() => {
    if (IS_GUEST) return;
    const unsub = onSnapshot(
      collection(db, ...TRIP_VITALS_PATH),
      (snap) => {
        const next: VitalsMap = {};
        const remoteAt: Record<string, number> = {};
        snap.forEach((d) => {
          const v = d.data();
          const ts = v.updatedAt as { toMillis?: () => number } | undefined;
          remoteAt[d.id] = ts && typeof ts.toMillis === "function" ? ts.toMillis() : 0;
          if (
            isTripDay(v.day) &&
            (v.player === "david" || v.player === "ale") &&
            typeof v.activeCalories === "number" &&
            typeof v.sleepScore === "number" &&
            typeof v.stressLevel === "number"
          ) {
            next[d.id] = {
              day: v.day,
              player: v.player,
              activeCalories: v.activeCalories,
              sleepScore: v.sleepScore,
              stressLevel: v.stressLevel,
              steps: typeof v.steps === "number" ? v.steps : undefined,
              proteinGrams: typeof v.proteinGrams === "number" ? v.proteinGrams : undefined,
              proteinLog: parseProteinLog(v.proteinLog),
            };
          }
        });
        setVitals(mergeProteinFromLocal(next, localProteinRef.current, remoteAt));
      },
      () => undefined,
    );
    return unsub;
  }, []);

  // Live sync for The Napoli Cipher (trips/napoli-2027/meta/cipher)
  useEffect(() => {
    if (IS_GUEST) return;
    const unsub = onSnapshot(
      doc(db, "trips", "napoli-2027", "meta", "cipher"),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        setCipher({
          c1: !!d.c1,
          c2: !!d.c2,
          c3: !!d.c3,
          c4: !!d.c4,
          c5: !!d.c5,
          c6: !!d.c6,
          secretNote: typeof d.secretNote === "string" ? d.secretNote : undefined,
        });
      },
      () => undefined,
    );
    return unsub;
  }, []);

  const solveCipherClue = (key: CipherKey) => {
    if (IS_GUEST) return;
    setCipher((prev) => ({ ...prev, [key]: true }));
    setDoc(doc(db, "trips", "napoli-2027", "meta", "cipher"), { [key]: true, updatedAt: serverTimestamp() }, { merge: true }).catch(() =>
      setSync("offline"),
    );
  };

  const saveCipherSecretNote = (note: string) => {
    if (IS_GUEST) return;
    setCipher((prev) => ({ ...prev, secretNote: note }));
    setDoc(doc(db, "trips", "napoli-2027", "meta", "cipher"), { secretNote: note, updatedAt: serverTimestamp() }, { merge: true }).catch(() =>
      setSync("offline"),
    );
    showToast("Secret note saved!");
  };

  const logProteinGrams = useCallback(
    (grams: number, dishName: string) => {
      if (IS_GUEST || grams <= 0) return;
      const day: TripDay = dayFilter !== "all" ? dayFilter : "fri";
      const cur = vitals[vitalDocId(day, player)];
      const nextProtein = Math.min(500, (cur?.proteinGrams ?? 0) + Math.round(grams));
      const item: ProteinLogItem = { id: newProteinLogId(), name: dishName.slice(0, 120), grams: Math.round(grams), source: "menu" };
      const nextLog = [...(cur?.proteinLog ?? []), item].slice(-PROTEIN_LOG_MAX);
      const nextEntry: VitalEntry = {
        day,
        player,
        activeCalories: cur?.activeCalories ?? 0,
        sleepScore: cur?.sleepScore ?? 75,
        stressLevel: cur?.stressLevel ?? 30,
        ...(cur?.steps != null ? { steps: cur.steps } : {}),
        proteinGrams: nextProtein,
        proteinLog: nextLog,
      };
      setVitals((prev) => ({ ...prev, [vitalDocId(day, player)]: nextEntry }));
      rememberProtein(vitalDocId(day, player), nextProtein, nextLog);
      writeVitalDoc(vitalDocId(day, player), { ...nextEntry, updatedAt: serverTimestamp() });
      showToast(`+${Math.round(grams)}g protein (${dishName}) · ${nextProtein}g / ${DAILY_PROTEIN_GOAL}g`);
    },
    [dayFilter, player, vitals, showToast],
  );

  // Vitality quick-add (+15g / +25g / +40g): adds to today's total and records an itemised entry.
  const quickAddProtein = (base: VitalEntry, grams: number) => {
    if (IS_GUEST || grams <= 0) return;
    const docId = vitalDocId(base.day, base.player);
    const cur = vitals[docId];
    const item: ProteinLogItem = { id: newProteinLogId(), name: "Quick add", grams: Math.round(grams), source: "quick" };
    const nextLog = [...(cur?.proteinLog ?? []), item].slice(-PROTEIN_LOG_MAX);
    const next: VitalEntry = {
      ...base,
      proteinGrams: Math.min(500, Math.max(0, Math.round(base.proteinGrams ?? 0))),
      proteinLog: nextLog,
    };
    setVitals((prev) => ({ ...prev, [docId]: next }));
    rememberProtein(docId, next.proteinGrams, nextLog);
    const payload: Record<string, unknown> = {
      day: next.day,
      player: next.player,
      activeCalories: next.activeCalories,
      sleepScore: next.sleepScore,
      stressLevel: next.stressLevel,
      proteinGrams: next.proteinGrams,
      proteinLog: nextLog,
      updatedAt: serverTimestamp(),
    };
    if (typeof next.steps === "number") payload.steps = next.steps;
    writeVitalDoc(docId, payload);
  };

  // One-tap undo: removes one logged item (or the unlisted earlier grams) and decrements today's total.
  const removeProteinItem = (day: TripDay, who: Player, itemId: string) => {
    if (IS_GUEST) return;
    const docId = vitalDocId(day, who);
    const cur = vitals[docId];
    if (!cur) return;
    const log = cur.proteinLog ?? [];
    let grams: number;
    let nextLog = log;
    if (itemId === "__earlier__") {
      const listed = log.reduce((sum, it) => sum + it.grams, 0);
      grams = Math.max(0, (cur.proteinGrams ?? 0) - listed);
    } else {
      const item = log.find((it) => it.id === itemId);
      if (!item) return;
      grams = item.grams;
      nextLog = log.filter((it) => it.id !== itemId);
    }
    const nextProtein = Math.max(0, (cur.proteinGrams ?? 0) - grams);
    setVitals((prev) => ({ ...prev, [docId]: { ...cur, proteinGrams: nextProtein, proteinLog: nextLog } }));
    rememberProtein(docId, nextProtein, nextLog);
    writeVitalDoc(docId, {
      day: cur.day,
      player: cur.player,
      activeCalories: cur.activeCalories,
      sleepScore: cur.sleepScore,
      stressLevel: cur.stressLevel,
      ...(cur.steps != null ? { steps: cur.steps } : {}),
      proteinGrams: nextProtein,
      proteinLog: nextLog,
      updatedAt: serverTimestamp(),
    });
    showToast("Removed " + grams + "g · " + nextProtein + "g / " + DAILY_PROTEIN_GOAL + "g");
  };

  const saveVital = (entry: VitalEntry) => {
    if (IS_GUEST) return;
    const docId = vitalDocId(entry.day, entry.player);
    const prevEntry = vitals[docId];
    const proteinLog = entry.proteinLog ?? prevEntry?.proteinLog;
    const merged: VitalEntry = { ...entry, ...(proteinLog ? { proteinLog } : {}) };
    setVitals((prev) => ({ ...prev, [docId]: merged }));
    if (typeof merged.proteinGrams === "number" || merged.proteinLog) {
      rememberProtein(docId, merged.proteinGrams, merged.proteinLog);
    }
    const payload: Record<string, unknown> = {
      day: entry.day,
      player: entry.player,
      activeCalories: entry.activeCalories,
      sleepScore: entry.sleepScore,
      stressLevel: entry.stressLevel,
      updatedAt: serverTimestamp(),
    };
    if (typeof entry.steps === "number") payload.steps = entry.steps;
    if (typeof entry.proteinGrams === "number") payload.proteinGrams = entry.proteinGrams;
    if (entry.proteinLog) payload.proteinLog = entry.proteinLog;
    writeVitalDoc(docId, payload);
    showToast(
      entry.activeCalories >= 1000
        ? `Golden Slice unlocked! ${entry.activeCalories} kcal saved.`
        : `Saved ${entry.player === "david" ? "David" : "Ale"}'s Garmin vitals.`,
    );
  };

  const toggleRun = (runId: string) => {
    const wasOn = activeRunIds.includes(runId);
    const next = wasOn ? activeRunIds.filter((id) => id !== runId) : [...activeRunIds, runId];
    setActiveRunIds(next);
    if (!wasOn) {
      setShowRunParks(true);
      const r = RUN_ROUTES.find((x) => x.id === runId);
      const map = mapRef.current;
      if (r && map && r.coords.length >= 2) {
        const b = new LngLatBounds();
        for (const [lng, lat] of r.coords) b.extend([lng, lat]);
        map.fitBounds(b, {
          padding: isMobile() ? { top: 120, bottom: 110, left: 40, right: 40 } : { top: 120, bottom: 90, left: 100, right: 120 },
          pitch: is3D ? 44 : 0,
          maxZoom: 15.2,
          duration: 1200,
          essential: true,
        });
        if (isMobile()) setDrawer(null);
      }
    }
  };

  const flyToLocation = (lng: number, lat: number, spotId?: string) => {
    setDrawer(null);
    if (spotId) {
      const sp = SPOTS.find((q) => q.id === spotId);
      if (sp?.runPark) setShowRunParks(true);
      if (sp?.rainyOnly) setRainy(true);
      selectSpot(spotId);
      return;
    }
    const map = mapRef.current;
    if (map) {
      map.flyTo({ center: [lng, lat], zoom: 16.2, pitch: is3D ? 48 : 0, duration: 820, curve: 1.18, easing: (t) => 1 - Math.pow(1 - t, 3), essential: true });
    }
  };

  const toggleVisited = (id: string) => {
    if (IS_GUEST) return;
    const next = !visited[id];
    setVisited((prev) => ({ ...prev, [id]: next }));
    if (next) {
      const markerEl = markersRef.current.get(id)?.el;
      if (markerEl) {
        markerEl.classList.remove("pin-just-stamped");
        void markerEl.offsetWidth;
        markerEl.classList.add("pin-just-stamped");
        window.setTimeout(() => markerEl.classList.remove("pin-just-stamped"), 650);
      }
      if (id === "concettina") {
        showToast("World Pizza Day Champion · Sun 17 Jan!");
      }
    }
    setDoc(doc(db, ...TRIP_SPOTS_PATH, id), { visited: next, updatedAt: serverTimestamp() }, { merge: true }).catch(() =>
      setSync("offline"),
    );
  };

  const saveScore = (spotId: string, who: Player, score: number, tag: string) => {
    if (IS_GUEST) return;
    const scoreKey = who === "david" ? "davidScore" : "aleScore";
    const tagKey = who === "david" ? "davidTag" : "aleTag";
    setRecords((prev) => ({
      ...prev,
      [spotId]: {
        ...prev[spotId],
        [scoreKey]: score,
        [tagKey]: tag || undefined,
      },
    }));
    const payload: Record<string, unknown> = {
      visited: !!visited[spotId],
      [scoreKey]: score,
      [tagKey]: tag ? tag : deleteField(),
      updatedAt: serverTimestamp(),
    };
    setDoc(doc(db, ...TRIP_SPOTS_PATH, spotId), payload, { merge: true }).catch(() => setSync("offline"));
  };

  const savePolaroid = (spotId: string, who: Player, photoDataUrl: string, note: string) => {
    if (IS_GUEST) return;
    setRecords((prev) => ({
      ...prev,
      [spotId]: {
        ...prev[spotId],
        polaroidPhoto: photoDataUrl,
        polaroidNote: note || undefined,
        polaroidBy: who,
      },
    }));
    setDoc(
      doc(db, ...TRIP_SPOTS_PATH, spotId),
      {
        visited: !!visited[spotId],
        polaroidPhoto: photoDataUrl,
        polaroidNote: note ? note : deleteField(),
        polaroidBy: who,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    ).catch(() => setSync("offline"));
    showToast("Polaroid stamped!");
  };

  const removePolaroid = (spotId: string) => {
    if (IS_GUEST) return;
    setRecords((prev) => ({
      ...prev,
      [spotId]: {
        ...prev[spotId],
        polaroidPhoto: undefined,
        polaroidNote: undefined,
        polaroidBy: undefined,
      },
    }));
    setDoc(
      doc(db, ...TRIP_SPOTS_PATH, spotId),
      {
        visited: !!visited[spotId],
        polaroidPhoto: deleteField(),
        polaroidNote: deleteField(),
        polaroidBy: deleteField(),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    ).catch(() => setSync("offline"));
  };

  const toggleQuest = (id: QuestId) => {
    if (IS_GUEST) return;
    const next = !quests[id];
    setQuests((prev) => ({ ...prev, [id]: next }));
    setDoc(doc(db, ...TRIP_QUESTS_PATH), { [id]: next, updatedAt: serverTimestamp() }, { merge: true }).catch(() =>
      setSync("offline"),
    );
  };

  const uploadRoute = (who: Player, route: WalkRoute) => {
    if (IS_GUEST) return;
    setRoutes((prev) => ({ ...prev, [who]: route }));
    setShowRoutes(true);
    setDoc(doc(db, ...TRIP_ROUTES_PATH, who), {
      points: route.points,
      totalKm: route.totalKm,
      fileName: route.fileName,
      updatedAt: serverTimestamp(),
    }).catch(() => setSync("offline"));
    showToast(`${who === "david" ? "David" : "Ale"}'s walk loaded (${route.totalKm.toFixed(2)} km)`);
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
  };

  const clearRoute = (who: Player) => {
    if (IS_GUEST) return;
    setRoutes((prev) => {
      const next = { ...prev };
      delete next[who];
      return next;
    });
    deleteDoc(doc(db, ...TRIP_ROUTES_PATH, who)).catch(() => setSync("offline"));
  };

  const procidaRef = useRef(procida);
  procidaRef.current = procida;

  const frameProcida = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const b = new LngLatBounds();
    for (const id of PROCIDA_IDS) {
      const sp = SPOTS.find((q) => q.id === id);
      if (sp) b.extend([sp.lng, sp.lat]);
    }
    const mobile = isMobile();
    map.fitBounds(b, {
      padding: mobile ? { top: 300, bottom: 120, left: 46, right: 96 } : { top: 250, bottom: 170, left: 120, right: 130 },
      pitch: is3D ? 28 : 0,
      bearing: 0,
      maxZoom: 13,
      duration: 1800,
      essential: true,
    });
  }, [is3D]);

  const toggleProcida = () => {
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
  };

  // Rainy mode: the Procida detour is a sunny-Sunday plan only.
  useEffect(() => {
    if (rainy && procida) setProcida(false);
  }, [rainy, procida]);

  useEffect(() => {
    drawRouteRef.current();
  }, [procida]);

  const jumpProcida = (id: string) => {
    setSelected(id);
    const sp = SPOTS.find((q) => q.id === id);
    const map = mapRef.current;
    if (!sp || !map) return;
    map.flyTo({
      center: [sp.lng, sp.lat],
      zoom: 16.4,
      pitch: 58,
      bearing: -12,
      duration: 1600,
      curve: 1.3,
      padding: isMobile() ? { top: 120, bottom: 330, left: 0, right: 0 } : { top: 110, bottom: 0, left: 0, right: 440 },
      essential: true,
    });
  };

  // Route for the selected day. Drawn as an SVG overlay because MapLibre paints
  // 3D buildings over line layers, which would hide a GeoJSON route in the alleys.
  const routeStops = dayFilter === "all" ? [] : stopsForDay(dayFilter);
  const routeKey = routeStops.map((s) => s.id).join(",");
  const drawRoute = useCallback(() => {
    const map = mapRef.current;
    const svg = routeRef.current;
    if (!map || !svg) return;
    const ids = routeKey ? routeKey.split(",") : [];
    const pts = ids
      .map((id) => SPOTS.find((s) => s.id === id))
      .filter((s): s is Spot => !!s)
      .map((s) => map.project([s.lng, s.lat]));
    const dayD = pts.length > 1 ? pts.map((p, i) => (i ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1)).join(" ") : "";
    for (const cls of ["day-route-casing", "day-route-line"]) {
      svg.querySelector("." + cls)?.setAttribute("d", dayD);
    }

    for (const who of ["david", "ale"] as Player[]) {
      const rt = showRoutes ? routes[who] : undefined;
      let walkD = "";
      if (rt && rt.points.length >= 2) {
        const wpts = rt.points.map((pt) => map.project([pt.lng, pt.lat]));
        walkD = wpts.map((p, i) => (i ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1)).join(" ");
      }
      svg.querySelector(`.walk-route-${who}-glow`)?.setAttribute("d", walkD);
      svg.querySelector(`.walk-route-${who}`)?.setAttribute("d", walkD);
    }

    // Procida detour: dashed sea-glass ferry curve from Molo Beverello out to Marina Corricella and Caracalé.
    const molo = SPOTS.find((q) => q.id === "molo_beverello");
    const corr = SPOTS.find((q) => q.id === "corricella");
    const cara = SPOTS.find((q) => q.id === "caracale");
    let ferryD = "";
    if (procidaRef.current && molo && corr && cara) {
      const a = map.project([molo.lng, molo.lat]);
      const b = map.project([corr.lng, corr.lat]);
      const c = map.project([cara.lng, cara.lat]);
      // Bow the long crossing southwards over open water.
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
    for (const cls of ["ferry-route-casing", "ferry-route-line"]) {
      svg.querySelector("." + cls)?.setAttribute("d", ferryD);
    }

    for (const r of RUN_ROUTES) {
      const on = activeRunIds.includes(r.id);
      let dStr = "";
      if (on && r.coords.length >= 2) {
        const rpts = r.coords.map(([lng, lat]) => map.project([lng, lat]));
        dStr = rpts.map((p, i) => (i ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1)).join(" ");
      }
      const casing = svg.querySelector(`.run-route-${r.id}-casing`);
      const line = svg.querySelector(`.run-route-${r.id}-line`);
      casing?.setAttribute("d", dStr);
      line?.setAttribute("d", dStr);
      if (line) (line as SVGPathElement).style.stroke = r.color;
    }
  }, [routeKey, routes, showRoutes, activeRunIds]);
  const drawRouteRef = useRef(drawRoute);
  drawRouteRef.current = drawRoute;

  useEffect(() => {
    drawRoute();
  }, [drawRoute, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const redraw = () => drawRouteRef.current();
    map.on("render", redraw);
    return () => {
      map.off("render", redraw);
    };
  }, [ready]);

  const frameDay = useCallback(
    (day: TripDay) => {
      const map = mapRef.current;
      if (!map) return;
      const stops = stopsForDay(day);
      if (!stops.length) return;
      const b = new LngLatBounds();
      for (const s of stops) b.extend([s.lng, s.lat]);
      const mobile = isMobile();
      // Day trips (Vesuvius, Pompeii) sit 15 to 25 km out, so give the frame more room.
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

  const dayFilterRef = useRef(dayFilter);
  dayFilterRef.current = dayFilter;
  const firstWeather = useRef(true);
  useEffect(() => {
    if (firstWeather.current) {
      firstWeather.current = false;
      return;
    }
    if (dayFilterRef.current !== "all" && !selected) frameDay(dayFilterRef.current);
    // Only react to the weather changing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rainy]);

  const chooseDay = (d: DayFilter) => {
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
  };

  // Reassign a spot's day. Picking the draft day clears the override on both phones.
  const assignDay = (id: string, day: TripDay) => {
    if (IS_GUEST) return;
    const isDefault = DEFAULT_DAY[id] === day;
    setDayOverrides((prev) => {
      const next = { ...prev };
      if (isDefault) delete next[id];
      else next[id] = day;
      return next;
    });
    setDayPickerOpen(false);
    setDoc(
      doc(db, ...TRIP_SPOTS_PATH, id),
      { visited: !!visited[id], day: isDefault ? deleteField() : day, updatedAt: serverTimestamp() },
      { merge: true },
    ).catch(() => setSync("offline"));
  };

  const dirSpots = useMemo(
    () =>
      SPOTS.filter((s) => (dirCat === "All" || s.cat === dirCat))
        .filter((s) => (visitFilter === "all" ? true : visitFilter === "done" ? !!visited[s.id] : !visited[s.id]))
        .filter((s) => !highProteinOnly || HIGH_PROTEIN_SPOTS.has(s.id)),
    [dirCat, visitFilter, visited, highProteinOnly],
  );

  const openFromList = (id: string) => {
    setDrawer(null);
    selectSpot(id);
  };

  const activeChips: { label: string; clear: () => void }[] = [];
  if (filter !== "All") activeChips.push({ label: filter, clear: () => setFilter("All") });
  if (dayFilter !== "all") activeChips.push({ label: TRIP_DAYS.find((d) => d.id === dayFilter)?.pill ?? dayFilter, clear: () => chooseDay("all") });
  if (preset && preset !== "all") activeChips.push({ label: PRESETS.find((p) => p.id === preset)?.label ?? preset, clear: () => goPreset(PRESETS[0]) });
  if (rainy) activeChips.push({ label: "Rainy", clear: () => setRainy(false) });
  if (procida) activeChips.push({ label: "Procida", clear: () => toggleProcida() });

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
      <RainCanvas active={rainy} />
      {mapError && <div className="map-error">{mapError}</div>}

      <div className={"load-curtain" + (curtainHidden ? " is-hidden" : "")} aria-hidden={curtainHidden}>
        <div className="load-curtain-inner">
          {IS_GUEST ? (
            <span className="load-curtain-avatar load-curtain-avatar-guest" aria-hidden="true"><svg viewBox="0 0 44 44" width="72" height="72" fill="none"><circle cx="22" cy="22" r="20.5" fill="#F4ECE0" stroke="#C76E3B" strokeWidth="1.8"/><path d="M9 30.5c3.2-1.8 6.4-1.8 9.6 0s6.4 1.8 9.6 0 4.6-1.4 6.8-.4" stroke="#2C6A70" strokeWidth="2.1" strokeLinecap="round"/><path d="M11 26.5 19.6 15.2a1.8 1.8 0 0 1 2.8 0l2.1 2.7 2.2-1.6a1.5 1.5 0 0 1 2.1.3L33 26.5" stroke="#B46534" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/><circle cx="29.5" cy="12.8" r="2.6" fill="#D4963A"/></svg></span>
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

      <header className="topbar">
        <div className="brand">
          {IS_GUEST ? (
            <span className="brand-avatar brand-avatar-guest" aria-hidden="true"><svg viewBox="0 0 44 44" width="44" height="44" fill="none"><circle cx="22" cy="22" r="20.5" fill="#F4ECE0" stroke="#C76E3B" strokeWidth="1.8"/><path d="M9 30.5c3.2-1.8 6.4-1.8 9.6 0s6.4 1.8 9.6 0 4.6-1.4 6.8-.4" stroke="#2C6A70" strokeWidth="2.1" strokeLinecap="round"/><path d="M11 26.5 19.6 15.2a1.8 1.8 0 0 1 2.8 0l2.1 2.7 2.2-1.6a1.5 1.5 0 0 1 2.1.3L33 26.5" stroke="#B46534" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/><circle cx="29.5" cy="12.8" r="2.6" fill="#D4963A"/></svg></span>
          ) : (
            <img
              className="brand-avatar"
              src={import.meta.env.BASE_URL + "avatars/couple.jpg"}
              alt="David and Ale"
              width={44}
              height={44}
            />
          )}
          <div className="brand-text">
            <h1>Sogni di Napoli</h1>
            <p>
              <span className="brand-sub-desktop">{IS_GUEST ? "Naples 3D Map & Guide" : "David & Ale · Fri 15 to Mon 18 Jan 2027"}</span>
              <span className="brand-sub-mobile">{IS_GUEST ? "Naples 3D Guide" : "David & Ale · 15 to 18 Jan 2027"}</span>
            </p>
          </div>
          <div className="brand-actions">
            {weather && online && (
              <span className="brand-weather" data-weather-badge title="Live weather in Naples from Open-Meteo">
                {Math.round(weather.temp)}°
              </span>
            )}
            <button
              type="button"
              className={"explore-btn" + (drawer ? " is-active" : "")}
              data-explore
              aria-expanded={!!drawer}
              onClick={() => {
                if (drawer) setDrawer(null);
                else {
                  setDrawer("directory");
                  setFiltersOpen(false);
                }
              }}
            >
              <SlidersHorizontal size={15} strokeWidth={2} />
              <span className="explore-label-desktop">Explore</span>
              <span className="explore-label-mobile">Filters</span>
              {activeChips.length > 0 && <span className="explore-dot" aria-label="Filters active" />}
            </button>
            <button
              type="button"
              className={"icon-btn" + (drawer === "directory" ? " is-active" : "")}
              aria-label="Spot directory"
              onClick={() => setDrawer(drawer === "directory" ? null : "directory")}
            >
              <List size={18} strokeWidth={1.9} />
            </button>
            <button
              type="button"
              className={"icon-btn" + (drawer === "journal" ? " is-active" : "")}
              aria-label="Trip journal, champions, quests and walked routes"
              onClick={() => setDrawer(drawer === "journal" ? null : "journal")}
            >
              <Trophy size={18} strokeWidth={1.9} />
            </button>
            <button
              type="button"
              className={"icon-btn" + (drawer === "days" ? " is-active" : "")}
              aria-label="Opening days, Fri to Mon"
              onClick={() => setDrawer(drawer === "days" ? null : "days")}
            >
              <BookOpen size={18} strokeWidth={1.9} />
            </button>
          </div>
        </div>

        <div className="pill-row" role="group" aria-label="Category filter">
          {CATS.map((c) => (
            <button
              key={c}
              type="button"
              className={"pill" + (filter === c ? " is-active" : "")}
              aria-pressed={filter === c}
              onClick={() => setFilter(c)}
            >
              {c !== "All" && catIcon(c, 13)}
              <span>{c}</span>
            </button>
          ))}
          {!IS_GUEST && <span className="progress-chip" title="Spots stamped as visited">
            <Stamp size={13} strokeWidth={1.9} />
            {visitedCount} / {SPOTS.length}
          </span>}
          {!IS_GUEST && <span
            className={"sync-dot sync-" + sync}
            data-sync={sync}
            role="status"
            title={
              (sync === "live" ? "Live sync on" : sync === "offline" ? "Offline, saved on this phone" : "Connecting live sync") +
              (offlineReady ? " · Offline ready" : "")
            }
            aria-label={sync === "live" ? "Live sync on" : sync === "offline" ? "Offline, saved on this phone" : "Connecting live sync"}
          />}
        </div>

        <div className="pill-row hoods" role="group" aria-label="Neighbourhood">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={"pill pill-ghost" + (preset === p.id ? " is-active" : "")}
              onClick={() => goPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="pill-row days-row" role="group" aria-label="Itinerary day">
          <button
            type="button"
            className={"pill pill-day" + (dayFilter === "all" ? " is-active" : "")}
            aria-pressed={dayFilter === "all"}
            onClick={() => chooseDay("all")}
          >
            All days
          </button>
          {TRIP_DAYS.map((d) => (
            <button
              key={d.id}
              type="button"
              className={"pill pill-day" + (dayFilter === d.id ? " is-active" : "")}
              aria-pressed={dayFilter === d.id}
              onClick={() => chooseDay(d.id)}
            >
              {d.pill}
            </button>
          ))}
          <button
            type="button"
            className={"pill pill-day pill-procida" + (procida ? " is-active" : "")}
            aria-pressed={procida}
            disabled={rainy}
            data-procida-toggle
            title={rainy ? "Sunny Sunday only, hydrofoils skip rough seas" : "Sunny Sunday alternate: Procida island detour"}
            onClick={toggleProcida}
          >
            <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
              <path d="M1.5 11.2c1.6 0 1.6-1.2 3.2-1.2s1.6 1.2 3.3 1.2 1.6-1.2 3.3-1.2 1.6 1.2 3.2 1.2" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              <path d="M3.4 8.6 4.6 4h6.8l1.2 4.6Z" fill="currentColor" opacity="0.9" />
              <path d="M6.2 4V2.2h3.6V4" fill="none" stroke="currentColor" strokeWidth="1.2" />
            </svg>
            <span>Procida Detour</span>
          </button>
        </div>
      </header>

      {dropMode && (
        <div className="drop-banner" role="status" data-drop-banner>
          <MapPin size={14} strokeWidth={2} />
          <span>Tap anywhere on the map to drop a pin</span>
          <button type="button" className="drop-cancel" onClick={() => setDropMode(false)}>
            Cancel
          </button>
        </div>
      )}

      {gpsState === "on" && gpsPos && nearestInfo && !selectedSpot && !selectedCustom && (
        <div className="gps-pill" role="status" data-gps-pill>
          <span className="gps-pill-dot" aria-hidden="true" />
          {nearestInfo.nearest ? (
            <button type="button" className="gps-pill-main" data-gps-nearest onClick={() => flyToGpsTarget(nearestInfo.nearest!.item.id)}>
              <span className="gps-pill-kicker">Nearest spot right now</span>
              <span className="gps-pill-name">
                {nearestInfo.nearest.item.name}
                <span className="gps-pill-eta">
                  {" "}· {formatDistance(nearestInfo.nearest.metres)} · {walkMinutes(nearestInfo.nearest.metres)} min walk
                </span>
              </span>
            </button>
          ) : (
            <span className="gps-pill-main">Every spot is stamped. Bravi!</span>
          )}
          {nearestInfo.nextDay && nearestInfo.nextDay.item.id !== nearestInfo.nearest?.item.id && (
            <button type="button" className="gps-pill-next" data-gps-next onClick={() => flyToGpsTarget(nearestInfo.nextDay!.item.id)}>
              Next on {TRIP_DAYS.find((d) => d.id === dayFilter)?.pill}: {nearestInfo.nextDay.item.name} · {walkMinutes(nearestInfo.nextDay.metres)} min walk
            </button>
          )}
        </div>
      )}

      {(rainy || procida || dayFilter === "sat" || dayFilter === "sun" || (weatherChip && weatherChipDismissed !== weatherChip.id)) && (
        <div className="status-banners">
          {weatherChip && weatherChipDismissed !== weatherChip.id && !dropMode && (
            <div className="weather-chip" role="status" data-weather-chip={weatherChip.id}>
              <button
                type="button"
                className="weather-chip-action"
                onClick={() => {
                  if (weatherChip.id === "rain") setRainy(true);
                  else if (!rainy) toggleProcida();
                  setWeatherChipDismissed(weatherChip.id);
                }}
              >
                {weatherChip.text}
              </button>
              <button type="button" className="weather-chip-x" aria-label="Dismiss suggestion" onClick={() => setWeatherChipDismissed(weatherChip.id)}>
                <X size={13} strokeWidth={2.2} />
              </button>
            </div>
          )}
          {procida && (
            <div className="procida-banner" role="status" data-procida-banner>
              <div className="procida-banner-head">
                <span className="procida-kicker">Procida detour · Sunny Sunday</span>
                <span className="procida-fare">Caremar €17.40 each way + €3.50 landing tax · 30 to 40 min</span>
                <button type="button" className="procida-close" aria-label="Close Procida detour" onClick={toggleProcida}>
                  <X size={14} strokeWidth={2.2} />
                </button>
              </div>
              <div className="procida-steps">
                {PROCIDA_STOPS.map((st, i) => (
                  <span key={st.time} className="procida-step-wrap">
                    {i > 0 && <span className="procida-arrow" aria-hidden="true">→</span>}
                    <button type="button" className="procida-step" data-procida-step={st.time} title={st.label} onClick={() => jumpProcida(st.id)}>
                      <span className="procida-time">{st.time}</span>
                      <span className="procida-label">{st.label}</span>
                    </button>
                  </span>
                ))}
              </div>
              <p className="procida-note" data-procida-note>
                Winter Caremar sailings: 08:55 out, 14:55 back. Sunday is either this Procida detour or the 12:30 lunch at Concettina, not both.
              </p>
            </div>
          )}
          {rainy && (
            <div className="rain-banner" role="status">
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                <path d="M8 1.6C8 1.6 3.4 7 3.4 9.9a4.6 4.6 0 0 0 9.2 0C12.6 7 8 1.6 8 1.6Z" fill="currentColor" />
              </svg>
              <span>Rainy plan active: Vesuvius swapped, Napoli Sotterranea &amp; indoor spots highlighted</span>
            </div>
          )}
          {(dayFilter === "sat" || dayFilter === "sun") && (
            <div className="sunset-banner" role="status">
              <Sunset size={14} strokeWidth={2} />
              <span>
                {dayFilter === "sat" ? "Castel dell'Ovo sunset walk" : "Castel Sant'Elmo sunset"} · {sunsetInfo.text}
              </span>
            </div>
          )}
        </div>
      )}

      <nav className="dock" aria-label="Quick actions" data-dock>
        <button type="button" className="dock-btn dock-spots" data-dock-spots onClick={() => setDrawer(drawer ? null : "directory")}>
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
            <button type="button" className="active-chip-x" aria-label={"Clear " + activeChips[0].label} onClick={activeChips[0].clear}>
              <X size={12} strokeWidth={2.4} />
            </button>
          </span>
        </div>
      )}

      <div className="controls" aria-label="Map controls">
        <div className="atmo-wrap">
          <button
            type="button"
            className={"ctl ctl-atmo" + (atmoOpen ? " is-active" : "")}
            data-atmo-toggle
            aria-expanded={atmoOpen}
            aria-label="Atmosphere: light, weather and Procida"
            title="Atmosphere"
            onClick={() => setAtmoOpen((v) => !v)}
          >
            <SunMedium size={18} strokeWidth={1.9} />
          </button>
          {atmoOpen && (
            <div className="atmo-pop" data-atmo-pop role="dialog" aria-label="Atmosphere">
              <span className="filters-label">Light</span>
              <div className="seg" role="group" aria-label="Time of day lighting">
                {([["morning", "Morning"], ["golden", "Golden"], ["evening", "Evening"]] as [LightingMood, string][]).map(([m, label]) => (
                  <button key={m} type="button" className={mood === m ? "is-active" : ""} onClick={() => setMood(m)}>{label}</button>
                ))}
              </div>
              <span className="filters-label">Weather plan</span>
              <div className="seg" role="group" aria-label="Weather">
                <button type="button" className={!rainy ? "is-active" : ""} onClick={() => setRainy(false)}>Sunny</button>
                <button type="button" className={rainy ? "is-active" : ""} onClick={() => setRainy(true)}>Rainy</button>
              </div>
              <button type="button" className={"pill pill-sm pill-procida" + (procida ? " is-active" : "")} aria-pressed={procida} disabled={rainy} onClick={toggleProcida}>
                Procida Detour
              </button>
            </div>
          )}
        </div>
        <span className="mood-toggle" role="group" aria-label="Time of day lighting">
          {(
            [
              ["morning", "Morning"],
              ["golden", "Golden"],
              ["evening", "Evening"],
            ] as [LightingMood, string][]
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              className={"mood-opt mood-" + m + (mood === m ? " is-active" : "")}
              aria-pressed={mood === m}
              onClick={() => setMood(m)}
            >
              {label}
            </button>
          ))}
        </span>
        <span className="weather-toggle" role="group" aria-label="Weather">
        <button
            type="button"
            className={"weather-opt" + (!rainy ? " is-active" : "")}
            aria-pressed={!rainy}
            onClick={() => setRainy(false)}
          >
          <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
            <circle cx="8" cy="8" r="3.1" fill="currentColor" />
            <path d="M8 1.2v1.8M8 13v1.8M1.2 8H3M13 8h1.8M3.2 3.2l1.3 1.3M11.5 11.5l1.3 1.3M3.2 12.8l1.3-1.3M11.5 4.5l1.3-1.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <span>Sunny</span>
        </button>
        <button
            type="button"
            className={"weather-opt weather-rain" + (rainy ? " is-active" : "")}
            aria-pressed={rainy}
            onClick={() => setRainy(true)}
          >
          <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
            <path d="M4.6 9.6a2.7 2.7 0 0 1 .3-5.3A3.6 3.6 0 0 1 11.8 5a2.4 2.4 0 0 1-.3 4.6Z" fill="currentColor" />
            <path d="M5.2 11.2 4.5 13M8 11.2l-.7 1.8M10.8 11.2l-.7 1.8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          <span>Rainy</span>
        </button>
        {weather && online && (
          <span className="weather-live" data-weather-live title="Live weather in Naples from Open-Meteo">
            {Math.round(weather.temp)}°C · {weatherLabel(weather.code)}
          </span>
        )}
        </span>
        <button
          type="button"
          className={"ctl ctl-drop" + (dropMode ? " is-active" : "")}
          aria-pressed={dropMode}
          aria-label="Drop a pin"
          title="Drop a pin (or long-press the map)"
          data-drop-pin
          onClick={() => setDropMode((v) => !v)}
        >
          <MapPin size={17} strokeWidth={2} />
          <Plus size={10} strokeWidth={3} className="ctl-drop-plus" />
        </button>
        <button type="button" className="ctl ctl-mode" onClick={toggle3D} aria-label={is3D ? "Switch to 2D" : "Switch to 3D"}>
          {is3D ? "2D" : "3D"}
        </button>
        <div className="ctl-group">
          <button type="button" className="ctl" aria-label="Zoom in" onClick={() => mapRef.current?.zoomIn({ duration: 300 })}>
            <Plus size={18} strokeWidth={2} />
          </button>
          <button type="button" className="ctl" aria-label="Zoom out" onClick={() => mapRef.current?.zoomOut({ duration: 300 })}>
            <Minus size={18} strokeWidth={2} />
          </button>
        </div>
        <button type="button" className="ctl" aria-label="Reset north" onClick={resetNorth}>
          <span ref={compassRef} style={{ display: "inline-flex", willChange: "transform" }}><Compass size={19} strokeWidth={1.8} /></span>
        </button>
        <button
          type="button"
          className={"ctl ctl-gps" + (gpsState === "on" ? " is-active" : "") + (gpsState === "locating" ? " is-busy" : "")}
          aria-label={gpsState === "on" ? "Hide my location" : "Show my location"}
          onClick={toggleGps}
        >
          <LocateFixed size={18} strokeWidth={1.9} />
        </button>
      </div>

      {selectedCustom && customPins[selectedCustom] && (
        <aside className="card custom-card" aria-live="polite" data-custom-card={selectedCustom}>
          <div className="card-grip" />
          <button type="button" className="card-close" aria-label="Close card" onClick={() => setSelectedCustom(null)}>
            <X size={17} strokeWidth={2} />
          </button>
          {customPins[selectedCustom].photo && (
            <img className="custom-card-photo" src={customPins[selectedCustom].photo} alt={customPins[selectedCustom].title} />
          )}
          <div className="card-kicker">
            <span className="tag">
              <MapPin size={12} strokeWidth={1.8} />
              Dropped pin · {customPins[selectedCustom].category === "sight" ? "Sight" : customPins[selectedCustom].category[0].toUpperCase() + customPins[selectedCustom].category.slice(1)}
            </span>
            {customPins[selectedCustom].createdBy && (
              <span className="badge">by {customPins[selectedCustom].createdBy === "david" ? "David" : "Ale"}</span>
            )}
          </div>
          <h2>{customPins[selectedCustom].title}</h2>
          <p className="card-address">
            <MapPin size={14} strokeWidth={1.8} />
            <span>
              {customPins[selectedCustom].lat.toFixed(5)}, {customPins[selectedCustom].lng.toFixed(5)}
            </span>
          </p>
          {customPins[selectedCustom].note && <p className="card-tip">{customPins[selectedCustom].note}</p>}
          <div className="card-actions custom-card-actions">
            <a className="btn" href={customPinMapsUrl(customPins[selectedCustom])} target="_blank" rel="noreferrer">
              <Navigation size={15} strokeWidth={2} />
              Open in Google Maps
            </a>
            <button type="button" className="btn btn-danger" data-custom-delete onClick={() => deleteCustomPin(selectedCustom)}>
              Delete pin
            </button>
          </div>
        </aside>
      )}

      <Suspense fallback={null}>
        {pendingDrop && <CustomPinModal lat={pendingDrop.lat} lng={pendingDrop.lng} onCancel={() => setPendingDrop(null)} onSave={saveCustomPin} onError={showToast} />}
        {cheatOpen && <CheatSheet onClose={() => setCheatOpen(false)} />}
        {guide && <GuideModal kind={guide} isGuest={IS_GUEST} onClose={() => setGuide(null)} />}
        {wrappedOpen && (
          <WrappedModal visited={visited} records={records} routes={routes} vitals={vitals} onClose={() => setWrappedOpen(false)} onError={showToast} />
        )}
      </Suspense>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}

      {selectedStory && !selectedSpot && (
        <aside className="card story-card" aria-live="polite" aria-label={selectedStory.title} data-story-card={selectedStory.id}>
          <div className="card-grip" aria-hidden="true" />
          <button type="button" className="card-close" aria-label="Close story" onClick={() => setSelectedStory(null)}>
            <X size={17} strokeWidth={2} />
          </button>
          <div className="story-card-body">
            <span className="story-era">{selectedStory.era}</span>
            <h2>{selectedStory.title}</h2>
            <p className="story-hood"><MapPin size={13} strokeWidth={2} /> {selectedStory.neighborhood}</p>
            <p className="story-hook">{selectedStory.hook}</p>
            <p className="story-text">{selectedStory.story}</p>
            <div className="story-tryit">
              <strong>Try it together</strong>
              <p>{selectedStory.tryIt}</p>
            </div>
          </div>
        </aside>
      )}

      {selectedSpot && (
        <aside
          ref={cardRef}
          className="card"
          aria-live="polite"
          aria-label={selectedSpot.name}
          data-spot={selectedSpot.id}
          style={cardDragY > 0 ? { transform: `translateY(${cardDragY}px)`, transition: "none" } : undefined}
        >
          <div
            className="card-grip"
            aria-label="Drag down to close spot card"
            onPointerDown={(e) => {
              cardDragRef.current = e.clientY;
              (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (cardDragRef.current == null) return;
              const dy = Math.max(0, e.clientY - cardDragRef.current);
              setCardDragY(dy);
            }}
            onPointerUp={(e) => {
              if (cardDragRef.current == null) return;
              const dy = e.clientY - cardDragRef.current;
              cardDragRef.current = null;
              setCardDragY(0);
              if (dy > 80) setSelected(null);
            }}
            onPointerCancel={() => {
              cardDragRef.current = null;
              setCardDragY(0);
            }}
          />
          <button type="button" className="card-close" aria-label="Close card" onClick={() => setSelected(null)}>
            <X size={17} strokeWidth={2} />
          </button>
          <PhotoGallery spotId={selectedSpot.id} spotName={selectedSpot.name} />
          <div className="card-kicker">
            <span className="tag">
              {catIcon(selectedSpot.cat, 12)}
              {selectedSpot.cat}
              {selectedSpot.starter ? " · starter pick" : ""}
            </span>
            {openStatusMap[selectedSpot.id] && (
              <span
                className={"open-pill is-" + openStatusMap[selectedSpot.id]!.state}
                data-open-status={openStatusMap[selectedSpot.id]!.state}
              >
                {openStatusMap[selectedSpot.id]!.label === "Closed" && openStatusMap[selectedSpot.id]!.detail?.startsWith("Closed")
                  ? openStatusMap[selectedSpot.id]!.detail
                  : openStatusMap[selectedSpot.id]!.label + (openStatusMap[selectedSpot.id]!.detail ? " · " + openStatusMap[selectedSpot.id]!.detail : "")}
              </span>
            )}
            {selectedSpot.caveat && <span className="badge">{selectedSpot.caveat}</span>}
            {visited[selectedSpot.id] && <span className="stamp-mini">Visited</span>}
            <button
              type="button"
              className={"day-badge" + (dayPickerOpen ? " is-open" : "")}
              aria-expanded={dayPickerOpen}
              aria-label={"Itinerary day: " + dayBadge(plannedDay(selectedSpot.id)) + ". Tap to change"}
              onClick={() => setDayPickerOpen((v) => !v)}
            >
              {dayBadge(plannedDay(selectedSpot.id))}
            </button>
            {selectedSpot.time && plannedDay(selectedSpot.id) && <span className="time-chip">{selectedSpot.time}</span>}
            {rainy && selectedSpot.id === "vesuvius" && <span className="badge badge-rain">Crater closes in rain</span>}
            {rainy && selectedSpot.rainyBackup && dayOf(selectedSpot.id) === "sat" && (
              <span className="badge badge-rain">Rainy plan: Sat 16</span>
            )}
          </div>
          {!IS_GUEST && dayPickerOpen && (
            <div className="day-picker" role="group" aria-label="Move this spot to a day">
              {TRIP_DAYS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className={"day-pick" + (dayOf(selectedSpot.id) === d.id ? " is-active" : "")}
                  aria-pressed={dayOf(selectedSpot.id) === d.id}
                  onClick={() => assignDay(selectedSpot.id, d.id)}
                >
                  {d.pill}
                </button>
              ))}
            </div>
          )}
          <h2>{selectedSpot.name}</h2>
          <p className="card-address">
            <MapPin size={14} strokeWidth={1.8} />
            <span>
              {selectedSpot.address}
              {!selectedSpot.address.toLowerCase().includes(selectedSpot.area.toLowerCase()) && (
                <span className="muted"> · {selectedSpot.area}</span>
              )}
            </span>
          </p>
          {openStatusMap[selectedSpot.id]?.closureWarning &&
            !(selectedSpot.caveat && selectedSpot.caveat.toLowerCase().includes(openStatusMap[selectedSpot.id]!.closureWarning!.toLowerCase())) && (
            <p className="card-closure-warn" data-closure-warning>
              <Clock size={13} strokeWidth={2} />
              <span>{openStatusMap[selectedSpot.id]!.closureWarning}</span>
            </p>
          )}
          {!IS_GUEST && selectedSpot.friendShoutout && (
            <p className="friend-shoutout" data-shoutout>
              <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
                <path d="M8 13.6S2 10.2 2 6.1A3.1 3.1 0 0 1 8 4.6a3.1 3.1 0 0 1 6 1.5c0 4.1-6 7.5-6 7.5Z" fill="currentColor" />
              </svg>
              <span>{selectedSpot.friendShoutout}</span>
            </p>
          )}
          {selectedSpot.elevationNote && (
            <p className="card-elevation" data-elevation-note>
              <Mountain size={13} strokeWidth={2} />
              <span>{selectedSpot.elevationNote}</span>
            </p>
          )}
          <p className="card-tip">{selectedSpot.tip}</p>
          {selectedSpot.selfieTip && (
            <p className="card-selfie-tip" data-selfie-tip>
              <Camera size={13} strokeWidth={2} />
              <span><strong>Selfie &amp; Golden Hour:</strong> {selectedSpot.selfieTip}</span>
            </p>
          )}
          <SignatureMenu spotId={selectedSpot.id} onLogProtein={!IS_GUEST ? logProteinGrams : undefined} />
          {OPENING_NOTES.find((n) => n.spotId === selectedSpot.id) && (
            <p className="card-days">
              <strong>Fri 15 to Mon 18 Jan:</strong> {OPENING_NOTES.find((n) => n.spotId === selectedSpot.id)!.note}
            </p>
          )}
          {(selectedSpot.id === "ovo" || selectedSpot.id === "elmo") && (
            <div className="card-sunset">
              <Sunset size={14} strokeWidth={2} />
              <span>
                {selectedSpot.id === "ovo" ? "Sat 16 Lungomare sunset" : "Sun 17 Vomero sunset"} · {sunsetInfo.text}
              </span>
            </div>
          )}
          {selectedSpot.id === "concettina" && visited.concettina && (
            <div className="pizza-day-badge" role="status">
              <Trophy size={14} strokeWidth={2.2} />
              <span>World Pizza Day Champion · Sun 17 Jan</span>
            </div>
          )}
          <div className="card-actions">
            {!IS_GUEST && (
              <button
                type="button"
                className={"btn btn-copper" + (visited[selectedSpot.id] ? " is-stamped" : "")}
                onClick={() => toggleVisited(selectedSpot.id)}
                aria-pressed={!!visited[selectedSpot.id]}
              >
                {visited[selectedSpot.id] ? <Check size={16} strokeWidth={2.4} /> : <Stamp size={16} strokeWidth={1.9} />}
                {visited[selectedSpot.id] ? "Stamped · tap to undo" : "Mark Visited"}
              </button>
            )}
            <a className="btn btn-teal" href={mapsUrl(selectedSpot)} target="_blank" rel="noopener noreferrer">
              <Navigation size={15} strokeWidth={2} />
              Open in Google Maps
            </a>
            {selectedSpot.bookingUrl && (
              <a
                className="btn btn-book"
                href={selectedSpot.bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-booking-link={selectedSpot.id}
              >
                <Ticket size={15} strokeWidth={2} />
                Book tickets
                <ExternalLink size={13} strokeWidth={2} aria-hidden="true" />
              </a>
            )}
          </div>
          {!IS_GUEST && (
            <Suspense fallback={null}>
            <SpotCouplePanel
              spot={selectedSpot}
              record={records[selectedSpot.id]}
              player={player}
              onPlayerChange={setPlayer}
              onSaveScore={saveScore}
              onSavePolaroid={savePolaroid}
              onRemovePolaroid={removePolaroid}
              onError={showToast}
            />
            </Suspense>
          )}
        </aside>
      )}

      {drawer && (
        <>
          <div className="scrim" onClick={() => setDrawer(null)} />
          <section className={"drawer" + (drawerSnap === "peek" ? " is-peek" : "")} aria-label="Spot directory">
            <div
              className="drawer-grip"
              aria-label="Drag to resize sheet"
              onClick={() => setDrawerSnap((s) => (s === "peek" ? "full" : "peek"))}
              onPointerDown={(e) => {
                drawerDragRef.current = e.clientY;
                (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
              }}
              onPointerUp={(e) => {
                if (drawerDragRef.current == null) return;
                const dy = e.clientY - drawerDragRef.current;
                drawerDragRef.current = null;
                if (dy > 55) setDrawerSnap("peek");
                else if (dy < -40) setDrawerSnap("full");
              }}
              onPointerCancel={() => {
                drawerDragRef.current = null;
              }}
            />
            <div className="drawer-head">
              <div className="tabs" role="tablist">
                {(IS_GUEST
                  ? ([
                      ["directory", "Spots"],
                      ["journal", "Guide"],
                      ["days", "Hours"],
                    ] as [DrawerTab, string][])
                  : ([
                      ["directory", "Spots"],
                      ["journal", "Journal"],
                      ["bookings", "Bookings"],
                      ["days", "Hours"],
                    ] as [DrawerTab, string][])
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={drawer === id}
                    className={"tab" + (drawer === id ? " is-active" : "")}
                    onClick={() => setDrawer(id)}
                  >
                    {label}
                    {id === "bookings" && (
                      <span className="tab-count" aria-label={bookedCount(bookings) + " of 6 booked"}>
                        {bookedCount(bookings)}/6
                      </span>
                    )}
                  </button>
                ))}
              </div>
              <button type="button" className="card-close in-flow" aria-label="Close directory" onClick={() => setDrawer(null)}>
                <X size={17} strokeWidth={2} />
              </button>
            </div>
              <div className="drawer-tools">
                <button
                  type="button"
                  className={"drawer-tool drawer-tool-now" + (rightNowOpen ? " is-active" : "")}
                  data-right-now-toggle
                  aria-expanded={rightNowOpen}
                  onClick={() => {
                    setDrawer("directory");
                    setRightNowOpen((v) => !v);
                  }}
                  title="Top 3 open spots nearby right now"
                >
                  <Compass size={14} strokeWidth={2.1} />
                  <span>Right Now</span>
                </button>
                {!IS_GUEST && (
                  <button type="button" className="drawer-tool" data-open-log onClick={openLogPlace} title="Log a place">
                    <Plus size={14} strokeWidth={2.2} />
                    <span>Log a place</span>
                  </button>
                )}
                <button type="button" className="drawer-tool" data-open-logistics onClick={() => setGuide("logistics")} title="Logistics">
                  <TrainFront size={14} strokeWidth={2} />
                  <span>Logistics</span>
                </button>
                <button type="button" className="drawer-tool" data-open-shows onClick={() => setGuide("shows")} title="Shows and festivals">
                  <Ticket size={14} strokeWidth={2} />
                  <span>Shows</span>
                </button>
                <button type="button" className="drawer-tool" data-open-cheatsheet onClick={() => setCheatOpen(true)} title="Pocket Neapolitan cheat sheet">
                  <BookOpen size={14} strokeWidth={2} />
                  <span>Cheat Sheet</span>
                </button>
                <button
                  type="button"
                  className="drawer-tool"
                  data-open-runs
                  onClick={() => {
                    setDrawer("journal");
                    setJournalSubTab("runs");
                    setJournalSubSignal((n) => n + 1);
                  }}
                  title="Running routes and tours"
                >
                  <Footprints size={14} strokeWidth={2} />
                  <span>Runs &amp; Tours</span>
                </button>
                {!IS_GUEST && (
                  <button type="button" className="drawer-tool" data-open-wrapped onClick={() => setWrappedOpen(true)} title="Napoli Wrapped keepsake">
                    <Stamp size={14} strokeWidth={2} />
                    <span>Wrapped</span>
                  </button>
                )}
              </div>
              {(!online || swReady) && (
                <div className="drawer-status">
                  <span
                    className={"offline-pill" + (!online ? " is-offline" : " is-ready")}
                    data-offline-status={!online ? "offline" : "ready"}
                    title={!online ? "Working from cached trip data" : "App shell and viewed photos cached for offline use"}
                  >
                    {!online ? <WifiOff size={12} strokeWidth={2.1} /> : <span className="offline-dot" aria-hidden="true" />}
                    <span>{!online ? "Offline mode" : "Offline capable"}</span>
                  </span>
                </div>
              )}

            {drawer === "directory" && (
            <div className={"filters-panel" + (filtersOpen ? " is-open" : "")} data-filters-panel>
              <button type="button" className="filters-toggle" data-filters-toggle aria-expanded={filtersOpen} onClick={() => setFiltersOpen((v) => !v)}>
                <SlidersHorizontal size={14} strokeWidth={2} />
                <span>Filters &amp; Modes</span>
                {activeChips.length > 0 && <span className="explore-dot" />}
                <ChevronDown size={15} strokeWidth={2} className="filters-chev" />
              </button>
              {filtersOpen && (
                <div className="filters-body">
                  <div className="filters-group">
                    <span className="filters-label">Neighbourhood</span>
                    <div className="pill-row" role="group" aria-label="Neighbourhood">
                      {PRESETS.map((p) => (
                        <button key={p.id} type="button" className={"pill pill-sm pill-ghost" + (preset === p.id ? " is-active" : "")} onClick={() => goPreset(p)}>
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="filters-group">
                    <span className="filters-label">Day</span>
                    <div className="pill-row" role="group" aria-label="Itinerary day">
                      <button type="button" className={"pill pill-sm pill-day" + (dayFilter === "all" ? " is-active" : "")} onClick={() => chooseDay("all")}>All days</button>
                      {TRIP_DAYS.map((d) => (
                        <button key={d.id} type="button" className={"pill pill-sm pill-day" + (dayFilter === d.id ? " is-active" : "")} onClick={() => chooseDay(d.id)}>{d.pill}</button>
                      ))}
                      <button type="button" className={"pill pill-sm pill-day pill-procida" + (procida ? " is-active" : "")} aria-pressed={procida} disabled={rainy} onClick={toggleProcida}>
                        <span>Procida Detour</span>
                      </button>
                    </div>
                  </div>
                  <div className="filters-group">
                    <span className="filters-label">Weather plan</span>
                    <div className="seg" role="group" aria-label="Weather">
                      <button type="button" className={!rainy ? "is-active" : ""} onClick={() => setRainy(false)}>Sunny</button>
                      <button type="button" className={rainy ? "is-active" : ""} onClick={() => setRainy(true)}>Rainy</button>
                    </div>
                  </div>
                  <div className="filters-group">
                    <span className="filters-label">Light</span>
                    <div className="seg" role="group" aria-label="Time of day lighting">
                      {([["morning", "Morning"], ["golden", "Golden"], ["evening", "Evening"]] as [LightingMood, string][]).map(([m, label]) => (
                        <button key={m} type="button" className={mood === m ? "is-active" : ""} onClick={() => setMood(m)}>{label}</button>
                      ))}
                    </div>
                  </div>
                  <div className="filters-group">
                    <span className="filters-label">Optional map layers</span>
                    <div className="pill-row" role="group" aria-label="Optional map layers">
                      <button type="button" className={"pill pill-sm" + (showStories ? " is-active" : "")} aria-pressed={showStories} data-toggle-stories onClick={() => setShowStories((v) => !v)}>
                        ✦ Naples Stories (7)
                      </button>
                      <button type="button" className={"pill pill-sm" + (showShops ? " is-active" : "")} aria-pressed={showShops} data-toggle-shops onClick={() => setShowShops((v) => !v)}>
                        Galleries &amp; Shops (4)
                      </button>
                      <button type="button" className={"pill pill-sm" + (showRunParks ? " is-active" : "")} aria-pressed={showRunParks} data-toggle-parks onClick={() => setShowRunParks((v) => !v)}>
                        Runs &amp; Parks (3)
                      </button>
                      <button type="button" className={"pill pill-sm" + (showNovelties ? " is-active" : "")} aria-pressed={showNovelties} data-toggle-novelties onClick={() => setShowNovelties((v) => !v)}>
                        Local Novelties (6)
                      </button>
                      <button type="button" className={"pill pill-sm" + (showCosy ? " is-active" : "")} aria-pressed={showCosy} data-toggle-cosy onClick={() => setShowCosy((v) => !v)}>
                        Cosy January (6)
                      </button>
                      <button type="button" className={"pill pill-sm" + (showViewpoints ? " is-active" : "")} aria-pressed={showViewpoints} data-toggle-viewpoints onClick={() => setShowViewpoints((v) => !v)}>
                        Viewpoints &amp; Selfies (6)
                      </button>
                      <button type="button" className={"pill pill-sm" + (showCuriosities ? " is-active" : "")} aria-pressed={showCuriosities} data-toggle-curiosities onClick={() => setShowCuriosities((v) => !v)}>
                        Bookshops &amp; Curiosities (8)
                      </button>
                      <button type="button" className={"pill pill-sm" + (showDioramas ? " is-active" : "")} aria-pressed={showDioramas} data-toggle-dioramas onClick={() => setShowDioramas((v) => !v)}>
                        Dioramas &amp; Models (3)
                      </button>
                      <button type="button" className={"pill pill-sm" + (showProtein ? " is-active" : "")} aria-pressed={showProtein} data-toggle-protein onClick={() => setShowProtein((v) => !v)}>
                        Protein &amp; Fitness (4)
                      </button>
                    </div>
                  </div>
                  <div className="filters-group filters-actions">
                    <button type="button" className="pill pill-sm" onClick={toggle3D}>{is3D ? "Switch to 2D" : "Switch to 3D"}</button>
                    {!IS_GUEST && (
                      <button type="button" className={"pill pill-sm" + (dropMode ? " is-active" : "")} onClick={() => { setDropMode((v) => !v); setDrawer(null); }}>+ Drop pin</button>
                    )}
                    <button type="button" className="pill pill-sm" onClick={resetNorth}>Reset north</button>
                    {!IS_GUEST && (
                      <button type="button" className={"pill pill-sm" + (guestLinkCopied ? " is-active" : "")} data-copy-guest-link onClick={copyGuestLink}>
                        <Link2 size={13} strokeWidth={2} />
                        <span>{guestLinkCopied ? "Copied!" : "Copy guest link"}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
            )}


            {drawer === "directory" ? (
              <>
                <div className="drawer-progress">
                  <div className="drawer-progress-text">
                    <span className="big">
                      {visitedCount} / {SPOTS.length}
                    </span>{" "}
                    stamped
                  </div>
                  <div className="bar">
                    <div className="bar-fill" style={{ width: `${(visitedCount / SPOTS.length) * 100}%` }} />
                  </div>
                </div>
                <div className="pill-row drawer-filters" role="group" aria-label="Category filter">
                  {CATS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={"pill pill-sm" + (dirCat === c ? " is-active" : "")}
                      aria-pressed={dirCat === c}
                      data-cat-pill={c.toLowerCase()}
                      onClick={() => {
                        setDirCat(c);
                        setFilter(c);
                      }}
                    >
                      {c !== "All" && catIcon(c, 13)}
                      <span>{c}</span>
                    </button>
                  ))}
                </div>
                <div className="seg" role="group" aria-label="Visited filter">
                  {(
                    [
                      ["all", "All"],
                      ["todo", "Not yet"],
                      ["done", "Stamped"],
                    ] as [VisitFilter, string][]
                  ).map(([k, label]) => (
                    <button key={k} type="button" className={visitFilter === k ? "is-active" : ""} onClick={() => setVisitFilter(k)}>
                      {label}
                    </button>
                  ))}
                </div>
                <div className="drawer-protein-filter">
                  <button
                    type="button"
                    className={"pill pill-sm" + (highProteinOnly ? " is-active" : "")}
                    aria-pressed={highProteinOnly}
                    data-high-protein-filter
                    onClick={() => setHighProteinOnly((v) => !v)}
                  >
                    High protein (25g+)
                  </button>
                  {highProteinOnly && (
                    <span className="drawer-protein-count" data-high-protein-count>
                      {dirSpots.length} {dirSpots.length === 1 ? "spot" : "spots"} with a 25g+ dish
                    </span>
                  )}
                </div>
                {rightNowOpen && (
                  <section className="right-now-panel" data-right-now-panel aria-label="Open nearby right now">
                    <div className="right-now-head">
                      <div>
                        <strong>Open right now</strong>
                        <span className="right-now-near">
                          {rightNowData.nearLabel}
                          {rainy ? " · Rainy picks boosted" : ""}
                        </span>
                      </div>
                      <button type="button" className="pill pill-sm pill-ghost right-now-hide" onClick={() => setRightNowOpen(false)}>
                        Hide
                      </button>
                    </div>
                    {rightNowData.picks.length > 0 ? (
                      <ul className="right-now-list">
                        {rightNowData.picks.map((pick) => (
                          <li key={pick.spot.id}>
                            <button
                              type="button"
                              className="right-now-row"
                              data-right-now-pick={pick.spot.id}
                              onClick={() => openFromList(pick.spot.id)}
                            >
                              <span className="right-now-main">
                                <span className="right-now-name">{pick.spot.name}</span>
                                <span className="right-now-sub">
                                  {pick.spot.cat} · {pick.distanceLabel}
                                  {pick.indoorNote ? " · " + pick.indoorNote : ""}
                                </span>
                              </span>
                              <span className={"open-pill open-pill-sm is-" + pick.status.state}>
                                {pick.status.label}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="right-now-empty">
                        Everything with known hours is closed right now. Check back in the morning.
                      </p>
                    )}
                  </section>
                )}
                <ul className="spot-list">
                  {dirSpots.map((s) => (
                    <li key={s.id}>
                      <button type="button" className={"spot-row" + (visited[s.id] ? " is-visited" : "")} onClick={() => openFromList(s.id)}>
                        <span className={"row-mark" + (visited[s.id] ? " is-done" : "")}>
                          {visited[s.id] ? <Check size={13} strokeWidth={2.6} /> : catIcon(s.cat, 14)}
                        </span>
                        <span className="row-main">
                          <span className="row-name">{s.name}</span>
                          <span className="row-sub">
                            {s.address.toLowerCase().includes(s.area.toLowerCase()) ? s.address : `${s.address} · ${s.area}`}
                          </span>
                        </span>
                        <span className="row-meta">
                          {openStatusMap[s.id] && (
                            <span
                              className={"open-pill open-pill-sm is-" + openStatusMap[s.id]!.state}
                              data-open-status={openStatusMap[s.id]!.state}
                            >
                              {openStatusMap[s.id]!.todayClosed ? "Closed today" : openStatusMap[s.id]!.label}
                            </span>
                          )}
                          {plannedDay(s.id) && <span className="day-badge day-badge-sm">{dayBadge(plannedDay(s.id)).replace(" Jan", "")}</span>}
                          {s.time && plannedDay(s.id) && <span className="time-chip time-chip-sm">{s.time}</span>}
                          {s.rainyBackup && <span className="badge badge-sm">Rainy backup</span>}
                          {s.caveat && <span className="badge badge-sm">{s.caveat}</span>}
                          {highProteinOnly && HIGH_PROTEIN_SPOTS.has(s.id) && (
                            <span className="badge badge-sm badge-protein" data-high-protein-badge>25g+ protein</span>
                          )}
                        </span>
                        <ChevronRight size={16} className="row-chev" />
                      </button>
                    </li>
                  ))}
                  {dirSpots.length === 0 && <li className="empty">Nothing here yet.</li>}
                </ul>
              </>
            ) : drawer === "bookings" ? (
              <Suspense fallback={<div className="drawer-loading">Loading…</div>}>
              <BookingsTab
                bookings={bookings}
                onToggle={(id, booked) => saveBooking(id, { booked })}
                onSaveRef={(id, ref, note) => saveBooking(id, { ref, note })}
                onShowOnMap={openFromList}
                offlineLabel={offlineLabel}
              />
              </Suspense>
            ) : drawer === "journal" && IS_GUEST ? (
              <Suspense fallback={<div className="drawer-loading">Loading…</div>}>
              <RunsToursPanel
                activeRunIds={activeRunIds}
                onToggleRun={toggleRun}
                showRunParks={showRunParks}
                onToggleRunParks={() => setShowRunParks((v) => !v)}
                onFlyTo={flyToLocation}
              />
              </Suspense>
            ) : drawer === "journal" ? (
              <Suspense fallback={<div className="drawer-loading">Loading…</div>}>
              <JournalTab
                player={player}
                onPlayerChange={setPlayer}
                records={records}
                quests={quests}
                onToggleQuest={toggleQuest}
                routes={routes}
                showRoutes={showRoutes}
                onToggleShowRoutes={() => setShowRoutes((v) => !v)}
                onUploadRoute={uploadRoute}
                onClearRoute={clearRoute}
                onOpenSpot={openFromList}
                onError={showToast}
                visited={visited}
                vitals={vitals}
                onSaveVital={saveVital}
                onQuickAddProtein={quickAddProtein}
                onRemoveProtein={removeProteinItem}
                cipher={cipher}
                onSolveClue={solveCipherClue}
                onSaveSecretNote={saveCipherSecretNote}
                activeRunIds={activeRunIds}
                onToggleRun={toggleRun}
                showRunParks={showRunParks}
                onToggleRunParks={() => setShowRunParks((v) => !v)}
                onFlyTo={flyToLocation}
                initialSubTab={journalSubTab}
                subTabSignal={journalSubSignal}
                loggedPlaces={Object.values(loggedPlaces).sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))}
                onSaveLogged={saveLoggedPlace}
                onDeleteLogged={deleteLoggedPlace}
                logFocusSignal={logFocusSignal}
              />
              </Suspense>
            ) : (
              <div className="days">
                <h2>Opening days, Fri 15 to Mon 18 Jan</h2>
                <p className="days-intro">What the listings say for the four trip days. Worth a quick check before heading out.</p>
                <ul className="days-list">
                  {OPENING_NOTES.map((n) => {
                    const s = SPOTS.find((q) => q.id === n.spotId);
                    return (
                      <li key={n.spotId}>
                        <button type="button" className="day-row" onClick={() => openFromList(n.spotId)}>
                          <span className="day-name">
                            {s && catIcon(s.cat, 14)}
                            {n.name}
                            {visited[n.spotId] && <span className="stamp-mini">Visited</span>}
                          </span>
                          <span className="day-note">{n.note}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <p className="days-foot">
                  Cappella Sansevero requires a booking, and online tickets open 60 days ahead, so a slot for the trip can be booked now.
                </p>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
