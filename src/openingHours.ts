import type { Cat, Spot } from "./spots";

export type OpenState = "open" | "closing_soon" | "closed";

export type OpenStatus = {
  state: OpenState;
  label: "Open" | "Closes soon" | "Closed";
  detail?: string;
  closureWarning?: string;
  todayClosed?: boolean;
};

/** 0 = Sun, 1 = Mon, ... 6 = Sat */
type DayNum = 0 | 1 | 2 | 3 | 4 | 5 | 6;
/** [startMinute, endMinute] where endMinute may exceed 1440 for past-midnight closing. */
type Window = [number, number];

type SpotSchedule = {
  windows: Partial<Record<DayNum, Window[]>>;
  closureWarning?: string;
};

const ALL_DAYS: DayNum[] = [0, 1, 2, 3, 4, 5, 6];
const MON_SAT: DayNum[] = [1, 2, 3, 4, 5, 6];
const TUE_SUN: DayNum[] = [0, 2, 3, 4, 5, 6];
const WED_MON: DayNum[] = [0, 1, 3, 4, 5, 6];
const WED_SUN: DayNum[] = [0, 3, 4, 5, 6];
const FRI_SUN: DayNum[] = [0, 5, 6];

function byDays(days: DayNum[], wins: Window[]): Partial<Record<DayNum, Window[]>> {
  const out: Partial<Record<DayNum, Window[]>> = {};
  for (const d of days) out[d] = wins;
  return out;
}

const m = (h: number, min = 0) => h * 60 + min;

/**
 * Verified opening schedules for Sogni di Napoli spots.
 * Spots with genuinely unclear or conflicting hours (e.g. Diaz, Ventimetriquadri, Attanasio)
 * are intentionally omitted so we return null instead of guessing.
 */
