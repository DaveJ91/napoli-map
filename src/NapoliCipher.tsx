import { useState } from "react";
import { Check, Edit3, HelpCircle, Lock, Sparkles, Unlock } from "lucide-react";
import {
  CIPHER_CLUES,
  DEFAULT_SECRET_NOTE,
  isClueSolved,
  normalizeCipherInput,
  type CipherClue,
  type CipherKey,
  type CipherState,
} from "./cipher";

type Props = {
  cipher: CipherState;
  visited: Record<string, boolean>;
  onSolveClue: (key: CipherKey) => void;
  onSaveSecretNote: (note: string) => void;
  onOpenSpot: (id: string) => void;
  onToast: (msg: string) => void;
};

export default function NapoliCipher({
  cipher,
  visited,
  onSolveClue,
  onSaveSecretNote,
  onOpenSpot,
  onToast,
}: Props) {
  const [inputs, setInputs] = useState<Partial<Record<CipherKey, string>>>({});
  const [hintsOpen, setHintsOpen] = useState<Partial<Record<CipherKey, boolean>>>({});
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState(cipher.secretNote || DEFAULT_SECRET_NOTE);

  const solvedCount = CIPHER_CLUES.filter((c) => isClueSolved(c, cipher, visited)).length;
  const allSolved = solvedCount === CIPHER_CLUES.length;
  const activeSecret = cipher.secretNote?.trim() || DEFAULT_SECRET_NOTE;

  const tryAnswer = (clue: CipherClue) => {
    const val = normalizeCipherInput(inputs[clue.key] || "");
    if (!val) return;
    const matched = clue.accept.some((a) => {
      const na = normalizeCipherInput(a);
      return val.includes(na) || (na.includes(val) && val.length >= 3);
    });
    if (matched) {
      onSolveClue(clue.key);
      setInputs((prev) => ({ ...prev, [clue.key]: "" }));
      onToast(`Shard "${clue.shard}" unlocked! (${clue.answerLabel})`);
    } else {
      onToast("Not quite that spot. Try the hint or stamp it on the map!");
    }
  };

  return (
    <section className="game-card cipher-card" data-napoli-cipher>
      <div className="cipher-head">
        <div>
          <h3><Sparkles size={15} strokeWidth={2} /> The Napoli Cipher</h3>
          <p className="vital-sub">6 riddles hidden along your Fri to Mon route. Crack them all to unlock a secret note.</p>
        </div>
        <span className="cipher-count">{solvedCount}/6</span>
      </div>

      {/* 6 Engraved Wood / Gold Shard Tiles spelling VESUVI-US */}
      <div className={"cipher-tiles" + (allSolved ? " is-complete" : "")} aria-label="Vesuvi-us cipher progress">
        {CIPHER_CLUES.map((c, idx) => {
          const solved = isClueSolved(c, cipher, visited);
          return (
            <div key={c.key} className={"cipher-tile" + (solved ? " is-solved" : "")} title={solved ? c.answerLabel : `Clue ${idx + 1}`}>
              <span>{solved ? c.shard : "?"}</span>
            </div>
          );
        })}
      </div>

      {allSolved && (
        <div className="cipher-secret" data-cipher-secret>
          <div className="cipher-secret-badge">
            <Unlock size={14} strokeWidth={2.2} />
            <span>Vesuvi-us Puzzle Master (+300 XP)</span>
          </div>
          <p className="cipher-secret-text">{activeSecret}</p>
        </div>
      )}

      <ol className="cipher-list">
        {CIPHER_CLUES.map((c, idx) => {
          const solved = isClueSolved(c, cipher, visited);
          return (
            <li key={c.key} className={"cipher-riddle" + (solved ? " is-solved" : "")}>
              <div className="cipher-riddle-top">
                <span className="cipher-num">
                  {solved ? <Check size={13} strokeWidth={2.6} /> : <Lock size={12} strokeWidth={2.2} />}
                  Clue {idx + 1}
                </span>
                {solved ? (
                  <span className="cipher-answer">
                    {c.answerLabel}
                    {c.spotId && (
                      <button type="button" className="cipher-map-link" onClick={() => onOpenSpot(c.spotId!)}>
                        Map
                      </button>
                    )}
                  </span>
                ) : (
                  <button
                    type="button"
                    className="cipher-hint-btn"
                    onClick={() => setHintsOpen((prev) => ({ ...prev, [c.key]: !prev[c.key] }))}
                  >
                    <HelpCircle size={12} strokeWidth={2} /> {hintsOpen[c.key] ? "Hide hint" : "Hint"}
                  </button>
                )}
              </div>
              <p className="cipher-prompt">{c.riddle}</p>
              {!solved && hintsOpen[c.key] && <p className="cipher-hint-text">Hint: {c.hint}</p>}
              {!solved && (
                <form
                  className="cipher-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    tryAnswer(c);
                  }}
                >
                  <input
                    type="text"
                    value={inputs[c.key] || ""}
                    placeholder="Type spot name (or stamp it on the map)..."
                    aria-label={`Answer for clue ${idx + 1}`}
                    data-cipher-input={c.key}
                    onChange={(e) => setInputs((prev) => ({ ...prev, [c.key]: e.target.value }))}
                  />
                  <button type="submit" className="cipher-submit" data-cipher-submit={c.key}>
                    Crack
                  </button>
                </form>
              )}
            </li>
          );
        })}
      </ol>

      <div className="cipher-footer">
        <button
          type="button"
          className="cipher-edit-btn"
          data-cipher-edit-note
          onClick={() => {
            setNoteDraft(activeSecret);
            setEditingNote((v) => !v);
          }}
        >
          <Edit3 size={13} strokeWidth={2} /> {editingNote ? "Close note editor" : "Edit secret note"}
        </button>
        {editingNote && (
          <div className="cipher-note-editor">
            <textarea
              rows={3}
              maxLength={400}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Write your secret note for when all 6 riddles are solved..."
            />
            <button
              type="button"
              className="btn-save-vital"
              onClick={() => {
                onSaveSecretNote(noteDraft.trim() || DEFAULT_SECRET_NOTE);
                setEditingNote(false);
              }}
            >
              Save secret note
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
