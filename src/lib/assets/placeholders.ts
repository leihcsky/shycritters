import type { AssetRef, CreatureVisualManifest, SceneManifest } from "@/lib/types";
import { ART_ID_BY_CREATURE_ID } from "@/lib/meadow-engine/species";

/** DEV SVG stand-ins only — Batch 01 WebP lives in forest-batch01 / manifests. */
export const PLACEHOLDER_MARK = "DEV_PLACEHOLDER";

export function placeholderAsset(
  id: string,
  url: string,
  width: number,
  height: number,
  anchor = { x: 0.5, y: 0.9 },
): AssetRef {
  return {
    id,
    url,
    placeholder: true,
    size: { width, height },
    anchor,
  };
}

export const FOREST_SCENE_PLACEHOLDER: SceneManifest = {
  id: "forest",
  version: 1,
  displayName: "Forest Clearing",
  habitat: "forest",
  background: placeholderAsset(
    "forest-bg",
    "/assets/placeholders/scenes/forest-bg.svg",
    1920,
    1080,
    { x: 0.5, y: 0.5 },
  ),
  occluders: [
    {
      ...placeholderAsset(
        "forest-rock",
        "/assets/placeholders/scenes/forest-rock.svg",
        180,
        90,
        { x: 0.5, y: 0.85 },
      ),
      zIndex: 2,
    },
  ],
  activityZones: ["ground", "low-air", "mid-air", "water-edge"],
  budgetHintBytes: 3_000_000,
};

export function creaturePlaceholderVisual(creatureId: string): CreatureVisualManifest {
  // Prefer meadow art for the 18 forest species — SVG placeholders only cover the original six.
  const artId = ART_ID_BY_CREATURE_ID[creatureId];
  const url = artId
    ? `/phase-4a4/art/${artId}.webp`
    : `/assets/placeholders/creatures/${creatureId}.svg`;
  const sprite = placeholderAsset(`${creatureId}-idle`, url, 160, 140);
  return {
    id: creatureId,
    version: 1,
    creatureId,
    activityZone:
      creatureId === "sky-chirper" || creatureId === "forest-owl" || creatureId === "butterfly"
        ? "mid-air"
        : creatureId === "cloud-bunny" || creatureId === "woodpecker"
          ? "low-air"
          : creatureId === "pond-frog"
            ? "water-edge"
            : "ground",
    sprites: {
      idle: sprite,
      hide: sprite,
      recover: sprite,
    },
    silhouetteUrl: url,
  };
}
