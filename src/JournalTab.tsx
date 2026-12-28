import { useEffect, useRef, useState } from "react";
import GamePanel from "./GamePanel";
import RunsToursPanel from "./RunsToursPanel";
import type { VitalEntry, VitalsMap } from "./vitals";
import type { TripDay } from "./spots";
import type { CipherKey, CipherState } from "./NapoliCipher";
import { Check, ChevronRight, Eye, EyeOff, Footprints, Trash2, Trophy, Upload } from "lucide-react";
import { SPOTS } from "./spots";
import LogPlaceForm from "./LogPlaceForm";
import type { LoggedCategory, LoggedPlace } from "./loggedPlaces";
import {
  computeChampions,
  MINI_QUESTS,
  parseGpx,
  playerAvatar,
  playerLabel,
  type ChampionEntry,
  type Player,
  type QuestId,
  type QuestState,
  type SpotRecord,
  type WalkRoute,
} from "./coupleFeatures";

type Props = {
  player: Player;
  onPlayerChange: (p: Player) => void;
  records: Record<string, SpotRecord>;
  quests: QuestState;
  onToggleQuest: (id: QuestId) => void;
  routes: Partial<Record<Player, WalkRoute>>;
  showRoutes: boolean;
  onToggleShowRoutes: () => void;
  onUploadRoute: (p: Player, route: WalkRoute) => void;
  onClearRoute: (p: Player) => void;
  onOpenSpot: (id: string) => void;
  onError: (msg: string) => void;
  visited: Record<string, boolean>;
  vitals: VitalsMap;
  onSaveVital: (entry: VitalEntry) => void;
  onQuickAddProtein: (base: VitalEntry, grams: number) => void;
  onRemoveProtein: (day: TripDay, who: Player, itemId: string) => void;
  cipher: CipherState;
  onSolveClue: (key: CipherKey) => void;
  onSaveSecretNote: (note: string) => void;
  activeRunIds: string[];
  onToggleRun: (id: string) => void;
  showRunParks: boolean;
  onToggleRunParks: () => void;
  onFlyTo: (lng: number, lat: number, spotId?: string) => void;
  initialSubTab?: "game" | "journal" | "runs";
  subTabSignal?: number;
  loggedPlaces: LoggedPlace[];
  onSaveLogged: (p: { name: string; note?: string; category?: LoggedCategory; rating?: number }) => void;
  onDeleteLogged: (id: string) => void;
  logFocusSignal?: number;
};

function ChampionRow({
  label,
  entry,
  onOpenSpot,
}: {
  label: string;
  entry: ChampionEntry | null;
  onOpenSpot: (id: string) => void;
}) {
  if (!entry) return null;
  return (
    <button type="button" className="champ-row" onClick={() => onOpenSpot(entry.spot.id)}>
      <span className="champ-kicker">{label}</span>
      <span className="champ-main">
        <span className="champ-name">{entry.spot.name}</span>
        <span className="champ-scores">
          <span className="champ-p">
            <img src={playerAvatar("david")} alt="David" />
            {entry.davidScore}
          </span>
          <span className="champ-p">
            <img src={playerAvatar("ale")} alt="Ale" />
            {entry.aleScore}
          </span>
          <span className="champ-avg">{entry.avg.toFixed(1)}</span>
        </span>
      </span>
    </button>
  );
}

