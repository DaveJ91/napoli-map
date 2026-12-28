import { lazy, memo, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { photoUrl, photosFor } from "./gallery";
import type { Cat } from "./spots";

const SpotDiorama = lazy(() => import("./SpotDiorama"));

type Props = { spotId: string; spotName: string; cat: Cat };

function PhotoGalleryInner({ spotId, spotName, cat }: Props) {
  const photos = photosFor(spotId);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [loadedSrcs, setLoadedSrcs] = useState<Record<string, boolean>>({});

  // Proactively preload all photos for this spot while Slide 1 (3D Diorama) is shown
  useEffect(() => {
    let alive = true;
    const preloads: HTMLImageElement[] = [];
    for (const p of photos) {
      const url = photoUrl(p.src);
      const img = new Image();
      img.decoding = "async";
      const markReady = () => {
        if (alive) setLoadedSrcs((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
      };
      img.onload = () => {
        if (typeof img.decode === "function") {
          img.decode().then(markReady, markReady);
        } else {
          markReady();
        }
      };
      img.src = url;
      if (img.complete && img.naturalWidth > 0) {
        setLoadedSrcs((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
      }
      preloads.push(img);
    }
    return () => {
      alive = false;
    };
  }, [spotId, photos]);

  // Reset when the selected spot changes.
  useEffect(() => {
    setIndex(0);
    setLightbox(false);
    trackRef.current?.scrollTo({ left: 0 });
  }, [spotId]);

  const goTo = useCallback(
    (i: number, smooth = true) => {
      const n = photos.length + 1;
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
    if (i !== index && i >= 0 && i <= photos.length) setIndex(i);
  };

  if (!photos.length) return null;
  const total = photos.length + 1;
  const onDiorama = index === 0;
  const active = photos[Math.max(0, Math.min(index - 1, photos.length - 1))];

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
          <div className="gallery-slide gallery-slide-diorama" aria-hidden={!onDiorama}>
            <Suspense fallback={<div className="diorama-loading" />}>
              <SpotDiorama spotId={spotId} cat={cat} active={onDiorama} />
            </Suspense>
          </div>
          {photos.map((p, i) => (
            <button
              key={p.src}
              type="button"
              className="gallery-slide"
              onClick={() => {
                setIndex(i + 1);
                setLightbox(true);
              }}
              aria-label={"Open photo " + (i + 2) + " of " + total + " fullscreen"}
              tabIndex={i + 1 === index ? 0 : -1}
            >
              {(() => {
              const u = photoUrl(p.src);
              const isLoaded = !!loadedSrcs[u];
              return (
                <span className={"gallery-img-wrap" + (isLoaded ? " is-loaded" : "")}>
                  <img
                    src={u}
                    alt={p.caption}
                    loading="eager"
                    decoding="async"
                    fetchPriority={index === i + 1 ? "high" : "auto"}
                    draggable={false}
                    ref={(el) => {
                      if (el && el.complete && el.naturalWidth > 0 && !loadedSrcs[u]) {
                        setLoadedSrcs((prev) => ({ ...prev, [u]: true }));
                      }
                    }}
                    onLoad={() => setLoadedSrcs((prev) => (prev[u] ? prev : { ...prev, [u]: true }))}
                  />
                </span>
              );
            })()}
            </button>
          ))}
        </div>
        {!onDiorama && active?.tag && <span className="gallery-tag">{active.tag}</span>}
        
        {!onDiorama && <span className="gallery-expand" aria-hidden="true">
          <Expand size={13} strokeWidth={2} />
        </span>}
        {total > 1 && (
          <>
            <button type="button" className="gallery-nav gallery-prev" aria-label="Previous slide" onClick={() => goTo(index - 1)}>
              <ChevronLeft size={18} strokeWidth={2.2} />
            </button>
            <button type="button" className="gallery-nav gallery-next" aria-label="Next slide" onClick={() => goTo(index + 1)}>
              <ChevronRight size={18} strokeWidth={2.2} />
            </button>
          </>
        )}
      </div>
      {photos.length > 0 && (
      <div className="hero-switch" role="tablist" aria-label="Diorama or photos" data-hero-switch>
        <button type="button" role="tab" aria-selected={onDiorama} className={"hero-switch-opt" + (onDiorama ? " is-active" : "")} data-hero-diorama onClick={() => goTo(0)}>
          3D Diorama
        </button>
        <button type="button" role="tab" aria-selected={!onDiorama} className={"hero-switch-opt" + (!onDiorama ? " is-active" : "")} data-hero-photos onClick={() => goTo(onDiorama ? 1 : index)}>
          Photos ({photos.length})
        </button>
      </div>
      )}
      <div className="gallery-meta">
        <p className="gallery-caption">{onDiorama ? "Laser-cut wooden cutaway of " + spotName : active.caption}</p>
        {total > 1 && (
          <div className="gallery-dots" role="tablist" aria-label="Choose slide">
            {Array.from({ length: total }, (_, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={i === 0 ? "3D diorama" : "Photo " + (i + 1)}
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
            index={Math.max(0, index - 1)}
            spotName={spotName}
            onIndex={(i) => goTo(i + 1, false)}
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
          <button type="button" className="lightbox-nav lightbox-prev" aria-label="Previous slide" onClick={() => step(-1)}>
            <ChevronLeft size={26} strokeWidth={2} />
          </button>
          <button type="button" className="lightbox-nav lightbox-next" aria-label="Next slide" onClick={() => step(1)}>
            <ChevronRight size={26} strokeWidth={2} />
          </button>
        </>
      )}
    </div>
  );
}

export default memo(PhotoGalleryInner);
