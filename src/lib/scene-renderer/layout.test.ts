import { describe, expect, it } from "vitest";
import { placeCreature } from "./layout";

describe("scene layout", () => {
  it("places ground creatures inside the ground band", () => {
    const pos = placeCreature({
      creatureId: "leaf-fox",
      activityZone: "ground",
      index: 0,
      seed: "seed",
    });
    expect(pos.y).toBeGreaterThanOrEqual(0.62);
    expect(pos.x).toBeGreaterThanOrEqual(0.05);
  });

  it("is deterministic for the same seed", () => {
    const a = placeCreature({
      creatureId: "sky-chirper",
      activityZone: "mid-air",
      index: 2,
      seed: "same",
    });
    const b = placeCreature({
      creatureId: "sky-chirper",
      activityZone: "mid-air",
      index: 2,
      seed: "same",
    });
    expect(a).toEqual(b);
  });
});
