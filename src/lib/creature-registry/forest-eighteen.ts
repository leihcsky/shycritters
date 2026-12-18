import type { CreatureDefinition } from "@/lib/types";
import { MEADOW_SPECIES } from "@/lib/meadow-engine/species";
import { RARITY_LABEL, rarityForCreature } from "./rarity";

/**
 * Forest roster — Phase 4A.5 meadow (18 creatures).
 * IDs stay kebab-case; art files map via meadow-engine ART_ID_BY_CREATURE_ID.
 * Scales / motion are defaults for gameplay; canvas art owns true silhouettes.
 */
const ZONE_MOTION: Record<
  CreatureDefinition["activityZone"],
  Pick<
    CreatureDefinition,
    | "sizeCategory"
    | "baseScale"
    | "movementType"
    | "movementSpeedRange"
    | "idleDurationRange"
    | "animationProfile"
    | "preferredMotion"
  >
> = {
  ground: {
    sizeCategory: "medium",
    baseScale: 1,
    movementType: "ground-walk",
    movementSpeedRange: [0.03, 0.055],
    idleDurationRange: [1.5, 4.5],
    animationProfile: "walk-loop",
    preferredMotion: "walk",
  },
  "water-edge": {
    sizeCategory: "small",
    baseScale: 0.7,
    movementType: "short-hop",
    movementSpeedRange: [0.02, 0.04],
    idleDurationRange: [2, 5],
    animationProfile: "hop-loop",
    preferredMotion: "bob",
  },
  "low-air": {
    sizeCategory: "small",
    baseScale: 0.75,
    movementType: "hop",
    movementSpeedRange: [0.04, 0.07],
    idleDurationRange: [1.2, 3],
    animationProfile: "hop-loop",
    preferredMotion: "hop",
  },
  "mid-air": {
    sizeCategory: "small",
    baseScale: 0.65,
    movementType: "fly",
    movementSpeedRange: [0.05, 0.09],
    idleDurationRange: [1, 3.5],
    animationProfile: "fly-loop",
    preferredMotion: "fly",
  },
  "high-air": {
    sizeCategory: "small",
    baseScale: 0.6,
    movementType: "fly",
    movementSpeedRange: [0.055, 0.1],
    idleDurationRange: [1, 3],
    animationProfile: "fly-loop",
    preferredMotion: "fly",
  },
};

const SCALE_OVERRIDES: Partial<Record<string, number>> = {
  "firefly-deer": 1.55,
  "moss-dragon": 1.35,
  "leaf-fox": 1,
  "cloud-bunny": 0.75,
  "sky-chirper": 0.65,
  "mushroom-sprite": 0.55,
  "forest-bear": 1.4,
  "moss-moose": 1.5,
  "woodland-wolf": 1.2,
  "pond-frog": 0.7,
  butterfly: 0.45,
  woodpecker: 0.55,
  hedgehog: 0.6,
  chipmunk: 0.55,
  squirrel: 0.65,
};

export const FOREST_EIGHTEEN: CreatureDefinition[] = MEADOW_SPECIES.map(
  (species) => {
    const motion = ZONE_MOTION[species.activityZone];
    return {
      id: species.creatureId,
      name: species.name,
      intro: species.intro,
      habitat: "forest" as const,
      activityZone: species.activityZone,
      visualId: species.artId,
      rarityLabel: RARITY_LABEL[rarityForCreature(species.creatureId)],
      sizeCategory: motion.sizeCategory,
      baseScale: SCALE_OVERRIDES[species.creatureId] ?? motion.baseScale,
      movementType: motion.movementType,
      movementSpeedRange: motion.movementSpeedRange,
      idleDurationRange: motion.idleDurationRange,
      groundAnchor: { x: 0.5, y: 0.96 },
      animationProfile: motion.animationProfile,
      preferredMotion: motion.preferredMotion,
    };
  },
);

/** Original vertical-slice ids — still valid subset of FOREST_EIGHTEEN. */
export const FOREST_SIX_IDS = [
  "leaf-fox",
  "moss-dragon",
  "cloud-bunny",
  "mushroom-sprite",
  "sky-chirper",
  "firefly-deer",
] as const;
