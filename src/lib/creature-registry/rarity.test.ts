import { describe, expect, it } from "vitest";
import { listCreatures } from "./index";
import {
  DISCOVERY_PITY_LEGENDARY_AFTER,
  DISCOVERY_PITY_RARE_AFTER,
  DISCOVERY_RARITY_WEIGHTS,
  HATCH_PITY_LEGENDARY_AFTER,
  HATCH_PITY_RARE_AFTER,
  HATCH_RARITY_WEIGHTS,
  discoveryForceRarities,
  hatchForceRarities,
  pickCreatureByRarity,
  rarityForCreature,
  type CreatureRarity,
} from "./rarity";

const roster = listCreatures("forest");

function tally(
  weights: Record<CreatureRarity, number>,
  n: number,
  saltPrefix: string,
): Record<CreatureRarity, number> {
  const counts: Record<CreatureRarity, number> = {
    common: 0,
    uncommon: 0,
    rare: 0,
    legendary: 0,
  };
  for (let i = 0; i < n; i++) {
    const id = pickCreatureByRarity({
      seed: `dist-${saltPrefix}`,
      salt: `${saltPrefix}:${i}`,
      roster,
      weights,
    });
    counts[rarityForCreature(id ?? "")] += 1;
  }
  return counts;
}

describe("rarity weights", () => {
  it("keeps discovery and hatch pools independent and tunable", () => {
    expect(DISCOVERY_RARITY_WEIGHTS).toEqual({
      common: 60,
      uncommon: 28,
      rare: 10,
      legendary: 2,
    });
    expect(HATCH_RARITY_WEIGHTS).toEqual({
      common: 25,
      uncommon: 40,
      rare: 28,
      legendary: 7,
    });
  });

  it("draws discovery tiers near 60/28/10/2 over many seeds", () => {
    const n = 8000;
    const counts = tally(DISCOVERY_RARITY_WEIGHTS, n, "disc");
    expect(counts.common / n).toBeGreaterThan(0.55);
    expect(counts.common / n).toBeLessThan(0.65);
    expect(counts.uncommon / n).toBeGreaterThan(0.23);
    expect(counts.uncommon / n).toBeLessThan(0.33);
    expect(counts.rare / n).toBeGreaterThan(0.07);
    expect(counts.rare / n).toBeLessThan(0.13);
    expect(counts.legendary / n).toBeGreaterThan(0.01);
    expect(counts.legendary / n).toBeLessThan(0.035);
  });

  it("draws hatch tiers near 25/40/28/7 over many seeds", () => {
    const n = 8000;
    const counts = tally(HATCH_RARITY_WEIGHTS, n, "hatch");
    expect(counts.common / n).toBeGreaterThan(0.2);
    expect(counts.common / n).toBeLessThan(0.3);
    expect(counts.uncommon / n).toBeGreaterThan(0.35);
    expect(counts.uncommon / n).toBeLessThan(0.45);
    expect(counts.rare / n).toBeGreaterThan(0.23);
    expect(counts.rare / n).toBeLessThan(0.33);
    expect(counts.legendary / n).toBeGreaterThan(0.045);
    expect(counts.legendary / n).toBeLessThan(0.1);
  });

  it("boosts unseen species inside a tier without excluding repeats", () => {
    const known = roster
      .filter((c) => rarityForCreature(c.id) === "common")
      .slice(0, 5)
      .map((c) => c.id);
    const unseen = roster.find(
      (c) => rarityForCreature(c.id) === "common" && !known.includes(c.id),
    )!.id;
    let unseenHits = 0;
    let knownHits = 0;
    for (let i = 0; i < 1500; i++) {
      const id = pickCreatureByRarity({
        seed: "unseen",
        salt: `u:${i}`,
        roster: roster.filter((c) => rarityForCreature(c.id) === "common"),
        weights: { common: 1, uncommon: 0, rare: 0, legendary: 0 },
        classKnownIds: known,
      });
      if (id === unseen) unseenHits += 1;
      else knownHits += 1;
    }
    expect(unseenHits).toBeGreaterThan(knownHits / known.length);
    expect(knownHits).toBeGreaterThan(0);
  });

  it("down-weights the last two spawned species", () => {
    const recent = ["cloud-bunny", "squirrel"];
    let recentHits = 0;
    let otherHits = 0;
    const commons = roster.filter((c) => rarityForCreature(c.id) === "common");
    for (let i = 0; i < 2000; i++) {
      const id = pickCreatureByRarity({
        seed: "recent",
        salt: `r:${i}`,
        roster: commons,
        weights: { common: 1, uncommon: 0, rare: 0, legendary: 0 },
        classKnownIds: commons.map((c) => c.id),
        recentSpeciesIds: recent,
      });
      if (id && recent.includes(id)) recentHits += 1;
      else otherHits += 1;
    }
    expect(recentHits).toBeLessThan(otherHits);
  });

  it("applies discovery and hatch pity without guaranteeing a named species", () => {
    expect(
      discoveryForceRarities({ pitySinceRare: 0, pitySinceLegendary: 0 }),
    ).toBeUndefined();
    expect(
      discoveryForceRarities({
        pitySinceRare: DISCOVERY_PITY_RARE_AFTER,
        pitySinceLegendary: 3,
      }),
    ).toEqual(["rare", "legendary"]);
    expect(
      discoveryForceRarities({
        pitySinceRare: 2,
        pitySinceLegendary: DISCOVERY_PITY_LEGENDARY_AFTER,
      }),
    ).toEqual(["legendary"]);
    expect(
      hatchForceRarities({
        hatchesSinceRare: HATCH_PITY_RARE_AFTER,
        hatchesSinceLegendary: 1,
      }),
    ).toEqual(["rare", "legendary"]);
    expect(
      hatchForceRarities({
        hatchesSinceRare: 0,
        hatchesSinceLegendary: HATCH_PITY_LEGENDARY_AFTER,
      }),
    ).toEqual(["legendary"]);

    const forced = pickCreatureByRarity({
      seed: "pity",
      salt: "force",
      roster,
      weights: DISCOVERY_RARITY_WEIGHTS,
      forceRarities: ["legendary"],
    });
    expect(rarityForCreature(forced ?? "")).toBe("legendary");
  });
});
