import type {
  CreatureVisualManifest,
  EggVisualManifest,
  HabitatDecorManifest,
  SceneManifest,
} from "@/lib/types";
import { creaturePlaceholderVisual } from "./placeholders";
import {
  FOREST_CREATURE_VISUALS_BATCH01,
  FOREST_DECOR_BATCH01,
  FOREST_EGGS_BATCH01,
  FOREST_SCENE_BATCH01,
  getCreatureVisualBatch01,
} from "./forest-batch01";
import { listCreatureIds } from "@/lib/creature-registry";

/**
 * Manifest loader — JSON under /assets/manifests is authoritative at runtime.
 * Batch 01 merged defaults are the offline/SSR fallback (not DEV SVG placeholders).
 */
export async function loadSceneManifest(sceneId: string): Promise<SceneManifest> {
  try {
    const res = await fetch(`/assets/manifests/scenes/${sceneId}.json`, {
      cache: "force-cache",
    });
    if (!res.ok) throw new Error(`scene manifest ${sceneId} missing`);
    return (await res.json()) as SceneManifest;
  } catch {
    if (sceneId === "forest") return FOREST_SCENE_BATCH01;
    return { ...FOREST_SCENE_BATCH01, id: sceneId, displayName: sceneId };
  }
}

export async function loadCreatureVisual(
  creatureId: string,
): Promise<CreatureVisualManifest> {
  try {
    const res = await fetch(`/assets/manifests/creatures/${creatureId}.json`, {
      cache: "force-cache",
    });
    if (!res.ok) throw new Error(`creature manifest ${creatureId} missing`);
    return (await res.json()) as CreatureVisualManifest;
  } catch {
    return getCreatureVisualBatch01(creatureId) ?? creaturePlaceholderVisual(creatureId);
  }
}

export async function loadEggManifest(
  habitatId = "forest",
): Promise<EggVisualManifest> {
  try {
    const res = await fetch(`/assets/manifests/eggs/${habitatId}.json`, {
      cache: "force-cache",
    });
    if (!res.ok) throw new Error(`egg manifest ${habitatId} missing`);
    return (await res.json()) as EggVisualManifest;
  } catch {
    return FOREST_EGGS_BATCH01;
  }
}

export async function loadDecorManifest(
  habitatId = "forest",
): Promise<HabitatDecorManifest[]> {
  try {
    const res = await fetch(`/assets/manifests/decor/${habitatId}.json`, {
      cache: "force-cache",
    });
    if (!res.ok) throw new Error(`decor manifest ${habitatId} missing`);
    const data = (await res.json()) as { items: HabitatDecorManifest[] };
    return data.items;
  } catch {
    return FOREST_DECOR_BATCH01;
  }
}

export async function loadForestSliceVisuals(): Promise<CreatureVisualManifest[]> {
  const ids = listCreatureIds("forest");
  return Promise.all(ids.map((id) => loadCreatureVisual(id)));
}

export function assertPlaceholdersNotShipped(
  assets: Array<{ placeholder: boolean; id: string }>,
): string[] {
  return assets.filter((a) => a.placeholder).map((a) => a.id);
}

export function listPrototypeQualityAssets(
  assets: Array<{ quality?: string; id: string }>,
): string[] {
  return assets
    .filter(
      (a) =>
        a.quality === "prototype-cutout" ||
        a.quality === "new-background-variant" ||
        a.quality === "sheet-cutout-low-resolution",
    )
    .map((a) => a.id);
}

/** Sync accessors for UI shell (Batch 01 merged schema). */
export function getForestSceneSync(): SceneManifest {
  return FOREST_SCENE_BATCH01;
}

export function getCreatureVisualSync(creatureId: string): CreatureVisualManifest {
  return (
    getCreatureVisualBatch01(creatureId) ?? creaturePlaceholderVisual(creatureId)
  );
}

export { FOREST_CREATURE_VISUALS_BATCH01, FOREST_SCENE_BATCH01 };
