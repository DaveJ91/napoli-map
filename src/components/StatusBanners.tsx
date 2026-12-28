import { memo } from "react";
import { MapPin, Sunset, X } from "lucide-react";
import { PROCIDA_STOPS } from "../map/routeOverlay";
import { formatDistance, walkMinutes } from "../pass6";
import { TRIP_DAYS, type Spot } from "../spots";
import type { DayFilter } from "./TopBar";

type NearestInfo = {
  nearest: { item: Spot; metres: number } | null;
  nextDay: { item: Spot; metres: number } | null;
};

type WeatherChip = { id: "rain" | "clear"; text: string };

type Props = {
  dropMode: boolean;
  onCancelDrop: () => void;
  showGpsPill: boolean;
  nearestInfo: NearestInfo | null;
  dayFilter: DayFilter;
  onFlyToGpsTarget: (id: string) => void;
  weatherChip: WeatherChip | null;
  weatherChipDismissed: string | null;
  onAcceptWeatherChip: (id: "rain" | "clear") => void;
  onDismissWeatherChip: (id: "rain" | "clear") => void;
  procida: boolean;
  onCloseProcida: () => void;
  onJumpProcida: (id: string) => void;
  rainy: boolean;
  sunsetText: string;
};

function StatusBanners({
  dropMode,
  onCancelDrop,
  showGpsPill,
  nearestInfo,
  dayFilter,
  onFlyToGpsTarget,
  weatherChip,
  weatherChipDismissed,
  onAcceptWeatherChip,
  onDismissWeatherChip,
  procida,
  onCloseProcida,
  onJumpProcida,
  rainy,
  sunsetText,
}: Props) {
  const showWeatherChip = !!weatherChip && weatherChipDismissed !== weatherChip.id && !dropMode;
  const hasBanners = rainy || procida || dayFilter === "sat" || dayFilter === "sun" || showWeatherChip;

  return (
    <>
      {dropMode && (
        <div className="drop-banner" role="status" data-drop-banner>
          <MapPin size={14} strokeWidth={2} />
          <span>Tap anywhere on the map to drop a pin</span>
          <button type="button" className="drop-cancel" onClick={onCancelDrop}>
            Cancel
          </button>
        </div>
      )}

      {showGpsPill && nearestInfo && (
        <div className="gps-pill" role="status" data-gps-pill>
          <span className="gps-pill-dot" aria-hidden="true" />
          {nearestInfo.nearest ? (
            <button type="button" className="gps-pill-main" data-gps-nearest onClick={() => onFlyToGpsTarget(nearestInfo.nearest!.item.id)}>
              <span className="gps-pill-kicker">Nearest spot right now</span>
              <span className="gps-pill-name">
                {nearestInfo.nearest.item.name}
                <span className="gps-pill-eta">
                  {" "}· {formatDistance(nearestInfo.nearest.metres)} · {walkMinutes(nearestInfo.nearest.metres)} min walk
                </span>
              </span>
            </button>
          ) : (
            <span className="gps-pill-main">Every spot is stamped. Bravi!</span>
          )}
          {nearestInfo.nextDay && nearestInfo.nextDay.item.id !== nearestInfo.nearest?.item.id && (
            <button type="button" className="gps-pill-next" data-gps-next onClick={() => onFlyToGpsTarget(nearestInfo.nextDay!.item.id)}>
              Next on {TRIP_DAYS.find((d) => d.id === dayFilter)?.pill}: {nearestInfo.nextDay.item.name} · {walkMinutes(nearestInfo.nextDay.metres)} min walk
            </button>
          )}
        </div>
      )}

      {hasBanners && (
        <div className="status-banners">
          {showWeatherChip && weatherChip && (
            <div className="weather-chip" role="status" data-weather-chip={weatherChip.id}>
              <button type="button" className="weather-chip-action" onClick={() => onAcceptWeatherChip(weatherChip.id)}>
                {weatherChip.text}
              </button>
              <button
                type="button"
                className="weather-chip-x"
                aria-label="Dismiss suggestion"
                onClick={() => onDismissWeatherChip(weatherChip.id)}
              >
                <X size={13} strokeWidth={2.2} />
              </button>
            </div>
          )}
          {procida && (
            <div className="procida-banner" role="status" data-procida-banner>
              <div className="procida-banner-head">
                <span className="procida-kicker">Procida detour · Sunny Sunday</span>
                <span className="procida-fare">Hydrofoil €17.40 each way · 30 to 40 min</span>
                <button type="button" className="procida-close" aria-label="Close Procida detour" onClick={onCloseProcida}>
                  <X size={14} strokeWidth={2.2} />
                </button>
              </div>
              <div className="procida-steps">
                {PROCIDA_STOPS.map((st, i) => (
                  <span key={st.time} className="procida-step-wrap">
                    {i > 0 && <span className="procida-arrow" aria-hidden="true">→</span>}
                    <button
                      type="button"
                      className="procida-step"
                      data-procida-step={st.time}
                      title={st.label}
                      onClick={() => onJumpProcida(st.id)}
                    >
                      <span className="procida-time">{st.time}</span>
                      <span className="procida-label">{st.label}</span>
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
          {rainy && (
            <div className="rain-banner" role="status">
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                <path d="M8 1.6C8 1.6 3.4 7 3.4 9.9a4.6 4.6 0 0 0 9.2 0C12.6 7 8 1.6 8 1.6Z" fill="currentColor" />
              </svg>
              <span>Rainy plan active: Vesuvius swapped, Napoli Sotterranea &amp; indoor spots highlighted</span>
            </div>
          )}
          {(dayFilter === "sat" || dayFilter === "sun") && (
            <div className="sunset-banner" role="status">
              <Sunset size={14} strokeWidth={2} />
              <span>
                {dayFilter === "sat" ? "Castel dell'Ovo sunset walk" : "Castel Sant'Elmo sunset"} · {sunsetText}
              </span>
            </div>
          )}
        </div>
      )}
    </>
  );
}

export default memo(StatusBanners);
