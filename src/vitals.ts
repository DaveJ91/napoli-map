import type { Player, Quests, SpotRecord } from "./coupleFeatures";
import { SPOTS, TRIP_DAYS, type TripDay } from "./spots";

export const ACTIVE_KCAL_GOAL = 1000;
export const DAILY_PROTEIN_GOAL = 140;
const GROK_KEY_STORAGE = "napoli_grok_api_key";
export const XAI_VISION_MODEL = "grok-4.20-0309-non-reasoning";

export type VitalEntry = {
  day: TripDay;
  player: Player;
  activeCalories: number;
  sleepScore: number;
  stressLevel: number;
  steps?: number;
  proteinGrams?: number;
  updatedAt?: number;
};

export type VitalsMap = Record<string, VitalEntry>;

export function vitalDocId(day: TripDay, player: Player): string {
  return `${day}_${player}`;
}

export type VibeInfo = {
  mode: "peak" | "dolce" | "steady";
  label: string;
  multiplier: number;
  note: string;
};

export function getVibeModifier(entry?: Partial<VitalEntry> | null): VibeInfo {
  if (!entry || (entry.sleepScore == null && entry.stressLevel == null)) {
    return {
      mode: "steady",
      label: "Log Garmin vitals",
      multiplier: 1,
      note: "Log sleep and stress to unlock Peak Neapolitan 1.25x XP or Dolce Far Niente mode.",
    };
  }
  const sleep = entry.sleepScore ?? 70;
  const stress = entry.stressLevel ?? 40;
  if (sleep >= 75 && stress <= 35) {
    return {
      mode: "peak",
      label: "Peak Neapolitan Mode (1.25x XP)",
      multiplier: 1.25,
      note: "Top recovery! Every calorie goal and check-in today earns a 1.25x XP bonus.",
    };
  }
  if (sleep < 65 || stress >= 55) {
    return {
      mode: "dolce",
      label: "Dolce Far Niente Mode",
      multiplier: 1,
      note: "Take it gently today: slow standing espresso break and a Lungomare sunset stroll. Zero penalty.",
    };
  }
  return {
    mode: "steady",
    label: "Steady Explorer (1.0x XP)",
    multiplier: 1,
    note: "Balanced energy for alleyways, gelato stops, and evening wine.",
  };
}

export type RankInfo = {
  name: string;
  minXp: number;
  nextName: string | null;
  nextXp: number | null;
  progressPct: number;
};

const RANKS = [
  { name: "Tourist", minXp: 0 },
  { name: "Pizza Apprentice", minXp: 250 },
  { name: "Espresso Regular", minXp: 600 },
  { name: "Quartieri Local", minXp: 1100 },
  { name: "Honorary Neapolitan", minXp: 1700 },
];

export type BadgeInfo = {
  id: string;
  title: string;
  hint: string;
  unlocked: boolean;
  material: "copper" | "wood" | "gold";
};

export type CoupleProgress = {
  totalXp: number;
  rank: RankInfo;
  badges: BadgeInfo[];
  goldenSlices: number;
  totalActiveKcal: number;
  avgSleep: number | null;
  avgStress: number | null;
};

