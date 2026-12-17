import type { ActivityZone } from "@/lib/types";

/**
 * Product species for the Phase 4A.4 meadow, index-aligned with
 * `public/phase-4a4/meadow.js` `animals` (0..17). Art files stay under
 * `/phase-4a4/art/<artId>.webp`.
 */
export interface MeadowSpecies {
  index: number;
  /** Kebab-case product id (`leaf-fox`). */
  creatureId: string;
  /** Snake-case art id (`leaf_fox`), without extension. */
  artId: string;
  /** File name under the art directory. */
  artFile: string;
  name: string;
  intro: string;
  activityZone: ActivityZone;
}

export const MEADOW_SPECIES: readonly MeadowSpecies[] = [
  {
    index: 0,
    creatureId: "firefly-deer",
    artId: "firefly_deer",
    artFile: "firefly_deer.webp",
    name: "Firefly Deer",
    intro: "A luminous deer that steps into view when the forest feels safe.",
    activityZone: "ground",
  },
  {
    index: 1,
    creatureId: "moss-dragon",
    artId: "moss_dragon",
    artFile: "moss_dragon.webp",
    name: "Moss Dragon",
    intro: "A small mossy dragon that prefers calm, leafy clearings.",
    activityZone: "ground",
  },
  {
    index: 2,
    creatureId: "pond-frog",
    artId: "pond_frog",
    artFile: "pond_frog.webp",
    name: "Pond Frog",
    intro: "A pond frog that keeps to the sunning rock and slips under when the room is loud.",
    activityZone: "water-edge",
  },
  {
    index: 3,
    creatureId: "leaf-fox",
    artId: "leaf_fox",
    artFile: "leaf_fox.webp",
    name: "Leaf Fox",
    intro: "A quiet fox that peeks from ferns when the room finds its rhythm.",
    activityZone: "ground",
  },
  {
    index: 4,
    creatureId: "cloud-bunny",
    artId: "cloud_bunny",
    artFile: "cloud_bunny.webp",
    name: "Cloud Bunny",
    intro: "A soft bunny that drifts near low mist when voices stay gentle.",
    activityZone: "low-air",
  },
  {
    index: 5,
    creatureId: "sky-chirper",
    artId: "sky_chirper",
    artFile: "sky_chirper.webp",
    name: "Sky Chirper",
    intro: "A bright chirper that glides the mid canopy when the class settles.",
    activityZone: "mid-air",
  },
  {
    index: 6,
    creatureId: "forest-bear",
    artId: "forest_bear",
    artFile: "forest_bear.webp",
    name: "Forest Bear",
    intro: "A careful bear that patrols the near trees when the meadow stays quiet.",
    activityZone: "ground",
  },
  {
    index: 7,
    creatureId: "moss-moose",
    artId: "moss_moose",
    artFile: "moss_moose.webp",
    name: "Moss Moose",
    intro: "A tall mossy moose that keeps to the far bank in calm stretches.",
    activityZone: "ground",
  },
  {
    index: 8,
    creatureId: "woodland-wolf",
    artId: "woodland_wolf",
    artFile: "woodland_wolf.webp",
    name: "Woodland Wolf",
    intro: "A woodland wolf that walks the tree line and listens before it steps out.",
    activityZone: "ground",
  },
  {
    index: 9,
    creatureId: "raccoon",
    artId: "raccoon",
    artFile: "raccoon.webp",
    name: "Raccoon",
    intro: "A curious raccoon that tucks toward the brush when voices rise.",
    activityZone: "ground",
  },
  {
    index: 10,
    creatureId: "forest-owl",
    artId: "forest_owl",
    artFile: "forest_owl.webp",
    name: "Forest Owl",
    intro: "A soft owl that glides the canopy and watches more than it calls.",
    activityZone: "mid-air",
  },
  {
    index: 11,
    creatureId: "butterfly",
    artId: "butterfly",
    artFile: "butterfly.webp",
    name: "Butterfly",
    intro: "A small butterfly that drifts the sunny air while the class is settled.",
    activityZone: "mid-air",
  },
  {
    index: 12,
    creatureId: "badger",
    artId: "badger",
    artFile: "badger.webp",
    name: "Badger",
    intro: "A sturdy badger that ambles the low grass and pauses to listen.",
    activityZone: "ground",
  },
  {
    index: 13,
    creatureId: "squirrel",
    artId: "squirrel",
    artFile: "squirrel.webp",
    name: "Squirrel",
    intro: "A quick squirrel that hops the meadow edge and darts aside when startled.",
    activityZone: "ground",
  },
  {
    index: 14,
    creatureId: "hedgehog",
    artId: "hedgehog",
    artFile: "hedgehog.webp",
    name: "Hedgehog",
    intro: "A little hedgehog that stays near the rocks and settles when the room is quiet.",
    activityZone: "ground",
  },
  {
    index: 15,
    creatureId: "chipmunk",
    artId: "chipmunk",
    artFile: "chipmunk.webp",
    name: "Chipmunk",
    intro: "A chipmunk that scurries the sunny ground and slips behind stones.",
    activityZone: "ground",
  },
  {
    index: 16,
    creatureId: "mushroom-sprite",
    artId: "mushroom_sprite",
    artFile: "mushroom_sprite.webp",
    name: "Mushroom Sprite",
    intro: "A tiny sprite that appears beside toadstools in quiet moments.",
    activityZone: "ground",
  },
  {
    index: 17,
    creatureId: "woodpecker",
    artId: "woodpecker",
    artFile: "woodpecker.webp",
    name: "Woodpecker",
    intro: "A woodpecker that keeps to the trunk and flits off along the bark when startled.",
    activityZone: "mid-air",
  },
];

