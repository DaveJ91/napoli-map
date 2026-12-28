import { describe, expect, it } from "vitest";
import { distanceMeters, getRightNowPicks, getSpotOpenStatus } from "../openingHours";
import { SPOTS } from "../spots";

// Helper: build a Date in Europe/Rome winter time (CET = UTC+1)
function romeWinter(year: number, month: number, day: number, hour: number, minute = 0): Date {
  return new Date(Date.UTC(year, month - 1, day, hour - 1, minute, 0));
}

describe("getSpotOpenStatus", () => {
  it("returns open and closing_soon accurately during service windows", () => {
    // Fri 15 Jan 2027 13:00 CET: Da Michele open 11:00 to 23:00
    const open = getSpotOpenStatus("michele", romeWinter(2027, 1, 15, 13, 0));
    expect(open?.state).toBe("open");
    expect(open?.label).toBe("Open");
    expect(open?.detail).toBe("Until 23:00");

    // Fri 15 Jan 2027 22:30 CET: 30 min left -> closing_soon
    const soon = getSpotOpenStatus("michele", romeWinter(2027, 1, 15, 22, 30));
    expect(soon?.state).toBe("closing_soon");
    expect(soon?.label).toBe("Closes soon");
    expect(soon?.detail).toBe("Closes 23:00");
  });

  it("handles closed days and next opening window", () => {
    // Mon 18 Jan 2027 13:00 CET: Starita is closed Mondays
    const staritaMon = getSpotOpenStatus("starita", romeWinter(2027, 1, 18, 13, 0));
    expect(staritaMon?.state).toBe("closed");
    expect(staritaMon?.todayClosed).toBe(true);
    expect(staritaMon?.closureWarning).toContain("Closed Mondays");

    // Sat 16 Jan 2027 17:00 CET: 50 Kalo between lunch (12-16) and dinner (19-23:30)
    const kaloMidday = getSpotOpenStatus("kalo", romeWinter(2027, 1, 16, 17, 0));
    expect(kaloMidday?.state).toBe("closed");
    expect(kaloMidday?.todayClosed).toBe(false);
    expect(kaloMidday?.detail).toBe("Opens 19:00");
  });

  it("handles past-midnight spillover from previous day", () => {
    // Sat 16 Jan 2027 00:30 CET: Enoteca Belledonne Friday window is 16:30 to 01:00
    const spillover = getSpotOpenStatus("enoteca_belledonne", romeWinter(2027, 1, 16, 0, 30));
    expect(spillover?.state).toBe("closing_soon");
    expect(spillover?.detail).toBe("Closes 01:00");
  });

  it("returns null for spots with intentionally omitted unclear hours", () => {
    const t = romeWinter(2027, 1, 16, 12, 0);
    expect(getSpotOpenStatus("diaz", t)).toBeNull();
    expect(getSpotOpenStatus("venti", t)).toBeNull();
    expect(getSpotOpenStatus("attanasio", t)).toBeNull();
  });
});

describe("getRightNowPicks", () => {
  it("picks up to 3 open non-regional spots and respects nearLabel", () => {
    const lunch = romeWinter(2027, 1, 16, 13, 0);
    const res = getRightNowPicks(SPOTS, { userLngLat: null, rainy: false, now: lunch });
    expect(res.nearLabel).toBe("Near Centro Storico");
    expect(res.picks).toHaveLength(3);
    for (const pick of res.picks) {
      expect(pick.status.state).not.toBe("closed");
      expect(pick.spot.regional).toBeFalsy();
      expect(pick.spot.dayTrip).toBeFalsy();
    }
  });

  it("switches nearLabel when user location is passed and marks indoor picks in rainy mode", () => {
    const evening = romeWinter(2027, 1, 16, 20, 0);
    const res = getRightNowPicks(SPOTS, { userLngLat: [14.256, 40.85], rainy: true, now: evening });
    expect(res.nearLabel).toBe("Near you");
    expect(res.picks.length).toBeGreaterThan(0);
    expect(res.picks.some((p) => p.indoorNote === "Indoor pick")).toBe(true);
  });

  it("computes sensible walking distances in Naples", () => {
    // Da Michele to Sorbillo is roughly 650 to 900m
    const d = distanceMeters(40.8497, 14.2633, 40.8505, 14.2554);
    expect(d).toBeGreaterThan(500);
    expect(d).toBeLessThan(1200);
  });
});
