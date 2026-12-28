import { memo } from "react";
import { Compass, Footprints, Mountain, Navigation, X } from "lucide-react";
import { mapsUrl, type Spot } from "../spots";
import { CatIcon } from "./icons";

export type UpNextPillProps = {
  spot: Spot;
  dayLabel: string;
  distanceKm?: number | null;
  walkMinutes?: number | null;
  hillWarning?: string | null;
  onSelect: (spot: Spot) => void;
  onDismiss?: () => void;
};

function formatWalkBadge(walkMinutes?: number | null, distanceKm?: number | null): string | null {
  const hasMin = typeof walkMinutes === "number" && Number.isFinite(walkMinutes) && walkMinutes >= 0;
  const hasKm = typeof distanceKm === "number" && Number.isFinite(distanceKm) && distanceKm >= 0;
  if (!hasMin && !hasKm) return null;

  const minPart = hasMin ? `${Math.max(1, Math.round(walkMinutes))} min` : null;
  const kmPart = hasKm
    ? distanceKm >= 10
      ? `${Math.round(distanceKm)} km`
      : `${distanceKm.toFixed(1)} km`
    : null;

  if (minPart && kmPart) return `${minPart} · ${kmPart}`;
  if (minPart) return `${minPart} walk`;
  return kmPart;
}

function UpNextPill({
  spot,
  dayLabel,
  distanceKm,
  walkMinutes,
  hillWarning,
  onSelect,
  onDismiss,
}: UpNextPillProps) {
  const walkBadge = formatWalkBadge(walkMinutes, distanceKm);

  return (
    <aside
      className="upnext-pill"
      role="region"
      aria-label={`Up next: ${spot.name}`}
      data-upnext-pill
      data-spot-id={spot.id}
    >
      <button
        type="button"
        className="upnext-main"
        data-upnext-fly
        onClick={() => onSelect(spot)}
        title={`Fly to ${spot.name}`}
      >
        <span className="upnext-icon" aria-hidden="true">
          <CatIcon cat={spot.cat} size={14} />
        </span>
        <span className="upnext-copy">
          <span className="upnext-kicker">
            Up next · {dayLabel}
            {spot.time ? ` · ${spot.time}` : ""}
          </span>
          <span className="upnext-name">{spot.name}</span>
          {(walkBadge || hillWarning) && (
            <span className="upnext-badges">
              {walkBadge && (
                <span className="upnext-badge" data-upnext-walk>
                  <Footprints size={11} strokeWidth={2.1} aria-hidden="true" />
                  <span>{walkBadge}</span>
                </span>
              )}
              {hillWarning && (
                <span className="upnext-badge upnext-badge-hill" data-upnext-hill>
                  <Mountain size={11} strokeWidth={2.1} aria-hidden="true" />
                  <span>{hillWarning}</span>
                </span>
              )}
            </span>
          )}
        </span>
      </button>

      <div className="upnext-actions">
        <button
          type="button"
          className="upnext-btn upnext-btn-fly"
          aria-label={`Fly to ${spot.name}`}
          title="Fly to spot"
          onClick={() => onSelect(spot)}
        >
          <Compass size={14} strokeWidth={2} />
          <span className="upnext-btn-label">Fly</span>
        </button>
        <a
          className="upnext-btn upnext-btn-maps"
          href={mapsUrl(spot)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Directions to ${spot.name} in Google Maps`}
          title="Open directions in Google Maps"
        >
          <Navigation size={14} strokeWidth={2} />
        </a>
        {onDismiss && (
          <button
            type="button"
            className="upnext-dismiss"
            aria-label="Dismiss Up Next"
            onClick={onDismiss}
          >
            <X size={13} strokeWidth={2.2} />
          </button>
        )}
      </div>
    </aside>
  );
}

export default memo(UpNextPill);
