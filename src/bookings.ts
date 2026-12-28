export type BookingItem = {
  spotId: string;
  name: string;
  detail: string;
  defaultBooked: boolean;
};

/** Pre-trip bookings and tickets from Ale's itinerary. */
export const BOOKINGS: BookingItem[] = [
  { spotId: "kalo", name: "50 Kalò", detail: "Sat 16 Jan · 19:00 · Piazza della Repubblica 2", defaultBooked: true },
  { spotId: "vesuvius", name: "Mount Vesuvius Crater", detail: "Sat 16 Jan · ~10:30 entry · Book online in advance", defaultBooked: false },
  {
    spotId: "concettina",
    name: "Concettina ai Tre Santi",
    detail: "Sun 17 Jan · 12:30 · World Pizza Day · Call +39 081 290037",
    defaultBooked: false,
  },
  { spotId: "carmela", name: "Trattoria da Carmela", detail: "Sun 17 Jan · 20:00 · Book ahead", defaultBooked: false },
  { spotId: "pompeii", name: "Pompeii (Porta Marina)", detail: "Mon 18 Jan · 09:00 · Online ticket, bring photo ID", defaultBooked: false },
  {
    spotId: "sansevero",
    name: "Cappella Sansevero (Veiled Christ)",
    detail: "Mon 18 Jan · 16:15 · Advance booking required, no photos",
    defaultBooked: false,
  },
];

export type BookingRecord = { booked?: boolean; ref?: string; note?: string };
export type BookingState = Record<string, BookingRecord>;

export const BOOKINGS_STORE_KEY = "napoli-map:bookings:v1";
export const REF_MAX = 120;
export const NOTE_MAX = 240;

export function isBooked(item: BookingItem, state: BookingState): boolean {
  const b = state[item.spotId]?.booked;
  return typeof b === "boolean" ? b : item.defaultBooked;
}

export function bookedCount(state: BookingState): number {
  return BOOKINGS.filter((b) => isBooked(b, state)).length;
}

export function loadBookings(): BookingState {
  try {
    const raw = localStorage.getItem(BOOKINGS_STORE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object") return parsed as BookingState;
  } catch {
    /* storage unavailable */
  }
  return {};
}
