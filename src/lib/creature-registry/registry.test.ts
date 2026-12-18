import { describe, expect, it } from "vitest";
import {
  CREATURE_RARITY,
  FOREST_SIX_IDS,
  getCreature,
  listCreatures,
  listForestSix,
  rarityForCreature,
} from "./index";

describe("creature-registry", () => {
  it("lists the forest eighteen meadow roster", () => {
    const forest = listCreatures("forest");
    expect(forest).toHaveLength(18);
    expect(forest.map((c) => c.id)).toContain("leaf-fox");
    expect(forest.map((c) => c.id)).toContain("woodpecker");
    expect(forest.map((c) => c.id)).toContain("pond-frog");
  });

  it("keeps the original six ids available", () => {
    const six = listForestSix();
    expect(six).toHaveLength(6);
    expect(six.map((c) => c.id)).toEqual([...FOREST_SIX_IDS]);
  });

  it("resolves creatures by id", () => {
    expect(getCreature("leaf-fox")?.name).toBe("Leaf Fox");
    expect(getCreature("forest-bear")?.name).toBe("Forest Bear");
  });

  it("assigns the four-tier rarity map to all 18 species", () => {
    const forest = listCreatures("forest");
    expect(Object.keys(CREATURE_RARITY)).toHaveLength(18);
    const counts = { common: 0, uncommon: 0, rare: 0, legendary: 0 };
    for (const c of forest) {
      const rarity = rarityForCreature(c.id);
      counts[rarity] += 1;
      expect(c.rarityLabel).toBeTruthy();
    }
    expect(counts).toEqual({
      common: 6,
      uncommon: 5,
      rare: 4,
      legendary: 3,
    });
    expect(rarityForCreature("firefly-deer")).toBe("legendary");
    expect(rarityForCreature("cloud-bunny")).toBe("common");
  });
});
