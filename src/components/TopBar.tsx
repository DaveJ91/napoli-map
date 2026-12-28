import { memo } from "react";
import { BookOpen, List, Search, SlidersHorizontal, Stamp, Trophy } from "lucide-react";
import type { SyncState } from "../hooks/useTripSync";
import type { NaplesWeather } from "../pass6";
import { CATS, PRESETS, SPOTS, TRIP_DAYS, type Cat, type Preset, type TripDay } from "../spots";
import { CatIcon, GuestAvatarIcon } from "./icons";

export type DrawerTab = "directory" | "journal" | "bookings" | "days";
export type DayFilter = "all" | TripDay;

type Props = {
  isGuest: boolean;
  weather: NaplesWeather | null;
  online: boolean;
  drawer: DrawerTab | null;
  hasActiveChips: boolean;
  filter: "All" | Cat;
  visitedCount: number;
  sync: SyncState;
  offlineReady: boolean;
  preset: string;
  dayFilter: DayFilter;
  procida: boolean;
  rainy: boolean;
  onToggleExplore: () => void;
  onToggleDrawerTab: (tab: DrawerTab) => void;
  onSelectFilter: (cat: "All" | Cat) => void;
  onSelectPreset: (p: Preset) => void;
  onSelectDay: (d: DayFilter) => void;
  onToggleProcida: () => void;
  onOpenSearch?: () => void;
};

export type TopBarProps = Props;

function TopBar({
  isGuest,
  weather,
  online,
  drawer,
  hasActiveChips,
  filter,
  visitedCount,
  sync,
  offlineReady,
  preset,
  dayFilter,
  procida,
  rainy,
  onToggleExplore,
  onToggleDrawerTab,
  onSelectFilter,
  onSelectPreset,
  onSelectDay,
  onToggleProcida,
  onOpenSearch,
}: Props) {
  return (
    <header className="topbar">
      <div className="brand">
        {isGuest ? (
          <GuestAvatarIcon size={44} className="brand-avatar brand-avatar-guest" />
        ) : (
          <img
            className="brand-avatar"
            src={import.meta.env.BASE_URL + "avatars/couple.jpg"}
            alt="David and Ale"
            width={44}
            height={44}
          />
        )}
        <div className="brand-text">
          <h1>Sogni di Napoli</h1>
          <p>
            <span className="brand-sub-desktop">
              {isGuest ? "Naples 3D Map & Guide" : "David & Ale · Fri 15 to Mon 18 Jan 2027"}
            </span>
            <span className="brand-sub-mobile">
              {isGuest ? "Naples 3D Guide" : "David & Ale · 15 to 18 Jan 2027"}
            </span>
          </p>
        </div>
        <div className="brand-actions">
          {weather && online && (
            <span className="brand-weather" data-weather-badge title="Live weather in Naples from Open-Meteo">
              {Math.round(weather.temp)}°
            </span>
          )}
          {onOpenSearch && (
            <button
              type="button"
              className="search-trigger-btn"
              data-search-trigger
              aria-label="Search spots and dishes"
              title="Search spots and dishes (/)"
              onClick={onOpenSearch}
            >
              <Search size={15} strokeWidth={2.1} aria-hidden="true" />
              <kbd className="search-kbd" aria-hidden="true">
                /
              </kbd>
            </button>
          )}
          <button
            type="button"
            className={"explore-btn" + (drawer ? " is-active" : "")}
            data-explore
            aria-expanded={!!drawer}
            onClick={onToggleExplore}
          >
            <SlidersHorizontal size={15} strokeWidth={2} />
            <span className="explore-label-desktop">Explore</span>
            <span className="explore-label-mobile">Filters</span>
            {hasActiveChips && <span className="explore-dot" aria-label="Filters active" />}
          </button>
          <button
            type="button"
            className={"icon-btn" + (drawer === "directory" ? " is-active" : "")}
            aria-label="Spot directory"
            onClick={() => onToggleDrawerTab("directory")}
          >
            <List size={18} strokeWidth={1.9} />
          </button>
          <button
            type="button"
            className={"icon-btn" + (drawer === "journal" ? " is-active" : "")}
            aria-label="Trip journal, champions, quests and walked routes"
            onClick={() => onToggleDrawerTab("journal")}
          >
            <Trophy size={18} strokeWidth={1.9} />
          </button>
          <button
            type="button"
            className={"icon-btn" + (drawer === "days" ? " is-active" : "")}
            aria-label="Opening days, Fri to Mon"
            onClick={() => onToggleDrawerTab("days")}
          >
            <BookOpen size={18} strokeWidth={1.9} />
          </button>
        </div>
      </div>

      <div className="pill-row" role="group" aria-label="Category filter">
        {CATS.map((c) => (
          <button
            key={c}
            type="button"
            className={"pill" + (filter === c ? " is-active" : "")}
            aria-pressed={filter === c}
            onClick={() => onSelectFilter(c)}
          >
            {c !== "All" && <CatIcon cat={c} size={13} />}
            <span>{c}</span>
          </button>
        ))}
        {!isGuest && (
          <span className="progress-chip" title="Spots stamped as visited">
            <Stamp size={13} strokeWidth={1.9} />
            {visitedCount} / {SPOTS.length}
          </span>
        )}
        {!isGuest && (
          <span
            className={"sync-dot sync-" + sync}
            data-sync={sync}
            role="status"
            title={
              (sync === "live" ? "Live sync on" : sync === "offline" ? "Offline, saved on this phone" : "Connecting live sync") +
              (offlineReady ? " · Offline ready" : "")
            }
            aria-label={
              sync === "live" ? "Live sync on" : sync === "offline" ? "Offline, saved on this phone" : "Connecting live sync"
            }
          />
        )}
      </div>

      <div className="pill-row hoods" role="group" aria-label="Neighbourhood">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={"pill pill-ghost" + (preset === p.id ? " is-active" : "")}
            onClick={() => onSelectPreset(p)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="pill-row days-row" role="group" aria-label="Itinerary day">
        <button
          type="button"
          className={"pill pill-day" + (dayFilter === "all" ? " is-active" : "")}
          aria-pressed={dayFilter === "all"}
          onClick={() => onSelectDay("all")}
        >
          All days
        </button>
        {TRIP_DAYS.map((d) => (
          <button
            key={d.id}
            type="button"
            className={"pill pill-day" + (dayFilter === d.id ? " is-active" : "")}
            aria-pressed={dayFilter === d.id}
            onClick={() => onSelectDay(d.id)}
          >
            {d.pill}
          </button>
        ))}
        <button
          type="button"
          className={"pill pill-day pill-procida" + (procida ? " is-active" : "")}
          aria-pressed={procida}
          disabled={rainy}
          data-procida-toggle
          title={rainy ? "Sunny Sunday only, hydrofoils skip rough seas" : "Sunny Sunday alternate: Procida island detour"}
          onClick={onToggleProcida}
        >
          <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
            <path d="M1.5 11.2c1.6 0 1.6-1.2 3.2-1.2s1.6 1.2 3.3 1.2 1.6-1.2 3.3-1.2 1.6 1.2 3.2 1.2" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            <path d="M3.4 8.6 4.6 4h6.8l1.2 4.6Z" fill="currentColor" opacity="0.9" />
            <path d="M6.2 4V2.2h3.6V4" fill="none" stroke="currentColor" strokeWidth="1.2" />
          </svg>
          <span>Procida Detour</span>
        </button>
      </div>
    </header>
  );
}

export default memo(TopBar);