const SPOT_SCHEDULES: Record<string, SpotSchedule> = {
  // Pizza & Eats
  michele: { windows: byDays(ALL_DAYS, [[m(11), m(23)]]) },
  kalo: { windows: byDays(ALL_DAYS, [[m(12), m(16)], [m(19), m(23, 30)]]) },
  concettina: {
    windows: {
      ...byDays([0, 1, 2, 3, 4], [[m(10, 30), m(23, 30)]]),
      5: [[m(11), m(23, 30)]],
      6: [[m(11), m(23, 30)]],
    },
  },
  starita: {
    windows: byDays([0, 2, 3, 4, 5, 6], [[m(12), m(15, 30)], [m(19), m(23, 30)]]),
    closureWarning: "Closed Mondays",
  },
  mattonella: {
    windows: {
      ...byDays([1, 2, 4, 5, 6], [[m(12, 30), m(15, 30)], [m(19, 30), m(23)]]),
      0: [[m(12, 30), m(15, 30)]],
    },
    closureWarning: "Closed Wednesdays · Sunday lunch only (no Sunday dinner)",
  },
  damaria: {
    windows: byDays([0, 1, 2, 4, 5, 6], [[m(12), m(15, 30)], [m(19), m(23)]]),
    closureWarning: "Closed Wednesdays",
  },
  carmela: {
    windows: byDays([0, 1, 3, 4, 5, 6], [[m(12, 30), m(15, 30)], [m(19, 30), m(23, 30)]]),
    closureWarning: "Closed Tuesdays",
  },
  poppella: { windows: byDays(ALL_DAYS, [[m(6), m(24)]]) },
  esterina: {
    windows: byDays(ALL_DAYS, [[m(12), m(23, 30)]]),
  },
  friggitoria_vomero: {
    windows: byDays(MON_SAT, [[m(9, 30), m(14, 30)], [m(17), m(22)]]),
    closureWarning: "Closed Sundays",
  },
  caracale: {
    windows: byDays([0, 6], [[m(12), m(16)]]),
    closureWarning: "Weekends only in winter (Sat to Sun)",
  },

  // Coffee & Pastry
  sansone: {
    windows: {
      ...byDays(MON_SAT, [[m(7), m(20)]]),
      0: [[m(7), m(14)]],
    },
    closureWarning: "Closes 14:00 on Sundays",
  },
  scaturchio: { windows: byDays(ALL_DAYS, [[m(7), m(21)]]) },
  gran_caffe_gambrinus: { windows: byDays(ALL_DAYS, [[m(8), m(23, 30)]]) },
  volver_cafe: {
    windows: byDays(WED_SUN, [[m(16), m(24)]]),
    closureWarning: "Closed Mondays & Tuesdays",
  },
  inkomics_cafe: {
    windows: byDays(MON_SAT, [[m(10), m(20)]]),
    closureWarning: "Closed Sundays",
  },

  // Markets
  pignasecca: {
    windows: byDays(MON_SAT, [[m(8), m(14)]]),
    closureWarning: "Closed Sundays",
  },
  antignano: {
    windows: byDays(MON_SAT, [[m(7), m(14)]]),
    closureWarning: "Closed Sundays",
  },
  porta_nolana: {
    windows: {
      ...byDays(MON_SAT, [[m(7), m(14)]]),
      0: [[m(8), m(14)]],
    },
  },

  // Wine & Evening Bars
  enoteca_belledonne: {
    windows: {
      ...byDays([1, 2, 3, 4], [[m(16, 30), m(23, 30)]]),
      5: [[m(16, 30), m(25)]],
      6: [[m(16, 30), m(25)]],
      0: [[m(18, 30), m(24)]],
    },
  },
  oak_napoli: {
    windows: {
      ...byDays([0, 1, 2, 3, 4], [[m(15), m(23)]]),
      5: [[m(15), m(24)]],
      6: [[m(15), m(24)]],
    },
  },
  vineria_bandita: {
    windows: byDays(TUE_SUN, [[m(18), m(24, 30)]]),
    closureWarning: "Closed Mondays",
  },
  libreria_berisio: {
    windows: {
      ...byDays([0, 1, 2, 3, 4], [[m(10), m(13, 30)], [m(18), m(25)]]),
      5: [[m(10), m(13, 30)], [m(18), m(26)]],
      6: [[m(10), m(13, 30)], [m(18), m(26)]],
    },
  },
  perditempo: {
    windows: {
      ...byDays(TUE_SUN, [[m(19), m(24)]]),
      1: [[m(20), m(24)]],
    },
  },

  // Spas
  terme_agnano: {
    windows: {
      ...byDays([0, 2, 3, 4], [[m(9, 30), m(20)]]),
      5: [[m(9, 30), m(25)]],
      6: [[m(9, 30), m(25)]],
    },
    closureWarning: "Closed Mondays",
  },
  stufe_nerone: {
    windows: {
      ...byDays([1, 2, 4, 5], [[m(8), m(23)]]),
      0: [[m(8), m(20)]],
      6: [[m(8), m(20)]],
    },
    closureWarning: "Closed Wednesdays",
  },

  // Sights, Museums, Bookshops & Parks
  galleria_borbonica: {
    windows: byDays(FRI_SUN, [[m(10), m(18, 30)]]),
    closureWarning: "Closed Mondays (tours Fri to Sun: 10:00, 12:00, 15:00, 17:00)",
  },
  museo_pietrarsa: {
    windows: byDays([0, 4, 5, 6], [[m(9, 30), m(19, 30)]]),
    closureWarning: "Closed Mondays to Wednesdays (open Fri to Sun on trip)",
  },
  certosa_san_martino_cuciniello: {
    windows: byDays(WED_MON, [[m(8, 30), m(18, 30)]]),
    closureWarning: "Closed Tuesdays",
  },
  bottega_ferrigno_1836: {
    windows: {
      ...byDays(MON_SAT, [[m(9), m(18)]]),
      0: [[m(9), m(14)]],
    },
  },
  san_lorenzo_scavi: { windows: byDays(ALL_DAYS, [[m(9, 30), m(17, 30)]]) },
  madre: {
    windows: byDays(WED_MON, [[m(10), m(19, 30)]]),
    closureWarning: "Closed Tuesdays",
  },
  sansevero: {
    windows: byDays(WED_MON, [[m(9), m(19)]]),
    closureWarning: "Closed Tuesdays",
  },
  dante_descartes: {
    windows: byDays(MON_SAT, [[m(9, 30), m(19, 30)]]),
    closureWarning: "Closed Sundays",
  },
  libreria_io_ci_sto: {
    windows: {
      ...byDays(MON_SAT, [[m(9, 30), m(13, 30)], [m(17), m(20, 30)]]),
      0: [[m(10), m(13, 30)]],
    },
    closureWarning: "Midday break 13:30 to 17:00",
  },
  lego: { windows: byDays(ALL_DAYS, [[m(10), m(20)]]) },
  aenigma_escape_room: {
    windows: byDays(FRI_SUN, [[m(12), m(26)]]),
    closureWarning: "Fri to Sun only (booking required)",
  },
  elmo: { windows: byDays(ALL_DAYS, [[m(8, 30), m(19, 30)]]) },
  pompeii: { windows: byDays(ALL_DAYS, [[m(9), m(17)]]) },
  // January crater access window
  vesuvius: { windows: byDays(ALL_DAYS, [[m(9), m(15)]]) },
  purgatorio_ad_arco: {
    windows: {
      ...byDays(MON_SAT, [[m(10), m(17)]]),
      0: [[m(10), m(14)]],
    },
  },
  villa_comunale_lungomare: { windows: byDays(ALL_DAYS, [[m(7), m(21)]]) },
  capodimonte: { windows: byDays(ALL_DAYS, [[m(7), m(17)]]) },
  virgiliano: { windows: byDays(ALL_DAYS, [[m(7), m(21)]]) },
  galleria_umberto: { windows: byDays(ALL_DAYS, [[m(7), m(23)]]) },
  mcfit_napoli_torraca: { windows: byDays(ALL_DAYS, [[m(7), m(23)]]) },
};

