import { memo,  useEffect, useRef, useState  } from "react";
import { Check, ExternalLink, MapPin, Ticket } from "lucide-react";
import { SPOTS } from "./spots";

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

/** Optional extras with verified online booking pages. */
export const EXTRA_BOOKINGS: { spotId: string; name: string; detail: string }[] = [
  { spotId: "galleria_borbonica", name: "Galleria Borbonica (Bourbon Tunnel)", detail: "Fri to Sun · 10:00, 12:00, 15:00, 17:00 · €15, booking obligatory" },
  { spotId: "stufe_nerone", name: "Terme Stufe di Nerone", detail: "Bacoli · Reservation always required · €40 day entry" },
  { spotId: "escape_napoli", name: "Escape Napoli (English)", detail: "Daily by advance reservation · ask for English when booking" },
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

type Props = {
  bookings: BookingState;
  onToggle: (spotId: string, booked: boolean) => void;
  onSaveRef: (spotId: string, ref: string, note: string) => void;
  onShowOnMap: (spotId: string) => void;
  offlineLabel: string | null;
};

function RefEditor({
  item,
  record,
  onSave,
}: {
  item: BookingItem;
  record: BookingRecord | undefined;
  onSave: (spotId: string, ref: string, note: string) => void;
}) {
  const [ref, setRef] = useState(record?.ref ?? "");
  const [note, setNote] = useState(record?.note ?? "");
  const focused = useRef(false);
  // Mirror remote edits unless this phone is typing in the field right now.
  useEffect(() => {
    if (!focused.current) {
      setRef(record?.ref ?? "");
      setNote(record?.note ?? "");
    }
  }, [record?.ref, record?.note]);

  const commit = () => {
    focused.current = false;
    const r = ref.trim().slice(0, REF_MAX);
    const n = note.trim().slice(0, NOTE_MAX);
    if (r !== (record?.ref ?? "") || n !== (record?.note ?? "")) onSave(item.spotId, r, n);
  };

  return (
    <div className="booking-fields">
      <label className="booking-field">
        <span>Confirmation ref</span>
        <input
          type="text"
          value={ref}
          maxLength={REF_MAX}
          placeholder="Booking number"
          autoComplete="off"
          data-booking-ref={item.spotId}
          onFocus={() => (focused.current = true)}
          onChange={(e) => setRef(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          }}
        />
      </label>
      <label className="booking-field">
        <span>Note</span>
        <input
          type="text"
          value={note}
          maxLength={NOTE_MAX}
          placeholder="Ticket time"
          autoComplete="off"
          data-booking-note={item.spotId}
          onFocus={() => (focused.current = true)}
          onChange={(e) => setNote(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          }}
        />
      </label>
    </div>
  );
}

function BookingLink({ spotId, url }: { spotId: string; url: string }) {
  return (
    <a className="booking-link" href={url} target="_blank" rel="noopener noreferrer" data-booking-link={spotId}>
      <Ticket size={13} strokeWidth={2} />
      Book online
      <ExternalLink size={12} strokeWidth={2} aria-hidden="true" />
    </a>
  );
}

function BookingsTab({ bookings, onToggle, onSaveRef, onShowOnMap, offlineLabel }: Props) {
  const done = bookedCount(bookings);
  return (
    <div className="bookings">
      <div className="bookings-head">
        <div>
          <h2>Bookings &amp; tickets</h2>
          <p className="bookings-intro">Tick each one off as it is booked. Changes sync live to both phones.</p>
        </div>
        <span className={"bookings-progress" + (done === BOOKINGS.length ? " is-complete" : "")} data-bookings-progress>
          <Ticket size={13} strokeWidth={1.9} />
          {done} / {BOOKINGS.length} booked
        </span>
      </div>
      <div className="bar bookings-bar" aria-hidden="true">
        <div className="bar-fill" style={{ width: (done / BOOKINGS.length) * 100 + "%" }} />
      </div>
      <ul className="booking-list">
        {BOOKINGS.map((item) => {
          const rec = bookings[item.spotId];
          const booked = isBooked(item, bookings);
          const spot = SPOTS.find((s) => s.id === item.spotId);
          return (
            <li key={item.spotId} className={"booking-card" + (booked ? " is-booked" : "")} data-booking={item.spotId}>
              <div className="booking-top">
                <button
                  type="button"
                  className="booking-title"
                  onClick={() => onShowOnMap(item.spotId)}
                  aria-label={item.name + ", show on map"}
                >
                  <span className="booking-name">{item.name}</span>
                  <span className="booking-detail">{item.detail}</span>
                </button>
                <button
                  type="button"
                  className={"booking-toggle" + (booked ? " is-booked" : "")}
                  aria-pressed={booked}
                  data-booking-toggle={item.spotId}
                  onClick={() => onToggle(item.spotId, !booked)}
                >
                  {booked ? <Check size={13} strokeWidth={2.6} /> : null}
                  {booked ? "Booked" : "To book"}
                </button>
              </div>
              <RefEditor item={item} record={rec} onSave={onSaveRef} />
              <div className="booking-foot">
                {spot && <span className="booking-area">{spot.area}</span>}
                {spot?.bookingUrl && <BookingLink spotId={item.spotId} url={spot.bookingUrl} />}
                <button type="button" className="booking-map" data-booking-map={item.spotId} onClick={() => onShowOnMap(item.spotId)}>
                  <MapPin size={13} strokeWidth={2} />
                  Show on map
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <section className="booking-extra" data-booking-extra aria-label="More places to book">
        <h3>More places to book</h3>
        <ul className="booking-list">
          {EXTRA_BOOKINGS.map((item) => {
            const spot = SPOTS.find((s) => s.id === item.spotId);
            return (
              <li key={item.spotId} className="booking-card" data-booking={item.spotId}>
                <div className="booking-top">
                  <button
                    type="button"
                    className="booking-title"
                    onClick={() => onShowOnMap(item.spotId)}
                    aria-label={item.name + ", show on map"}
                  >
                    <span className="booking-name">{item.name}</span>
                    <span className="booking-detail">{item.detail}</span>
                  </button>
                </div>
                <div className="booking-foot">
                  {spot?.bookingUrl && <BookingLink spotId={item.spotId} url={spot.bookingUrl} />}
                  <button type="button" className="booking-map" data-booking-map={item.spotId} onClick={() => onShowOnMap(item.spotId)}>
                    <MapPin size={13} strokeWidth={2} />
                    Show on map
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      {offlineLabel && (
        <p className="drawer-offline" data-offline-status>
          {offlineLabel}
        </p>
      )}
    </div>
  );
}

export default memo(BookingsTab);