if (MEADOW_SPECIES.some((species, index) => species.index !== index)) {
  throw new Error("MEADOW_SPECIES index must match array position 0..17");
}

/** Art ids in meadow.js animals order, without file extension. */
export const SPECIES_ART_IDS: readonly string[] = MEADOW_SPECIES.map(
  (species) => species.artId,
);

/** Kebab-case product ids in the same order. */
export const MEADOW_CREATURE_IDS: readonly string[] = MEADOW_SPECIES.map(
  (species) => species.creatureId,
);

export const CREATURE_BY_ID: Readonly<Record<string, MeadowSpecies>> =
  Object.fromEntries(MEADOW_SPECIES.map((species) => [species.creatureId, species]));

/** Kebab-case product id → snake_case art id (`leaf-fox` → `leaf_fox`). */
export const ART_ID_BY_CREATURE_ID: Readonly<Record<string, string>> = Object.fromEntries(
  MEADOW_SPECIES.map((species) => [species.creatureId, species.artId]),
);

const ART_INDEX = new Map(MEADOW_SPECIES.map((species) => [species.artId, species.index]));

/** @returns species index, or -1 when the id is not in the meadow roster. */
export function speciesIndexForCreatureId(creatureId: string): number {
  return CREATURE_BY_ID[creatureId]?.index ?? -1;
}

/** @returns species index, or -1 when the art id is unknown. */
export function speciesIndexForArtId(artId: string): number {
  return ART_INDEX.get(artId) ?? -1;
}

export function creatureIdForSpeciesIndex(index: number): string | undefined {
  return MEADOW_SPECIES[index]?.creatureId;
}

export function artIdForSpeciesIndex(index: number): string | undefined {
  return MEADOW_SPECIES[index]?.artId;
}

export function meadowSpeciesAt(index: number): MeadowSpecies | undefined {
  return MEADOW_SPECIES[index];
}

/** Frog and woodpecker keep a single fixed habitat in the meadow lab. */
export function isFixedHabitatSpecies(index: number): boolean {
  return index === 2 || index === 17;
}
