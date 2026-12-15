import { describe, expect, it } from "vitest";
import batch01 from "../../../public/assets/manifest.json";
import type { BatchAssetEntry } from "@/lib/types";
import {
  listCreatureBatchEntries,
  mergeCreatureFromBatch,
  mergeDecorFromBatch,
  mergeEggsFromBatch,
  mergeForestSceneFromBatch,
} from "./merge-batch";

const batch = batch01 as BatchAssetEntry[];

describe("merge-batch (asset batch 01 → schema)", () => {
  it("merges six forest creatures with webp urls and anchors", () => {
    const creatures = listCreatureBatchEntries(batch);
    expect(creatures).toHaveLength(6);
    const fox = mergeCreatureFromBatch(creatures[0]!);
    expect(fox?.sprites.idle?.url).toBe("/assets/critters/leaf-fox.webp");
    expect(fox?.sprites.idle?.placeholder).toBe(false);
    expect(fox?.sprites.idle?.anchor).toEqual({ x: 0.5, y: 0.96875 });
    expect(fox?.primaryMotion).toBe("walk");
  });

  it("maps meadow + environment into forest scene schema", () => {
    const scene = mergeForestSceneFromBatch(batch);
    expect(scene.id).toBe("forest");
    expect(scene.background.url).toBe("/assets/scenes/meadow.webp");
    expect(scene.background.quality).toBe("new-background-variant");
    expect(scene.occluders.map((o) => o.id).sort()).toEqual([
      "berry-bush",
      "grass",
      "rock",
      "termite-mound",
    ]);
  });

  it("keeps egg designs as variants, not hatch stages", () => {
    const eggs = mergeEggsFromBatch(batch);
    expect(eggs.stages).toBeUndefined();
    expect(eggs.variants.gold.url).toContain("egg-gold.webp");
    expect(eggs.variants.hatched.url).toContain("egg-hatched.webp");
  });

  it("orders habitat decor unlocks", () => {
    const decor = mergeDecorFromBatch(batch);
    expect(decor.map((d) => d.id)).toEqual([
      "rock",
      "grass",
      "berry-bush",
      "termite-mound",
    ]);
    expect(decor[0]?.unlockOrder).toBe(1);
  });
});
