import type {
  CreatureVisualManifest,
  SceneManifest,
} from "@/lib/types";
import {
  FOREST_SCENE_PLACEHOLDER,
  creaturePlaceholderVisual,
} from "./placeholders";
import { listCreatureIds } from "@/lib/creature-registry";

/**
 * Manifest loader — JSON files under /assets/manifests can replace placeholders
 * without changing gameplay code. Missing files fall back to marked placeholders.
 */
export async function loadSceneManifest(sceneId: string): Promise<SceneManifest> {
  try {
    const res = await fetch(`/assets/manifests/scenes/${sceneId}.json`, {
      cache: "force-cache",
    });
    if (!res.ok) throw new Error(`scene manifest ${sceneId} missing`);
    const data = (await res.json()) as SceneManifest;
    return data;
  } catch {
    if (sceneId === "forest") return FOREST_SCENE_PLACEHOLDER;
    return { ...FOREST_SCENE_PLACEHOLDER, id: sceneId, displayName: sceneId };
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
    return creaturePlaceholderVisual(creatureId);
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
