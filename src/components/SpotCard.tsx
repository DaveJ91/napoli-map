import { lazy, memo, Suspense, useEffect, useRef, useState } from "react";
import { Box, Camera, Check, Clock, MapPin, Mountain, Navigation, Orbit, Stamp, Sunset, Trophy, X } from "lucide-react";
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
  onCloseUp3D?: (spot: Spot) => void;
  isOrbiting3D?: boolean;
  onToggleOrbit3D?: (spot: Spot) => void;
};

export type SpotCardProps = Props;

type SheetSnap = "peek" | "default" | "expanded";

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
  onCloseUp3D,
  isOrbiting3D,
  onToggleOrbit3D,
}: Props) {
  const cardRef = useRef<HTMLElement | null>(null);
  const cardDragRef = useRef<{ startY: number; startTime: number } | null>(null);
  const [cardDragY, setCardDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [sheetSnap, setSheetSnap] = useState<SheetSnap>("default");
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

  const cycleSnap = () => {
    setSheetSnap((cur) => (cur === "peek" ? "default" : cur === "default" ? "expanded" : "default"));
  };

  return (
    <aside
      ref={cardRef}
      className={"card is-snap-" + sheetSnap + (isDragging ? " is-dragging" : "")}
      aria-live="polite"
      aria-label={spot.name}
      data-spot={spot.id}
      data-sheet-snap={sheetSnap}
      style={cardDragY !== 0 ? { transform: `translateY(${cardDragY}px)`, transition: "none" } : undefined}
    >
      <div
        className="card-grip"
        role="button"
        tabIndex={0}
        aria-label="Drag to resize or close spot card, or tap to change sheet height"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            cycleSnap();
          }
        }}
        onPointerDown={(e) => {
          cardDragRef.current = { startY: e.clientY, startTime: performance.now() };
          setIsDragging(true);
          (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!cardDragRef.current) return;
          const dy = e.clientY - cardDragRef.current.startY;
          setCardDragY(dy >= 0 ? dy : Math.max(-44, dy * 0.35));
        }}
        onPointerUp={(e) => {
          if (!cardDragRef.current) return;
          const { startY, startTime } = cardDragRef.current;
          const dy = e.clientY - startY;
          const dt = Math.max(1, performance.now() - startTime);
          const vy = dy / dt;
          cardDragRef.current = null;
          setIsDragging(false);
          setCardDragY(0);

          if (Math.abs(dy) < 8) {
            cycleSnap();
          } else if (dy < -42 || vy < -0.45) {
            setSheetSnap((cur) => (cur === "peek" ? "default" : "expanded"));
          } else if (dy > 140 || (sheetSnap === "peek" && dy > 48)) {
            onClose();
          } else if (dy > 42 || vy > 0.45) {
            if (sheetSnap === "expanded") setSheetSnap("default");
            else if (sheetSnap === "default") setSheetSnap("peek");
            else onClose();
          }
        }}
        onPointerCancel={() => {
          cardDragRef.current = null;
          setIsDragging(false);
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
        {onCloseUp3D && (
          <button
            type="button"
            className={"btn btn-diorama" + (isOrbiting3D && !onToggleOrbit3D ? " is-active" : "")}
            data-closeup-3d
            onClick={() => {
              onCloseUp3D(spot);
              if (window.innerWidth <= 759) setSheetSnap("peek");
            }}
          >
            <Box size={15} strokeWidth={2} />
            <span>3D Close-Up</span>
          </button>
        )}
        {onToggleOrbit3D && (
          <button
            type="button"
            className={"btn btn-orbit" + (isOrbiting3D ? " is-orbiting" : "")}
            data-orbit-3d
            aria-pressed={!!isOrbiting3D}
            onClick={() => {
              onToggleOrbit3D(spot);
              if (!isOrbiting3D && window.innerWidth <= 759) setSheetSnap("peek");
            }}
          >
            <Orbit size={15} strokeWidth={2} className={isOrbiting3D ? "orbit-spin" : undefined} />
            <span>{isOrbiting3D ? "Orbiting" : "Orbit 3D"}</span>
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
