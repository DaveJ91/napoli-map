import { describe, expect, it, vi } from "vitest";
import type { Map as MLMap } from "maplibre-gl";
import { DAY_STOP_ORDER, SPOT_BY_ID, type Spot, type TripDay } from "../spots";
import {
  buildWalkingPath,
  computeDayWalkSummary,
  estimateWalkBetween,
  haversineKm,
} from "../map/walkingRoutes";
import {
  createRouteOverlay,
  renderRouteOverlay,
  syncRouteOverlay,
  type RouteRenderState,
} from "../map/routeOverlay";

function mustSpot(id: string): Spot {
  const spot = SPOT_BY_ID.get(id);
  if (!spot) throw new Error(`Missing test spot: ${id}`);
  return spot;
}

describe("walkingRoutes - Naples street-snapped pedestrian routing", () => {
  it("snaps Centro Storico legs (Da Michele -> Sorbillo -> Gambrinus) to real streets", () => {
    const michele = mustSpot("michele");
    const sorbillo = mustSpot("sorbillo");
    const gambrinus = mustSpot("gran_caffe_gambrinus");

    const summary = computeDayWalkSummary([michele, sorbillo, gambrinus]);

    expect(summary.legs).toHaveLength(2);
    expect(summary.legs[0].fromId).toBe("michele");
    expect(summary.legs[0].toId).toBe("sorbillo");
    expect(summary.legs[1].fromId).toBe("sorbillo");
    expect(summary.legs[1].toId).toBe("gran_caffe_gambrinus");

    // Both legs should follow multiple intermediate street waypoints rather than straight chords.
    expect(summary.legs[0].snapped).toBe(true);
    expect(summary.legs[0].coords.length).toBeGreaterThan(3);
    expect(summary.legs[1].snapped).toBe(true);
    expect(summary.legs[1].coords.length).toBeGreaterThan(4);

    // Street path distance should be at least crow-flies distance and realistic for historic streets.
    const crowLeg1 = haversineKm([michele.lng, michele.lat], [sorbillo.lng, sorbillo.lat]);
    const crowLeg2 = haversineKm([sorbillo.lng, sorbillo.lat], [gambrinus.lng, gambrinus.lat]);
    expect(summary.legs[0].distanceKm).toBeGreaterThanOrEqual(Number(crowLeg1.toFixed(2)) - 0.02);
    expect(summary.legs[0].distanceKm).toBeLessThan(crowLeg1 * 1.75);
    expect(summary.legs[1].distanceKm).toBeGreaterThanOrEqual(Number(crowLeg2.toFixed(2)) - 0.02);
    expect(summary.legs[1].distanceKm).toBeLessThan(crowLeg2 * 1.65);

    // Combined polyline starts at Da Michele, ends at Gambrinus, and has no consecutive duplicates.
    expect(summary.polyline[0]).toEqual([michele.lng, michele.lat]);
    expect(summary.polyline[summary.polyline.length - 1]).toEqual([gambrinus.lng, gambrinus.lat]);
    for (let i = 1; i < summary.polyline.length; i++) {
      const prev = summary.polyline[i - 1];
      const cur = summary.polyline[i];
      expect(prev[0] === cur[0] && prev[1] === cur[1]).toBe(false);
    }

    // Total km is rounded to 1 decimal place and flat Centro Storico has no steep hill warnings.
    expect(summary.totalKm).toBe(Math.round(summary.totalKm * 10) / 10);
    expect(summary.totalKm).toBeGreaterThan(2.0);
    expect(summary.totalKm).toBeLessThan(3.6);
    expect(summary.totalMinutes).toBe(summary.legs[0].walkMinutes + summary.legs[1].walkMinutes);
    expect(summary.totalMinutes).toBeGreaterThanOrEqual(25);
    expect(summary.totalMinutes).toBeLessThanOrEqual(55);
    expect(summary.hillWarnings).toEqual([]);
  });

  it("snaps the Lungomare seafront walk from Castel dell'Ovo to 50 Kalo", () => {
    const ovo = mustSpot("ovo");
    const kalo = mustSpot("kalo");
    const path = buildWalkingPath(ovo, kalo);

    expect(path.length).toBeGreaterThanOrEqual(5);
    expect(path[0]).toEqual([ovo.lng, ovo.lat]);
    expect(path[path.length - 1]).toEqual([kalo.lng, kalo.lat]);

    const est = estimateWalkBetween(ovo, kalo);
    expect(est.distanceKm).toBeGreaterThan(1.9);
    expect(est.distanceKm).toBeLessThan(2.8);
    expect(est.walkMinutes).toBeGreaterThanOrEqual(24);
    expect(est.walkMinutes).toBeLessThanOrEqual(40);
    expect(est.hillWarning).toBeNull();
  });

  it("gracefully falls back to a direct segment for Pompeii and out-of-city day trips", () => {
    const pompeii = mustSpot("pompeii");
    const esterina = mustSpot("esterina");
    const corricella = mustSpot("corricella");

    const pompeiiPath = buildWalkingPath(pompeii, esterina);
    expect(pompeiiPath).toEqual([
      [pompeii.lng, pompeii.lat],
      [esterina.lng, esterina.lat],
    ]);

    const summary = computeDayWalkSummary([pompeii, esterina]);
    expect(summary.legs).toHaveLength(1);
    expect(summary.legs[0].snapped).toBe(false);
    expect(summary.legs[0].coords).toHaveLength(2);
    expect(summary.legs[0].distanceKm).toBeGreaterThan(20);
    expect(summary.legs[0].hillWarning).toBeNull();
    expect(summary.totalKm).toBeGreaterThan(20);

    // Procida island stop also falls back cleanly to a direct segment.
    const procidaPath = buildWalkingPath(mustSpot("molo_beverello"), corricella);
    expect(procidaPath).toHaveLength(2);

    // Arbitrary distant coordinate outside Naples (>450m from graph) falls back cleanly.
    const farEst = estimateWalkBetween({ lng: 12.4964, lat: 41.9028 }, esterina);
    expect(farEst.distanceKm).toBeGreaterThan(150);
    expect(farEst.walkMinutes).toBeGreaterThan(1500);
  });

  it("adds hill climb penalty to walk time and warns on Vomero, Capodimonte, and Posillipo climbs", () => {
    const concettina = mustSpot("concettina");
    const elmo = mustSpot("elmo");
    const carmela = mustSpot("carmela");
    const lego = mustSpot("lego");
    const poppella = mustSpot("poppella");
    const capodimonte = mustSpot("capodimonte");
    const kalo = mustSpot("kalo");
    const bilancione = mustSpot("bilancione");

    // Climb from Rione Sanita up to Castel Sant'Elmo (~250m) triggers Vomero funicular warning & climb penalty.
    const upVomero = estimateWalkBetween(concettina, elmo);
    const flatPaceMinutes = (upVomero.distanceKm / 4.5) * 60;
    expect(upVomero.hillWarning).not.toBeNull();
    expect(upVomero.hillWarning?.toLowerCase()).toContain("vomero");
    expect(upVomero.hillWarning?.toLowerCase()).toContain("funicular");
    expect(upVomero.walkMinutes).toBeGreaterThan(Math.round(flatPaceMinutes) + 12);

    // Walking DOWN from Castel Sant'Elmo to Trattoria da Carmela does not trigger an uphill warning.
    const downFromVomero = estimateWalkBetween(elmo, carmela);
    expect(downFromVomero.hillWarning).toBeNull();

    // Staying on the Vomero plateau (LEGO Store -> Castel Sant'Elmo) does not trigger a steep climb warning.
    const acrossVomero = estimateWalkBetween(lego, elmo);
    expect(acrossVomero.hillWarning).toBeNull();

    // Climbing up to Capodimonte triggers Capodimonte hill warning.
    const upCapodimonte = estimateWalkBetween(poppella, capodimonte);
    expect(upCapodimonte.hillWarning).not.toBeNull();
    expect(upCapodimonte.hillWarning?.toLowerCase()).toContain("capodimonte");

    // Climbing up to Posillipo ridge triggers Posillipo warning.
    const upPosillipo = estimateWalkBetween(kalo, bilancione);
    expect(upPosillipo.hillWarning).not.toBeNull();
    expect(upPosillipo.hillWarning?.toLowerCase()).toContain("posillipo");

    // Multiple Vomero climbs in one day deduplicate cleanly in hillWarnings.
    const repeatedClimbs = computeDayWalkSummary([concettina, elmo, carmela, lego]);
    expect(repeatedClimbs.hillWarnings).toHaveLength(1);
    expect(repeatedClimbs.hillWarnings[0].toLowerCase()).toContain("vomero");
  });

  it("handles live GPS estimates and edge cases (0 stops, 1 stop, identical point)", () => {
    expect(computeDayWalkSummary([])).toEqual({
      legs: [],
      polyline: [],
      totalKm: 0,
      totalMinutes: 0,
      hillWarnings: [],
    });

    const michele = mustSpot("michele");
    const single = computeDayWalkSummary([michele]);
    expect(single.legs).toEqual([]);
    expect(single.totalKm).toBe(0);
    expect(single.totalMinutes).toBe(0);
    expect(single.polyline).toEqual([[michele.lng, michele.lat]]);

    const sameSpot = estimateWalkBetween({ lng: michele.lng, lat: michele.lat }, michele);
    expect(sameSpot.distanceKm).toBe(0);
    expect(sameSpot.walkMinutes).toBe(0);
    expect(sameSpot.hillWarning).toBeNull();

    // Live GPS at Piazza Dante walking to Sorbillo.
    const gpsToSorbillo = estimateWalkBetween({ lng: 14.2498, lat: 40.8491 }, mustSpot("sorbillo"));
    expect(gpsToSorbillo.distanceKm).toBeGreaterThan(0.4);
    expect(gpsToSorbillo.distanceKm).toBeLessThan(1.0);
    expect(gpsToSorbillo.walkMinutes).toBeGreaterThanOrEqual(5);
    expect(gpsToSorbillo.walkMinutes).toBeLessThanOrEqual(15);
    expect(gpsToSorbillo.hillWarning).toBeNull();
  });

  it("produces valid summaries for all four Naples trip itinerary days", () => {
    const days: TripDay[] = ["fri", "sat", "sun", "mon"];
    for (const day of days) {
      const stops = DAY_STOP_ORDER[day].map(mustSpot);
      const summary = computeDayWalkSummary(stops);
      expect(summary.legs).toHaveLength(Math.max(0, stops.length - 1));
      if (stops.length > 1) {
        expect(summary.polyline.length).toBeGreaterThan(stops.length);
        expect(summary.totalKm).toBeGreaterThan(0);
        expect(summary.totalMinutes).toBeGreaterThan(0);
      }
    }

    const sunSummary = computeDayWalkSummary(DAY_STOP_ORDER.sun.map(mustSpot));
    expect(sunSummary.hillWarnings.some((w) => w.toLowerCase().includes("vomero"))).toBe(true);
  });

  it("draws street-snapped day polylines in routeOverlay and keeps syncRouteOverlay alias", () => {
    expect(syncRouteOverlay).toBe(renderRouteOverlay);

    const container = document.createElement("div");
    const project = vi.fn(([lng, lat]: [number, number]) => ({
      x: (lng - 14.2) * 1000,
      y: (40.9 - lat) * 1000,
    }));
    const mockMap = {
      getContainer: () => container,
      project,
    } as unknown as MLMap;

    const overlay = createRouteOverlay(mockMap);
    const routeStops = [mustSpot("michele"), mustSpot("sorbillo"), mustSpot("gran_caffe_gambrinus")];
    const state: RouteRenderState = {
      routeStops,
      routes: {},
      showRoutes: false,
      procida: false,
      activeRunIds: [],
    };

    renderRouteOverlay(mockMap, overlay, state);
    const dAttr = overlay.dayLine.getAttribute("d") ?? "";
    const segmentCount = (dAttr.match(/L/g) ?? []).length;
    // Straight crow-flies for 3 stops would only have 2 "L" commands; street-snapped has many more.
    expect(segmentCount).toBeGreaterThan(6);
    expect(overlay.dayCasing.getAttribute("d")).toBe(dAttr);

    // Calling again on a subsequent 60fps frame produces the exact same path cleanly.
    syncRouteOverlay(mockMap, overlay, state);
    expect(overlay.dayLine.getAttribute("d")).toBe(dAttr);
  });
});
