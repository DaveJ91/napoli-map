import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_DAY, SPOTS, isTripDay, type TripDay } from "../spots";
import {
  ALL_QUEST_IDS,
  isPlayer,
  type Player,
  type QuestId,
  type QuestState,
  type SpotRecord,
  type WalkPoint,
  type WalkRoute,
} from "../coupleFeatures";
import { BOOKINGS_STORE_KEY, loadBookings, type BookingState } from "../bookings";
import type { CipherKey, CipherState } from "../cipher";
import type { CustomPinDraft } from "../CustomPinModal";
import {
  isLoggedCategory,
  loadLoggedPlaces,
  saveLoggedPlacesLocal,
  type LoggedCategory,
  type LoggedPlace,
} from "../loggedPlaces";
import { isCustomCategory, loadCustomPins, saveCustomPinsLocal, type CustomPin } from "../pass6";
import { DAILY_PROTEIN_GOAL, vitalDocId, type VitalEntry, type VitalsMap } from "../vitals";

export type Visited = Record<string, boolean>;
/** Day reassignments that differ from the draft itinerary in spots.ts. */
export type DayOverrides = Record<string, TripDay>;
export type SyncState = "connecting" | "live" | "offline";

type SupabaseModule = typeof import("../supabase");
let supabaseModulePromise: Promise<SupabaseModule> | null = null;

/**
 * Dynamically load Supabase on demand so Guest Mode (?guest=1) never
 * downloads @supabase/supabase-js and normal mode does not block map paint.
 */
function loadSupabase(): Promise<SupabaseModule> {
  if (!supabaseModulePromise) {
    supabaseModulePromise = import("../supabase");
  }
  return supabaseModulePromise;
}

const STORE_KEY = "napoli-map:visited:v1";
const DAY_STORE_KEY = "napoli-map:days:v1";
const QUEST_ID_SET = new Set<string>(ALL_QUEST_IDS);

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

type SpotRow = {
  spot_id: string;
  visited: boolean;
  day: string | null;
  david_score: number | null;
  ale_score: number | null;
  david_tag: string | null;
  ale_tag: string | null;
  polaroid_photo: string | null;
  polaroid_note: string | null;
  polaroid_by: string | null;
};

type QuestRow = { quest_id: string; completed: boolean };
type CipherRow = {
  c1: boolean;
  c2: boolean;
  c3: boolean;
  c4: boolean;
  c5: boolean;
  c6: boolean;
  secret_note: string | null;
};
type VitalRow = {
  day: string;
  player: string;
  active_calories: number;
  sleep_score: number;
  stress_level: number;
  steps: number | null;
  protein_grams: number | null;
};
type RouteRow = {
  player: string;
  points: unknown;
  total_km: number | string;
  file_name: string;
};
type BookingRow = {
  spot_id: string;
  booked: boolean | null;
  ref: string | null;
  note: string | null;
};
type CustomPinRow = {
  id: string;
  title: string;
  category: string;
  lat: number;
  lng: number;
  note: string | null;
  photo: string | null;
  created_by: string | null;
};
type LoggedPlaceRow = {
  id: string;
  name: string;
  note: string | null;
  category: string | null;
  rating: number | null;
  logged_by: string | null;
  created_at: string | null;
};

function rowToSpotRecord(row: SpotRow): SpotRecord {
  return {
    visited: row.visited === true,
    day: isTripDay(row.day) ? row.day : undefined,
    davidScore: typeof row.david_score === "number" ? row.david_score : undefined,
    aleScore: typeof row.ale_score === "number" ? row.ale_score : undefined,
    davidTag: typeof row.david_tag === "string" && row.david_tag ? row.david_tag : undefined,
    aleTag: typeof row.ale_tag === "string" && row.ale_tag ? row.ale_tag : undefined,
    polaroidPhoto: typeof row.polaroid_photo === "string" && row.polaroid_photo ? row.polaroid_photo : undefined,
    polaroidNote: typeof row.polaroid_note === "string" && row.polaroid_note ? row.polaroid_note : undefined,
    polaroidBy: isPlayer(row.polaroid_by) ? row.polaroid_by : undefined,
  };
}

function rowToVital(row: VitalRow): VitalEntry | null {
  if (!isTripDay(row.day) || !isPlayer(row.player)) return null;
  return {
    day: row.day,
    player: row.player,
    activeCalories: Number(row.active_calories) || 0,
    sleepScore: Number(row.sleep_score) || 0,
    stressLevel: Number(row.stress_level) || 0,
    steps: typeof row.steps === "number" ? row.steps : undefined,
    proteinGrams: typeof row.protein_grams === "number" ? row.protein_grams : undefined,
  };
}

