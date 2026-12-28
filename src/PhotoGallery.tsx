import { memo, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { photoUrl, photosFor } from "./gallery";

type Props = { spotId: string; spotName: string };

function PhotoGalleryInner({ spotId, spotName }: Props) {
  const photos = photosFor(spotId);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [loadedSrcs, setLoadedSrcs] = useState<Record<string, boolean>>({});

  // Reset to first photo cleanly when switching spots
  useEffect(() => {
    setIndex(0);
    setLightbox(false);
    trackRef.current?.scrollTo({ left: 0 });
  }, [spotId]);

  // Proactively preload active + next slide (and remaining photos) with img.decode() gating
  useEffect(() => {
    let alive = true;
    const order = photos.length > 0
      ? [photos[index], photos[(index + 1) % photos.length], ...photos]
      : [];
    const seen = new Set<string>();
    for (const p of order) {
      if (!p) continue;
      const url = photoUrl(p.src);
      if (seen.has(url)) continue;
      seen.add(url);
      const img = new Image();
      img.decoding = "async";
      const markReady = () => {
        if (alive) setLoadedSrcs((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
      };
      img.onload = () => {
        if (typeof img.decode === "function") img.decode().then(markReady, markReady);
        else markReady();
      };
      img.src = url;
      if (img.complete && img.naturalWidth > 0) markReady();
    }
    return () => {
      alive = false;
    };
  }, [spotId, index, photos]);

  const total = photos.length;
  const go = useCallback(
    (next: number) => {
      if (total === 0) return;
      const clamped = (next + total) % total;
      setIndex(clamped);
      const el = trackRef.current;
      if (el) el.scrollTo({ left: clamped * el.clientWidth, behavior: "smooth" });
    },
    [total],
  );

  // Sync active dot on touch/trackpad swipe
  const onScroll = () => {
    const el = trackRef.current;
    if (!el || !el.clientWidth) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== index && i >= 0 && i < total) setIndex(i);
  };

  // Keyboard navigation in lightbox
  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(false);
      else if (e.key === "ArrowRight") go(index + 1);
      else if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, index, go]);

  if (total === 0) return null;
  const current = photos[Math.min(index, total - 1)];

  return (
    <div className="gallery" data-gallery={spotId}>
      <div className="gallery-stage">
        <div ref={trackRef} className="gallery-track" onScroll={onScroll} aria-label={spotName + " photos"}>
          {photos.map((p, i) => {
            const url = photoUrl(p.src);
            const isLoaded = !!loadedSrcs[url];
            return (
              <div key={p.src} className={"gallery-slide" + (isLoaded ? " is-loaded" : " is-loading")}>
                <img
                  src={url}
                  alt={spotName + " photo " + (i + 1)}
                  loading={i <= 1 ? "eager" : "lazy"}
                  decoding="async"
                  onLoad={() => setLoadedSrcs((prev) => (prev[url] ? prev : { ...prev, [url]: true }))}
                  onClick={() => setLightbox(true)}
                />
              </div>
            );
          })}
        </div>

        <span className="gallery-counter" data-gallery-counter aria-live="polite">
          {index + 1} / {total}
        </span>

        <button
          type="button"
          className="gallery-expand"
          aria-label="Open photo fullscreen"
          onClick={() => setLightbox(true)}
        >
          <Expand size={14} strokeWidth={2} />
        </button>

        {total > 1 && (
          <>
            <button
              type="button"
              className="gallery-nav gallery-prev"
              aria-label="Previous photo"
              onClick={() => go(index - 1)}
            >
              <ChevronLeft size={16} strokeWidth={2.2} />
            </button>
            <button
              type="button"
              className="gallery-nav gallery-next"
              aria-label="Next photo"
              onClick={() => go(index + 1)}
            >
              <ChevronRight size={16} strokeWidth={2.2} />
            </button>
          </>
        )}
      </div>

      {total > 1 && (
        <div className="gallery-dots" role="tablist" aria-label="Choose photo">
          {photos.map((p, i) => (
            <button
              key={p.src}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={"Photo " + (i + 1) + " of " + total}
              className={"gallery-dot" + (i === index ? " is-active" : "")}
              onClick={() => go(i)}
            />
          ))}
        </div>
      )}

      {lightbox &&
        current &&
        createPortal(
          <div className="lightbox" role="dialog" aria-modal="true" aria-label={spotName + " photo"} onClick={() => setLightbox(false)}>
            <div className="lightbox-inner" onClick={(e) => e.stopPropagation()}>
              <button type="button" className="lightbox-close" aria-label="Close fullscreen photo" onClick={() => setLightbox(false)}>
                <X size={20} strokeWidth={2.2} />
              </button>
              <img src={photoUrl(current.src)} alt={spotName} className="lightbox-img" />
              <div className="lightbox-bar">
                <span>
                  {spotName} · {index + 1} / {total}
                </span>
                {total > 1 && (
                  <div className="lightbox-nav">
                    <button type="button" aria-label="Previous photo" onClick={() => go(index - 1)}>
                      <ChevronLeft size={18} strokeWidth={2.2} />
                    </button>
                    <button type="button" aria-label="Next photo" onClick={() => go(index + 1)}>
                      <ChevronRight size={18} strokeWidth={2.2} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

export default memo(PhotoGalleryInner);
