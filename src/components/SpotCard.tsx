import { lazy, memo, Suspense, useEffect, useRef, useState } from "react";
import { Camera, Check, Clock, MapPin, Mountain, Navigation, Stamp, Sunset, Trophy, X } from "lucide-react";
import type { Player, SpotRecord } from "../coupleFeatures";
import type { OpenStatus } from "../openingHours";
import PhotoGallery from "../PhotoGallery";
import SignatureMenu from "../SignatureMenu";
import { OPENING_NOTE_BY_SPOT_ID, TRIP_DAYS, dayBadge, mapsUrl, type Spot, type TripDay } from "../spots";
import { CatIcon } from "./icons";

const SpotCouplePanel = lazy(() => import("../SpotCouplePanel"));

type Props = {
  spot: Spot;
  isGuest: boolean;
  visited: boolean;
  openStatus?: OpenStatus;
  plannedDay: TripDay | undefined;
  activeDay: TripDay | undefined;
  rainy: boolean;
  sunsetText: string;
  record: SpotRecord | undefined;
  player: Player;
  appElRef: React.RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onAssignDay: (id: string, day: TripDay) => void;
  onToggleVisited: (id: string) => void;
  onLogProtein?: (grams: number, dishName: string) => void;
  onPlayerChange: (p: Player) => void;
  onSaveScore: (spotId: string, who: Player, score: number, tag: string) => void;
  onSavePolaroid: (spotId: string, who: Player, photoDataUrl: string, note: string) => void;
  onRemovePolaroid: (spotId: string) => void;
  onError: (msg: string) => void;
};

