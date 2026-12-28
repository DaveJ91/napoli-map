import { memo, useState } from "react";
import { Check, MapPin, Ticket } from "lucide-react";
import { SPOT_BY_ID } from "./spots";
import {
  BOOKINGS,
  NOTE_MAX,
  REF_MAX,
  bookedCount,
  isBooked,
  type BookingItem,
  type BookingRecord,
  type BookingState,
} from "./bookings";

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
  const [draft, setDraft] = useState<{ ref: string; note: string } | null>(null);
  const refVal = draft ? draft.ref : (record?.ref ?? "");
  const noteVal = draft ? draft.note : (record?.note ?? "");

  const startEdit = () => {
    setDraft((cur) => cur ?? { ref: record?.ref ?? "", note: record?.note ?? "" });
  };

  const commit = () => {
    if (!draft) return;
    const r = draft.ref.trim().slice(0, REF_MAX);
    const n = draft.note.trim().slice(0, NOTE_MAX);
    setDraft(null);
    if (r !== (record?.ref ?? "") || n !== (record?.note ?? "")) onSave(item.spotId, r, n);
  };

  return (
    <div className="booking-fields">
      <label className="booking-field">
        <span>Confirmation ref</span>
        <input
          type="text"
          value={refVal}
          maxLength={REF_MAX}
          placeholder="Booking number"
          autoComplete="off"
          data-booking-ref={item.spotId}
          onFocus={startEdit}
          onChange={(e) => setDraft({ ref: e.target.value, note: noteVal })}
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
          value={noteVal}
          maxLength={NOTE_MAX}
          placeholder="Ticket time"
          autoComplete="off"
          data-booking-note={item.spotId}
          onFocus={startEdit}
          onChange={(e) => setDraft({ ref: refVal, note: e.target.value })}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          }}
        />
      </label>
    </div>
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
          const spot = SPOT_BY_ID.get(item.spotId);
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
                <button type="button" className="booking-map" data-booking-map={item.spotId} onClick={() => onShowOnMap(item.spotId)}>
                  <MapPin size={13} strokeWidth={2} />
                  Show on map
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {offlineLabel && (
        <p className="drawer-offline" data-offline-status>
          {offlineLabel}
        </p>
      )}
    </div>
  );
}

export default memo(BookingsTab);
