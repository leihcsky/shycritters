import { describe, expect, it } from "vitest";
import {
  habitatFullyGrown,
  layoutResidents,
  layoutUnlockedDecor,
  MAX_VISIBLE_RESIDENTS,
} from "./habitat-layout";
import { listCreatures } from "@/lib/creature-registry";

describe("habitat layout", () => {
  it("places unlocked decor at preset slots", () => {
    const placed = layoutUnlockedDecor(["rock", "grass", "missing"]);
    expect(placed.map((p) => p.id)).toEqual(["rock", "grass"]);
    expect(placed[0]?.x).toBeGreaterThan(0);
  });

  it("caps residents and rotates without duplicating eggId slots", () => {
    const residents = Array.from({ length: 12 }, (_, i) => ({
      residentId: `egg_${i}`,
      eggId: `egg_${i}`,
      creatureId: listCreatures("forest")[i % 6]!.id,
      arrivedAt: `2026-01-${String(i + 1).padStart(2, "0")}T00:00:00.000Z`,
      source: "hatch" as const,
      sceneId: "forest",
    }));
    const placed = layoutResidents({
      residents,
      roster: listCreatures("forest"),
      seed: "class",
      rotationOffset: 3,
    });
    expect(placed.length).toBe(Math.min(12, MAX_VISIBLE_RESIDENTS));
    expect(new Set(placed.map((p) => p.residentId)).size).toBe(placed.length);

    const many = Array.from({ length: MAX_VISIBLE_RESIDENTS + 4 }, (_, i) => ({
      residentId: `egg_b_${i}`,
      eggId: `egg_b_${i}`,
      creatureId: listCreatures("forest")[i % 6]!.id,
      arrivedAt: `2026-02-${String((i % 28) + 1).padStart(2, "0")}T00:00:00.000Z`,
      source: "hatch" as const,
      sceneId: "forest",
    }));
    const capped = layoutResidents({
      residents: many,
      roster: listCreatures("forest"),
      seed: "class",
      rotationOffset: 1,
    });
    expect(capped.length).toBe(MAX_VISIBLE_RESIDENTS);
  });

  it("detects fully grown habitat", () => {
    const order = ["rock", "grass", "berry-bush", "termite-mound"];
    expect(habitatFullyGrown(["rock", "grass"], order)).toBe(false);
    expect(habitatFullyGrown(order, order)).toBe(true);
  });
});