function SpotCard({
  spot,
  isGuest,
  visited,
  openStatus,
  plannedDay,
  activeDay,
  rainy,
  sunsetText,
  record,
  player,
  appElRef,
  onClose,
  onAssignDay,
  onToggleVisited,
  onLogProtein,
  onPlayerChange,
  onSaveScore,
  onSavePolaroid,
  onRemovePolaroid,
  onError,
}: Props) {
  const cardRef = useRef<HTMLElement | null>(null);
  const cardDragRef = useRef<number | null>(null);
  const [cardDragY, setCardDragY] = useState(0);
  const [dayPickerOpen, setDayPickerOpen] = useState(false);

  // Track the bottom sheet height so mobile map controls can sit just above it.
  useEffect(() => {
    const card = cardRef.current;
    const app = appElRef.current;
    if (!card || !app) return;
    const update = () => app.style.setProperty("--card-h", card.offsetHeight + "px");
    update();
    const ro = new ResizeObserver(update);
    ro.observe(card);
    return () => ro.disconnect();
  }, [appElRef]);

  const openingNote = OPENING_NOTE_BY_SPOT_ID.get(spot.id);

  return (
    <aside
      ref={cardRef}
      className="card"
      aria-live="polite"
      aria-label={spot.name}
      data-spot={spot.id}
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
          if (dy > 80) onClose();
        }}
        onPointerCancel={() => {
          cardDragRef.current = null;
          setCardDragY(0);
        }}
      />
      <button type="button" className="card-close" aria-label="Close card" onClick={onClose}>
        <X size={17} strokeWidth={2} />
      </button>
      <PhotoGallery key={spot.id} spotId={spot.id} spotName={spot.name} />
      <div className="card-kicker">
        <span className="tag">
          <CatIcon cat={spot.cat} size={12} />
          {spot.cat}
          {spot.starter ? " · starter pick" : ""}
        </span>
        {openStatus && (
          <span className={"open-pill is-" + openStatus.state} data-open-status={openStatus.state}>
            {openStatus.label === "Closed" && openStatus.detail?.startsWith("Closed")
              ? openStatus.detail
              : openStatus.label + (openStatus.detail ? " · " + openStatus.detail : "")}
          </span>
        )}
        {spot.caveat && <span className="badge">{spot.caveat}</span>}
        {visited && <span className="stamp-mini">Visited</span>}
        {isGuest ? (
          <span className="day-badge">{dayBadge(plannedDay)}</span>
        ) : (
          <button
            type="button"
            className={"day-badge" + (dayPickerOpen ? " is-open" : "")}
            aria-expanded={dayPickerOpen}
            aria-label={"Itinerary day: " + dayBadge(plannedDay) + ". Tap to change"}
            onClick={() => setDayPickerOpen((v) => !v)}
          >
            {dayBadge(plannedDay)}
          </button>
        )}
        {spot.time && plannedDay && <span className="time-chip">{spot.time}</span>}
        {rainy && spot.id === "vesuvius" && <span className="badge badge-rain">Crater closes in rain</span>}
        {rainy && spot.rainyBackup && activeDay === "sat" && (
          <span className="badge badge-rain">Rainy plan: Sat 16</span>
        )}
      </div>
      {!isGuest && dayPickerOpen && (
        <div className="day-picker" role="group" aria-label="Move this spot to a day">
          {TRIP_DAYS.map((d) => (
            <button
              key={d.id}
              type="button"
              className={"day-pick" + (activeDay === d.id ? " is-active" : "")}
              aria-pressed={activeDay === d.id}
              onClick={() => {
                onAssignDay(spot.id, d.id);
                setDayPickerOpen(false);
              }}
            >
              {d.pill}
            </button>
          ))}
        </div>
      )}
      <h2>{spot.name}</h2>
      <p className="card-address">
        <MapPin size={14} strokeWidth={1.8} />
        <span>
          {spot.address}
          {!spot.address.toLowerCase().includes(spot.area.toLowerCase()) && (
            <span className="muted"> · {spot.area}</span>
          )}
        </span>
      </p>
      {openStatus?.closureWarning &&
        !(spot.caveat && spot.caveat.toLowerCase().includes(openStatus.closureWarning.toLowerCase())) && (
          <p className="card-closure-warn" data-closure-warning>
            <Clock size={13} strokeWidth={2} />
            <span>{openStatus.closureWarning}</span>
          </p>
        )}
      {!isGuest && spot.friendShoutout && (
        <p className="friend-shoutout" data-shoutout>
          <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
            <path d="M8 13.6S2 10.2 2 6.1A3.1 3.1 0 0 1 8 4.6a3.1 3.1 0 0 1 6 1.5c0 4.1-6 7.5-6 7.5Z" fill="currentColor" />
          </svg>
          <span>{spot.friendShoutout}</span>
        </p>
      )}
      {spot.elevationNote && (
        <p className="card-elevation" data-elevation-note>
          <Mountain size={13} strokeWidth={2} />
          <span>{spot.elevationNote}</span>
        </p>
      )}
      <p className="card-tip">{spot.tip}</p>
      {spot.selfieTip && (
        <p className="card-selfie-tip" data-selfie-tip>
          <Camera size={13} strokeWidth={2} />
          <span>
            <strong>Selfie &amp; Golden Hour:</strong> {spot.selfieTip}
          </span>
        </p>
      )}
      <SignatureMenu key={spot.id} spotId={spot.id} onLogProtein={!isGuest ? onLogProtein : undefined} />
      {openingNote && (
        <p className="card-days">
          <strong>Fri 15 to Mon 18 Jan:</strong> {openingNote}
        </p>
      )}
      {(spot.id === "ovo" || spot.id === "elmo") && (
        <div className="card-sunset">
          <Sunset size={14} strokeWidth={2} />
          <span>
            {spot.id === "ovo" ? "Sat 16 Lungomare sunset" : "Sun 17 Vomero sunset"} · {sunsetText}
          </span>
        </div>
      )}
      {spot.id === "concettina" && visited && (
        <div className="pizza-day-badge" role="status">
          <Trophy size={14} strokeWidth={2.2} />
          <span>World Pizza Day Champion · Sun 17 Jan</span>
        </div>
      )}
      <div className="card-actions">
        {!isGuest && (
          <button
            type="button"
            className={"btn btn-copper" + (visited ? " is-stamped" : "")}
            onClick={() => onToggleVisited(spot.id)}
            aria-pressed={visited}
          >
            {visited ? <Check size={16} strokeWidth={2.4} /> : <Stamp size={16} strokeWidth={1.9} />}
            {visited ? "Stamped · tap to undo" : "Mark Visited"}
          </button>
        )}
        <a className="btn btn-teal" href={mapsUrl(spot)} target="_blank" rel="noopener noreferrer">
          <Navigation size={15} strokeWidth={2} />
          Open in Google Maps
        </a>
      </div>
      {!isGuest && (
        <Suspense fallback={null}>
          <SpotCouplePanel
            key={spot.id}
            spot={spot}
            record={record}
            player={player}
            onPlayerChange={onPlayerChange}
            onSaveScore={onSaveScore}
            onSavePolaroid={onSavePolaroid}
            onRemovePolaroid={onRemovePolaroid}
            onError={onError}
          />
        </Suspense>
      )}
    </aside>
  );
}

export default memo(SpotCard);
