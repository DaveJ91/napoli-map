import { useCallback, useEffect, useRef, useState } from "react";
import {
  TRIP_BOOKINGS_PATH,
  TRIP_CIPHER_PATH,
  TRIP_CUSTOM_PINS_PATH,
  TRIP_LOGGED_PLACES_PATH,
  TRIP_QUESTS_PATH,
  TRIP_ROUTES_PATH,
  TRIP_SPOTS_PATH,
  TRIP_VITALS_PATH,
} from "../firestorePaths";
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

type FirestoreRuntime = {
  db: import("firebase/firestore").Firestore;
  collection: typeof import("firebase/firestore").collection;
  deleteDoc: typeof import("firebase/firestore").deleteDoc;
  deleteField: typeof import("firebase/firestore").deleteField;
  doc: typeof import("firebase/firestore").doc;
  onSnapshot: typeof import("firebase/firestore").onSnapshot;
  serverTimestamp: typeof import("firebase/firestore").serverTimestamp;
  setDoc: typeof import("firebase/firestore").setDoc;
};

let firestoreRuntimePromise: Promise<FirestoreRuntime> | null = null;

/**
 * Dynamically load Firebase + Firestore on demand so Guest Mode (?guest=1) never
 * downloads the Firebase SDK bundle and normal mode does not block initial map paint.
 */
function loadFirestore(): Promise<FirestoreRuntime> {
  if (!firestoreRuntimePromise) {
    firestoreRuntimePromise = Promise.all([import("../firebase"), import("firebase/firestore")]).then(([fb, fs]) => ({
      db: fb.db,
      collection: fs.collection,
      deleteDoc: fs.deleteDoc,
      deleteField: fs.deleteField,
      doc: fs.doc,
      onSnapshot: fs.onSnapshot,
      serverTimestamp: fs.serverTimestamp,
      setDoc: fs.setDoc,
    }));
  }
  return firestoreRuntimePromise;
}

