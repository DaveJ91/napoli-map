import { describe, expect, it } from "vitest";
import {
  INDEXED_DISH_COUNT,
  INDEXED_SPOT_COUNT,
  searchSpotsAndDishes,
} from "../search";
import { SPOTS } from "../spots";

describe("searchSpotsAndDishes", () => {
  it("indexes all 89 spots and all 124 menu dishes", () => {
    expect(INDEXED_SPOT_COUNT).toBe(SPOTS.length);
    expect(INDEXED_SPOT_COUNT).toBe(89);
    expect(INDEXED_DISH_COUNT).toBe(124);
  });

  it("returns empty array for blank queries or non-positive limits", () => {
    expect(searchSpotsAndDishes("")).toEqual([]);
    expect(searchSpotsAndDishes("   ")).toEqual([]);
    expect(searchSpotsAndDishes("michele", 0)).toEqual([]);
  });

  it("finds Da Michele as the top hit when searching by spot name 'michele'", () => {
    const hits = searchSpotsAndDishes("michele");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].spot.id).toBe("michele");
    expect(hits[0].spot.name).toContain("Michele");
    expect(hits[0].matchReason).toBe("Spot name");
  });

  it("finds Vomero neighborhood spots when searching 'Vomero'", () => {
    const hits = searchSpotsAndDishes("Vomero");
    expect(hits.length).toBeGreaterThanOrEqual(4);
    const topAreas = hits.slice(0, 4).map((h) => h.spot.area.toLowerCase());
    expect(topAreas.every((a) => a.includes("vomero"))).toBe(true);
    expect(hits.some((h) => h.spot.id === "venti")).toBe(true);
    expect(hits.some((h) => h.spot.id === "elmo")).toBe(true);
  });

  it("matches 'margherita' across signature pizzeria menus with matchedDish info", () => {
    const hits = searchSpotsAndDishes("margherita");
    expect(hits.length).toBeGreaterThanOrEqual(4);
    const ids = hits.map((h) => h.spot.id);
    expect(ids).toContain("michele");
    expect(ids).toContain("sorbillo");
    expect(ids).toContain("kalo");
    for (const hit of hits.slice(0, 4)) {
      expect(hit.matchedDish).toBeDefined();
      expect(hit.matchedDish?.name.toLowerCase()).toContain("margherita");
    }
  });

  it("folds accents so 'ragu' matches ragù dishes at Tandem and Osteria della Mattonella", () => {
    const hits = searchSpotsAndDishes("ragu");
    expect(hits.length).toBeGreaterThanOrEqual(2);
    const ids = hits.map((h) => h.spot.id);
    expect(ids).toContain("tandem");
    expect(ids).toContain("mattonella");
    const tandemHit = hits.find((h) => h.spot.id === "tandem");
    expect(tandemHit?.matchedDish?.name.toLowerCase()).toContain("rag");
  });

  it("finds sfogliatella spots and dishes when searching 'sfogliatella'", () => {
    const hits = searchSpotsAndDishes("sfogliatella");
    expect(hits.length).toBeGreaterThanOrEqual(3);
    const ids = hits.map((h) => h.spot.id);
    expect(ids).toContain("attanasio");
    expect(ids).toContain("poppella");
    const attanasioHit = hits.find((h) => h.spot.id === "attanasio");
    expect(attanasioHit?.matchedDish?.name.toLowerCase()).toContain("sfogliatella");
  });

  it("finds menu-only dishes like 'pistacchio' at Poppella with matchedDish metadata", () => {
    const hits = searchSpotsAndDishes("pistacchio");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].spot.id).toBe("poppella");
    expect(hits[0].matchedDish?.name).toBe("Fiocco di neve al pistacchio");
    expect(hits[0].matchReason).toBe("Signature dish");
  });

  it("respects the limit argument and never duplicates a spot", () => {
    const hits = searchSpotsAndDishes("pizza", 5);
    expect(hits).toHaveLength(5);
    const uniqueIds = new Set(hits.map((h) => h.spot.id));
    expect(uniqueIds.size).toBe(hits.length);
  });
});