function rowToRoute(row: RouteRow): WalkRoute | null {
  if (!Array.isArray(row.points)) return null;
  const pts: WalkPoint[] = row.points.filter(
    (pt: unknown): pt is WalkPoint =>
      !!pt &&
      typeof pt === "object" &&
      typeof (pt as WalkPoint).lat === "number" &&
      typeof (pt as WalkPoint).lng === "number",
  );
  if (pts.length < 2) return null;
  return {
    points: pts,
    totalKm: Number(row.total_km) || 0,
    fileName: typeof row.file_name === "string" && row.file_name ? row.file_name : "walk.gpx",
  };
}

function rowToCustomPin(row: CustomPinRow): CustomPin | null {
  if (typeof row.title !== "string" || typeof row.lat !== "number" || typeof row.lng !== "number") return null;
  return {
    id: row.id,
    title: row.title,
    category: isCustomCategory(row.category) ? row.category : "eats",
    lat: row.lat,
    lng: row.lng,
    note: typeof row.note === "string" && row.note ? row.note : undefined,
    photo: typeof row.photo === "string" && row.photo ? row.photo : undefined,
    createdBy: isPlayer(row.created_by) ? row.created_by : undefined,
  };
}

function rowToLoggedPlace(row: LoggedPlaceRow): LoggedPlace | null {
  if (typeof row.name !== "string" || !row.name) return null;
  const ts = row.created_at ? Date.parse(row.created_at) : undefined;
  return {
    id: row.id,
    name: row.name,
    note: typeof row.note === "string" && row.note ? row.note : undefined,
    category: isLoggedCategory(row.category) ? row.category : undefined,
    rating: typeof row.rating === "number" ? row.rating : undefined,
    loggedBy: isPlayer(row.logged_by) ? row.logged_by : undefined,
    createdAt: ts && Number.isFinite(ts) ? ts : undefined,
  };
}

type UseTripSyncOptions = {
  isGuest: boolean;
  player: Player;
  showToast: (msg: string) => void;
};

