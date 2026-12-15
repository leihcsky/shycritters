/**
 * Merged Batch 01 defaults (synced with public/assets/manifests/**).
 * Used when fetch is unavailable (SSR / tests) and as schema fallback.
 */
import type {
  CreatureVisualManifest,
  EggVisualManifest,
  HabitatDecorManifest,
  SceneManifest,
} from "@/lib/types";
import {
  mergeCreatureFromBatch,
  mergeDecorFromBatch,
  mergeEggsFromBatch,
  mergeForestSceneFromBatch,
  listCreatureBatchEntries,
} from "./merge-batch";
import batch01 from "../../../public/assets/manifest.json";
import type { BatchAssetEntry } from "@/lib/types";

const batch = batch01 as BatchAssetEntry[];

export const FOREST_SCENE_BATCH01: SceneManifest = mergeForestSceneFromBatch(batch);

export const FOREST_CREATURE_VISUALS_BATCH01: CreatureVisualManifest[] =
  listCreatureBatchEntries(batch).map((entry) => {
    const visual = mergeCreatureFromBatch(entry);
    if (!visual) throw new Error(`failed to merge ${entry.id}`);
    return visual;
  });

export const FOREST_EGGS_BATCH01: EggVisualManifest = mergeEggsFromBatch(batch);

export const FOREST_DECOR_BATCH01: HabitatDecorManifest[] = mergeDecorFromBatch(batch);

export function getCreatureVisualBatch01(
  creatureId: string,
): CreatureVisualManifest | undefined {
  return FOREST_CREATURE_VISUALS_BATCH01.find((c) => c.creatureId === creatureId);
}
