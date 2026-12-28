import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { photoUrl, photosFor } from "./gallery";

type Props = { spotId: string; spotName: string };

export default function PhotoGallery({ spotId, spotName }: Props) {
  const photos = photosFor(spotId);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);

  // Reset when the selected spot changes.
  useEffect(() => {
    setIndex(0);
    setLightbox(false);
    trackRef.current?.scrollTo({ left: 0 });
  }, [spotId]);

  const goTo = useCallback(
    (i: number, smooth = true) => {
      const n = photos.length;
      if (!n) return;
      const next = ((i % n) + n) % n;
      setIndex(next);
      const track = trackRef.current;
      if (track) track.scrollTo({ left: next * track.clientWidth, behavior: smooth ? "smooth" : "auto" });
    },
    [photos.length],
  );

  const onScroll = () => {
    const track = trackRef.current;
    if (!track || !track.clientWidth) return;
    const i = Math.round(track.scrollLeft / track.clientWidth);
    if (i !== index && i >= 0 && i < photos.length) setIndex(i);
  };

  if (!photos.length) return null;
  const active = photos[Math.min(index, photos.length - 1)];

  return (
    <div className="gallery" data-gallery={spotId}>
      <div className="gallery-frame">
        <div
          ref={trackRef}
          className="gallery-track"
          onScroll={onScroll}
          aria-roledescription="carousel"
          aria-label={"Photos of " + spotName}
        >
          {photos.map((p, i) => (
            <button
              key={p.src}
              type="button"
              className="gallery-slide"
              onClick={() => {
                setIndex(i);
                setLightbox(true);
              }}
              aria-label={"Open photo " + (i + 1) + " of " + photos.length + " fullscreen"}
              tabIndex={i === index ? 0 : -1}
            >
              <img src={photoUrl(p.src)} alt={p.caption} loading={i === 0 ? "eager" : "lazy"} draggable={false} />
            </button>
          ))}
        </div>
        <span className="gallery-tag">{active.tag}</span>
        <span className="gallery-count" aria-live="polite">
          {index + 1} / {photos.length}
        </span>
        <span className="gallery-expand" aria-hidden="true">
          <Expand size={13} strokeWidth={2} />
        </span>
        {photos.length > 1 && (
          <>
            <button type="button" className="gallery-nav gallery-prev" aria-label="Previous photo" onClick={() => goTo(index - 1)}>
              <ChevronLeft size={18} strokeWidth={2.2} />
            </button>
            <button type="button" className="gallery-nav gallery-next" aria-label="Next photo" onClick={() => goTo(index + 1)}>
              <ChevronRight size={18} strokeWidth={2.2} />
            </button>
          </>
        )}
      </div>
      <div className="gallery-meta">
        <p className="gallery-caption">{active.caption}</p>
        {photos.length > 1 && (
          <div className="gallery-dots" role="tablist" aria-label="Choose photo">
            {photos.map((p, i) => (
              <button
                key={p.src}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={"Photo " + (i + 1)}
                className={"gallery-dot" + (i === index ? " is-active" : "")}
                onClick={() => goTo(i)}
              />
            ))}
          </div>
        )}
      </div>
      {lightbox &&
        createPortal(
          <Lightbox
            photos={photos}
            index={index}
            spotName={spotName}
            onIndex={(i) => goTo(i, false)}
            onClose={() => setLightbox(false)}
          />,
          document.body,
        )}
    </div>
  );
}

type LightboxProps = {
  photos: { src: string; tag: string; caption: string }[];
  index: number;
  spotName: string;
  onIndex: (i: number) => void;
  onClose: () => void;
};

function Lightbox({ photos, index, spotName, onIndex, onClose }: LightboxProps) {
  const touchX = useRef<number | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const n = photos.length;
  const step = useCallback((d: number) => onIndex(((index + d) % n + n) % n), [index, n, onIndex]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        step(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        step(-1);
      }
    };
    window.addEventListener("keydown", onKey, true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, step]);

  const p = photos[index];

  return (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={"Photos of " + spotName}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onTouchStart={(e) => {
        touchX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
      }}
    >
      <div className="lightbox-top">
        <span className="lightbox-spot">{spotName}</span>
        <span className="lightbox-count">
          {index + 1} / {n}
        </span>
        <button ref={closeRef} type="button" className="lightbox-close" aria-label="Close photo" onClick={onClose}>
          <X size={22} strokeWidth={2} />
        </button>
      </div>
      <figure
        className="lightbox-figure"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <img className="lightbox-img" src={photoUrl(p.src)} alt={p.caption} draggable={false} />
        <figcaption className="lightbox-caption">
          <span className="gallery-tag is-inline">{p.tag}</span>
          <span>{p.caption}</span>
        </figcaption>
      </figure>
      {n > 1 && (
        <>
          <button type="button" className="lightbox-nav lightbox-prev" aria-label="Previous photo" onClick={() => step(-1)}>
            <ChevronLeft size={26} strokeWidth={2} />
          </button>
          <button type="button" className="lightbox-nav lightbox-next" aria-label="Next photo" onClick={() => step(1)}>
            <ChevronRight size={26} strokeWidth={2} />
          </button>
        </>
      )}
    </div>
  );
}
