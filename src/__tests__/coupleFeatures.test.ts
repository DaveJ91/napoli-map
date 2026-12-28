import { describe, expect, it } from "vitest";
import {
  ALL_QUEST_IDS,
  MINI_QUESTS,
  computeChampions,
  getNaplesSunsetLabel,
  parseGpx,
  quickTagsForSpot,
  type SpotRecord,
} from "../coupleFeatures";
import { FITNESS_CHALLENGES, LOCAL_SIDE_QUESTS } from "../runsAndTours";
import { SPOT_BY_ID, SPOTS } from "../spots";

describe("coupleFeatures", () => {
  it("ALL_QUEST_IDS includes every mini-quest, fitness challenge, and side quest", () => {
    const idSet = new Set<string>(ALL_QUEST_IDS);
    for (const q of MINI_QUESTS) expect(idSet.has(q.id)).toBe(true);
    for (const c of FITNESS_CHALLENGES) expect(idSet.has(c.id)).toBe(true);
    for (const s of LOCAL_SIDE_QUESTS) expect(idSet.has(s.id)).toBe(true);
    expect(ALL_QUEST_IDS.length).toBe(19);
  });

  it("computeChampions reveals only spots scored by both players and ranks by average", () => {
    const records: Record<string, SpotRecord> = {
      michele: { davidScore: 9, aleScore: 8, davidTag: "Classic" },
      kalo: { davidScore: 10, aleScore: 9, aleTag: "Best Crust" },
      mexico: { davidScore: 9 }, // single player only -> hidden
      sansone: { davidScore: 8, aleScore: 8 },
    };
    const champs = computeChampions(records, SPOTS);
    expect(champs.leaderboard).toHaveLength(3);
    expect(champs.overall?.spot.id).toBe("kalo");
    expect(champs.overall?.avg).toBe(9.5);
    expect(champs.pizza?.spot.id).toBe("kalo");
    expect(champs.coffee?.spot.id).toBe("sansone");
    expect(champs.eats).toBeNull();
  });

  it("parseGpx parses track points, computes distance, and simplifies long tracks", () => {
    const pts = Array.from({ length: 750 }, (_, i) => {
      const lat = 40.83 + i * 0.00003;
      const lng = 14.24 + Math.sin(i / 15) * 0.0005;
      return `<trkpt lat="${lat.toFixed(6)}" lon="${lng.toFixed(6)}"></trkpt>`;
    }).join("");
    const xml = `<?xml version="1.0"?><gpx><trk><trkseg>${pts}</trkseg></trk></gpx>`;
    const route = parseGpx(xml, "lungomare.gpx");
    expect(route.points.length).toBeGreaterThanOrEqual(2);
    expect(route.points.length).toBeLessThanOrEqual(600);
    expect(route.totalKm).toBeGreaterThan(2);
    expect(route.fileName).toBe("lungomare.gpx");
  });

  it("parseGpx throws on malformed XML or missing points", () => {
    expect(() => parseGpx("<gpx><trk></trk></gpx>", "empty.gpx")).toThrow();
  });

  it("getNaplesSunsetLabel returns countdown before 17:00 CET and golden hour after", () => {
    // 14:30 CET = 13:30 UTC in Jan
    const before = getNaplesSunsetLabel(new Date(Date.UTC(2027, 0, 16, 13, 30)));
    expect(before.isCountdown).toBe(true);
    expect(before.text).toContain("2h 30m");

    // 18:00 CET = 17:00 UTC in Jan
    const after = getNaplesSunsetLabel(new Date(Date.UTC(2027, 0, 16, 17, 0)));
    expect(after.isCountdown).toBe(false);
    expect(after.text).toContain("17:00 CET");
  });

  it("quickTagsForSpot returns pastry tags for Attanasio and pizza tags for Da Michele", () => {
    expect(quickTagsForSpot(SPOT_BY_ID.get("attanasio")!)).toContain("Riccia");
    expect(quickTagsForSpot(SPOT_BY_ID.get("michele")!)).toContain("Best Margherita");
  });
});
