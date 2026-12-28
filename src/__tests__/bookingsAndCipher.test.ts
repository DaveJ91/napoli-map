import { describe, expect, it } from "vitest";
import { BOOKINGS, bookedCount, isBooked } from "../bookings";
import { CIPHER_CLUES, isCipherComplete, isClueSolved, normalizeCipherInput } from "../cipher";
import { OPENING_NOTES, OPENING_NOTE_BY_SPOT_ID, SPOT_BY_ID, SPOTS } from "../spots";

describe("spots, bookings, and cipher integrity", () => {
  it("SPOT_BY_ID maps every spot uniquely with valid coordinates", () => {
    expect(SPOT_BY_ID.size).toBe(SPOTS.length);
    for (const s of SPOTS) {
      expect(SPOT_BY_ID.get(s.id)).toBe(s);
      expect(s.lat).toBeGreaterThan(40.5);
      expect(s.lat).toBeLessThan(41.1);
      expect(s.lng).toBeGreaterThan(13.9);
      expect(s.lng).toBeLessThan(14.6);
    }
    expect(OPENING_NOTE_BY_SPOT_ID.size).toBe(OPENING_NOTES.length);
  });

  it("BOOKINGS reference valid spots and default/override booked state works", () => {
    for (const b of BOOKINGS) {
      expect(SPOT_BY_ID.has(b.spotId)).toBe(true);
    }
    expect(bookedCount({})).toBe(1); // 50 Kalo defaultBooked: true
    expect(isBooked(BOOKINGS[0], { kalo: { booked: false } })).toBe(false);
    expect(bookedCount({ vesuvius: { booked: true }, pompei_bad: { booked: true } })).toBe(2);
  });

  it("Napoli Cipher solves clues via manual unlock or visited spots and normalizes accents", () => {
    expect(normalizeCipherInput("  Rione Sanità! ")).toBe("rione sanita");
    expect(isClueSolved(CIPHER_CLUES[0], { c1: true }, {})).toBe(true);
    expect(isClueSolved(CIPHER_CLUES[0], {}, { ovo: true })).toBe(true);
    expect(isCipherComplete({}, {})).toBe(false);
    expect(
      isCipherComplete({ c1: true, c2: true, c3: true }, { sanita: true, elmo: true, diaz: true }),
    ).toBe(true);
  });
});
