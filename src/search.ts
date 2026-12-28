import menusData from "./menus.json";
import { OPENING_NOTE_BY_SPOT_ID, SPOTS, type Spot } from "./spots";

export type MatchedDish = {
  name: string;
  price?: string;
  note?: string;
};

export type SearchHit = {
  spot: Spot;
  matchedDish?: MatchedDish;
  matchReason: string;
};

export type QuickSearchChip = {
  label: string;
  query: string;
};

export const QUICK_SEARCH_CHIPS: readonly QuickSearchChip[] = [
  { label: "Pizza", query: "Pizza" },
  { label: "Gelato", query: "Gelato" },
  { label: "Coffee", query: "Coffee" },
  { label: "Ragù", query: "Ragù" },
  { label: "Sfogliatella", query: "Sfogliatella" },
  { label: "Vomero", query: "Vomero" },
];

type RawMenuItem = {
  name?: string;
  price?: string | null;
  note?: string;
  tag?: string;
};

type RawSpotMenu = {
  spotId?: string;
  items?: RawMenuItem[];
};

type IndexedDish = {
  name: string;
  price?: string;
  note?: string;
  nameNorm: string;
  nameWords: string[];
  noteNorm: string;
  priceNorm: string;
  tagNorm: string;
  combinedNorm: string;
};

type IndexedSpot = {
  spot: Spot;
  idNorm: string;
  nameNorm: string;
  nameWords: string[];
  catNorm: string;
  areaNorm: string;
  areaWords: string[];
  addressNorm: string;
  tipNorm: string;
  notesNorm: string;
  combinedNorm: string;
  dishes: IndexedDish[];
};

export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function splitWords(norm: string): string[] {
  return norm ? norm.split(" ").filter(Boolean) : [];
}

function buildIndex(): { entries: IndexedSpot[]; dishCount: number } {
  const rawMenus = menusData as unknown as Record<string, RawSpotMenu | undefined>;
  let dishCount = 0;

  const entries: IndexedSpot[] = SPOTS.map((spot) => {
    const openingNote = OPENING_NOTE_BY_SPOT_ID.get(spot.id) ?? "";
    const notesText = [
      openingNote,
      spot.caveat ?? "",
      spot.elevationNote ?? "",
      spot.selfieTip ?? "",
      spot.friendShoutout ?? "",
    ]
      .filter(Boolean)
      .join(" ");

    const rawMenu = rawMenus[spot.id];
    const dishes: IndexedDish[] = [];
    if (rawMenu && Array.isArray(rawMenu.items)) {
      for (const item of rawMenu.items) {
        if (!item || typeof item.name !== "string" || !item.name.trim()) continue;
        const price = typeof item.price === "string" && item.price.trim() ? item.price.trim() : undefined;
        const note = typeof item.note === "string" && item.note.trim() ? item.note.trim() : undefined;
        const nameNorm = normalizeSearchText(item.name);
        const noteNorm = normalizeSearchText(note ?? "");
        const priceNorm = normalizeSearchText(price ?? "");
        const tagNorm = normalizeSearchText(item.tag ?? "");
        const combinedNorm = [nameNorm, noteNorm, priceNorm, tagNorm].filter(Boolean).join(" ");
        dishes.push({
          name: item.name,
          price,
          note,
          nameNorm,
          nameWords: splitWords(nameNorm),
          noteNorm,
          priceNorm,
          tagNorm,
          combinedNorm,
        });
        dishCount += 1;
      }
    }

    const idNorm = normalizeSearchText(spot.id);
    const nameNorm = normalizeSearchText(spot.name);
    const catNorm = normalizeSearchText(spot.cat);
    const areaNorm = normalizeSearchText(spot.area);
    const addressNorm = normalizeSearchText(spot.address);
    const tipNorm = normalizeSearchText(spot.tip);
    const notesNorm = normalizeSearchText(notesText);
    const combinedNorm = [
      idNorm,
      nameNorm,
      catNorm,
      areaNorm,
      addressNorm,
      tipNorm,
      notesNorm,
      ...dishes.map((d) => d.combinedNorm),
    ]
      .filter(Boolean)
      .join(" ");

    return {
      spot,
      idNorm,
      nameNorm,
      nameWords: splitWords(nameNorm),
      catNorm,
      areaNorm,
      areaWords: splitWords(areaNorm),
      addressNorm,
      tipNorm,
      notesNorm,
      combinedNorm,
      dishes,
    };
  });

  return { entries, dishCount };
}

const INDEX = buildIndex();

export const INDEXED_SPOT_COUNT: number = INDEX.entries.length;
export const INDEXED_DISH_COUNT: number = INDEX.dishCount;

function hasWordPrefix(words: string[], token: string): boolean {
  return words.some((w) => w.startsWith(token));
}

function hasExactWord(words: string[], token: string): boolean {
  return words.includes(token);
}

function allTokensMatch(haystack: string, tokens: string[]): boolean {
  return tokens.length > 0 && tokens.every((t) => haystack.includes(t));
}

