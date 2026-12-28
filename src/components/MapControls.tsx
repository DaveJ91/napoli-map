import { memo, useState } from "react";
import { Compass, LocateFixed, MapPin, Minus, Plus, SunMedium } from "lucide-react";
import type { LightingMood } from "../coupleFeatures";
import { weatherLabel, type NaplesWeather } from "../pass6";

const MOOD_OPTIONS: [LightingMood, string][] = [
  ["morning", "Morning"],
  ["golden", "Golden"],
  ["evening", "Evening"],
];

type Props = {
  isGuest: boolean;
  mood: LightingMood;
  rainy: boolean;
  procida: boolean;
  weather: NaplesWeather | null;
  online: boolean;
  dropMode: boolean;
  is3D: boolean;
  gpsState: "off" | "locating" | "on";
  compassRef: React.RefObject<HTMLSpanElement | null>;
  onSelectMood: (m: LightingMood) => void;
  onSelectRainy: (next: boolean) => void;
  onToggleProcida: () => void;
  onToggleDropMode: () => void;
  onToggle3D: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetNorth: () => void;
  onToggleGps: () => void;
};

function MapControls({
  isGuest,
  mood,
  rainy,
  procida,
  weather,
  online,
  dropMode,
  is3D,
  gpsState,
  compassRef,
  onSelectMood,
  onSelectRainy,
  onToggleProcida,
  onToggleDropMode,
  onToggle3D,
  onZoomIn,
  onZoomOut,
  onResetNorth,
  onToggleGps,
}: Props) {
  const [atmoOpen, setAtmoOpen] = useState(false);

  return (
    <div className="controls" aria-label="Map controls">
      <div className="atmo-wrap">
        <button
          type="button"
          className={"ctl ctl-atmo" + (atmoOpen ? " is-active" : "")}
          data-atmo-toggle
          aria-expanded={atmoOpen}
          aria-label="Atmosphere: light, weather and Procida"
          title="Atmosphere"
          onClick={() => setAtmoOpen((v) => !v)}
        >
          <SunMedium size={18} strokeWidth={1.9} />
        </button>
        {atmoOpen && (
          <div className="atmo-pop" data-atmo-pop role="dialog" aria-label="Atmosphere">
            <span className="filters-label">Light</span>
            <div className="seg" role="group" aria-label="Time of day lighting">
              {MOOD_OPTIONS.map(([m, label]) => (
                <button key={m} type="button" className={mood === m ? "is-active" : ""} onClick={() => onSelectMood(m)}>
                  {label}
                </button>
              ))}
            </div>
            <span className="filters-label">Weather plan</span>
            <div className="seg" role="group" aria-label="Weather">
              <button type="button" className={!rainy ? "is-active" : ""} onClick={() => onSelectRainy(false)}>
                Sunny
              </button>
              <button type="button" className={rainy ? "is-active" : ""} onClick={() => onSelectRainy(true)}>
                Rainy
              </button>
            </div>
            <button
              type="button"
              className={"pill pill-sm pill-procida" + (procida ? " is-active" : "")}
              aria-pressed={procida}
              disabled={rainy}
              onClick={onToggleProcida}
            >
              Procida Detour
            </button>
          </div>
        )}
      </div>
      <span className="mood-toggle" role="group" aria-label="Time of day lighting">
        {MOOD_OPTIONS.map(([m, label]) => (
          <button
            key={m}
            type="button"
            className={"mood-opt mood-" + m + (mood === m ? " is-active" : "")}
            aria-pressed={mood === m}
            onClick={() => onSelectMood(m)}
          >
            {label}
          </button>
        ))}
      </span>
      <span className="weather-toggle" role="group" aria-label="Weather">
        <button type="button" className={"weather-opt" + (!rainy ? " is-active" : "")} aria-pressed={!rainy} onClick={() => onSelectRainy(false)}>
          <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
            <circle cx="8" cy="8" r="3.1" fill="currentColor" />
            <path d="M8 1.2v1.8M8 13v1.8M1.2 8H3M13 8h1.8M3.2 3.2l1.3 1.3M11.5 11.5l1.3 1.3M3.2 12.8l1.3-1.3M11.5 4.5l1.3-1.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <span>Sunny</span>
        </button>
        <button type="button" className={"weather-opt weather-rain" + (rainy ? " is-active" : "")} aria-pressed={rainy} onClick={() => onSelectRainy(true)}>
          <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
            <path d="M4.6 9.6a2.7 2.7 0 0 1 .3-5.3A3.6 3.6 0 0 1 11.8 5a2.4 2.4 0 0 1-.3 4.6Z" fill="currentColor" />
            <path d="M5.2 11.2 4.5 13M8 11.2l-.7 1.8M10.8 11.2l-.7 1.8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          <span>Rainy</span>
        </button>
        {weather && online && (
          <span className="weather-live" data-weather-live title="Live weather in Naples from Open-Meteo">
            {Math.round(weather.temp)}°C · {weatherLabel(weather.code)}
          </span>
        )}
      </span>
      {!isGuest && (
        <button
          type="button"
          className={"ctl ctl-drop" + (dropMode ? " is-active" : "")}
          aria-pressed={dropMode}
          aria-label="Drop a pin"
          title="Drop a pin (or long-press the map)"
          data-drop-pin
          onClick={onToggleDropMode}
        >
          <MapPin size={17} strokeWidth={2} />
          <Plus size={10} strokeWidth={3} className="ctl-drop-plus" />
        </button>
      )}
      <button type="button" className="ctl ctl-mode" onClick={onToggle3D} aria-label={is3D ? "Switch to 2D" : "Switch to 3D"}>
        {is3D ? "2D" : "3D"}
      </button>
      <div className="ctl-group">
        <button type="button" className="ctl" aria-label="Zoom in" onClick={onZoomIn}>
          <Plus size={18} strokeWidth={2} />
        </button>
        <button type="button" className="ctl" aria-label="Zoom out" onClick={onZoomOut}>
          <Minus size={18} strokeWidth={2} />
        </button>
      </div>
      <button type="button" className="ctl" aria-label="Reset north" onClick={onResetNorth}>
        <span ref={compassRef} style={{ display: "inline-flex", willChange: "transform" }}>
          <Compass size={19} strokeWidth={1.8} />
        </span>
      </button>
      <button
        type="button"
        className={"ctl ctl-gps" + (gpsState === "on" ? " is-active" : "") + (gpsState === "locating" ? " is-busy" : "")}
        aria-label={gpsState === "on" ? "Hide my location" : "Show my location"}
        onClick={onToggleGps}
      >
        <LocateFixed size={18} strokeWidth={1.9} />
      </button>
    </div>
  );
}

export default memo(MapControls);