export function computeCoupleProgress(
  visited: Record<string, boolean>,
  records: Record<string, SpotRecord>,
  quests: Quests & Record<string, boolean | undefined>,
  vitals: VitalsMap,
  cipherSolvedAll = false,
): CoupleProgress {
  let totalXp = 0;

  // Spot check-ins, blind taste reveals, Polaroids
  let visitedPizzas = 0;
  for (const s of SPOTS) {
    if (visited[s.id]) {
      totalXp += 50;
      if (s.cat === "Pizza") visitedPizzas += 1;
    }
    const r = records[s.id];
    if (r?.davidScore != null && r?.aleScore != null) totalXp += 40;
    if (r?.polaroidPhoto) totalXp += 45;
  }

  // Mini-quests & fitness challenges
  const questXpMap: Record<string, number> = {
    pedamentina: 80,
    maradona: 80,
    espresso: 80,
    ricciaFrolla: 80,
    lego: 80,
    lungomare_sunrise_5k: 150,
    beat_the_funicular: 200,
    capodimonte_woodland_run: 150,
    break_out_of_naples_english: 180,
    daily_step_gelato_duel: 150,
    sleep_score_coffee_bet: 120,
    quest_caffe_sospeso: 120,
    quest_cornicello: 120,
    quest_board_game: 150,
    quest_cioccolata_calda: 100,
    quest_scarpetta: 120,
    quest_banksy_hunt: 120,
    quest_build_mini_napoli: 150,
    quest_protein_day: 150,
  };
  if (cipherSolvedAll) totalXp += 300;
  for (const [k, xp] of Object.entries(questXpMap)) {
    if (quests[k]) totalXp += xp;
  }

  // Vitals XP & aggregates
  const entries = Object.values(vitals);
  let goldenSlices = 0;
  let totalActiveKcal = 0;
  let sleepSum = 0;
  let sleepCount = 0;
  let stressSum = 0;
  let stressCount = 0;
  let hasZenSleeper = false;
  let hasLowStress = false;

  for (const e of entries) {
    const kcal = Math.max(0, Number(e.activeCalories) || 0);
    totalActiveKcal += kcal;
    const vibe = getVibeModifier(e);
    if (kcal >= ACTIVE_KCAL_GOAL) {
      goldenSlices += 1;
      totalXp += Math.round(120 * vibe.multiplier);
    } else if (kcal > 0) {
      totalXp += Math.round(35 * vibe.multiplier);
    }
    if (typeof e.sleepScore === "number" && e.sleepScore > 0) {
      sleepSum += e.sleepScore;
      sleepCount += 1;
      if (e.sleepScore >= 80) hasZenSleeper = true;
    }
    if (typeof e.stressLevel === "number" && e.stressLevel > 0) {
      stressSum += e.stressLevel;
      stressCount += 1;
      if (e.stressLevel < 25) hasLowStress = true;
    }
  }

  // Rank calculation
  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (totalXp >= RANKS[i].minXp) idx = i;
  }
  const cur = RANKS[idx];
  const next = RANKS[idx + 1] ?? null;
  const progressPct = next
    ? Math.min(100, Math.max(0, Math.round(((totalXp - cur.minXp) / (next.minXp - cur.minXp)) * 100)))
    : 100;

  const badges: BadgeInfo[] = [
    {
      id: "burn_1k",
      title: "1K Burn Club",
      hint: "Hit 1,000 active kcal in a day",
      unlocked: goldenSlices > 0,
      material: "copper",
    },
    {
      id: "world_pizza_day",
      title: "World Pizza Day",
      hint: "Stamp 3 Naples pizzerias",
      unlocked: visitedPizzas >= 3,
      material: "copper",
    },
    {
      id: "riccia_frolla",
      title: "Riccia vs Frolla Judge",
      hint: "Complete the sfogliatella showdown",
      unlocked: !!quests.ricciaFrolla || (!!visited.attanasio && !!visited.poppella),
      material: "wood",
    },
    {
      id: "steps_400",
      title: "400-Step Conqueror",
      hint: "Climb the Pedamentina steps",
      unlocked: !!quests.pedamentina || !!quests.beat_the_funicular,
      material: "wood",
    },
    {
      id: "vomero_brick",
      title: "Vomero Brick Hunter",
      hint: "Visit the LEGO Certified Store",
      unlocked: !!quests.lego || !!visited.lego,
      material: "copper",
    },
    {
      id: "zen_sleeper",
      title: "Zen Sleeper 80+",
      hint: "Log a Garmin sleep score of 80+",
      unlocked: hasZenSleeper,
      material: "wood",
    },
    {
      id: "low_stress",
      title: "Low-Stress Legend <25",
      hint: "Log a Garmin stress score under 25",
      unlocked: hasLowStress,
      material: "copper",
    },
    {
      id: "vesuvius_cipher",
      title: "Vesuvi-us Puzzle Master",
      hint: "Crack all 6 riddles in The Napoli Cipher (+300 XP)",
      unlocked: cipherSolvedAll,
      material: "gold",
    },
  ];

  return {
    totalXp,
    rank: {
      name: cur.name,
      minXp: cur.minXp,
      nextName: next?.name ?? null,
      nextXp: next?.minXp ?? null,
      progressPct,
    },
    badges,
    goldenSlices,
    totalActiveKcal,
    avgSleep: sleepCount > 0 ? Math.round(sleepSum / sleepCount) : null,
    avgStress: stressCount > 0 ? Math.round(stressSum / stressCount) : null,
  };
}

