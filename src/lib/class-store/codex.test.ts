import { describe, expect, it } from "vitest";
import { buildCodexEntries } from "./codex";
import { migrateClassProgress } from "./progress";
import { listCreatures } from "@/lib/creature-registry";

describe("codex", () => {
  it("dedupes by creatureId and lists undiscovered first", () => {
    const progress = migrateClassProgress("default", {
      discoveries: [
        {
          creatureId: "leaf-fox",
          discoveredAt: "2026-01-02T00:00:00.000Z",
          source: "discovery",
          sessionSeed: "a",
        },
      ],
      hatches: [
        {
          eggId: "egg_1",
          creatureId: "leaf-fox",
          kind: "hatch",
          variant: "gold",
          sceneId: "forest",
          sessionSeed: "b",
          completedAt: "2026-01-03T00:00:00.000Z",
          source: "hatch",
        },
      ],
    });
    const entries = buildCodexEntries(progress, listCreatures("forest"));
    expect(entries.filter((e) => e.creatureId === "leaf-fox")).toHaveLength(1);
    expect(entries[0]?.discovered).toBe(false);
    const fox = entries.find((e) => e.creatureId === "leaf-fox");
    expect(fox?.discovered).toBe(true);
    expect(fox?.source).toBe("discovery");
    expect(fox?.count).toBe(1);
    expect(fox?.rarity).toBe("common");
    expect(fox?.rarityLabel).toBe("Common");
    const hidden = entries.find((e) => e.creatureId === "moss-dragon");
    expect(hidden?.discovered).toBe(false);
    expect(hidden?.name).toBe("???");
    expect(hidden?.rarityLabel).toBe("Unknown");
  });
});
