import { useState } from "react";
import { Check, Edit3, HelpCircle, Lock, Sparkles, Unlock } from "lucide-react";

export type CipherKey = "c1" | "c2" | "c3" | "c4" | "c5" | "c6";

export type CipherState = {
  c1?: boolean;
  c2?: boolean;
  c3?: boolean;
  c4?: boolean;
  c5?: boolean;
  c6?: boolean;
  secretNote?: string;
};

export const DEFAULT_SECRET_NOTE =
  "You cracked Naples! Here's to Vesuvi-us. Next round of espresso and sfogliatella is on me, forever.";

export type CipherClue = {
  key: CipherKey;
  shard: string;
  spotId?: string;
  answerLabel: string;
  riddle: string;
  hint: string;
  accept: string[];
};

export const CIPHER_CLUES: CipherClue[] = [
  {
    key: "c1",
    shard: "VE",
    spotId: "ovo",
    answerLabel: "Castel dell'Ovo",
    riddle: "A Roman poet hid a fragile oval in an iron cage beneath this fortress; if it shatters, the city falls. Where are you standing?",
    hint: "Castel dell'...",
    accept: ["ovo", "castel dell'ovo", "castel dell ovo", "egg castle"],
  },
  {
    key: "c2",
    shard: "SU",
    spotId: "plebiscito",
    answerLabel: "Piazza del Plebiscito",
    riddle: "Two kings on bronze horses dare you to walk straight between them with your eyes shut, yet the sloping stone almost always wins.",
    hint: "Naples' grandest curved piazza",
    accept: ["plebiscito", "piazza del plebiscito"],
  },
  {
    key: "c3",
    shard: "VI",
    spotId: "sansevero",
    answerLabel: "Cappella Sansevero",
    riddle: "An 18th-century prince whispered to be an alchemist commissioned marble that looks like wet silk over a sleeping face.",
    hint: "Home of the Veiled Christ",
    accept: ["sansevero", "san severo", "cappella sansevero", "veiled christ"],
  },
  {
    key: "c4",
    shard: "-",
    spotId: "sanita",
    answerLabel: "Rione Sanità / Palazzo dello Spagnolo",
    riddle: "Look up at the hawk's wings in stone: twin staircases fanning across a Baroque courtyard just steps from a snow-filled pastry.",
    hint: "Fiocco di neve neighbourhood",
    accept: ["sanita", "sanità", "spagnolo", "palazzo dello spagnolo", "rione sanita", "rione sanità"],
  },
  {
    key: "c5",
    shard: "U",
    spotId: "elmo",
    answerLabel: "Castel Sant'Elmo",
    riddle: "414 stone steps spiral down from a six-pointed star fortress, trading the funicular for a leg-burning view of Vesuvius.",
    hint: "Vomero hilltop fortress",
    accept: ["elmo", "sant'elmo", "sant elmo", "castel sant'elmo", "pedamentina"],
  },
  {
    key: "c6",
    shard: "S",
    spotId: "diaz",
    answerLabel: "Via San Gregorio Armeno",
    riddle: "Where terracotta shepherds share a street with football gods, and the luckiest red horn only works if someone else hands it to you.",
    hint: "Nativity Alley",
    accept: ["gregorio", "armeno", "san gregorio", "nativity", "via san gregorio armeno"],
  },
];

export function isClueSolved(clue: CipherClue, cipher: CipherState, visited: Record<string, boolean>): boolean {
  return !!cipher[clue.key] || (!!clue.spotId && !!visited[clue.spotId]);
}

export function isCipherComplete(cipher: CipherState, visited: Record<string, boolean>): boolean {
  return CIPHER_CLUES.every((c) => isClueSolved(c, cipher, visited));
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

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
    const val = normalize(inputs[clue.key] || "");
    if (!val) return;
    const matched = clue.accept.some((a) => {
      const na = normalize(a);
      return val.includes(na) || na.includes(val) && val.length >= 3;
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
