import { lazy, memo, Suspense, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  Footprints,
  Link2,
  Mountain,
  Plus,
  SlidersHorizontal,
  Stamp,
  Ticket,
  TrainFront,
  WifiOff,
  X,
} from "lucide-react";
import { bookedCount, type BookingState } from "../bookings";
import type { CipherKey, CipherState } from "../cipher";
import type { LightingMood, Player, QuestId, QuestState, SpotRecord, WalkRoute } from "../coupleFeatures";
import type { GuideKind } from "../GuideModal";
import type { LoggedCategory, LoggedPlace } from "../loggedPlaces";
import type { OpenStatus, RightNowPick } from "../openingHours";
import { CATS, OPENING_NOTES, PRESETS, SPOT_BY_ID, SPOTS, TRIP_DAYS, dayBadge, type Cat, type Preset, type Spot, type TripDay } from "../spots";
import { computeDayWalkSummary } from "../map/walkingRoutes";
import type { VitalEntry, VitalsMap } from "../vitals";
import { CatIcon } from "./icons";
import type { DayFilter, DrawerTab } from "./TopBar";

const BookingsTab = lazy(() => import("../BookingsTab"));
const GamePanel = lazy(() => import("../GamePanel"));
const JournalTab = lazy(() => import("../JournalTab"));
const RunsToursPanel = lazy(() => import("../RunsToursPanel"));

export type LayerToggles = {
  stories: boolean;
  shops: boolean;
  runParks: boolean;
  novelties: boolean;
  cosy: boolean;
  viewpoints: boolean;
  curiosities: boolean;
  dioramas: boolean;
  protein: boolean;
};

type VisitFilter = "all" | "todo" | "done";

const LAYER_ITEMS: { key: keyof LayerToggles; dataAttr: string; label: string }[] = [
  { key: "stories", dataAttr: "data-toggle-stories", label: "✦ Naples Stories (7)" },
  { key: "shops", dataAttr: "data-toggle-shops", label: "Galleries & Shops (4)" },
  { key: "runParks", dataAttr: "data-toggle-parks", label: "Runs & Parks (3)" },
  { key: "novelties", dataAttr: "data-toggle-novelties", label: "Local Novelties (6)" },
  { key: "cosy", dataAttr: "data-toggle-cosy", label: "Cosy January (6)" },
  { key: "viewpoints", dataAttr: "data-toggle-viewpoints", label: "Viewpoints & Selfies (6)" },
  { key: "curiosities", dataAttr: "data-toggle-curiosities", label: "Bookshops & Curiosities (8)" },
  { key: "dioramas", dataAttr: "data-toggle-dioramas", label: "Dioramas & Models (3)" },
  { key: "protein", dataAttr: "data-toggle-protein", label: "Protein & Fitness (4)" },
];

