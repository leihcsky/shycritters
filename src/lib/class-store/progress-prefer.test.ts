import { describe, expect, it } from "vitest";
import {
  preferProgressSnapshot,
  progressContentScore,
} from "./progress-prefer";
import { migrateClassProgress } from "./progress";

function progress(
  classId: string,
  partial: Record<string, unknown>,
) {
  return migrateClassProgress(classId, partial);
}

describe("preferProgressSnapshot", () => {
  it("prefers richer durable content over bare hatch-only snapshots", () => {
    const withCodex = progress("default", {
      revision: 1,
      hatches: [],
      discoveries: [
        {
          creatureId: "leaf-fox",
          discoveredAt: "2026-01-01T00:00:00.000Z",
          source: "discovery",
          sessionSeed: "a",
        },
      ],
    });
    const hatchOnly = progress("default", {
      revision: 9,
      hatches: [
        {
          eggId: "egg_1",
          creatureId: "leaf-fox",
          kind: "hatch",
          variant: "gold",
          sceneId: "forest",
          sessionSeed: "a",
          completedAt: "2026-01-01T00:00:00.000Z",
          source: "hatch",
        },
      ],
    });
    // Codex/discoveries outrank hatch-only even if revision is lower.
    expect(preferProgressSnapshot(withCodex, hatchOnly, "a")).toBe("a");
  });

  it("same revision: keeps IDB with decor/codex over LS with more hatches", () => {
    const idb = progress("default", {
      revision: 3,
      discoveries: [
        {
          creatureId: "leaf-fox",
          discoveredAt: "2026-01-01T00:00:00.000Z",
          source: "discovery",
          sessionSeed: "a",
        },
        {
          creatureId: "moss-dragon",
          discoveredAt: "2026-01-01T00:00:00.000Z",
          source: "discovery",
          sessionSeed: "a",
        },
      ],
      habitats: [
        {
          classId: "default",
          sceneId: "forest",
          effectiveSecondsRemainder: 200,
          unlockedDecorIds: ["rock", "grass"],
          residents: [],
          committedQuietBySeed: {},
        },
      ],
      hatches: [],
    });
    const ls = progress("default", {
      revision: 3,
      hatches: [
        {
          eggId: "egg_a",
          creatureId: "leaf-fox",
          kind: "hatch",
          variant: "gold",
          sceneId: "forest",
          sessionSeed: "a",
          completedAt: "2026-01-01T00:00:00.000Z",
          source: "hatch",
        },
        {
          eggId: "egg_b",
          creatureId: "cloud-bunny",
          kind: "hatch",
          variant: "blue",
          sceneId: "forest",
          sessionSeed: "a",
          completedAt: "2026-01-01T00:00:00.000Z",
          source: "hatch",
        },
      ],
    });
    expect(preferProgressSnapshot(idb, ls, "a")).toBe("a");
    expect(progressContentScore(idb)[0]).toBeGreaterThan(
      progressContentScore(ls)[0]!,
    );
  });

  it("same revision and equal content prefers IDB (tie → a)", () => {
    const snap = progress("default", {
      revision: 2,
      discoveries: [],
      hatches: [],
    });
    expect(preferProgressSnapshot(snap, snap, "a")).toBe("a");
    expect(preferProgressSnapshot(snap, snap, "b")).toBe("b");
  });
});
