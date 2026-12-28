import { useEffect, useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { CUSTOM_CATEGORIES, compressPhoto, type CustomCategory } from "./pass6";

export type CustomPinDraft = {
  title: string;
  category: CustomCategory;
  note: string;
  photo?: string;
};

type Props = {
  lat: number;
  lng: number;
  onCancel: () => void;
  onSave: (draft: CustomPinDraft) => void;
  onError: (msg: string) => void;
};

export default function CustomPinModal({ lat, lng, onCancel, onSave, onError }: Props) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<CustomCategory>("eats");
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => prev?.focus();
  }, []);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      setPhoto(await compressPhoto(file));
    } catch (e) {
      onError(e instanceof Error ? e.message : "Could not read that photo.");
    } finally {
      setBusy(false);
    }
  };

  const submit = () => {
    const t = title.trim().slice(0, 80);
    if (!t) return onError("Give your pin a title first.");
    onSave({ title: t, category, note: note.trim().slice(0, 280), photo });
  };

  return (
    <div className="modal-scrim" onClick={onCancel}>
      <section className="sheet-modal pin-modal" role="dialog" aria-modal="true" aria-label="Drop a pin" data-pin-modal onClick={(e) => e.stopPropagation()}>
        <div className="sheet-modal-head">
          <div>
            <h2>Drop a pin</h2>
            <p>
              {lat.toFixed(5)}, {lng.toFixed(5)} · syncs to both phones
            </p>
          </div>
          <button type="button" className="card-close in-flow" aria-label="Cancel dropping a pin" onClick={onCancel}>
            <X size={17} strokeWidth={2} />
          </button>
        </div>
        <label className="pin-field">
          <span>Title</span>
          <input type="text" value={title} maxLength={80} placeholder="e.g. Tiny bar with great spritz" data-pin-title autoFocus onChange={(e) => setTitle(e.target.value)} />
        </label>
        <div className="pin-field">
          <span>Category</span>
          <div className="pin-cats" role="group" aria-label="Category">
            {CUSTOM_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                className={"pill pill-sm" + (category === c.id ? " is-active" : "")}
                aria-pressed={category === c.id}
                data-pin-cat={c.id}
                onClick={() => setCategory(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <label className="pin-field">
          <span>Quick note (optional)</span>
          <textarea value={note} maxLength={280} rows={3} placeholder="What made it worth remembering?" data-pin-note onChange={(e) => setNote(e.target.value)} />
        </label>
        <div className="pin-photo-row">
          {photo ? (
            <div className="pin-photo-preview">
              <img src={photo} alt="Pin photo preview" />
              <button type="button" className="pin-photo-remove" onClick={() => setPhoto(undefined)}>
                Remove photo
              </button>
            </div>
          ) : (
            <button type="button" className="btn" onClick={() => fileRef.current?.click()} disabled={busy}>
              <Camera size={15} strokeWidth={2} />
              {busy ? "Preparing photo..." : "Add a photo (optional)"}
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="sr-only"
            data-pin-photo
            onChange={(e) => {
              void pick(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
        <div className="pin-modal-actions">
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" data-pin-save onClick={submit}>
            Save pin
          </button>
        </div>
      </section>
    </div>
  );
}
