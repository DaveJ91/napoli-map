import { describe, expect, it } from "vitest";
import {
  computeCoupleProgress,
  computeDailyWagers,
  computeTripWagerTally,
  getVibeModifier,
  vitalDocId,
  type VitalsMap,
} from "../vitals";

describe("vitals and couple progression", () => {
  it("computes Peak, Dolce, and Steady vibe modifiers", () => {
    expect(getVibeModifier({ sleepScore: 84, stressLevel: 22 }).mode).toBe("peak");
    expect(getVibeModifier({ sleepScore: 84, stressLevel: 22 }).multiplier).toBe(1.25);
    expect(getVibeModifier({ sleepScore: 58, stressLevel: 30 }).mode).toBe("dolce");
    expect(getVibeModifier({ sleepScore: 72, stressLevel: 60 }).mode).toBe("dolce");
    expect(getVibeModifier({ sleepScore: 72, stressLevel: 40 }).mode).toBe("steady");
    expect(getVibeModifier(undefined).mode).toBe("steady");
  });

  it("awards XP for visits, reveals, polaroids, quests, vitals, and cipher completion", () => {
    const visited = { michele: true, kalo: true, concettina: true, lego: true };
    const records = {
      michele: { davidScore: 9, aleScore: 9, polaroidPhoto: "data:image/jpeg;base64,abc" },
    };
    const quests = {
      pedamentina: true,
      quest_protein_day: true,
      beat_the_funicular: true,
    };
    const vitals: VitalsMap = {
      [vitalDocId("sat", "david")]: {
        day: "sat",
        player: "david",
        activeCalories: 1150,
        sleepScore: 85,
        stressLevel: 20,
        proteinGrams: 145,
      },
    };

    const progress = computeCoupleProgress(visited, records, quests, vitals, true);
    // 4 visits (200) + 1 reveal (40) + 1 polaroid (45) + quests (80 + 150 + 200 = 430)
    // + cipher (300) + 1.25x Golden Slice (150) = 1165 XP -> Quartieri Local
    expect(progress.totalXp).toBe(1165);
    expect(progress.rank.name).toBe("Quartieri Local");
    expect(progress.goldenSlices).toBe(1);

    const unlockedIds = new Set(progress.badges.filter((b) => b.unlocked).map((b) => b.id));
    expect(unlockedIds.has("burn_1k")).toBe(true);
    expect(unlockedIds.has("world_pizza_day")).toBe(true);
    expect(unlockedIds.has("steps_400")).toBe(true);
    expect(unlockedIds.has("vomero_brick")).toBe(true);
    expect(unlockedIds.has("zen_sleeper")).toBe(true);
    expect(unlockedIds.has("low_stress")).toBe(true);
    expect(unlockedIds.has("vesuvius_cipher")).toBe(true);
  });

  it("computes daily steps gelato winner and better-sleep coffee buyer wagers", () => {
    const david = {
      day: "sat" as const,
      player: "david" as const,
      activeCalories: 950,
      sleepScore: 86,
      stressLevel: 26,
      steps: 18400,
    };
    const ale = {
      day: "sat" as const,
      player: "ale" as const,
      activeCalories: 920,
      sleepScore: 72,
      stressLevel: 31,
      steps: 15200,
    };

    const sat = computeDailyWagers(david, ale);
    expect(sat.steps.status).toBe("david");
    expect(sat.steps.winner).toBe("david");
    expect(sat.steps.buyer).toBe("ale");
    expect(sat.steps.summary).toContain("David wins gelato");

    // Better sleep score buys the other person a coffee
    expect(sat.sleep.status).toBe("david");
    expect(sat.sleep.betterSleeper).toBe("david");
    expect(sat.sleep.buyer).toBe("david");
    expect(sat.sleep.recipient).toBe("ale");
    expect(sat.sleep.summary).toBe("David buys Ale a coffee");

    const tied = computeDailyWagers(
      { ...david, steps: 14000, sleepScore: 80 },
      { ...ale, steps: 14000, sleepScore: 80 },
    );
    expect(tied.steps.status).toBe("tie");
    expect(tied.sleep.status).toBe("tie");

    const pending = computeDailyWagers(david, undefined);
    expect(pending.steps.status).toBe("pending");
    expect(pending.sleep.status).toBe("pending");

    const vitals: VitalsMap = {
      [vitalDocId("fri", "david")]: { ...david, day: "fri", steps: 11000, sleepScore: 68 },
      [vitalDocId("fri", "ale")]: { ...ale, day: "fri", steps: 14500, sleepScore: 84 },
      [vitalDocId("sat", "david")]: david,
      [vitalDocId("sat", "ale")]: ale,
    };
    const tally = computeTripWagerTally(vitals);
    expect(tally.gelatoEarned).toEqual({ david: 1, ale: 1 });
    expect(tally.coffeeOwedBy).toEqual({ david: 1, ale: 1 });
    expect(tally.decidedCount).toBe(4);
  });
});
