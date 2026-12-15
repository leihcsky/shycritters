import type { CreatureDefinition } from "@/lib/types";

/**
 * Forest vertical slice — six confirmed creatures.
 * Visuals referenced by visualId; formal art delivered separately via manifests.
 */
export const FOREST_SIX: CreatureDefinition[] = [
  {
    id: "leaf-fox",
    name: "Leaf Fox",
    intro: "A quiet fox that peeks from ferns when the room finds its rhythm.",
    habitat: "forest",
    activityZone: "ground",
    visualId: "leaf-fox",
  },
  {
    id: "moss-dragon",
    name: "Moss Dragon",
    intro: "A small mossy dragon that prefers calm, leafy clearings.",
    habitat: "forest",
    activityZone: "ground",
    visualId: "moss-dragon",
  },
  {
    id: "cloud-bunny",
    name: "Cloud Bunny",
    intro: "A soft bunny that drifts near low mist when voices stay gentle.",
    habitat: "forest",
    activityZone: "low-air",
    visualId: "cloud-bunny",
  },
  {
    id: "mushroom-sprite",
    name: "Mushroom Sprite",
    intro: "A tiny sprite that appears beside toadstools in quiet moments.",
    habitat: "forest",
    activityZone: "ground",
    visualId: "mushroom-sprite",
  },
  {
    id: "sky-chirper",
    name: "Sky Chirper",
    intro: "A bright chirper that glides the mid canopy when the class settles.",
    habitat: "forest",
    activityZone: "mid-air",
    visualId: "sky-chirper",
  },
  {
    id: "firefly-deer",
    name: "Firefly Deer",
    intro: "A luminous deer that steps into view when the forest feels safe.",
    habitat: "forest",
    activityZone: "ground",
    visualId: "firefly-deer",
  },
];