const STORE_KEY = "napoli-map:visited:v1";
const DAY_STORE_KEY = "napoli-map:days:v1";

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
  // Stamps stored on this phone before live sync existed, captured before snapshots can rewrite localStorage.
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

  // Lazily initialize Firestore and subscribe to all shared trip collections.
  useEffect(() => {
    if (isGuest) return;
    let disposed = false;
    const unsubs: (() => void)[] = [];

    const goOnline = () => setSync((v) => (v === "offline" ? "connecting" : v));
    const goOffline = () => setSync("offline");
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);

    loadFirestore()
      .then(({ db, collection, doc, onSnapshot, serverTimestamp, setDoc }) => {
        if (disposed) return;

        // 1. Spots (visited stamps, day overrides, blind taste scores, Polaroids)
        unsubs.push(
          onSnapshot(
            collection(db, ...TRIP_SPOTS_PATH),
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
                if (snap.metadata.fromCache && snap.empty) return prev;
                const next: DayOverrides = { ...remoteDays };
                if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) {
                  for (const [k, v] of Object.entries(prev)) if (!seen.has(k)) next[k] = v;
                }
                return next;
              });
              setVisited((prev) => {
                if (snap.metadata.fromCache && snap.empty) return prev;
                const next: Visited = { ...prev };
                for (const s of SPOTS) next[s.id] = seen.has(s.id) ? remote[s.id] : false;
                return next;
              });
              if (!snap.metadata.fromCache) {
                setSync("live");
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
          ),
        );

        // 2. Spontaneous custom pins
        unsubs.push(
          onSnapshot(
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
          ),
        );

        // 3. Places logged along the way
        unsubs.push(
          onSnapshot(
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
                  loggedBy: isPlayer(data.loggedBy) ? data.loggedBy : undefined,
                  createdAt: ts,
                };
              });
              setLoggedPlaces(next);
              saveLoggedPlacesLocal(next);
            },
            () => undefined,
          ),
        );

        // 4. Bookings and tickets
        unsubs.push(
          onSnapshot(
            collection(db, ...TRIP_BOOKINGS_PATH),
            { includeMetadataChanges: true },
            (snap) => {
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
                localStorage.setItem(BOOKINGS_STORE_KEY, JSON.stringify(next));
              } catch {
                /* storage unavailable */
              }
            },
            () => undefined,
          ),
        );

        // 5. All 17 couple mini-quests, side quests, and fitness challenges
        unsubs.push(
          onSnapshot(
            doc(db, ...TRIP_QUESTS_PATH),
            (snap) => {
              if (!snap.exists()) {
                setQuests({});
                return;
              }
              const data = snap.data();
              const next: QuestState = {};
              for (const id of ALL_QUEST_IDS) {
                if (data[id] === true) next[id] = true;
              }
              setQuests(next);
            },
            () => undefined,
          ),
        );

        // 6. Walked Garmin GPX trails
        unsubs.push(
          onSnapshot(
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
          ),
        );

        // 7. Daily Garmin vitals + protein intake
        unsubs.push(
          onSnapshot(
            collection(db, ...TRIP_VITALS_PATH),
            (snap) => {
              const next: VitalsMap = {};
              snap.forEach((d) => {
                const v = d.data();
                if (
                  isTripDay(v.day) &&
                  isPlayer(v.player) &&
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
                  };
                }
              });
              setVitals(next);
            },
            () => undefined,
          ),
        );

        // 8. The Napoli Cipher
        unsubs.push(
          onSnapshot(
            doc(db, ...TRIP_CIPHER_PATH),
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
          ),
        );
      })
      .catch(() => {
        if (!disposed) setSync("offline");
      });

    return () => {
      disposed = true;
      for (const unsub of unsubs) unsub();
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
      loadFirestore()
        .then(({ db, doc, serverTimestamp, setDoc }) =>
          setDoc(doc(db, ...TRIP_SPOTS_PATH, id), { visited: next, updatedAt: serverTimestamp() }, { merge: true }),
        )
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
      loadFirestore()
        .then(({ db, deleteField, doc, serverTimestamp, setDoc }) =>
          setDoc(
            doc(db, ...TRIP_SPOTS_PATH, id),
            { visited: !!visited[id], day: isDefault ? deleteField() : day, updatedAt: serverTimestamp() },
            { merge: true },
          ),
        )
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
      loadFirestore()
        .then(({ db, deleteField, doc, serverTimestamp, setDoc }) =>
          setDoc(
            doc(db, ...TRIP_SPOTS_PATH, spotId),
            {
              visited: !!visited[spotId],
              [scoreKey]: score,
              [tagKey]: tag ? tag : deleteField(),
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          ),
        )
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
      loadFirestore()
        .then(({ db, deleteField, doc, serverTimestamp, setDoc }) =>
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
          ),
        )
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
      loadFirestore()
        .then(({ db, deleteField, doc, serverTimestamp, setDoc }) =>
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
          ),
        )
        .catch(() => setSync("offline"));
    },
    [isGuest, visited],
  );

  const toggleQuest = useCallback(
    (id: QuestId) => {
      if (isGuest) return;
      const next = !quests[id];
      setQuests((prev) => ({ ...prev, [id]: next }));
      loadFirestore()
        .then(({ db, doc, serverTimestamp, setDoc }) =>
          setDoc(doc(db, ...TRIP_QUESTS_PATH), { [id]: next, updatedAt: serverTimestamp() }, { merge: true }),
        )
        .catch(() => setSync("offline"));
    },
    [isGuest, quests],
  );

  const saveRoute = useCallback(
    (who: Player, route: WalkRoute) => {
      if (isGuest) return;
      setRoutes((prev) => ({ ...prev, [who]: route }));
      loadFirestore()
        .then(({ db, doc, serverTimestamp, setDoc }) =>
          setDoc(doc(db, ...TRIP_ROUTES_PATH, who), {
            points: route.points,
            totalKm: route.totalKm,
            fileName: route.fileName,
            updatedAt: serverTimestamp(),
          }),
        )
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
      loadFirestore()
        .then(({ db, deleteDoc, doc }) => deleteDoc(doc(db, ...TRIP_ROUTES_PATH, who)))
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
      loadFirestore()
        .then(({ db, deleteField, doc, serverTimestamp, setDoc }) => {
          const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
          if (patch.booked !== undefined) payload.booked = patch.booked;
          if (patch.ref !== undefined) payload.ref = patch.ref ? patch.ref : deleteField();
          if (patch.note !== undefined) payload.note = patch.note ? patch.note : deleteField();
          return setDoc(doc(db, ...TRIP_BOOKINGS_PATH, spotId), payload, { merge: true });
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
      loadFirestore()
        .then(({ db, doc, serverTimestamp, setDoc }) => {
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
          return setDoc(doc(db, ...TRIP_CUSTOM_PINS_PATH, id), payload);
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
      loadFirestore()
        .then(({ db, deleteDoc, doc }) => deleteDoc(doc(db, ...TRIP_CUSTOM_PINS_PATH, id)))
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
      loadFirestore()
        .then(({ db, doc, serverTimestamp, setDoc }) => {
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
          return setDoc(doc(db, ...TRIP_LOGGED_PLACES_PATH, id), payload);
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
      loadFirestore()
        .then(({ db, deleteDoc, doc }) => deleteDoc(doc(db, ...TRIP_LOGGED_PLACES_PATH, id)))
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
      loadFirestore()
        .then(({ db, doc, serverTimestamp, setDoc }) => {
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
          return setDoc(doc(db, ...TRIP_VITALS_PATH, docId), payload, { merge: true });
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
      loadFirestore()
        .then(({ db, doc, serverTimestamp, setDoc }) =>
          setDoc(doc(db, ...TRIP_VITALS_PATH, docId), { ...nextEntry, updatedAt: serverTimestamp() }, { merge: true }),
        )
        .catch(() => setSync("offline"));
      showToast(`+${Math.round(grams)}g protein (${dishName}) · ${nextProtein}g / ${DAILY_PROTEIN_GOAL}g`);
    },
    [isGuest, player, vitals, showToast],
  );

  const solveCipherClue = useCallback(
    (key: CipherKey) => {
      if (isGuest) return;
      setCipher((prev) => ({ ...prev, [key]: true }));
      loadFirestore()
        .then(({ db, doc, serverTimestamp, setDoc }) =>
          setDoc(doc(db, ...TRIP_CIPHER_PATH), { [key]: true, updatedAt: serverTimestamp() }, { merge: true }),
        )
        .catch(() => setSync("offline"));
    },
    [isGuest],
  );

  const saveCipherSecretNote = useCallback(
    (note: string) => {
      if (isGuest) return;
      setCipher((prev) => ({ ...prev, secretNote: note }));
      loadFirestore()
        .then(({ db, doc, serverTimestamp, setDoc }) =>
          setDoc(doc(db, ...TRIP_CIPHER_PATH), { secretNote: note, updatedAt: serverTimestamp() }, { merge: true }),
        )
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
