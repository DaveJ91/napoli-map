import { memo, useEffect, useRef, useState } from "react";
import { Award, Camera, Check, Flame, KeyRound, Moon, ShieldCheck, Sparkles, Wind } from "lucide-react";
import { playerAvatar, type Player, type QuestId, type QuestState, type SpotRecord } from "./coupleFeatures";
import { FITNESS_CHALLENGES, LOCAL_SIDE_QUESTS } from "./runsAndTours";
import NapoliCipher, { isCipherComplete, type CipherKey, type CipherState } from "./NapoliCipher";
import { TRIP_DAYS, type TripDay } from "./spots";
import {
  ACTIVE_KCAL_GOAL,
  DAILY_PROTEIN_GOAL,
  computeCoupleProgress,
  extractGarminScreenshot,
  getVibeModifier,
  loadGrokApiKey,
  saveGrokApiKey,
  unlistedProtein,
  vitalDocId,
  type VitalEntry,
  type VitalsMap,
} from "./vitals";

type Props = {
  player: Player;
  onPlayerChange: (p: Player) => void;
  visited: Record<string, boolean>;
  records: Record<string, SpotRecord>;
  quests: QuestState;
  onToggleQuest: (id: QuestId) => void;
  vitals: VitalsMap;
  onSaveVital: (entry: VitalEntry) => void;
  onQuickAddProtein: (base: VitalEntry, grams: number) => void;
  onRemoveProtein: (day: TripDay, who: Player, itemId: string) => void;
  cipher: CipherState;
  onSolveClue: (key: CipherKey) => void;
  onSaveSecretNote: (note: string) => void;
  onOpenSpot: (id: string) => void;
  onToast: (msg: string) => void;
};