export type WagerOutcome = "david" | "ale" | "tie" | "pending";

export type DailyWagers = {
  steps: {
    status: WagerOutcome;
    winner: Player | null;
    buyer: Player | null;
    summary: string;
    detail: string;
  };
  sleep: {
    status: WagerOutcome;
    betterSleeper: Player | null;
    buyer: Player | null;
    recipient: Player | null;
    summary: string;
    detail: string;
  };
};

export type TripWagerTally = {
  gelatoEarned: { david: number; ale: number };
  coffeeOwedBy: { david: number; ale: number };
  decidedCount: number;
};

export function computeDailyWagers(
  davidEntry?: VitalEntry,
  aleEntry?: VitalEntry,
): DailyWagers {
  const dSteps = typeof davidEntry?.steps === "number" && davidEntry.steps > 0 ? davidEntry.steps : null;
  const aSteps = typeof aleEntry?.steps === "number" && aleEntry.steps > 0 ? aleEntry.steps : null;

  let steps: DailyWagers["steps"];
  if (dSteps != null && aSteps != null) {
    if (dSteps === aSteps) {
      steps = {
        status: "tie",
        winner: null,
        buyer: null,
        summary: "Step tie: split a gelato together",
        detail: `${dSteps.toLocaleString()} steps each`,
      };
    } else if (dSteps > aSteps) {
      steps = {
        status: "david",
        winner: "david",
        buyer: "ale",
        summary: "David wins gelato (Ale's treat)",
        detail: `${dSteps.toLocaleString()} vs ${aSteps.toLocaleString()} steps`,
      };
    } else {
      steps = {
        status: "ale",
        winner: "ale",
        buyer: "david",
        summary: "Ale wins gelato (David's treat)",
        detail: `${aSteps.toLocaleString()} vs ${dSteps.toLocaleString()} steps`,
      };
    }
  } else if (dSteps != null) {
    steps = {
      status: "pending",
      winner: null,
      buyer: null,
      summary: "More steps in one day: winner earns gelato",
      detail: `David logged ${dSteps.toLocaleString()} steps · waiting on Ale`,
    };
  } else if (aSteps != null) {
    steps = {
      status: "pending",
      winner: null,
      buyer: null,
      summary: "More steps in one day: winner earns gelato",
      detail: `Ale logged ${aSteps.toLocaleString()} steps · waiting on David`,
    };
  } else {
    steps = {
      status: "pending",
      winner: null,
      buyer: null,
      summary: "More steps in one day: winner earns gelato",
      detail: "Log both daily step counts above to crown today's winner",
    };
  }

  const dSleep = typeof davidEntry?.sleepScore === "number" ? davidEntry.sleepScore : null;
  const aSleep = typeof aleEntry?.sleepScore === "number" ? aleEntry.sleepScore : null;

  let sleep: DailyWagers["sleep"];
  if (dSleep != null && aSleep != null) {
    if (dSleep === aSleep) {
      sleep = {
        status: "tie",
        betterSleeper: null,
        buyer: null,
        recipient: null,
        summary: "Sleep tie: buy each other a coffee",
        detail: `Sleep ${dSleep} each`,
      };
    } else if (dSleep > aSleep) {
      sleep = {
        status: "david",
        betterSleeper: "david",
        buyer: "david",
        recipient: "ale",
        summary: "David buys Ale a coffee",
        detail: `David slept better (${dSleep} vs ${aSleep})`,
      };
    } else {
      sleep = {
        status: "ale",
        betterSleeper: "ale",
        buyer: "ale",
        recipient: "david",
        summary: "Ale buys David a coffee",
        detail: `Ale slept better (${aSleep} vs ${dSleep})`,
      };
    }
  } else if (dSleep != null) {
    sleep = {
      status: "pending",
      betterSleeper: null,
      buyer: null,
      recipient: null,
      summary: "Better sleep score buys the other a coffee",
      detail: `David logged Sleep ${dSleep} · waiting on Ale`,
    };
  } else if (aSleep != null) {
    sleep = {
      status: "pending",
      betterSleeper: null,
      buyer: null,
      recipient: null,
      summary: "Better sleep score buys the other a coffee",
      detail: `Ale logged Sleep ${aSleep} · waiting on David`,
    };
  } else {
    sleep = {
      status: "pending",
      betterSleeper: null,
      buyer: null,
      recipient: null,
      summary: "Better sleep score buys the other a coffee",
      detail: "Log both sleep scores above to see who buys espresso",
    };
  }

  return { steps, sleep };
}

