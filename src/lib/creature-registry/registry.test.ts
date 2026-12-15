import { describe, expect, it } from "vitest";
import { getCreature, listCreatures } from "./index";

describe("creature-registry", () => {
  it("lists the forest six vertical slice", () => {
    const forest = listCreatures("forest");
    expect(forest).toHaveLength(6);
    expect(forest.map((c) => c.id)).toEqual([
      "leaf-fox",
      "moss-dragon",
      "cloud-bunny",
      "mushroom-sprite",
      "sky-chirper",
      "firefly-deer",
    ]);
  });

  it("resolves creatures by id", () => {
    expect(getCreature("leaf-fox")?.name).toBe("Leaf Fox");
  });
});