export default function JournalTab({
  player,
  onPlayerChange,
  records,
  quests,
  onToggleQuest,
  routes,
  showRoutes,
  onToggleShowRoutes,
  onUploadRoute,
  onClearRoute,
  onOpenSpot,
  onError,
  visited,
  vitals,
  onSaveVital,
  onQuickAddProtein,
  onRemoveProtein,
  cipher,
  onSolveClue,
  onSaveSecretNote,
  activeRunIds,
  onToggleRun,
  showRunParks,
  onToggleRunParks,
  onFlyTo,
  initialSubTab,
  subTabSignal,
  loggedPlaces,
  onSaveLogged,
  onDeleteLogged,
  logFocusSignal,
}: Props) {
  const [subTab, setSubTab] = useState<"game" | "journal" | "runs">(initialSubTab ?? "game");
  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab, subTabSignal]);
  useEffect(() => {
    if (logFocusSignal && logFocusSignal > 0) setSubTab("journal");
  }, [logFocusSignal]);
  const davidInputRef = useRef<HTMLInputElement>(null);
  const aleInputRef = useRef<HTMLInputElement>(null);

  const champions = computeChampions(records, SPOTS);
  const questsDone = MINI_QUESTS.filter((q) => quests[q.id]).length;
  const totalWalkedKm =
    Math.round(((routes.david?.totalKm ?? 0) + (routes.ale?.totalKm ?? 0)) * 100) / 100;

  const handleGpxFile = async (p: Player, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseGpx(text, file.name);
      onUploadRoute(p, parsed);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not read GPX file.");
    }
  };

  return (
    <div className="journal">
      <div className="seg journal-subtabs" role="tablist" aria-label="Journal sections">
        <button type="button" role="tab" aria-selected={subTab === "game"} className={subTab === "game" ? "is-active" : ""} data-journal-subtab="game" onClick={() => setSubTab("game")}>
          Game &amp; Vitals
        </button>
        <button type="button" role="tab" aria-selected={subTab === "journal"} className={subTab === "journal" ? "is-active" : ""} data-journal-subtab="journal" onClick={() => setSubTab("journal")}>
          Journal &amp; Log
        </button>
        <button type="button" role="tab" aria-selected={subTab === "runs"} className={subTab === "runs" ? "is-active" : ""} data-journal-subtab="runs" onClick={() => setSubTab("runs")}>
          Runs &amp; Tours
        </button>
      </div>
      {subTab === "game" ? (
        <GamePanel
          player={player}
          onPlayerChange={onPlayerChange}
          visited={visited}
          records={records}
          quests={quests}
          onToggleQuest={onToggleQuest}
          vitals={vitals}
          onSaveVital={onSaveVital}
          onQuickAddProtein={onQuickAddProtein}
          onRemoveProtein={onRemoveProtein}
          cipher={cipher}
          onSolveClue={onSolveClue}
          onSaveSecretNote={onSaveSecretNote}
          onOpenSpot={onOpenSpot}
          onToast={onError}
        />
      ) : subTab === "runs" ? (
        <RunsToursPanel
          activeRunIds={activeRunIds}
          onToggleRun={onToggleRun}
          showRunParks={showRunParks}
          onToggleRunParks={onToggleRunParks}
          onFlyTo={onFlyTo}
        />
      ) : (
        <>
      <div className="player-bar journal-player-bar">
        <span className="player-label">Who&apos;s tapping?</span>
        <div className="player-switch" role="group" aria-label="Active player">
          {(["david", "ale"] as Player[]).map((p) => (
            <button
              key={p}
              type="button"
              className={"player-pill" + (player === p ? " is-active" : "")}
              aria-pressed={player === p}
              onClick={() => onPlayerChange(p)}
            >
              <img src={playerAvatar(p)} alt={playerLabel(p)} />
              <span>{playerLabel(p)}</span>
            </button>
          ))}
        </div>
      </div>

      <LogPlaceForm
        player={player}
        places={loggedPlaces}
        onSave={onSaveLogged}
        onDelete={onDeleteLogged}
        focusSignal={logFocusSignal}
      />

      {/* Napoli Champions */}
      <section className="journal-card">
        <div className="journal-card-head">
          <h3>
            <Trophy size={15} strokeWidth={2} />
            Napoli Champions
          </h3>
          <span className="journal-count">{champions.leaderboard.length} revealed</span>
        </div>
        {champions.leaderboard.length === 0 ? (
          <p className="journal-empty">
            Lock in blind 1 to 10 scores from both David and Ale on any spot to reveal your Napoli Champions.
          </p>
        ) : (
          <div className="champ-list">
            <ChampionRow label="Overall Favourite" entry={champions.overall} onOpenSpot={onOpenSpot} />
            <ChampionRow label="Best Pizza" entry={champions.pizza} onOpenSpot={onOpenSpot} />
            <ChampionRow label="Best Coffee" entry={champions.coffee} onOpenSpot={onOpenSpot} />
            <ChampionRow label="Best Pastry & Eats" entry={champions.eats} onOpenSpot={onOpenSpot} />
          </div>
        )}
      </section>

      {/* Couple Mini-Quests */}
      <section className="journal-card">
        <div className="journal-card-head">
          <h3>Couple Mini-Quests</h3>
          <span className="journal-count">
            {questsDone} / {MINI_QUESTS.length}
          </span>
        </div>
        <ul className="quest-list">
          {MINI_QUESTS.map((q) => {
            const done = !!quests[q.id];
            return (
              <li key={q.id} className={"quest-row" + (done ? " is-done" : "")}>
                <button
                  type="button"
                  className="quest-toggle"
                  aria-pressed={done}
                  onClick={() => onToggleQuest(q.id)}
                >
                  <span className={"quest-check" + (done ? " is-done" : "")}>
                    {done && <Check size={12} strokeWidth={2.8} />}
                  </span>
                  <span className="quest-text">
                    <span className="quest-title">{q.title}</span>
                    <span className="quest-detail">{q.detail}</span>
                  </span>
                </button>
                {q.spotId && (
                  <button
                    type="button"
                    className="quest-go"
                    aria-label={`Show ${q.title} on map`}
                    onClick={() => onOpenSpot(q.spotId!)}
                  >
                    <ChevronRight size={15} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Walked Routes (Garmin GPX) */}
      <section className="journal-card">
        <div className="journal-card-head">
          <h3>
            <Footprints size={15} strokeWidth={2} />
            Walked Routes (Garmin GPX)
          </h3>
          <button
            type="button"
            className={"route-vis-btn" + (showRoutes ? " is-active" : "")}
            aria-pressed={showRoutes}
            onClick={onToggleShowRoutes}
          >
            {showRoutes ? <Eye size={13} /> : <EyeOff size={13} />}
            {showRoutes ? "Shown" : "Hidden"}
          </button>
        </div>
        <p className="journal-intro">
          Drop your daily Garmin Connect .gpx files to trace glowing walked trails across Napoli&apos;s 3D streets.
        </p>

        <input
          ref={davidInputRef}
          type="file"
          accept=".gpx,application/gpx+xml,application/xml,text/xml"
          className="sr-only"
          data-gpx-input="david"
          onChange={(e) => handleGpxFile("david", e)}
        />
        <input
          ref={aleInputRef}
          type="file"
          accept=".gpx,application/gpx+xml,application/xml,text/xml"
          className="sr-only"
          data-gpx-input="ale"
          onChange={(e) => handleGpxFile("ale", e)}
        />

        <div className="gpx-grid">
          {(["david", "ale"] as Player[]).map((p) => {
            const rt = routes[p];
            const inputRef = p === "david" ? davidInputRef : aleInputRef;
            return (
              <div key={p} className={"gpx-card gpx-" + p}>
                <div className="gpx-card-top">
                  <img src={playerAvatar(p)} alt={playerLabel(p)} />
                  <div className="gpx-meta">
                    <span className="gpx-name">
                      <span className={"gpx-swatch gpx-swatch-" + p} />
                      {playerLabel(p)}&apos;s GPX
                    </span>
                    {rt ? (
                      <span className="gpx-km">{rt.totalKm.toFixed(2)} km walked</span>
                    ) : (
                      <span className="gpx-empty">No trail uploaded</span>
                    )}
                  </div>
                </div>
                <div className="gpx-actions">
                  <button
                    type="button"
                    className="btn-gpx"
                    onClick={() => inputRef.current?.click()}
                  >
                    <Upload size={13} strokeWidth={2} />
                    {rt ? "Replace .gpx" : "Upload .gpx"}
                  </button>
                  {rt && (
                    <button
                      type="button"
                      className="btn-gpx-clear"
                      aria-label={`Clear ${playerLabel(p)} route`}
                      onClick={() => onClearRoute(p)}
                    >
                      <Trash2 size={13} strokeWidth={2} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {totalWalkedKm > 0 && (
          <div className="gpx-total">
            Combined logged distance: <strong>{totalWalkedKm.toFixed(2)} km</strong>
          </div>
        )}
      </section>
        </>
      )}
    </div>
  );
}