type Props = {
  drawer: DrawerTab;
  isGuest: boolean;
  online: boolean;
  swReady: boolean;
  offlineLabel: string | null;
  hasActiveChips: boolean;
  visitedCount: number;
  visited: Record<string, boolean>;
  openStatusMap: Record<string, OpenStatus>;
  rightNowData: { nearLabel: string; picks: RightNowPick[] };
  preset: string;
  dayFilter: DayFilter;
  dayStops: Spot[];
  procida: boolean;
  rainy: boolean;
  mood: LightingMood;
  is3D: boolean;
  dropMode: boolean;
  showPerfHud: boolean;
  guestLinkCopied: boolean;
  layers: LayerToggles;
  bookings: BookingState;
  player: Player;
  records: Record<string, SpotRecord>;
  quests: QuestState;
  routes: Partial<Record<Player, WalkRoute>>;
  showRoutes: boolean;
  vitals: VitalsMap;
  cipher: CipherState;
  activeRunIds: string[];
  journalSubTab: "game" | "journal" | "runs";
  loggedPlaces: LoggedPlace[];
  logFocusSignal: number;
  plannedDay: (id: string) => TripDay | undefined;
  onClose: () => void;
  onSelectTab: (tab: DrawerTab) => void;
  onSelectFilter: (cat: "All" | Cat) => void;
  onSelectPreset: (p: Preset) => void;
  onSelectDay: (d: DayFilter) => void;
  onToggleProcida: () => void;
  onSelectRainy: (next: boolean) => void;
  onSelectMood: (m: LightingMood) => void;
  onToggleLayer: (key: keyof LayerToggles) => void;
  onToggle3D: () => void;
  onToggleDropMode: () => void;
  onTogglePerfHud: () => void;
  onResetNorth: () => void;
  onCopyGuestLink: () => void;
  onOpenSpot: (id: string) => void;
  onOpenLogPlace: () => void;
  onOpenGuide: (kind: GuideKind) => void;
  onOpenCheatSheet: () => void;
  onOpenRuns: () => void;
  onOpenWrapped: () => void;
  onSaveBooking: (spotId: string, patch: { booked?: boolean; ref?: string; note?: string }) => void;
  onPlayerChange: (p: Player) => void;
  onToggleQuest: (id: QuestId) => void;
  onToggleShowRoutes: () => void;
  onUploadRoute: (p: Player, route: WalkRoute) => void;
  onClearRoute: (p: Player) => void;
  onSaveVital: (entry: VitalEntry) => void;
  onSolveClue: (key: CipherKey) => void;
  onSaveSecretNote: (note: string) => void;
  onToggleRun: (id: string) => void;
  onFlyTo: (lng: number, lat: number, spotId?: string) => void;
  onJournalSubTabChange: (tab: "game" | "journal" | "runs") => void;
  onSaveLogged: (p: { name: string; note?: string; category?: LoggedCategory; rating?: number }) => void;
  onDeleteLogged: (id: string) => void;
  onToast: (msg: string) => void;
};

