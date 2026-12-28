import { memo } from "react";
import { CloudRain, Compass, Footprints, MapPin, Navigation } from "lucide-react";
import { NAPLES_TOURS, RUN_ROUTES, type TourKind } from "./runsAndTours";

type Props = {
  activeRunIds: string[];
  onToggleRun: (id: string) => void;
  showRunParks: boolean;
  onToggleRunParks: () => void;
  onFlyTo: (lng: number, lat: number, spotId?: string) => void;
};

const TOUR_GROUPS: { kind: TourKind; title: string }[] = [
  { kind: "food", title: "Street-Food Tours" },
  { kind: "walking", title: "Walking Tours" },
  { kind: "history", title: "History & Underground (Rainy Mode)" },
];

function RunsToursPanel({
  activeRunIds,
  onToggleRun,
  showRunParks,
  onToggleRunParks,
  onFlyTo,
}: Props) {
  return (
    <div className="runs-tours-panel" data-runs-tours>
      <section className="game-card">
        <div className="runs-head">
          <div>
            <h3><Footprints size={15} strokeWidth={2} /> Suggested 5 to 10 km Runs</h3>
            <p className="vital-sub">Toggle scenic polylines onto the 3D map</p>
          </div>
          <button
            type="button"
            className={"pill pill-sm" + (showRunParks ? " is-active" : "")}
            aria-pressed={showRunParks}
            onClick={onToggleRunParks}
          >
            {showRunParks ? "Park pins on" : "Show park pins"}
          </button>
        </div>

        <ul className="run-route-list">
          {RUN_ROUTES.map((r) => {
            const on = activeRunIds.includes(r.id);
            return (
              <li key={r.id} className={"run-route-item" + (on ? " is-active" : "")}>
                <div className="run-route-top">
                  <span className="run-swatch" style={{ background: r.color }} aria-hidden="true" />
                  <div className="run-route-copy">
                    <strong>{r.name}</strong>
                    <span className="run-route-meta">{r.distanceLabel} · {r.profile}</span>
                  </div>
                  <button
                    type="button"
                    className={"pill pill-sm" + (on ? " is-active" : "")}
                    aria-pressed={on}
                    data-run-toggle={r.id}
                    onClick={() => onToggleRun(r.id)}
                  >
                    {on ? "On map" : "Plot run"}
                  </button>
                </div>
                <p className="run-route-desc">{r.summary}</p>
              </li>
            );
          })}
        </ul>
      </section>

      {TOUR_GROUPS.map((grp) => (
        <section key={grp.kind} className="game-card">
          <h3><Compass size={15} strokeWidth={2} /> {grp.title}</h3>
          <ul className="tour-list">
            {NAPLES_TOURS.filter((t) => t.kind === grp.kind).map((t) => (
              <li key={t.id} className="tour-item">
                <div className="tour-head">
                  <strong>{t.name}</strong>
                  {t.rainyFriendly && (
                    <span className="tour-rain-tag">
                      <CloudRain size={12} strokeWidth={2} /> Rainy Mode
                    </span>
                  )}
                </div>
                <div className="tour-meta">
                  <span>{t.duration}</span>
                  <span>{t.price}</span>
                  <span>{t.schedule}</span>
                </div>
                <p className="tour-desc">{t.summary}</p>
                <div className="tour-foot">
                  <span className="tour-meet"><MapPin size={12} strokeWidth={2} /> {t.meetingPoint}</span>
                  <button
                    type="button"
                    className="tour-fly-btn"
                    onClick={() => onFlyTo(t.lng, t.lat, t.spotId)}
                  >
                    <Navigation size={12} strokeWidth={2} /> Fly to start
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="game-card">
        <h3><CloudRain size={15} strokeWidth={2} /> Rainy-Day English Escape Rooms</h3>
        <p className="vital-sub">Hidden on sunny days so the map stays calm; turn on Rainy Mode or tap below to jump straight there.</p>
        <div className="escape-quick-row">
          <button type="button" className="tour-fly-btn" onClick={() => onFlyTo(14.251577, 40.8393775, "escape_napoli")}>
            <Navigation size={12} strokeWidth={2} /> Escape Napoli
          </button>
          <button type="button" className="tour-fly-btn" onClick={() => onFlyTo(14.25565, 40.8466, "aenigma_escape_room")}>
            <Navigation size={12} strokeWidth={2} /> AENIGMA Naples
          </button>
        </div>
      </section>
    </div>
  );
}

export default memo(RunsToursPanel);