export function computeTripWagerTally(vitals: VitalsMap): TripWagerTally {
  const gelatoEarned = { david: 0, ale: 0 };
  const coffeeOwedBy = { david: 0, ale: 0 };
  let decidedCount = 0;

  for (const d of TRIP_DAYS) {
    const wagers = computeDailyWagers(
      vitals[vitalDocId(d.id, "david")],
      vitals[vitalDocId(d.id, "ale")],
    );
    if (wagers.steps.winner) {
      gelatoEarned[wagers.steps.winner] += 1;
      decidedCount += 1;
    }
    if (wagers.sleep.buyer) {
      coffeeOwedBy[wagers.sleep.buyer] += 1;
      decidedCount += 1;
    }
  }

  return { gelatoEarned, coffeeOwedBy, decidedCount };
}

export function loadGrokApiKey(): string {
  try {
    return localStorage.getItem(GROK_KEY_STORAGE) || "";
  } catch {
    return "";
  }
}

export function saveGrokApiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (!trimmed) localStorage.removeItem(GROK_KEY_STORAGE);
    else localStorage.setItem(GROK_KEY_STORAGE, trimmed);
  } catch {
    // Ignore private browsing storage limits.
  }
}

async function fileToResizedDataUrl(file: File, maxDim = 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read screenshot file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(16, Math.round(img.width * scale));
        const h = Math.max(16, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas unavailable."));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export type ExtractedGarmin = {
  activeCalories: number | null;
  sleepScore: number | null;
  stressLevel: number | null;
  steps: number | null;
};

export async function extractGarminScreenshot(file: File, apiKey: string): Promise<ExtractedGarmin> {
  const key = apiKey.trim();
  if (!key) throw new Error("Add your Grok API key in Device Settings first.");
  const dataUrl = await fileToResizedDataUrl(file);
  const res = await fetch("https://api.x.ai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: XAI_VISION_MODEL,
      temperature: 0,
      max_tokens: 180,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text:
                "Extract daily metrics from this Garmin Connect screenshot. Return ONLY valid JSON with keys " +
                '{"activeCalories": number|null, "sleepScore": number|null, "stressLevel": number|null, "steps": number|null}. ' +
                "Use null for any metric not visible. Numbers only, no units or extra text.",
            },
            {
              type: "image_url",
              image_url: { url: dataUrl },
            },
          ],
        },
      ],
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Grok Vision request failed (${res.status})${errText ? ": " + errText.slice(0, 120) : ""}`);
  }
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const raw = json.choices?.[0]?.message?.content?.trim() || "";
  const cleaned = raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/i, "").trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("Could not parse JSON from Grok Vision response.");
  const parsed = JSON.parse(match[0]) as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v) : null);
  return {
    activeCalories: num(parsed.activeCalories),
    sleepScore: num(parsed.sleepScore),
    stressLevel: num(parsed.stressLevel),
    steps: num(parsed.steps),
  };
}