function scoreDish(dish: IndexedDish, q: string, tokens: string[]): { score: number; reason: string } {
  if (dish.nameNorm === q) return { score: 112, reason: "Signature dish" };
  if (dish.nameNorm.startsWith(q)) return { score: 102, reason: "Signature dish" };
  if (tokens.length === 1 && hasExactWord(dish.nameWords, tokens[0])) {
    return { score: 98, reason: "Signature dish" };
  }
  if (tokens.length === 1 && hasWordPrefix(dish.nameWords, tokens[0])) {
    return { score: 92, reason: "Signature dish" };
  }
  if (dish.nameNorm.includes(q)) return { score: 88, reason: "Signature dish" };
  if (tokens.length > 1 && allTokensMatch(dish.nameNorm, tokens)) {
    return { score: 86, reason: "Signature dish" };
  }

  if (dish.noteNorm.includes(q)) return { score: 66, reason: "Menu description" };
  if (dish.tagNorm && dish.tagNorm.includes(q)) return { score: 62, reason: "Menu highlight" };
  if (dish.priceNorm && dish.priceNorm.includes(q)) return { score: 60, reason: "Menu price" };
  if (tokens.length > 1 && allTokensMatch(dish.combinedNorm, tokens)) {
    return { score: 58, reason: "Menu description" };
  }

  return { score: 0, reason: "" };
}

function scoreSpotFields(entry: IndexedSpot, q: string, tokens: string[]): { score: number; reason: string } {
  if (entry.nameNorm === q || entry.idNorm === q) {
    return { score: 124, reason: "Spot name" };
  }
  if (entry.nameNorm.startsWith(q)) {
    return { score: 110, reason: "Spot name" };
  }
  if (tokens.length === 1 && hasExactWord(entry.nameWords, tokens[0])) {
    return { score: 104, reason: "Spot name" };
  }
  if (tokens.length === 1 && hasWordPrefix(entry.nameWords, tokens[0])) {
    return { score: 96, reason: "Spot name" };
  }
  if (entry.nameNorm.includes(q)) {
    return { score: 90, reason: "Spot name" };
  }
  if (tokens.length > 1 && allTokensMatch(entry.nameNorm, tokens)) {
    return { score: 88, reason: "Spot name" };
  }

  if (entry.areaNorm === q) {
    return { score: 86, reason: `Neighborhood · ${entry.spot.area}` };
  }
  if (entry.catNorm === q || entry.catNorm.startsWith(q)) {
    return { score: 82, reason: `Category · ${entry.spot.cat}` };
  }
  if (
    entry.areaNorm.includes(q) ||
    (tokens.length === 1 && hasWordPrefix(entry.areaWords, tokens[0]))
  ) {
    return { score: 78, reason: `Neighborhood · ${entry.spot.area}` };
  }
  if (entry.addressNorm.includes(q)) {
    return { score: 70, reason: "Address" };
  }
  if (entry.tipNorm.includes(q)) {
    return { score: 60, reason: "Insider tip" };
  }
  if (entry.notesNorm.includes(q)) {
    return { score: 52, reason: "Trip notes" };
  }
  if (tokens.length > 1 && allTokensMatch(entry.combinedNorm, tokens)) {
    return { score: 54, reason: `${entry.spot.cat} · ${entry.spot.area}` };
  }

  return { score: 0, reason: "" };
}

export function searchSpotsAndDishes(query: string, limit = 20): SearchHit[] {
  const q = normalizeSearchText(query);
  if (!q || limit <= 0) return [];

  const tokens = splitWords(q);
  const scored: { hit: SearchHit; score: number }[] = [];

  for (const entry of INDEX.entries) {
    const spotMatch = scoreSpotFields(entry, q, tokens);

    let bestDish: IndexedDish | null = null;
    let bestDishScore = 0;
    let bestDishReason = "";

    for (const dish of entry.dishes) {
      const res = scoreDish(dish, q, tokens);
      if (res.score > bestDishScore) {
        bestDishScore = res.score;
        bestDishReason = res.reason;
        bestDish = dish;
      }
    }

    const baseScore = Math.max(spotMatch.score, bestDishScore);
    if (baseScore <= 0) continue;

    let totalScore = baseScore;
    if (spotMatch.score > 0 && bestDishScore > 0) totalScore += 8;
    if (entry.spot.starter) totalScore += 3;
    if (entry.spot.day) totalScore += 2;

    const matchedDish: MatchedDish | undefined = bestDish
      ? {
          name: bestDish.name,
          ...(bestDish.price ? { price: bestDish.price } : {}),
          ...(bestDish.note ? { note: bestDish.note } : {}),
        }
      : undefined;

    const matchReason =
      bestDishScore >= spotMatch.score && bestDishReason
        ? bestDishReason
        : spotMatch.reason || bestDishReason;

    scored.push({
      score: totalScore,
      hit: {
        spot: entry.spot,
        ...(matchedDish ? { matchedDish } : {}),
        matchReason,
      },
    });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.hit.spot.name.localeCompare(b.hit.spot.name);
  });

  return scored.slice(0, limit).map((item) => item.hit);
}
