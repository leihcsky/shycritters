import { describe, expect, it } from "vitest";
import { listCreatures } from "@/lib/creature-registry";
import { CreatureBehaviorEngine } from "./behavior";

describe("CreatureBehaviorEngine", () => {
  it("moves actors over time without keeping them locked in place", () => {
    const fox = listCreatures("forest").find((c) => c.id === "leaf-fox")!;
    const engine = new CreatureBehaviorEngine();
    engine.setSeed("test");
    engine.configure({ maxVisible: 8 });
    engine.sync([
      {
        id: "a1",
        creatureId: fox.id,
        def: fox,
        layer: "resident",
        x: 0.2,
        y: 0.75,
      },
    ]);

    const before = engine.snapshot()[0]!;
    for (let i = 0; i < 120; i++) {
      engine.tick(0.05);
    }
    const after = engine.snapshot()[0]!;
    const moved =
      Math.hypot(after.x - before.x, after.y - before.y) > 0.01 ||
      after.behavior !== before.behavior;
    expect(moved).toBe(true);
    expect(after.scale).toBeGreaterThan(0.5);
  });

  it("applies shy hide without removing actors", () => {
    const roster = listCreatures("forest");
    const engine = new CreatureBehaviorEngine();
    engine.sync(
      roster.map((def, i) => ({
        id: `r${i}`,
        creatureId: def.id,
        def,
        layer: "resident" as const,
      })),
    );
    engine.configure({ loud: true, feedbackMode: "shy" });
    const states = engine.tick(0.016);
    expect(states.every((s) => s.hidden)).toBe(true);
    expect(states).toHaveLength(roster.length);

    engine.configure({ loud: false, feedbackMode: "shy" });
    const recovered = engine.tick(0.016);
    expect(recovered.every((s) => !s.hidden)).toBe(true);
  });

  it("scales Leaf Fox baseline above Mushroom Sprite", () => {
    const fox = listCreatures("forest").find((c) => c.id === "leaf-fox")!;
    const sprite = listCreatures("forest").find(
      (c) => c.id === "mushroom-sprite",
    )!;
    expect(fox.baseScale).toBeGreaterThan(sprite.baseScale);
    expect(sprite.baseScale).toBeCloseTo(0.55, 2);
  });

  it("spreads destinations across slots instead of clustering at slot 0", () => {
    const fox = listCreatures("forest").find((c) => c.id === "leaf-fox")!;
    const engine = new CreatureBehaviorEngine();
    engine.setSeed("spread");
    engine.configure({ maxVisible: 12 });
    engine.sync(
      Array.from({ length: 8 }, (_, i) => ({
        id: `f${i}`,
        creatureId: fox.id,
        def: fox,
        layer: "resident" as const,
      })),
    );
    for (let i = 0; i < 200; i++) engine.tick(0.05);
    const xs = engine.snapshot().map((a) => a.x);
    const span = Math.max(...xs) - Math.min(...xs);
    expect(span).toBeGreaterThan(0.12);
  });

  it("marks flyers as air for shadow rules", () => {
    const bird = listCreatures("forest").find((c) => c.id === "sky-chirper")!;
    const engine = new CreatureBehaviorEngine();
    engine.sync([
      {
        id: "b1",
        creatureId: bird.id,
        def: bird,
        layer: "resident",
      },
    ]);
    const snap = engine.snapshot()[0]!;
    expect(snap.air).toBe(true);
  });
});
