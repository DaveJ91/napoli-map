import { useRef, useState } from "react";
import { Camera, Lock, Sparkles, Trash2, Trophy } from "lucide-react";
import type { Spot } from "./spots";
import {
  compressPolaroidImage,
  playerAvatar,
  playerLabel,
  quickTagsForSpot,
  type Player,
  type SpotRecord,
} from "./coupleFeatures";

type Props = {
  spot: Spot;
  record: SpotRecord | undefined;
  player: Player;
  onPlayerChange: (p: Player) => void;
  onSaveScore: (spotId: string, player: Player, score: number, tag: string) => void;
  onSavePolaroid: (spotId: string, player: Player, photoDataUrl: string, note: string) => void;
  onRemovePolaroid: (spotId: string) => void;
  onError: (msg: string) => void;
};

export default function SpotCouplePanel({
  spot,
  record,
  player,
  onPlayerChange,
  onSaveScore,
  onSavePolaroid,
  onRemovePolaroid,
  onError,
}: Props) {
  const davidScore = record?.davidScore;
  const aleScore = record?.aleScore;
  const bothScored = typeof davidScore === "number" && typeof aleScore === "number";
  const myScore = player === "david" ? davidScore : aleScore;
  const myTag = player === "david" ? (record?.davidTag ?? "") : (record?.aleTag ?? "");

  type ScoreDraft = {
    key: string;
    score: number;
    tag: string;
    editing: boolean;
  };
  const scoreKey = `${spot.id}:${player}:${myScore ?? ""}:${myTag}`;
  const [scoreDraft, setScoreDraft] = useState<ScoreDraft | null>(null);
  const activeScore = scoreDraft && scoreDraft.key === scoreKey ? scoreDraft : null;
  const editing = activeScore ? activeScore.editing : false;
  const draftScore = activeScore ? activeScore.score : (myScore ?? 9);
  const draftTag = activeScore ? activeScore.tag : myTag;

  const updateScoreDraft = (patch: Partial<Omit<ScoreDraft, "key">>) => {
    setScoreDraft((prev) => {
      const base =
        prev && prev.key === scoreKey
          ? prev
          : { key: scoreKey, score: myScore ?? 9, tag: myTag, editing: false };
      return { ...base, ...patch };
    });
  };

  const [polaroidDraft, setPolaroidDraft] = useState<string | null>(null);
  const [polaroidNote, setPolaroidNote] = useState<string>("");
  const [compressing, setCompressing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const tags = quickTagsForSpot(spot);
  const showPicker = myScore === undefined || editing;
  const avg = bothScored ? Math.round(((davidScore + aleScore) / 2) * 10) / 10 : null;

  const handleLockIn = () => {
    onSaveScore(spot.id, player, draftScore, draftTag.trim().slice(0, 80));
    setScoreDraft(null);
  };

  const handlePickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setCompressing(true);
    try {
      const dataUrl = await compressPolaroidImage(file);
      setPolaroidDraft(dataUrl);
      setPolaroidNote(record?.polaroidNote ?? "");
    } catch {
      onError("Could not process that photo. Try a JPEG or PNG.");
    } finally {
      setCompressing(false);
    }
  };

  const handleSavePolaroid = () => {
    if (!polaroidDraft) return;
    onSavePolaroid(spot.id, player, polaroidDraft, polaroidNote.trim().slice(0, 180));
    setPolaroidDraft(null);
    setPolaroidNote("");
  };

  return (
    <div className="couple-panel">
      <div className="player-bar">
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

      {/* Blind David vs Ale Taste Test */}
      <div className="taste-box">
        <div className="taste-head">
          <span className="taste-title">
            <Sparkles size={14} strokeWidth={2} />
            Blind Taste Test
          </span>
          {bothScored && avg !== null ? (
            <span className="taste-avg">
              <Trophy size={12} strokeWidth={2.2} />
              {avg.toFixed(1)} / 10
            </span>
          ) : (
            <span className="taste-hint">Hidden until both lock in</span>
          )}
        </div>

        <div className="taste-cards">
          {(["david", "ale"] as Player[]).map((p) => {
            const sc = p === "david" ? davidScore : aleScore;
            const tg = p === "david" ? record?.davidTag : record?.aleTag;
            const locked = typeof sc === "number";
            return (
              <div
                key={p}
                className={
                  "taste-card" +
                  (bothScored ? " is-revealed" : locked ? " is-locked" : " is-waiting")
                }
                data-player={p}
              >
                <div className="taste-card-inner">
                  <div className="taste-face taste-front">
                    <img className="taste-avatar" src={playerAvatar(p)} alt={playerLabel(p)} />
                    <div className="taste-meta">
                      <span className="taste-name">{playerLabel(p)}</span>
                      {locked ? (
                        <span className="taste-status is-locked">
                          <Lock size={11} strokeWidth={2.2} />
                          Locked in
                        </span>
                      ) : (
                        <span className="taste-status">Waiting...</span>
                      )}
                    </div>
                  </div>
                  <div className="taste-face taste-back">
                    <img className="taste-avatar" src={playerAvatar(p)} alt={playerLabel(p)} />
                    <div className="taste-meta">
                      <span className="taste-name">{playerLabel(p)}</span>
                      <span className="taste-score">
                        {sc ?? "-"}
                        <small>/10</small>
                      </span>
                      {tg && <span className="taste-tag">{tg}</span>}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {showPicker ? (
          <div className="taste-editor">
            <div className="score-grid" role="group" aria-label={`${playerLabel(player)} score out of 10`}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={"score-btn" + (draftScore === n ? " is-active" : "")}
                  aria-pressed={draftScore === n}
                  onClick={() => updateScoreDraft({ score: n })}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="quick-tags">
              {tags.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={"qtag" + (draftTag === t ? " is-active" : "")}
                  aria-pressed={draftTag === t}
                  onClick={() => updateScoreDraft({ tag: draftTag === t ? "" : t })}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="taste-submit-row">
              <input
                type="text"
                className="taste-input"
                maxLength={80}
                placeholder="Optional note or tag..."
                value={draftTag}
                onChange={(e) => updateScoreDraft({ tag: e.target.value })}
              />
              <button type="button" className="btn-lock" onClick={handleLockIn}>
                <Lock size={13} strokeWidth={2.2} />
                Lock in
              </button>
            </div>
          </div>
        ) : (
          <div className="taste-edit-row">
            <span className="taste-locked-msg">
              {playerLabel(player)} locked in{bothScored ? " · revealed!" : " · waiting on " + playerLabel(player === "david" ? "ale" : "david")}
            </span>
            <button type="button" className="taste-edit-btn" onClick={() => updateScoreDraft({ editing: true })}>
              Edit score
            </button>
          </div>
        )}
      </div>

      {/* Polaroid Memory Stamp */}
      <div className="polaroid-box">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={handlePickFile}
        />

        {polaroidDraft ? (
          <div className="polaroid-composer">
            <div className="polaroid-frame is-preview">
              <img src={polaroidDraft} alt="Polaroid preview" />
              <div className="polaroid-caption-row">
                <img className="polaroid-by" src={playerAvatar(player)} alt={playerLabel(player)} />
                <input
                  type="text"
                  className="polaroid-note-input"
                  maxLength={180}
                  placeholder="Add a one-line memory or inside joke..."
                  value={polaroidNote}
                  onChange={(e) => setPolaroidNote(e.target.value)}
                />
              </div>
            </div>
            <div className="polaroid-actions">
              <button type="button" className="btn-lock" onClick={handleSavePolaroid}>
                Save Polaroid
              </button>
              <button
                type="button"
                className="taste-edit-btn"
                onClick={() => {
                  setPolaroidDraft(null);
                  setPolaroidNote("");
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : record?.polaroidPhoto ? (
          <div className="polaroid-saved">
            <figure className="polaroid-frame">
              <img src={record.polaroidPhoto} alt={`Memory at ${spot.name}`} />
              <figcaption className="polaroid-caption-row">
                <img
                  className="polaroid-by"
                  src={playerAvatar(record.polaroidBy ?? "david")}
                  alt={playerLabel(record.polaroidBy ?? "david")}
                />
                <span className="polaroid-caption">
                  {record.polaroidNote || `Snapped by ${playerLabel(record.polaroidBy ?? "david")}`}
                </span>
              </figcaption>
            </figure>
            <div className="polaroid-actions">
              <button
                type="button"
                className="taste-edit-btn"
                onClick={() => fileRef.current?.click()}
                disabled={compressing}
              >
                <Camera size={12} strokeWidth={2} />
                Replace photo
              </button>
              <button
                type="button"
                className="taste-edit-btn is-danger"
                onClick={() => onRemovePolaroid(spot.id)}
              >
                <Trash2 size={12} strokeWidth={2} />
                Remove
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="btn-polaroid"
            onClick={() => fileRef.current?.click()}
            disabled={compressing}
          >
            <Camera size={15} strokeWidth={1.9} />
            {compressing ? "Developing Polaroid..." : "Add Polaroid Stamp"}
          </button>
        )}
      </div>
    </div>
  );
}