export function useTripSync({ isGuest, player, showToast }: UseTripSyncOptions) {
  const [visited, setVisited] = useState<Visited>(() => (isGuest ? {} : loadVisited()));
  const [dayOverrides, setDayOverrides] = useState<DayOverrides>(() => (isGuest ? {} : loadDays()));
  const [records, setRecords] = useState<Record<string, SpotRecord>>({});
  const [quests, setQuests] = useState<QuestState>({});
  const [routes, setRoutes] = useState<Partial<Record<Player, WalkRoute>>>({});
  const [bookings, setBookings] = useState<BookingState>(() => (isGuest ? {} : loadBookings()));
  const [customPins, setCustomPins] = useState<Record<string, CustomPin>>(() => (isGuest ? {} : loadCustomPins()));
  const [loggedPlaces, setLoggedPlaces] = useState<Record<string, LoggedPlace>>(() => (isGuest ? {} : loadLoggedPlaces()));
  const [vitals, setVitals] = useState<VitalsMap>({});
  const [cipher, setCipher] = useState<CipherState>({});
  const [sync, setSync] = useState<SyncState>(() =>
    typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "connecting",
  );

  const migratedRef = useRef(false);
  const initialLocalRef = useRef<Visited>(isGuest ? {} : loadVisited());

  // Persist visited stamps locally.
  useEffect(() => {
    try {
      if (!isGuest) localStorage.setItem(STORE_KEY, JSON.stringify(visited));
    } catch {
      /* ignore */
    }
  }, [visited, isGuest]);

  // Persist day reassignments locally.
  useEffect(() => {
    try {
      if (!isGuest) localStorage.setItem(DAY_STORE_KEY, JSON.stringify(dayOverrides));
    } catch {
      /* ignore */
    }
  }, [dayOverrides, isGuest]);

  // Lazily load Supabase, fetch all 8 trip tables in parallel, and subscribe via one multiplexed Realtime channel.
  useEffect(() => {
    if (isGuest) return;
    let disposed = false;
    let removeChannel: (() => void) | null = null;

    const hydrateAll = async (mod: SupabaseModule) => {
      const { supabase, TRIP_ID } = mod;
      const [
        spotsRes,
        questsRes,
        cipherRes,
        vitalsRes,
        routesRes,
        bookingsRes,
        pinsRes,
        loggedRes,
      ] = await Promise.all([
        supabase.from("trip_spots").select("*").eq("trip_id", TRIP_ID),
        supabase.from("trip_quests").select("*").eq("trip_id", TRIP_ID),
        supabase.from("trip_cipher").select("*").eq("trip_id", TRIP_ID).maybeSingle(),
        supabase.from("trip_vitals").select("*").eq("trip_id", TRIP_ID),
        supabase.from("trip_routes").select("*").eq("trip_id", TRIP_ID),
        supabase.from("trip_bookings").select("*").eq("trip_id", TRIP_ID),
        supabase.from("trip_custom_pins").select("*").eq("trip_id", TRIP_ID),
        supabase.from("trip_logged_places").select("*").eq("trip_id", TRIP_ID),
      ]);

      if (disposed) return;

      if (
        spotsRes.error ||
        questsRes.error ||
        cipherRes.error ||
        vitalsRes.error ||
        routesRes.error ||
        bookingsRes.error ||
        pinsRes.error ||
        loggedRes.error
      ) {
        setSync("offline");
        return;
      }

      // 1. Spots
      const seenSpots = new Set<string>();
      const remoteVisited: Visited = {};
      const remoteDays: DayOverrides = {};
      const remoteRecords: Record<string, SpotRecord> = {};
      for (const row of (spotsRes.data ?? []) as SpotRow[]) {
        seenSpots.add(row.spot_id);
        remoteVisited[row.spot_id] = row.visited === true;
        if (isTripDay(row.day) && row.day !== DEFAULT_DAY[row.spot_id]) remoteDays[row.spot_id] = row.day;
        remoteRecords[row.spot_id] = rowToSpotRecord(row);
      }
      setRecords(remoteRecords);
      setDayOverrides(remoteDays);
      setVisited(() => {
        const next: Visited = {};
        for (const s of SPOTS) next[s.id] = seenSpots.has(s.id) ? remoteVisited[s.id] : false;
        return next;
      });

      // One-time migration: push local-only stamps from before Supabase sync existed.
      if (!migratedRef.current) {
        migratedRef.current = true;
        const local = initialLocalRef.current;
        const toSeed = SPOTS.filter((s) => local[s.id] && !seenSpots.has(s.id)).map((s) => ({
          trip_id: TRIP_ID,
          spot_id: s.id,
          visited: true,
        }));
        if (toSeed.length > 0) {
          supabase
            .from("trip_spots")
            .upsert(toSeed, { onConflict: "trip_id,spot_id" })
            .then(() => undefined);
        }
      }

      // 2. Quests
      const nextQuests: QuestState = {};
      for (const row of (questsRes.data ?? []) as QuestRow[]) {
        if (row.completed && QUEST_ID_SET.has(row.quest_id)) {
          nextQuests[row.quest_id as QuestId] = true;
        }
      }
      setQuests(nextQuests);

      // 3. Cipher
      if (cipherRes.data) {
        const c = cipherRes.data as CipherRow;
        setCipher({
          c1: !!c.c1,
          c2: !!c.c2,
          c3: !!c.c3,
          c4: !!c.c4,
          c5: !!c.c5,
          c6: !!c.c6,
          secretNote: typeof c.secret_note === "string" ? c.secret_note : undefined,
        });
      }

      // 4. Vitals
      const nextVitals: VitalsMap = {};
      for (const row of (vitalsRes.data ?? []) as VitalRow[]) {
        const entry = rowToVital(row);
        if (entry) nextVitals[vitalDocId(entry.day, entry.player)] = entry;
      }
      setVitals(nextVitals);

      // 5. Routes
      const nextRoutes: Partial<Record<Player, WalkRoute>> = {};
      for (const row of (routesRes.data ?? []) as RouteRow[]) {
        if (!isPlayer(row.player)) continue;
        const rt = rowToRoute(row);
        if (rt) nextRoutes[row.player] = rt;
      }
      setRoutes(nextRoutes);

      // 6. Bookings
      const nextBookings: BookingState = {};
      for (const row of (bookingsRes.data ?? []) as BookingRow[]) {
        nextBookings[row.spot_id] = {
          booked: typeof row.booked === "boolean" ? row.booked : undefined,
          ref: typeof row.ref === "string" && row.ref ? row.ref : undefined,
          note: typeof row.note === "string" && row.note ? row.note : undefined,
        };
      }
      setBookings(nextBookings);
      try {
        localStorage.setItem(BOOKINGS_STORE_KEY, JSON.stringify(nextBookings));
      } catch {
        /* ignore */
      }

      // 7. Custom Pins
      const nextPins: Record<string, CustomPin> = {};
      for (const row of (pinsRes.data ?? []) as CustomPinRow[]) {
        const pin = rowToCustomPin(row);
        if (pin) nextPins[pin.id] = pin;
      }
      setCustomPins(nextPins);
      saveCustomPinsLocal(nextPins);

      // 8. Logged Places
      const nextLogged: Record<string, LoggedPlace> = {};
      for (const row of (loggedRes.data ?? []) as LoggedPlaceRow[]) {
        const place = rowToLoggedPlace(row);
        if (place) nextLogged[place.id] = place;
      }
      setLoggedPlaces(nextLogged);
      saveLoggedPlacesLocal(nextLogged);

      setSync("live");
    };

    const goOnline = () => {
      setSync("connecting");
      loadSupabase()
        .then((mod) => hydrateAll(mod))
        .catch(() => {
          if (!disposed) setSync("offline");
        });
    };
    const goOffline = () => setSync("offline");
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);

    loadSupabase()
      .then((mod) => {
        if (disposed) return;
        if (navigator.onLine) {
          hydrateAll(mod).catch(() => {
            if (!disposed) setSync("offline");
          });
        }

        const { supabase, TRIP_ID } = mod;
        const filter = `trip_id=eq.${TRIP_ID}`;
        const channel = supabase
          .channel(`sogni-${TRIP_ID}`)
          .on("postgres_changes", { event: "*", schema: "public", table: "trip_spots", filter }, (payload) => {
            const row = payload.new as SpotRow | undefined;
            if (!row?.spot_id) return;
            setVisited((prev) => ({ ...prev, [row.spot_id]: row.visited === true }));
            setRecords((prev) => ({ ...prev, [row.spot_id]: rowToSpotRecord(row) }));
            setDayOverrides((prev) => {
              const next = { ...prev };
              if (isTripDay(row.day) && row.day !== DEFAULT_DAY[row.spot_id]) next[row.spot_id] = row.day;
              else delete next[row.spot_id];
              return next;
            });
          })
          .on("postgres_changes", { event: "*", schema: "public", table: "trip_quests", filter }, (payload) => {
            const row = payload.new as QuestRow | undefined;
            if (!row?.quest_id || !QUEST_ID_SET.has(row.quest_id)) return;
            setQuests((prev) => ({ ...prev, [row.quest_id as QuestId]: row.completed === true }));
          })
          .on("postgres_changes", { event: "*", schema: "public", table: "trip_cipher", filter }, (payload) => {
            const c = payload.new as CipherRow | undefined;
            if (!c) return;
            setCipher({
              c1: !!c.c1,
              c2: !!c.c2,
              c3: !!c.c3,
              c4: !!c.c4,
              c5: !!c.c5,
              c6: !!c.c6,
              secretNote: typeof c.secret_note === "string" ? c.secret_note : undefined,
            });
          })
          .on("postgres_changes", { event: "*", schema: "public", table: "trip_vitals", filter }, (payload) => {
            if (payload.eventType === "DELETE") {
              const old = payload.old as Partial<VitalRow> | undefined;
              if (old && isTripDay(old.day) && isPlayer(old.player)) {
                const key = vitalDocId(old.day, old.player);
                setVitals((prev) => {
                  const next = { ...prev };
                  delete next[key];
                  return next;
                });
              }
              return;
            }
            const entry = rowToVital(payload.new as VitalRow);
            if (entry) setVitals((prev) => ({ ...prev, [vitalDocId(entry.day, entry.player)]: entry }));
          })
          .on("postgres_changes", { event: "*", schema: "public", table: "trip_routes", filter }, (payload) => {
            if (payload.eventType === "DELETE") {
              const old = payload.old as Partial<RouteRow> | undefined;
              if (old && isPlayer(old.player)) {
                setRoutes((prev) => {
                  const next = { ...prev };
                  delete next[old.player as Player];
                  return next;
                });
              }
              return;
            }
            const row = payload.new as RouteRow;
            if (!isPlayer(row?.player)) return;
            const rt = rowToRoute(row);
            if (rt) setRoutes((prev) => ({ ...prev, [row.player as Player]: rt }));
          })
          .on("postgres_changes", { event: "*", schema: "public", table: "trip_bookings", filter }, (payload) => {
            if (payload.eventType === "DELETE") {
              const old = payload.old as Partial<BookingRow> | undefined;
              if (old?.spot_id) {
                setBookings((prev) => {
                  const next = { ...prev };
                  delete next[old.spot_id!];
                  try {
                    localStorage.setItem(BOOKINGS_STORE_KEY, JSON.stringify(next));
                  } catch {
                    /* ignore */
                  }
                  return next;
                });
              }
              return;
            }
            const row = payload.new as BookingRow;
            if (!row?.spot_id) return;
            setBookings((prev) => {
              const next: BookingState = {
                ...prev,
                [row.spot_id]: {
                  booked: typeof row.booked === "boolean" ? row.booked : undefined,
                  ref: typeof row.ref === "string" && row.ref ? row.ref : undefined,
                  note: typeof row.note === "string" && row.note ? row.note : undefined,
                },
              };
              try {
                localStorage.setItem(BOOKINGS_STORE_KEY, JSON.stringify(next));
              } catch {
                /* ignore */
              }
              return next;
            });
          })
          .on("postgres_changes", { event: "*", schema: "public", table: "trip_custom_pins", filter }, (payload) => {
            if (payload.eventType === "DELETE") {
              const old = payload.old as Partial<CustomPinRow> | undefined;
              if (old?.id) {
                setCustomPins((prev) => {
                  const next = { ...prev };
                  delete next[old.id!];
                  saveCustomPinsLocal(next);
                  return next;
                });
              }
              return;
            }
            const pin = rowToCustomPin(payload.new as CustomPinRow);
            if (pin) {
              setCustomPins((prev) => {
                const next = { ...prev, [pin.id]: pin };
                saveCustomPinsLocal(next);
                return next;
              });
            }
          })
          .on("postgres_changes", { event: "*", schema: "public", table: "trip_logged_places", filter }, (payload) => {
            if (payload.eventType === "DELETE") {
              const old = payload.old as Partial<LoggedPlaceRow> | undefined;
              if (old?.id) {
                setLoggedPlaces((prev) => {
                  const next = { ...prev };
                  delete next[old.id!];
                  saveLoggedPlacesLocal(next);
                  return next;
                });
              }
              return;
            }
            const place = rowToLoggedPlace(payload.new as LoggedPlaceRow);
            if (place) {
              setLoggedPlaces((prev) => {
                const next = { ...prev, [place.id]: place };
                saveLoggedPlacesLocal(next);
                return next;
              });
            }
          })
          .subscribe((status) => {
            if (disposed) return;
            if (status === "SUBSCRIBED" && navigator.onLine) setSync("live");
            else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") setSync("offline");
          });

        removeChannel = () => {
          supabase.removeChannel(channel);
        };
      })
      .catch(() => {
        if (!disposed) setSync("offline");
      });

    return () => {
      disposed = true;
      removeChannel?.();
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, [isGuest]);

  // ---------- Mutations ----------

  const toggleVisited = useCallback(
    (id: string): boolean => {
      if (isGuest) return false;
      const next = !visited[id];
      setVisited((prev) => ({ ...prev, [id]: next }));
      if (next && id === "concettina") {
        showToast("World Pizza Day Champion · Sun 17 Jan!");
      }
      loadSupabase()
        .then(({ supabase, TRIP_ID }) =>
          supabase.from("trip_spots").upsert({ trip_id: TRIP_ID, spot_id: id, visited: next }, { onConflict: "trip_id,spot_id" }),
        )
        .then((res) => {
          if (res?.error) setSync("offline");
        })
        .catch(() => setSync("offline"));
      return next;
    },
    [isGuest, visited, showToast],
  );

  const assignDay = useCallback(
    (id: string, day: TripDay) => {
      if (isGuest) return;
      const isDefault = DEFAULT_DAY[id] === day;
      setDayOverrides((prev) => {
        const next = { ...prev };
        if (isDefault) delete next[id];
        else next[id] = day;
        return next;
      });
      loadSupabase()
        .then(({ supabase, TRIP_ID }) =>
          supabase
            .from("trip_spots")
            .upsert(
              { trip_id: TRIP_ID, spot_id: id, visited: !!visited[id], day: isDefault ? null : day },
              { onConflict: "trip_id,spot_id" },
            ),
        )
        .then((res) => {
          if (res?.error) setSync("offline");
        })
        .catch(() => setSync("offline"));
    },
    [isGuest, visited],
  );

  const saveScore = useCallback(
    (spotId: string, who: Player, score: number, tag: string) => {
      if (isGuest) return;
      const scoreKey = who === "david" ? "davidScore" : "aleScore";
      const tagKey = who === "david" ? "davidTag" : "aleTag";
      setRecords((prev) => ({
        ...prev,
        [spotId]: { ...prev[spotId], [scoreKey]: score, [tagKey]: tag || undefined },
      }));
      const colScore = who === "david" ? "david_score" : "ale_score";
      const colTag = who === "david" ? "david_tag" : "ale_tag";
      loadSupabase()
        .then(({ supabase, TRIP_ID }) =>
          supabase
            .from("trip_spots")
            .upsert(
              {
                trip_id: TRIP_ID,
                spot_id: spotId,
                visited: !!visited[spotId],
                [colScore]: score,
                [colTag]: tag || null,
              },
              { onConflict: "trip_id,spot_id" },
            ),
        )
        .then((res) => {
          if (res?.error) setSync("offline");
        })
        .catch(() => setSync("offline"));
    },
    [isGuest, visited],
  );

  const savePolaroid = useCallback(
    (spotId: string, who: Player, photoDataUrl: string, note: string) => {
      if (isGuest) return;
      setRecords((prev) => ({
        ...prev,
        [spotId]: {
          ...prev[spotId],
          polaroidPhoto: photoDataUrl,
          polaroidNote: note || undefined,
          polaroidBy: who,
        },
      }));
      loadSupabase()
        .then(async ({ supabase, TRIP_ID, uploadTripPhoto }) => {
          const photoUrl = await uploadTripPhoto("polaroids", spotId, photoDataUrl);
          return supabase.from("trip_spots").upsert(
            {
              trip_id: TRIP_ID,
              spot_id: spotId,
              visited: !!visited[spotId],
              polaroid_photo: photoUrl,
              polaroid_note: note || null,
              polaroid_by: who,
            },
            { onConflict: "trip_id,spot_id" },
          );
        })
        .then((res) => {
          if (res?.error) setSync("offline");
        })
        .catch(() => setSync("offline"));
      showToast("Polaroid stamped!");
    },
    [isGuest, visited, showToast],
  );

  const removePolaroid = useCallback(
    (spotId: string) => {
      if (isGuest) return;
      setRecords((prev) => ({
        ...prev,
        [spotId]: {
          ...prev[spotId],
          polaroidPhoto: undefined,
          polaroidNote: undefined,
          polaroidBy: undefined,
        },
      }));
      loadSupabase()
        .then(async ({ supabase, TRIP_ID, removeTripPhoto }) => {
          await removeTripPhoto("polaroids", spotId);
          return supabase.from("trip_spots").upsert(
            {
              trip_id: TRIP_ID,
              spot_id: spotId,
              visited: !!visited[spotId],
              polaroid_photo: null,
              polaroid_note: null,
              polaroid_by: null,
            },
            { onConflict: "trip_id,spot_id" },
          );
        })
        .then((res) => {
          if (res?.error) setSync("offline");
        })
        .catch(() => setSync("offline"));
    },
    [isGuest, visited],
  );

  const toggleQuest = useCallback(
    (id: QuestId) => {
      if (isGuest) return;
      const next = !quests[id];
      setQuests((prev) => ({ ...prev, [id]: next }));
      loadSupabase()
        .then(({ supabase, TRIP_ID }) =>
          supabase
            .from("trip_quests")
            .upsert({ trip_id: TRIP_ID, quest_id: id, completed: next }, { onConflict: "trip_id,quest_id" }),
        )
        .then((res) => {
          if (res?.error) setSync("offline");
        })
        .catch(() => setSync("offline"));
    },
    [isGuest, quests],
  );

  const saveRoute = useCallback(
    (who: Player, route: WalkRoute) => {
      if (isGuest) return;
      setRoutes((prev) => ({ ...prev, [who]: route }));
      loadSupabase()
        .then(({ supabase, TRIP_ID }) =>
          supabase.from("trip_routes").upsert(
            {
              trip_id: TRIP_ID,
              player: who,
              points: route.points,
              total_km: route.totalKm,
              file_name: route.fileName,
            },
            { onConflict: "trip_id,player" },
          ),
        )
        .then((res) => {
          if (res?.error) setSync("offline");
        })
        .catch(() => setSync("offline"));
      showToast(`${who === "david" ? "David" : "Ale"}'s walk loaded (${route.totalKm.toFixed(2)} km)`);
    },
    [isGuest, showToast],
  );

  const clearRoute = useCallback(
    (who: Player) => {
      if (isGuest) return;
      setRoutes((prev) => {
        const next = { ...prev };
        delete next[who];
        return next;
      });
      loadSupabase()
        .then(({ supabase, TRIP_ID }) =>
          supabase.from("trip_routes").delete().eq("trip_id", TRIP_ID).eq("player", who),
        )
        .then((res) => {
          if (res?.error) setSync("offline");
        })
        .catch(() => setSync("offline"));
    },
    [isGuest],
  );

  const saveBooking = useCallback(
    (spotId: string, patch: { booked?: boolean; ref?: string; note?: string }) => {
      if (isGuest) return;
      setBookings((prev) => {
        const cur = { ...prev[spotId] };
        if (patch.booked !== undefined) cur.booked = patch.booked;
        if (patch.ref !== undefined) cur.ref = patch.ref || undefined;
        if (patch.note !== undefined) cur.note = patch.note || undefined;
        const next = { ...prev, [spotId]: cur };
        try {
          localStorage.setItem(BOOKINGS_STORE_KEY, JSON.stringify(next));
        } catch {
          /* storage unavailable */
        }
        return next;
      });
      loadSupabase()
        .then(({ supabase, TRIP_ID }) => {
          const payload: Record<string, unknown> = { trip_id: TRIP_ID, spot_id: spotId };
          if (patch.booked !== undefined) payload.booked = patch.booked;
          if (patch.ref !== undefined) payload.ref = patch.ref || null;
          if (patch.note !== undefined) payload.note = patch.note || null;
          return supabase.from("trip_bookings").upsert(payload, { onConflict: "trip_id,spot_id" });
        })
        .then((res) => {
          if (res?.error) setSync("offline");
        })
        .catch(() => setSync("offline"));
    },
    [isGuest],
  );

  const saveCustomPin = useCallback(
    (coords: { lat: number; lng: number }, draft: CustomPinDraft): string | null => {
      if (isGuest) return null;
      const id = "pin_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const pin: CustomPin = {
        id,
        title: draft.title,
        category: draft.category,
        lat: Math.round(coords.lat * 1e6) / 1e6,
        lng: Math.round(coords.lng * 1e6) / 1e6,
        note: draft.note || undefined,
        photo: draft.photo,
        createdBy: player,
      };
      setCustomPins((prev) => {
        const next = { ...prev, [id]: pin };
        saveCustomPinsLocal(next);
        return next;
      });
      loadSupabase()
        .then(async ({ supabase, TRIP_ID, uploadTripPhoto }) => {
          const photoUrl = pin.photo ? await uploadTripPhoto("custom-pins", id, pin.photo) : null;
          return supabase.from("trip_custom_pins").upsert(
            {
              trip_id: TRIP_ID,
              id,
              title: pin.title,
              category: pin.category,
              lat: pin.lat,
              lng: pin.lng,
              note: pin.note || null,
              photo: photoUrl,
              created_by: player,
            },
            { onConflict: "trip_id,id" },
          );
        })
        .then((res) => {
          if (res?.error) setSync("offline");
        })
        .catch(() => setSync("offline"));
      showToast("Pin dropped: " + pin.title);
      return id;
    },
    [isGuest, player, showToast],
  );

  const deleteCustomPin = useCallback(
    (id: string) => {
      if (isGuest) return;
      setCustomPins((prev) => {
        const next = { ...prev };
        delete next[id];
        saveCustomPinsLocal(next);
        return next;
      });
      loadSupabase()
        .then(async ({ supabase, TRIP_ID, removeTripPhoto }) => {
          await removeTripPhoto("custom-pins", id);
          return supabase.from("trip_custom_pins").delete().eq("trip_id", TRIP_ID).eq("id", id);
        })
        .then((res) => {
          if (res?.error) setSync("offline");
        })
        .catch(() => setSync("offline"));
      showToast("Pin deleted");
    },
    [isGuest, showToast],
  );

  const saveLoggedPlace = useCallback(
    (input: { name: string; note?: string; category?: LoggedCategory; rating?: number }) => {
      if (isGuest) return;
      const id = "lp-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
      const place: LoggedPlace = { id, ...input, loggedBy: player, createdAt: Date.now() };
      setLoggedPlaces((prev) => {
        const next = { ...prev, [id]: place };
        saveLoggedPlacesLocal(next);
        return next;
      });
      loadSupabase()
        .then(({ supabase, TRIP_ID }) =>
          supabase.from("trip_logged_places").upsert(
            {
              trip_id: TRIP_ID,
              id,
              name: input.name,
              note: input.note || null,
              category: input.category || null,
              rating: typeof input.rating === "number" ? input.rating : null,
              logged_by: player,
            },
            { onConflict: "trip_id,id" },
          ),
        )
        .then((res) => {
          if (res?.error) setSync("offline");
        })
        .catch(() => setSync("offline"));
      showToast("Logged: " + input.name);
    },
    [isGuest, player, showToast],
  );

  const deleteLoggedPlace = useCallback(
    (id: string) => {
      if (isGuest) return;
      setLoggedPlaces((prev) => {
        const next = { ...prev };
        delete next[id];
        saveLoggedPlacesLocal(next);
        return next;
      });
      loadSupabase()
        .then(({ supabase, TRIP_ID }) =>
          supabase.from("trip_logged_places").delete().eq("trip_id", TRIP_ID).eq("id", id),
        )
        .then((res) => {
          if (res?.error) setSync("offline");
        })
        .catch(() => setSync("offline"));
      showToast("Logged place deleted");
    },
    [isGuest, showToast],
  );

  const saveVital = useCallback(
    (entry: VitalEntry) => {
      if (isGuest) return;
      const docId = vitalDocId(entry.day, entry.player);
      setVitals((prev) => ({ ...prev, [docId]: entry }));
      loadSupabase()
        .then(({ supabase, TRIP_ID }) =>
          supabase.from("trip_vitals").upsert(
            {
              trip_id: TRIP_ID,
              day: entry.day,
              player: entry.player,
              active_calories: entry.activeCalories,
              sleep_score: entry.sleepScore,
              stress_level: entry.stressLevel,
              steps: typeof entry.steps === "number" ? entry.steps : null,
              protein_grams: typeof entry.proteinGrams === "number" ? entry.proteinGrams : null,
            },
            { onConflict: "trip_id,day,player" },
          ),
        )
        .then((res) => {
          if (res?.error) setSync("offline");
        })
        .catch(() => setSync("offline"));
      showToast(
        entry.activeCalories >= 1000
          ? `Golden Slice unlocked! ${entry.activeCalories} kcal saved.`
          : `Saved ${entry.player === "david" ? "David" : "Ale"}'s Garmin vitals.`,
      );
    },
    [isGuest, showToast],
  );

  const logProteinGrams = useCallback(
    (grams: number, dishName: string, day: TripDay) => {
      if (isGuest || grams <= 0) return;
      const docId = vitalDocId(day, player);
      const cur = vitals[docId];
      const nextProtein = Math.min(500, (cur?.proteinGrams ?? 0) + Math.round(grams));
      const nextEntry: VitalEntry = {
        day,
        player,
        activeCalories: cur?.activeCalories ?? 0,
        sleepScore: cur?.sleepScore ?? 75,
        stressLevel: cur?.stressLevel ?? 30,
        ...(cur?.steps != null ? { steps: cur.steps } : {}),
        proteinGrams: nextProtein,
      };
      setVitals((prev) => ({ ...prev, [docId]: nextEntry }));
      loadSupabase()
        .then(({ supabase, TRIP_ID }) =>
          supabase.from("trip_vitals").upsert(
            {
              trip_id: TRIP_ID,
              day,
              player,
              active_calories: nextEntry.activeCalories,
              sleep_score: nextEntry.sleepScore,
              stress_level: nextEntry.stressLevel,
              steps: typeof nextEntry.steps === "number" ? nextEntry.steps : null,
              protein_grams: nextProtein,
            },
            { onConflict: "trip_id,day,player" },
          ),
        )
        .then((res) => {
          if (res?.error) setSync("offline");
        })
        .catch(() => setSync("offline"));
      showToast(`+${Math.round(grams)}g protein (${dishName}) · ${nextProtein}g / ${DAILY_PROTEIN_GOAL}g`);
    },
    [isGuest, player, vitals, showToast],
  );

  const solveCipherClue = useCallback(
    (key: CipherKey) => {
      if (isGuest) return;
      setCipher((prev) => ({ ...prev, [key]: true }));
      loadSupabase()
        .then(({ supabase, TRIP_ID }) =>
          supabase.from("trip_cipher").upsert({ trip_id: TRIP_ID, [key]: true }, { onConflict: "trip_id" }),
        )
        .then((res) => {
          if (res?.error) setSync("offline");
        })
        .catch(() => setSync("offline"));
    },
    [isGuest],
  );

  const saveCipherSecretNote = useCallback(
    (note: string) => {
      if (isGuest) return;
      setCipher((prev) => ({ ...prev, secretNote: note }));
      loadSupabase()
        .then(({ supabase, TRIP_ID }) =>
          supabase.from("trip_cipher").upsert({ trip_id: TRIP_ID, secret_note: note }, { onConflict: "trip_id" }),
        )
        .then((res) => {
          if (res?.error) setSync("offline");
        })
        .catch(() => setSync("offline"));
      showToast("Secret note saved!");
    },
    [isGuest, showToast],
  );

  return {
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
    toggleVisited,
    assignDay,
    saveScore,
    savePolaroid,
    removePolaroid,
    toggleQuest,
    saveRoute,
    clearRoute,
    saveBooking,
    saveCustomPin,
    deleteCustomPin,
    saveLoggedPlace,
    deleteLoggedPlace,
    saveVital,
    logProteinGrams,
    solveCipherClue,
    saveCipherSecretNote,
  };
}
