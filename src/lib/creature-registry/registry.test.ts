import { describe, expect, it } from "vitest";
import {
  FOREST_SIX_IDS,
  getCreature,
  listCreatures,
  listForestSix,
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
});
