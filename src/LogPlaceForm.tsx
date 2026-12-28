import { useEffect, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { LOGGED_CATEGORIES, loggedCategoryLabel, type LoggedCategory, type LoggedPlace } from "./loggedPlaces";

type Props = {
  player: "david" | "ale";
  places: LoggedPlace[];
  onSave: (p: { name: string; note?: string; category?: LoggedCategory; rating?: number }) => void;
  onDelete: (id: string) => void;
  focusSignal?: number;
};

export default function LogPlaceForm({ player, places, onSave, onDelete, focusSignal }: Props) {
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [category, setCategory] = useState<LoggedCategory | undefined>();
  const [rating, setRating] = useState<number | undefined>();
  const nameRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (focusSignal) {
      window.setTimeout(() => nameRef.current?.focus({ preventScroll: false }), 380);
    }
  }, [focusSignal]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = name.trim().slice(0, 100);
    if (!n) {
      nameRef.current?.focus();
      return;
    }
    onSave({ name: n, note: note.trim().slice(0, 320) || undefined, category, rating });
    setName("");
    setNote("");
    setCategory(undefined);
    setRating(undefined);
  };

  return (
    <section className="journal-card log-place" data-log-place>
      <div className="journal-card-head">
        <h3>
          <Plus size={15} strokeWidth={2.2} />
          Log a place
        </h3>
        <span className="journal-count">as {player === "david" ? "David" : "Ale"}</span>
      </div>
      <form className="log-form" onSubmit={submit}>
        <label className="log-field">
          <span>Place name</span>
          <input
            ref={nameRef}
            data-log-name
            value={name}
            maxLength={100}
            required
            placeholder="e.g. Bar Nilo"
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="log-field">
          <span>Note / what we had</span>
          <textarea
            data-log-note
            value={note}
            maxLength={320}
            rows={2}
            placeholder="Optional, e.g. Quick espresso by the Maradona altar"
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        <div className="log-field">
          <span>Category (optional)</span>
          <div className="log-pills" role="group" aria-label="Category">
            {LOGGED_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                data-log-cat={c.id}
                className={"log-pill" + (category === c.id ? " is-active" : "")}
                aria-pressed={category === c.id}
                onClick={() => setCategory(category === c.id ? undefined : c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <div className="log-field">
          <span>Rating (optional)</span>
          <div className="log-pills log-ratings" role="group" aria-label="Rating 1 to 10">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                data-log-rating={n}
                className={"log-pill log-rating" + (rating === n ? " is-active" : "")}
                aria-pressed={rating === n}
                onClick={() => setRating(rating === n ? undefined : n)}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
        <button type="submit" className="log-save" data-log-save disabled={!name.trim()}>
          Save to Journal
        </button>
      </form>

      <div className="logged-list-head">
        <h4>Logged along the way</h4>
        <span className="journal-count" data-logged-count>
          {places.length}
        </span>
      </div>
      {places.length === 0 ? (
        <p className="journal-empty">Nothing logged yet. Add any bar, bakery or view you stumble on.</p>
      ) : (
        <ul className="logged-list" data-logged-list>
          {places.map((p) => (
            <li key={p.id} className="logged-row" data-logged-id={p.id}>
              <div className="logged-main">
                <span className="logged-name">{p.name}</span>
                <span className="logged-meta">
                  {p.loggedBy && <span className="logged-by">by {p.loggedBy === "david" ? "David" : "Ale"}</span>}
                  {p.category && <span className="logged-cat">{loggedCategoryLabel(p.category)}</span>}
                  {typeof p.rating === "number" && <span className="logged-rating">{p.rating}/10</span>}
                </span>
                {p.note && <span className="logged-note">{p.note}</span>}
              </div>
              <button type="button" className="logged-delete" data-logged-delete aria-label={"Delete " + p.name} onClick={() => onDelete(p.id)}>
                <Trash2 size={14} strokeWidth={2} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