function ExploreDrawer({
  drawer,
  isGuest,
  online,
  swReady,
  offlineLabel,
  hasActiveChips,
  visitedCount,
  visited,
  openStatusMap,
  rightNowData,
  preset,
  dayFilter,
  dayStops,
  procida,
  rainy,
  mood,
  is3D,
  dropMode,
  showPerfHud,
  guestLinkCopied,
  layers,
  bookings,
  player,
  records,
  quests,
  routes,
  showRoutes,
  vitals,
  cipher,
  activeRunIds,
  journalSubTab,
  loggedPlaces,
  logFocusSignal,
  plannedDay,
  onClose,
  onSelectTab,
  onSelectFilter,
  onSelectPreset,
  onSelectDay,
  onToggleProcida,
  onSelectRainy,
  onSelectMood,
  onToggleLayer,
  onToggle3D,
  onToggleDropMode,
  onTogglePerfHud,
  onResetNorth,
  onCopyGuestLink,
  onOpenSpot,
  onOpenLogPlace,
  onOpenGuide,
  onOpenCheatSheet,
  onOpenRuns,
  onOpenWrapped,
  onSaveBooking,
  onPlayerChange,
  onToggleQuest,
  onToggleShowRoutes,
  onUploadRoute,
  onClearRoute,
  onSaveVital,
  onSolveClue,
  onSaveSecretNote,
  onToggleRun,
  onFlyTo,
  onJournalSubTabChange,
  onSaveLogged,
  onDeleteLogged,
  onToast,
}: Props) {
  const [drawerSnap, setDrawerSnap] = useState<"peek" | "full">("full");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [rightNowOpen, setRightNowOpen] = useState(false);
  const [dirCat, setDirCat] = useState<"All" | Cat>("All");
  const [visitFilter, setVisitFilter] = useState<VisitFilter>("all");
  const drawerDragRef = useRef<number | null>(null);

  const dirSpots = useMemo(
    () =>
      SPOTS.filter((s) => dirCat === "All" || s.cat === dirCat).filter((s) =>
        visitFilter === "all" ? true : visitFilter === "done" ? !!visited[s.id] : !visited[s.id],
      ),
    [dirCat, visitFilter, visited],
  );

  const dayWalkSummary = useMemo(
    () => (dayFilter !== "all" ? computeDayWalkSummary(dayStops) : null),
    [dayFilter, dayStops],
  );

  const tabs: [DrawerTab, string][] = isGuest
    ? [
        ["directory", "Spots"],
        ["journal", "Guide"],
        ["days", "Hours"],
      ]
    : [
        ["directory", "Spots"],
        ["journal", "Journal"],
        ["bookings", "Bookings"],
        ["days", "Hours"],
      ];

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <section className={"drawer" + (drawerSnap === "peek" ? " is-peek" : "")} aria-label="Spot directory">
        <div
          className="drawer-grip"
          aria-label="Drag to resize sheet"
          onClick={() => setDrawerSnap((s) => (s === "peek" ? "full" : "peek"))}
          onPointerDown={(e) => {
            drawerDragRef.current = e.clientY;
            (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
          }}
          onPointerUp={(e) => {
            if (drawerDragRef.current == null) return;
            const dy = e.clientY - drawerDragRef.current;
            drawerDragRef.current = null;
            if (dy > 55) setDrawerSnap("peek");
            else if (dy < -40) setDrawerSnap("full");
          }}
          onPointerCancel={() => {
            drawerDragRef.current = null;
          }}
        />
        <div className="drawer-head">
          <div className="tabs" role="tablist">
            {tabs.map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={drawer === id}
                className={"tab" + (drawer === id ? " is-active" : "")}
                onClick={() => onSelectTab(id)}
              >
                {label}
                {id === "bookings" && (
                  <span className="tab-count" aria-label={bookedCount(bookings) + " of 6 booked"}>
                    {bookedCount(bookings)}/6
                  </span>
                )}
              </button>
            ))}
          </div>
          <button type="button" className="card-close in-flow" aria-label="Close directory" onClick={onClose}>
            <X size={17} strokeWidth={2} />
          </button>
        </div>
        <div className="drawer-tools">
          <button
            type="button"
            className={"drawer-tool drawer-tool-now" + (rightNowOpen ? " is-active" : "")}
            data-right-now-toggle
            aria-expanded={rightNowOpen}
            onClick={() => {
              onSelectTab("directory");
              setRightNowOpen((v) => !v);
            }}
            title="Top 3 open spots nearby right now"
          >
            <Compass size={14} strokeWidth={2.1} />
            <span>Right Now</span>
          </button>
          {!isGuest && (
            <button type="button" className="drawer-tool" data-open-log onClick={onOpenLogPlace} title="Log a place">
              <Plus size={14} strokeWidth={2.2} />
              <span>Log a place</span>
            </button>
          )}
          <button type="button" className="drawer-tool" data-open-logistics onClick={() => onOpenGuide("logistics")} title="Logistics">
            <TrainFront size={14} strokeWidth={2} />
            <span>Logistics</span>
          </button>
          <button type="button" className="drawer-tool" data-open-shows onClick={() => onOpenGuide("shows")} title="Shows and festivals">
            <Ticket size={14} strokeWidth={2} />
            <span>Shows</span>
          </button>
          <button type="button" className="drawer-tool" data-open-cheatsheet onClick={onOpenCheatSheet} title="Pocket Neapolitan cheat sheet">
            <BookOpen size={14} strokeWidth={2} />
            <span>Cheat Sheet</span>
          </button>
          <button type="button" className="drawer-tool" data-open-runs onClick={onOpenRuns} title="Running routes and tours">
            <Footprints size={14} strokeWidth={2} />
            <span>Runs &amp; Tours</span>
          </button>
          {!isGuest && (
            <button type="button" className="drawer-tool" data-open-wrapped onClick={onOpenWrapped} title="Napoli Wrapped keepsake">
              <Stamp size={14} strokeWidth={2} />
              <span>Wrapped</span>
            </button>
          )}
        </div>
        {(!online || swReady) && (
          <div className="drawer-status">
            <span
              className={"offline-pill" + (!online ? " is-offline" : " is-ready")}
              data-offline-status={!online ? "offline" : "ready"}
              title={!online ? "Working from cached trip data" : "App shell and viewed photos cached for offline use"}
            >
              {!online ? <WifiOff size={12} strokeWidth={2.1} /> : <span className="offline-dot" aria-hidden="true" />}
              <span>{!online ? "Offline mode" : "Offline capable"}</span>
            </span>
          </div>
        )}

        {drawer === "directory" && (
          <div className={"filters-panel" + (filtersOpen ? " is-open" : "")} data-filters-panel>
            <button
              type="button"
              className="filters-toggle"
              data-filters-toggle
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((v) => !v)}
            >
              <SlidersHorizontal size={14} strokeWidth={2} />
              <span>Filters &amp; Modes</span>
              {hasActiveChips && <span className="explore-dot" />}
              <ChevronDown size={15} strokeWidth={2} className="filters-chev" />
            </button>
            {filtersOpen && (
              <div className="filters-body">
                <div className="filters-group">
                  <span className="filters-label">Neighbourhood</span>
                  <div className="pill-row" role="group" aria-label="Neighbourhood">
                    {PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className={"pill pill-sm pill-ghost" + (preset === p.id ? " is-active" : "")}
                        onClick={() => onSelectPreset(p)}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="filters-group">
                  <span className="filters-label">Day</span>
                  <div className="pill-row" role="group" aria-label="Itinerary day">
                    <button type="button" className={"pill pill-sm pill-day" + (dayFilter === "all" ? " is-active" : "")} onClick={() => onSelectDay("all")}>
                      All days
                    </button>
                    {TRIP_DAYS.map((d) => (
                      <button key={d.id} type="button" className={"pill pill-sm pill-day" + (dayFilter === d.id ? " is-active" : "")} onClick={() => onSelectDay(d.id)}>
                        {d.pill}
                      </button>
                    ))}
                    <button
                      type="button"
                      className={"pill pill-sm pill-day pill-procida" + (procida ? " is-active" : "")}
                      aria-pressed={procida}
                      disabled={rainy}
                      onClick={onToggleProcida}
                    >
                      <span>Procida Detour</span>
                    </button>
                  </div>
                </div>
                <div className="filters-group">
                  <span className="filters-label">Weather plan</span>
                  <div className="seg" role="group" aria-label="Weather">
                    <button type="button" className={!rainy ? "is-active" : ""} onClick={() => onSelectRainy(false)}>
                      Sunny
                    </button>
                    <button type="button" className={rainy ? "is-active" : ""} onClick={() => onSelectRainy(true)}>
                      Rainy
                    </button>
                  </div>
                </div>
                <div className="filters-group">
                  <span className="filters-label">Light</span>
                  <div className="seg" role="group" aria-label="Time of day lighting">
                    {(
                      [
                        ["morning", "Morning"],
                        ["golden", "Golden"],
                        ["evening", "Evening"],
                      ] as [LightingMood, string][]
                    ).map(([m, label]) => (
                      <button key={m} type="button" className={mood === m ? "is-active" : ""} onClick={() => onSelectMood(m)}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="filters-group">
                  <span className="filters-label">Optional map layers</span>
                  <div className="pill-row" role="group" aria-label="Optional map layers">
                    {LAYER_ITEMS.map(({ key, dataAttr, label }) => (
                      <button
                        key={key}
                        type="button"
                        className={"pill pill-sm" + (layers[key] ? " is-active" : "")}
                        aria-pressed={layers[key]}
                        {...{ [dataAttr]: "" }}
                        onClick={() => onToggleLayer(key)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="filters-group filters-actions">
                  <button type="button" className="pill pill-sm" onClick={onToggle3D}>
                    {is3D ? "Switch to 2D" : "Switch to 3D"}
                  </button>
                  {!isGuest && (
                    <button
                      type="button"
                      className={"pill pill-sm" + (dropMode ? " is-active" : "")}
                      onClick={() => {
                        onToggleDropMode();
                        onClose();
                      }}
                    >
                      + Drop pin
                    </button>
                  )}
                  <button type="button" className="pill pill-sm" onClick={onResetNorth}>
                    Reset north
                  </button>
                  <button
                    type="button"
                    className={"pill pill-sm" + (showPerfHud ? " is-active" : "")}
                    aria-pressed={showPerfHud}
                    data-toggle-perf-hud
                    onClick={onTogglePerfHud}
                  >
                    {showPerfHud ? "Hide FPS HUD" : "Show FPS HUD"}
                  </button>
                  {!isGuest && (
                    <button
                      type="button"
                      className={"pill pill-sm" + (guestLinkCopied ? " is-active" : "")}
                      data-copy-guest-link
                      onClick={onCopyGuestLink}
                    >
                      <Link2 size={13} strokeWidth={2} />
                      <span>{guestLinkCopied ? "Copied!" : "Copy guest link"}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {drawer === "directory" ? (
          <>
            <div className="drawer-progress">
              <div className="drawer-progress-text">
                <span className="big">
                  {visitedCount} / {SPOTS.length}
                </span>{" "}
                stamped
              </div>
              <div className="bar">
                <div className="bar-fill" style={{ width: `${(visitedCount / SPOTS.length) * 100}%` }} />
              </div>
            </div>
            <div className="pill-row drawer-filters" role="group" aria-label="Category filter">
              {CATS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={"pill pill-sm" + (dirCat === c ? " is-active" : "")}
                  aria-pressed={dirCat === c}
                  data-cat-pill={c.toLowerCase()}
                  onClick={() => {
                    setDirCat(c);
                    onSelectFilter(c);
                  }}
                >
                  {c !== "All" && <CatIcon cat={c} size={13} />}
                  <span>{c}</span>
                </button>
              ))}
            </div>
            <div className="seg" role="group" aria-label="Visited filter">
              {(
                [
                  ["all", "All"],
                  ["todo", "Not yet"],
                  ["done", "Stamped"],
                ] as [VisitFilter, string][]
              ).map(([k, label]) => (
                <button key={k} type="button" className={visitFilter === k ? "is-active" : ""} onClick={() => setVisitFilter(k)}>
                  {label}
                </button>
              ))}
            </div>
            {rightNowOpen && (
              <section className="right-now-panel" data-right-now-panel aria-label="Open nearby right now">
                <div className="right-now-head">
                  <div>
                    <strong>Open right now</strong>
                    <span className="right-now-near">
                      {rightNowData.nearLabel}
                      {rainy ? " · Rainy picks boosted" : ""}
                    </span>
                  </div>
                  <button type="button" className="pill pill-sm pill-ghost right-now-hide" onClick={() => setRightNowOpen(false)}>
                    Hide
                  </button>
                </div>
                {rightNowData.picks.length > 0 ? (
                  <ul className="right-now-list">
                    {rightNowData.picks.map((pick) => (
                      <li key={pick.spot.id}>
                        <button
                          type="button"
                          className="right-now-row"
                          data-right-now-pick={pick.spot.id}
                          onClick={() => onOpenSpot(pick.spot.id)}
                        >
                          <span className="right-now-main">
                            <span className="right-now-name">{pick.spot.name}</span>
                            <span className="right-now-sub">
                              {pick.spot.cat} · {pick.distanceLabel}
                              {pick.indoorNote ? " · " + pick.indoorNote : ""}
                            </span>
                          </span>
                          <span className={"open-pill open-pill-sm is-" + pick.status.state}>{pick.status.label}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="right-now-empty">Everything with known hours is closed right now. Check back in the morning.</p>
                )}
              </section>
            )}
            <ul className="spot-list">
              {dirSpots.map((s) => {
                const openSt = openStatusMap[s.id];
                const day = plannedDay(s.id);
                return (
                  <li key={s.id}>
                    <button type="button" className={"spot-row" + (visited[s.id] ? " is-visited" : "")} onClick={() => onOpenSpot(s.id)}>
                      <span className={"row-mark" + (visited[s.id] ? " is-done" : "")}>
                        {visited[s.id] ? <Check size={13} strokeWidth={2.6} /> : <CatIcon cat={s.cat} size={14} />}
                      </span>
                      <span className="row-main">
                        <span className="row-name">{s.name}</span>
                        <span className="row-sub">
                          {s.address.toLowerCase().includes(s.area.toLowerCase()) ? s.address : `${s.address} · ${s.area}`}
                        </span>
                      </span>
                      <span className="row-meta">
                        {openSt && (
                          <span className={"open-pill open-pill-sm is-" + openSt.state} data-open-status={openSt.state}>
                            {openSt.todayClosed ? "Closed today" : openSt.label}
                          </span>
                        )}
                        {day && <span className="day-badge day-badge-sm">{dayBadge(day).replace(" Jan", "")}</span>}
                        {s.time && day && <span className="time-chip time-chip-sm">{s.time}</span>}
                        {s.rainyBackup && <span className="badge badge-sm">Rainy backup</span>}
                        {s.caveat && <span className="badge badge-sm">{s.caveat}</span>}
                      </span>
                      <ChevronRight size={16} className="row-chev" />
                    </button>
                  </li>
                );
              })}
              {dirSpots.length === 0 && <li className="empty">Nothing here yet.</li>}
            </ul>
          </>
        ) : drawer === "bookings" ? (
          <Suspense fallback={<div className="drawer-loading">Loading…</div>}>
            <BookingsTab
              bookings={bookings}
              onToggle={(id, booked) => onSaveBooking(id, { booked })}
              onSaveRef={(id, ref, note) => onSaveBooking(id, { ref, note })}
              onShowOnMap={onOpenSpot}
              offlineLabel={offlineLabel}
            />
          </Suspense>
        ) : drawer === "journal" && isGuest ? (
          <Suspense fallback={<div className="drawer-loading">Loading…</div>}>
            <RunsToursPanel
              activeRunIds={activeRunIds}
              onToggleRun={onToggleRun}
              showRunParks={layers.runParks}
              onToggleRunParks={() => onToggleLayer("runParks")}
              onFlyTo={onFlyTo}
            />
          </Suspense>
        ) : drawer === "journal" ? (
          journalSubTab === "game" ? (
            <div className="journal">
              <div className="seg journal-subtabs" role="tablist" aria-label="Journal sections">
                <button type="button" role="tab" aria-selected={true} className="is-active" data-journal-subtab="game" onClick={() => onJournalSubTabChange("game")}>
                  Game &amp; Vitals
                </button>
                <button type="button" role="tab" aria-selected={false} data-journal-subtab="journal" onClick={() => onJournalSubTabChange("journal")}>
                  Journal &amp; Log
                </button>
                <button type="button" role="tab" aria-selected={false} data-journal-subtab="runs" onClick={() => onJournalSubTabChange("runs")}>
                  Runs &amp; Tours
                </button>
              </div>
              <Suspense fallback={<div className="drawer-loading">Loading…</div>}>
                <GamePanel
                  player={player}
                  onPlayerChange={onPlayerChange}
                  visited={visited}
                  records={records}
                  quests={quests}
                  onToggleQuest={onToggleQuest}
                  vitals={vitals}
                  onSaveVital={onSaveVital}
                  cipher={cipher}
                  onSolveClue={onSolveClue}
                  onSaveSecretNote={onSaveSecretNote}
                  onOpenSpot={onOpenSpot}
                  onToast={onToast}
                />
              </Suspense>
            </div>
          ) : journalSubTab === "runs" ? (
            <div className="journal">
              <div className="seg journal-subtabs" role="tablist" aria-label="Journal sections">
                <button type="button" role="tab" aria-selected={false} data-journal-subtab="game" onClick={() => onJournalSubTabChange("game")}>
                  Game &amp; Vitals
                </button>
                <button type="button" role="tab" aria-selected={false} data-journal-subtab="journal" onClick={() => onJournalSubTabChange("journal")}>
                  Journal &amp; Log
                </button>
                <button type="button" role="tab" aria-selected={true} className="is-active" data-journal-subtab="runs" onClick={() => onJournalSubTabChange("runs")}>
                  Runs &amp; Tours
                </button>
              </div>
              <Suspense fallback={<div className="drawer-loading">Loading…</div>}>
                <RunsToursPanel
                  activeRunIds={activeRunIds}
                  onToggleRun={onToggleRun}
                  showRunParks={layers.runParks}
                  onToggleRunParks={() => onToggleLayer("runParks")}
                  onFlyTo={onFlyTo}
                />
              </Suspense>
            </div>
          ) : (
            <Suspense fallback={<div className="drawer-loading">Loading…</div>}>
              <JournalTab
                player={player}
                onPlayerChange={onPlayerChange}
                records={records}
                quests={quests}
                onToggleQuest={onToggleQuest}
                routes={routes}
                showRoutes={showRoutes}
                onToggleShowRoutes={onToggleShowRoutes}
                onUploadRoute={onUploadRoute}
                onClearRoute={onClearRoute}
                onOpenSpot={onOpenSpot}
                onError={onToast}
                visited={visited}
                vitals={vitals}
                onSaveVital={onSaveVital}
                cipher={cipher}
                onSolveClue={onSolveClue}
                onSaveSecretNote={onSaveSecretNote}
                activeRunIds={activeRunIds}
                onToggleRun={onToggleRun}
                showRunParks={layers.runParks}
                onToggleRunParks={() => onToggleLayer("runParks")}
                onFlyTo={onFlyTo}
                subTab={journalSubTab}
                onSubTabChange={onJournalSubTabChange}
                loggedPlaces={loggedPlaces}
                onSaveLogged={onSaveLogged}
                onDeleteLogged={onDeleteLogged}
                logFocusSignal={logFocusSignal}
              />
            </Suspense>
          )
        ) : (
          <div className="days">
            {dayFilter !== "all" && dayWalkSummary && (
              <section className="right-now-panel" data-day-walk-summary aria-label="Street walking summary">
                <div className="right-now-head">
                  <div>
                    <strong>
                      {TRIP_DAYS.find((d) => d.id === dayFilter)?.badge ?? dayFilter} walking route
                    </strong>
                    <span className="right-now-near">
                      {dayStops.length} {dayStops.length === 1 ? "stop" : "stops"}
                      {dayWalkSummary.legs.length > 0
                        ? ` · ${dayWalkSummary.totalKm.toFixed(1)} km · ~${dayWalkSummary.totalMinutes} min walking`
                        : " · Single stop planned"}
                    </span>
                  </div>
                </div>
                {dayWalkSummary.legs.length > 0 && (
                  <div className="upnext-badges">
                    <span className="upnext-badge" data-day-walk-distance>
                      <Footprints size={11} strokeWidth={2.1} aria-hidden="true" />
                      <span>
                        {dayWalkSummary.totalKm.toFixed(1)} km · {dayWalkSummary.totalMinutes} min walk
                      </span>
                    </span>
                  </div>
                )}
                {dayWalkSummary.hillWarnings.map((tip) => (
                  <p
                    key={tip}
                    className="card-elevation"
                    data-day-walk-hill
                    style={{ marginTop: 8, marginBottom: 0, borderRadius: 10 }}
                  >
                    <Mountain size={13} strokeWidth={2} aria-hidden="true" />
                    <span>{tip}</span>
                  </p>
                ))}
              </section>
            )}
            <h2>Opening days, Fri 15 to Mon 18 Jan</h2>
            <p className="days-intro">What the listings say for the four trip days. Worth a quick check before heading out.</p>
            <ul className="days-list">
              {OPENING_NOTES.map((n) => {
                const s = SPOT_BY_ID.get(n.spotId);
                return (
                  <li key={n.spotId}>
                    <button type="button" className="day-row" onClick={() => onOpenSpot(n.spotId)}>
                      <span className="day-name">
                        {s && <CatIcon cat={s.cat} size={14} />}
                        {n.name}
                        {visited[n.spotId] && <span className="stamp-mini">Visited</span>}
                      </span>
                      <span className="day-note">{n.note}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="days-foot">
              Cappella Sansevero requires a booking, and online tickets open 60 days ahead, so a slot for the trip can be booked now.
            </p>
          </div>
        )}
      </section>
    </>
  );
}

export default memo(ExploreDrawer);
