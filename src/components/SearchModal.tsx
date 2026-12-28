import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronRight, CornerDownLeft, Search, Utensils, X } from "lucide-react";
import {
  INDEXED_DISH_COUNT,
  INDEXED_SPOT_COUNT,
  QUICK_SEARCH_CHIPS,
  searchSpotsAndDishes,
  type SearchHit,
} from "../search";
import { SPOTS, dayBadge, type Spot } from "../spots";
import { CatIcon } from "./icons";

export type SearchModalProps = {
  open?: boolean;
  onClose: () => void;
  onSelectSpot: (spot: Spot) => void;
  visited?: Record<string, boolean>;
  initialQuery?: string;
};

const STARTER_HITS: SearchHit[] = SPOTS.filter((s) => s.starter || s.day === "fri")
  .slice(0, 6)
  .map((spot) => ({
    spot,
    matchReason: spot.starter ? "Starter pick" : "Itinerary stop",
  }));

function SearchModal({
  open = true,
  onClose,
  onSelectSpot,
  visited,
  initialQuery = "",
}: SearchModalProps) {
  const [query, setQuery] = useState(initialQuery);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => {
      window.cancelAnimationFrame(frame);
      prev?.focus();
    };
  }, [open]);

  const trimmed = query.trim();
  const hits = useMemo<SearchHit[]>(() => {
    if (!trimmed) return STARTER_HITS;
    return searchSpotsAndDishes(trimmed, 24);
  }, [trimmed]);

  const clampedIndex = hits.length > 0 ? Math.min(activeIndex, hits.length - 1) : 0;

  useEffect(() => {
    if (!open) return;
    const list = listRef.current;
    if (!list) return;
    const activeEl = list.querySelector<HTMLElement>(`[data-search-index="${clampedIndex}"]`);
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [clampedIndex, open]);

  if (!open) return null;

  const choose = (hit: SearchHit) => {
    onSelectSpot(hit.spot);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (hits.length === 0) return;
      setActiveIndex((cur) => (cur + 1) % hits.length);
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (hits.length === 0) return;
      setActiveIndex((cur) => (cur - 1 + hits.length) % hits.length);
      return;
    }
    if (e.key === "Enter" && hits.length > 0) {
      e.preventDefault();
      choose(hits[clampedIndex]);
    }
  };

  const handleChipClick = (chipQuery: string) => {
    setQuery((cur) => (cur.trim().toLowerCase() === chipQuery.toLowerCase() ? "" : chipQuery));
    setActiveIndex(0);
    inputRef.current?.focus();
  };

  return (
    <div
      className="modal-scrim search-scrim"
      data-search-modal
      onClick={onClose}
      onKeyDown={handleKeyDown}
    >
      <section
        className="sheet-modal search-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Search spots and dishes"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="search-input-wrap">
          <Search size={18} strokeWidth={2} className="search-input-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            className="search-input"
            data-search-input
            value={query}
            placeholder="Search spots, neighborhoods, or dishes (e.g. ragu, margherita, Vomero)..."
            aria-label="Search spots and dishes"
            aria-controls="napoli-search-results"
            aria-activedescendant={hits.length > 0 ? `napoli-search-hit-${clampedIndex}` : undefined}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
          />
          {query && (
            <button
              type="button"
              className="search-clear"
              aria-label="Clear search"
              onClick={() => {
                setQuery("");
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
            >
              <X size={15} strokeWidth={2.2} />
            </button>
          )}
          <button
            type="button"
            className="card-close in-flow search-close"
            aria-label="Close search"
            onClick={onClose}
          >
            <X size={17} strokeWidth={2} />
          </button>
        </div>

        <div className="search-chips" role="group" aria-label="Quick filters">
          {QUICK_SEARCH_CHIPS.map((chip) => {
            const active = trimmed.toLowerCase() === chip.query.toLowerCase();
            return (
              <button
                key={chip.label}
                type="button"
                className={"search-chip" + (active ? " is-active" : "")}
                aria-pressed={active}
                data-search-chip={chip.label}
                onClick={() => handleChipClick(chip.query)}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        <div className="search-status">
          {trimmed ? (
            <span>
              {hits.length === 0
                ? `No matches for "${trimmed}"`
                : `${hits.length} ${hits.length === 1 ? "match" : "matches"} across ${INDEXED_SPOT_COUNT} spots & ${INDEXED_DISH_COUNT} dishes`}
            </span>
          ) : (
            <span>
              Starter picks · Search {INDEXED_SPOT_COUNT} spots &amp; {INDEXED_DISH_COUNT} signature dishes
            </span>
          )}
        </div>

        {hits.length === 0 ? (
          <div className="search-empty" role="status">
            <p className="search-empty-title">Nothing found for &ldquo;{trimmed}&rdquo;</p>
            <p className="search-empty-sub">
              Try a spot name like Michele, a neighborhood like Vomero, or a dish like margherita, ragu, sfogliatella, or pistacchio.
            </p>
          </div>
        ) : (
          <ul
            ref={listRef}
            id="napoli-search-results"
            className="search-results"
            role="listbox"
            aria-label="Search results"
          >
            {hits.map((hit, idx) => {
              const isActive = idx === clampedIndex;
              const isVisited = !!visited?.[hit.spot.id];
              return (
                <li
                  key={hit.spot.id}
                  id={`napoli-search-hit-${idx}`}
                  role="option"
                  aria-selected={isActive}
                  data-search-index={idx}
                  data-search-hit={hit.spot.id}
                >
                  <button
                    type="button"
                    className={"search-hit" + (isActive ? " is-active" : "")}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => choose(hit)}
                  >
                    <span className={"search-hit-icon" + (isVisited ? " is-visited" : "")} aria-hidden="true">
                      {isVisited ? <Check size={14} strokeWidth={2.5} /> : <CatIcon cat={hit.spot.cat} size={14} />}
                    </span>
                    <span className="search-hit-body">
                      <span className="search-hit-top">
                        <span className="search-hit-name">{hit.spot.name}</span>
                        <span className="search-hit-reason">{hit.matchReason}</span>
                      </span>
                      <span className="search-hit-meta">
                        <span>{hit.spot.cat}</span>
                        <span aria-hidden="true">·</span>
                        <span>{hit.spot.area}</span>
                        {hit.spot.day && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="search-hit-day">{dayBadge(hit.spot.day)}</span>
                          </>
                        )}
                      </span>
                      {hit.matchedDish && (
                        <span className="search-hit-dish">
                          <Utensils size={11} strokeWidth={2.1} aria-hidden="true" />
                          <span className="search-hit-dish-name">{hit.matchedDish.name}</span>
                          {hit.matchedDish.price && (
                            <span className="search-hit-dish-price">{hit.matchedDish.price}</span>
                          )}
                        </span>
                      )}
                    </span>
                    <ChevronRight size={16} strokeWidth={2} className="search-hit-chev" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <div className="search-foot" aria-hidden="true">
          <span>↑↓ Navigate</span>
          <span>
            <CornerDownLeft size={11} strokeWidth={2.2} /> Jump to spot
          </span>
          <span>Esc Close</span>
        </div>
      </section>
    </div>
  );
}

export default memo(SearchModal);