const WEEKDAY_MAP: Record<string, DayNum> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

const ROME_FMT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Rome",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function getRomeNow(now = new Date()): { day: DayNum; hour: number; minute: number; minutes: number } {
  const parts = ROME_FMT.formatToParts(now);
  let wd = "Mon";
  let hour = 12;
  let minute = 0;
  for (const p of parts) {
    if (p.type === "weekday") wd = p.value;
    if (p.type === "hour") hour = Number(p.value) % 24;
    if (p.type === "minute") minute = Number(p.value);
  }
  return { day: WEEKDAY_MAP[wd] ?? 1, hour, minute, minutes: hour * 60 + minute };
}

function fmtTime(mins: number): string {
  const wrapped = ((mins % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const min = wrapped % 60;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

/**
 * Evaluates live open/closing_soon/closed status for a spot in Europe/Rome time.
 * Returns null if hours are genuinely unknown or unclear (never guesses).
 */
export function getSpotOpenStatus(spotId: string, now = new Date()): OpenStatus | null {
  const sched = SPOT_SCHEDULES[spotId];
  if (!sched) return null;

  const rome = getRomeNow(now);
  const prevDay = ((rome.day + 6) % 7) as DayNum;
  const prevWins = sched.windows[prevDay] ?? [];
  const todayWins = sched.windows[rome.day] ?? [];

  // 1. Check past-midnight spillover from yesterday's service
  for (const [, end] of prevWins) {
    if (end > 1440 && rome.minutes < end - 1440) {
      const rem = end - 1440 - rome.minutes;
      if (rem <= 45) {
        return {
          state: "closing_soon",
          label: "Closes soon",
          detail: `Closes ${fmtTime(end)}`,
          closureWarning: sched.closureWarning,
        };
      }
      return {
        state: "open",
        label: "Open",
        detail: `Until ${fmtTime(end)}`,
        closureWarning: sched.closureWarning,
      };
    }
  }

  // 2. Check today's service windows
  for (const [start, end] of todayWins) {
    if (rome.minutes >= start && rome.minutes < end) {
      const rem = end - rome.minutes;
      if (rem <= 45) {
        return {
          state: "closing_soon",
          label: "Closes soon",
          detail: `Closes ${fmtTime(end)}`,
          closureWarning: sched.closureWarning,
        };
      }
      return {
        state: "open",
        label: "Open",
        detail: `Until ${fmtTime(end)}`,
        closureWarning: sched.closureWarning,
      };
    }
  }

  // 3. Currently closed: check if another window opens later today
  const nextToday = todayWins.find(([start]) => start > rome.minutes);
  const todayClosed = todayWins.length === 0;
  return {
    state: "closed",
    label: "Closed",
    detail: nextToday ? `Opens ${fmtTime(nextToday[0])}` : todayClosed ? "Closed today" : "Closed for today",
    closureWarning: sched.closureWarning,
    todayClosed,
  };
}

export const CENTRO_STORICO_CENTER: [number, number] = [14.2581, 40.8518];

export function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatWalkDistance(meters: number): string {
  const mins = Math.max(1, Math.round(meters / 78));
  const dist = meters < 1000 ? `${Math.round(meters / 10) * 10}m` : `${(meters / 1000).toFixed(1)} km`;
  return `${dist} · ${mins} min walk`;
}

export type RightNowPick = {
  spot: Spot;
  status: OpenStatus;
  distanceM: number;
  distanceLabel: string;
  indoorNote?: string;
};

function timeRelevanceBonus(cat: Cat, hour: number): number {
  if (hour >= 6 && hour < 11) {
    if (cat === "Coffee" || cat === "Markets") return 28;
    if (cat === "Eats") return 14;
    return 4;
  }
  if (hour >= 11 && hour < 15) {
    if (cat === "Pizza" || cat === "Eats") return 30;
    if (cat === "Markets" || cat === "Sights") return 16;
    if (cat === "Gelato") return 12;
    return 4;
  }
  if (hour >= 15 && hour < 19) {
    if (cat === "Sights" || cat === "Viewpoints" || cat === "Coffee" || cat === "Gelato") return 24;
    if (cat === "Wine" || cat === "Spas") return 14;
    return 6;
  }
  // Evening / night (19:00 to 06:00)
  if (cat === "Pizza" || cat === "Eats" || cat === "Wine") return 30;
  if (cat === "Spas" || cat === "Coffee") return 14;
  return 0;
}

function isIndoorFriendly(s: Spot): boolean {
  return Boolean(
    s.rainyBackup ||
      s.rainyOnly ||
      s.cosyJanuary ||
      s.dioramaModel ||
      s.cat === "Coffee" ||
      s.cat === "Pizza" ||
      s.cat === "Eats" ||
      s.cat === "Wine" ||
      s.cat === "Spas"
  );
}

export function getRightNowPicks(
  spots: Spot[],
  opts: {
    userLngLat: [number, number] | null;
    rainy: boolean;
    now?: Date;
    limit?: number;
  }
): { nearLabel: string; picks: RightNowPick[] } {
  const now = opts.now ?? new Date();
  const rome = getRomeNow(now);
  const [originLng, originLat] = opts.userLngLat ?? CENTRO_STORICO_CENTER;
  const nearLabel = opts.userLngLat ? "Near you" : "Near Centro Storico";
  const limit = opts.limit ?? 3;

  const scored: (RightNowPick & { score: number })[] = [];
  for (const spot of spots) {
    if (spot.regional || spot.dayTrip) continue;
    const status = getSpotOpenStatus(spot.id, now);
    if (!status || status.state === "closed") continue;

    const dist = distanceMeters(originLat, originLng, spot.lat, spot.lng);
    const indoor = isIndoorFriendly(spot);
    let score = status.state === "open" ? 50 : 20;
    score += timeRelevanceBonus(spot.cat, rome.hour);
    if (opts.rainy) score += indoor ? 32 : -25;
    // Proximity weighting: favour spots within ~1.5 km
    score -= Math.min(45, dist / 90);
    if (spot.starter) score += 6;

    scored.push({
      spot,
      status,
      distanceM: dist,
      distanceLabel: formatWalkDistance(dist),
      indoorNote: opts.rainy && indoor ? "Indoor pick" : undefined,
      score,
    });
  }

  scored.sort((a, b) => b.score - a.score || a.distanceM - b.distanceM);

  // Encourage variety (avoid 3 identical categories when alternatives exist)
  const picks: RightNowPick[] = [];
  const catCounts = new Map<Cat, number>();
  for (const item of scored) {
    if (picks.length >= limit) break;
    const c = catCounts.get(item.spot.cat) ?? 0;
    if (c >= 2 && scored.length > limit) continue;
    catCounts.set(item.spot.cat, c + 1);
    picks.push(item);
  }
  return { nearLabel, picks };
}

export const KNOWN_HOURS_COUNT = Object.keys(SPOT_SCHEDULES).length;
