export type LoggedCategory = "pizza" | "coffee" | "eats" | "sight" | "other";

export type LoggedPlace = {
  id: string;
  name: string;
  note?: string;
  category?: LoggedCategory;
  rating?: number;
  loggedBy?: "david" | "ale";
  createdAt?: number;
};

export const LOGGED_CATEGORIES: { id: LoggedCategory; label: string }[] = [
  { id: "pizza", label: "Pizza" },
  { id: "coffee", label: "Coffee" },
  { id: "eats", label: "Eats" },
  { id: "sight", label: "Sight" },
  { id: "other", label: "Other" },
];

const KEY = "napoli-map:loggedPlaces:v1";

export function isLoggedCategory(v: unknown): v is LoggedCategory {
  return v === "pizza" || v === "coffee" || v === "eats" || v === "sight" || v === "other";
}

export function loggedCategoryLabel(c?: LoggedCategory): string {
  return LOGGED_CATEGORIES.find((x) => x.id === c)?.label ?? "";
}

export function loadLoggedPlaces(): Record<string, LoggedPlace> {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, LoggedPlace>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLoggedPlacesLocal(v: Record<string, LoggedPlace>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* storage unavailable */
  }
}