function ProteinLogList({ entry, onRemove }: { entry: VitalEntry | undefined; onRemove: (itemId: string) => void }) {
  const log = entry?.proteinLog ?? [];
  const earlier = unlistedProtein(entry);
  if (log.length === 0 && earlier === 0) {
    return <p className="vital-protein-empty" data-protein-log-empty>Nothing logged yet today. Use + Log on a Signature Menu or a quick add above.</p>;
  }
  return (
    <div className="vital-protein-log" data-protein-log>
      <span className="vital-protein-log-title">Logged today</span>
      <ul>
        {earlier > 0 && (
          <li data-protein-log-item="earlier">
            <span className="vital-protein-log-name">Earlier logs</span>
            <span className="vital-protein-log-grams">{earlier}g</span>
            <button type="button" className="vital-protein-remove" data-protein-remove="earlier" aria-label={"Remove earlier logs, " + earlier + "g"} onClick={() => onRemove("__earlier__")}>
              Remove
            </button>
          </li>
        )}
        {log.map((it) => (
          <li key={it.id} data-protein-log-item={it.source}>
            <span className="vital-protein-log-name">{it.name}</span>
            <span className="vital-protein-log-grams">{it.grams}g</span>
            <button type="button" className="vital-protein-remove" data-protein-remove={it.id} aria-label={"Remove " + it.name + ", " + it.grams + "g"} onClick={() => onRemove(it.id)}>
              Remove
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function GamePanel({
  player,
  onPlayerChange,
  visited,
  records,
  quests,
  onToggleQuest,
  vitals,
  onSaveVital,
  onQuickAddProtein,
  onRemoveProtein,
  cipher,
  onSolveClue,
  onSaveSecretNote,
  onOpenSpot,
  onToast,
}: Props) {
  const [day, setDay] = useState<TripDay>("fri");
  const current = vitals[vitalDocId(day, player)];
  const [kcal, setKcal] = useState<number>(current?.activeCalories ?? 0);
  const [sleep, setSleep] = useState<number>(current?.sleepScore ?? 78);
  const [stress, setStress] = useState<number>(current?.stressLevel ?? 30);
  const [steps, setSteps] = useState<string>(current?.steps != null ? String(current.steps) : "");
  const [proteinGrams, setProteinGrams] = useState<number>(current?.proteinGrams ?? 0);
  const [extracting, setExtracting] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [apiKey, setApiKey] = useState(() => loadGrokApiKey());
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const entry = vitals[vitalDocId(day, player)];
    setKcal(entry?.activeCalories ?? 0);
    setSleep(entry?.sleepScore ?? 78);
    setStress(entry?.stressLevel ?? 30);
    setSteps(entry?.steps != null ? String(entry.steps) : "");
    setProteinGrams(entry?.proteinGrams ?? 0);
  }, [day, player, vitals]);

  const cipherDone = isCipherComplete(cipher, visited);
  const progress = computeCoupleProgress(visited, records, quests, vitals, cipherDone);
  const vibe = getVibeModifier({ sleepScore: sleep, stressLevel: stress });
  const ringPct = Math.min(1, Math.max(0, kcal / ACTIVE_KCAL_GOAL));
  const ringR = 44;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC * (1 - ringPct);
  const goldenSliceUnlocked = kcal >= ACTIVE_KCAL_GOAL;

  const davidEntry = vitals[vitalDocId(day, "david")];
  const aleEntry = vitals[vitalDocId(day, "ale")];

  const handleSave = () => {
    const parsedSteps = steps.trim() ? Math.max(0, Math.min(100000, Math.round(Number(steps) || 0))) : undefined;
    const next: VitalEntry = {
      day,
      player,
      activeCalories: Math.max(0, Math.min(10000, Math.round(kcal))),
      sleepScore: Math.max(0, Math.min(100, Math.round(sleep))),
      stressLevel: Math.max(0, Math.min(100, Math.round(stress))),
      ...(parsedSteps != null ? { steps: parsedSteps } : {}),
      proteinGrams: Math.max(0, Math.min(500, Math.round(proteinGrams))),
      updatedAt: Date.now(),
    };
    onSaveVital(next);
  };

  const handleScreenshot = async (file: File) => {
    const key = apiKey.trim() || loadGrokApiKey();
    if (!key) {
      setSettingsOpen(true);
      onToast("Add your Grok API key in Device Settings first.");
      return;
    }
    setExtracting(true);
    try {
      const res = await extractGarminScreenshot(file, key);
      if (res.activeCalories != null) setKcal(res.activeCalories);
      if (res.sleepScore != null) setSleep(res.sleepScore);
      if (res.stressLevel != null) setStress(res.stressLevel);
      if (res.steps != null) setSteps(String(res.steps));
      const found = [
        res.activeCalories != null ? `${res.activeCalories} kcal` : null,
        res.sleepScore != null ? `Sleep ${res.sleepScore}` : null,
        res.stressLevel != null ? `Stress ${res.stressLevel}` : null,
      ].filter(Boolean);
      onToast(found.length ? `Garmin read: ${found.join(" · ")}. Tap Save!` : "Screenshot read, adjust values and tap Save.");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not extract Garmin metrics.");
    } finally {
      setExtracting(false);
    }
  };

  const handleKeySave = (val: string) => {
    setApiKey(val);
    saveGrokApiKey(val);
  };

  const kcalLeader =
    (davidEntry?.activeCalories ?? 0) === (aleEntry?.activeCalories ?? 0)
      ? "Tie"
      : (davidEntry?.activeCalories ?? 0) > (aleEntry?.activeCalories ?? 0)
        ? "David leads"
        : "Ale leads";
  const sleepWinner =
    davidEntry?.sleepScore != null && aleEntry?.sleepScore != null
      ? davidEntry.sleepScore === aleEntry.sleepScore
        ? "Tie"
        : davidEntry.sleepScore > aleEntry.sleepScore
          ? "David"
          : "Ale"
      : null;
  const calmWinner =
    davidEntry?.stressLevel != null && aleEntry?.stressLevel != null
      ? davidEntry.stressLevel === aleEntry.stressLevel
        ? "Tie"
        : davidEntry.stressLevel < aleEntry.stressLevel
          ? "David"
          : "Ale"
      : null;

  return (
    <div className="game-panel" data-game-panel>
      {/* 1. Couple XP & Rank Progression */}
      <section className="game-card rank-card">
        <div className="rank-head">
          <div>
            <span className="rank-label">Couple Rank</span>
            <h3 className="rank-name">{progress.rank.name}</h3>
          </div>
          <div className="rank-xp">
            <strong>{progress.totalXp} XP</strong>
            {progress.rank.nextName && progress.rank.nextXp != null ? (
              <span>Next: {progress.rank.nextName} ({progress.rank.nextXp} XP)</span>
            ) : (
              <span>Max rank unlocked</span>
            )}
          </div>
        </div>
        <div className="bar rank-bar">
          <div className="bar-fill" style={{ width: progress.rank.progressPct + "%" }} />
        </div>
        <div className="rank-stats-strip">
          <span><strong>{progress.goldenSlices}</strong> Golden Slices</span>
          <span><strong>{progress.totalActiveKcal.toLocaleString()}</strong> trip kcal</span>
          {progress.avgSleep != null && <span><strong>{progress.avgSleep}</strong> avg sleep</span>}
          {progress.avgStress != null && <span><strong>{progress.avgStress}</strong> avg stress</span>}
        </div>
      </section>

      {/* 2. Daily Garmin Vitality Check-In */}
      <section className="game-card vital-card">
        <div className="vital-head">
          <div>
            <h3>Daily Garmin Vitality</h3>
            <p className="vital-sub">Synced live for David &amp; Ale</p>
          </div>
          <div className="player-switch compact" role="group" aria-label="Check in as">
            {(["david", "ale"] as Player[]).map((p) => (
              <button
                key={p}
                type="button"
                className={"player-pill" + (player === p ? " is-active" : "")}
                aria-pressed={player === p}
                onClick={() => onPlayerChange(p)}
              >
                <img src={playerAvatar(p)} alt="" />
                <span>{p === "david" ? "David" : "Ale"}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="pill-row vital-days" role="group" aria-label="Trip day">
          {TRIP_DAYS.map((d) => (
            <button
              key={d.id}
              type="button"
              className={"pill pill-sm" + (day === d.id ? " is-active" : "")}
              aria-pressed={day === d.id}
              onClick={() => setDay(d.id)}
            >
              {d.pill}
            </button>
          ))}
        </div>

        <div className="vital-ring-row">
          <div className={"kcal-ring" + (goldenSliceUnlocked ? " is-golden" : "")} aria-label={`${kcal} of ${ACTIVE_KCAL_GOAL} active calories`}>
            <svg viewBox="0 0 108 108" width="108" height="108">
              <circle className="kcal-ring-bg" cx="54" cy="54" r={ringR} />
              <circle
                className="kcal-ring-fill"
                cx="54"
                cy="54"
                r={ringR}
                strokeDasharray={ringC}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <div className="kcal-ring-center">
              <strong>{kcal}</strong>
              <span>/ 1,000 kcal</span>
            </div>
          </div>
          <div className="vital-ring-meta">
            {goldenSliceUnlocked ? (
              <div className="golden-slice-badge">
                <Sparkles size={15} strokeWidth={2} />
                <span>Golden Slice Unlocked!</span>
              </div>
            ) : (
              <p className="vital-goal-hint">
                <strong>{Math.max(0, ACTIVE_KCAL_GOAL - kcal)} kcal</strong> to unlock today's Golden Slice (+120 XP)
              </p>
            )}
            <div className={"vibe-pill is-" + vibe.mode}>
              <strong>{vibe.label}</strong>
              <span>{vibe.note}</span>
            </div>
          </div>
        </div>

        {/* Upload Garmin Screenshot via Grok Vision */}
        <div className="garmin-vision-bar">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) handleScreenshot(f);
            }}
          />
          <button
            type="button"
            className="btn-vision"
            data-garmin-upload
            disabled={extracting}
            onClick={() => fileRef.current?.click()}
          >
            <Camera size={16} strokeWidth={2} />
            <span>{extracting ? "Reading Garmin screenshot..." : "Upload Garmin screenshot"}</span>
          </button>
          <button
            type="button"
            className={"btn-key-toggle" + (settingsOpen ? " is-active" : "")}
            data-grok-settings-toggle
            aria-expanded={settingsOpen}
            title="Device-only Grok API key"
            onClick={() => setSettingsOpen((v) => !v)}
          >
            <KeyRound size={15} strokeWidth={2} />
            <span>{apiKey ? "Key saved" : "API Key"}</span>
          </button>
        </div>

        {settingsOpen && (
          <div className="grok-settings-box" data-grok-settings>
            <label className="vital-field">
              <span>Grok API Key (stored only on this device)</span>
              <input
                type="password"
                value={apiKey}
                placeholder="xai-..."
                autoComplete="off"
                data-grok-key-input
                onChange={(e) => handleKeySave(e.target.value)}
              />
            </label>
            <p className="grok-settings-note">
              <ShieldCheck size={13} strokeWidth={2} /> Saved in this browser's localStorage only. Never synced to Firestore or committed to GitHub.
            </p>
          </div>
        )}

        {/* Quick Sliders & Numeric Inputs */}
        <div className="vital-inputs">
          <label className="vital-slider-row">
            <span className="vital-slider-head">
              <Flame size={14} strokeWidth={2} /> Active Calories
              <input
                type="number"
                min={0}
                max={5000}
                step={10}
                value={kcal}
                aria-label="Active calories"
                onChange={(e) => setKcal(Math.max(0, Number(e.target.value) || 0))}
              />
            </span>
            <input
              type="range"
              min={0}
              max={1600}
              step={25}
              value={Math.min(1600, kcal)}
              onChange={(e) => setKcal(Number(e.target.value))}
            />
          </label>

          <label className="vital-slider-row">
            <span className="vital-slider-head">
              <Moon size={14} strokeWidth={2} /> Sleep Score (0 to 100)
              <strong>{sleep}</strong>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={sleep}
              onChange={(e) => setSleep(Number(e.target.value))}
            />
          </label>

          <label className="vital-slider-row">
            <span className="vital-slider-head">
              <Wind size={14} strokeWidth={2} /> Stress Level (lower = calmer)
              <strong>{stress}</strong>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={stress}
              onChange={(e) => setStress(Number(e.target.value))}
            />
          </label>

          {/* Compact 140g Daily Protein Tracker */}
          <div className="vital-protein-box" data-protein-tracker>
            <div className="vital-protein-head">
              <span>Daily Protein Target</span>
              <strong>{proteinGrams}g / {DAILY_PROTEIN_GOAL}g</strong>
            </div>
            <div className="bar vital-protein-bar">
              <div className="bar-fill vital-protein-fill" style={{ width: Math.min(100, Math.round((proteinGrams / DAILY_PROTEIN_GOAL) * 100)) + "%" }} />
            </div>
            <div className="vital-protein-actions">
              {[15, 25, 40].map((g) => (
                <button
                  key={g}
                  type="button"
                  className="pill pill-sm"
                  data-protein-quick={g}
                  onClick={() => {
                    const next = Math.min(500, proteinGrams + g);
                    setProteinGrams(next);
                    const sNum = Number(steps);
                    onQuickAddProtein({
                      day,
                      player,
                      activeCalories: Math.max(0, Math.round(kcal)),
                      sleepScore: Math.max(0, Math.min(100, Math.round(sleep))),
                      stressLevel: Math.max(0, Math.min(100, Math.round(stress))),
                      steps: Number.isFinite(sNum) && sNum > 0 ? Math.round(sNum) : undefined,
                      proteinGrams: next,
                    }, g);
                  }}
                >
                  +{g}g
                </button>
              ))}
              <input
                type="number"
                min={0}
                max={500}
                step={5}
                value={proteinGrams}
                aria-label="Daily protein grams"
                className="vital-protein-input"
                onChange={(e) => setProteinGrams(Math.max(0, Math.min(500, Number(e.target.value) || 0)))}
              />
            </div>
            <ProteinLogList
              entry={current}
              onRemove={(itemId) => {
                const log = current?.proteinLog ?? [];
                const listed = log.reduce((sum, it) => sum + it.grams, 0);
                const grams = itemId === "__earlier__" ? Math.max(0, (current?.proteinGrams ?? 0) - listed) : (log.find((it) => it.id === itemId)?.grams ?? 0);
                setProteinGrams((p) => Math.max(0, p - grams));
                onRemoveProtein(day, player, itemId);
              }}
            />
          </div>

          <div className="vital-bottom-row">
            <label className="vital-steps-input">
              <span>Steps (optional)</span>
              <input
                type="number"
                min={0}
                max={100000}
                placeholder="e.g. 16500"
                value={steps}
                onChange={(e) => setSteps(e.target.value)}
              />
            </label>


            <button type="button" className="btn-save-vital" data-save-vital onClick={handleSave}>
              Save {player === "david" ? "David" : "Ale"}'s {TRIP_DAYS.find((d) => d.id === day)?.pill}
            </button>
          </div>
        </div>
      </section>

      {/* 3. Friendly Side-by-Side David vs Ale Daily Race */}
      <section className="game-card race-card">
        <div className="race-head">
          <h3>David vs Ale · {TRIP_DAYS.find((d) => d.id === day)?.pill}</h3>
          <span className="race-leader">{kcalLeader}</span>
        </div>
        <div className="race-grid">
          {([["david", "David", davidEntry], ["ale", "Ale", aleEntry]] as [Player, string, VitalEntry | undefined][]).map(([p, name, e]) => {
            const pct = Math.min(100, Math.round(((e?.activeCalories ?? 0) / ACTIVE_KCAL_GOAL) * 100));
            return (
              <div key={p} className="race-col">
                <div className="race-player">
                  <img src={playerAvatar(p)} alt={name} />
                  <strong>{name}</strong>
                  {(e?.activeCalories ?? 0) >= ACTIVE_KCAL_GOAL && <span className="race-slice">Golden Slice</span>}
                </div>
                <div className="bar race-bar">
                  <div className="bar-fill" style={{ width: pct + "%" }} />
                </div>
                <div className="race-metrics">
                  <span>{e?.activeCalories ?? 0} kcal</span>
                  <span>Sleep {e?.sleepScore ?? "-"}</span>
                  <span>Stress {e?.stressLevel ?? "-"}</span>
                </div>
              </div>
            );
          })}
        </div>
        {(sleepWinner || calmWinner) && (
          <div className="race-winners">
            {sleepWinner && <span>Best sleep: <strong>{sleepWinner}</strong></span>}
            {calmWinner && <span>Calmest stress: <strong>{calmWinner}</strong></span>}
          </div>
        )}
      </section>

      {/* 4. Engraved Wooden & Copper Badge Shelf */}
      <section className="game-card badges-card">
        <h3><Award size={15} strokeWidth={2} /> Engraved Badge Shelf</h3>
        <div className="badge-shelf">
          {progress.badges.map((b) => (
            <div
              key={b.id}
              className={"engraved-badge is-" + b.material + (b.unlocked ? " is-unlocked" : "")}
              title={b.hint}
            >
              <span className="engraved-title">{b.title}</span>
              <span className="engraved-hint">{b.unlocked ? "Unlocked" : b.hint}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 4B. The Napoli Cipher (6-clue VESUVI-US puzzle hunt) */}
      <NapoliCipher
        cipher={cipher}
        visited={visited}
        onSolveClue={onSolveClue}
        onSaveSecretNote={onSaveSecretNote}
        onOpenSpot={onOpenSpot}
        onToast={onToast}
      />

      {/* 4C. Local Side Quests & Cosy January Quests */}
      <section className="game-card challenges-card">
        <h3>Naples Side Quests</h3>
        <ul className="quest-list">
          {LOCAL_SIDE_QUESTS.map((q) => {
            const done = !!quests[q.id];
            return (
              <li key={q.id} className={"quest-row" + (done ? " is-done" : "")}>
                <button
                  type="button"
                  className="quest-check"
                  aria-pressed={done}
                  aria-label={(done ? "Unmark " : "Complete ") + q.title}
                  onClick={() => onToggleQuest(q.id)}
                >
                  {done && <Check size={14} strokeWidth={2.5} />}
                </button>
                <div className="quest-copy">
                  <span className="quest-title">{q.title} <em>+{q.xp} XP</em></span>
                  <span className="quest-detail">{q.description}</span>
                </div>
                {q.spotId && (
                  <button type="button" className="quest-go" onClick={() => onOpenSpot(q.spotId!)}>
                    Map
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* 5. Couple Fitness Challenges */}
      <section className="game-card challenges-card">
        <h3>Couple Fitness Challenges</h3>
        <ul className="quest-list">
          {FITNESS_CHALLENGES.map((c) => {
            const done = !!quests[c.id];
            return (
              <li key={c.id} className={"quest-row" + (done ? " is-done" : "")}>
                <button
                  type="button"
                  className="quest-check"
                  aria-pressed={done}
                  aria-label={(done ? "Unmark " : "Complete ") + c.title}
                  onClick={() => onToggleQuest(c.id)}
                >
                  {done && <Check size={14} strokeWidth={2.5} />}
                </button>
                <div className="quest-copy">
                  <span className="quest-title">{c.title} <em>+{c.xp} XP</em></span>
                  <span className="quest-detail">{c.description}</span>
                </div>
                {c.spotId && (
                  <button type="button" className="quest-go" onClick={() => onOpenSpot(c.spotId!)}>
                    Map
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

export default memo(GamePanel);
