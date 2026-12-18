import type { CreatureDefinition } from "@/lib/types/creatures";

export type CreatureRarity = "common" | "uncommon" | "rare" | "legendary";

export const RARITY_ORDER: CreatureRarity[] = [
  "common",
  "uncommon",
  "rare",
  "legendary",
];

/** Display labels — not paid/limited tags. */
export const RARITY_LABEL: Record<CreatureRarity, string> = {
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  legendary: "Legendary",
};

/**
 * Base tier weights (percent). Species inside a tier share that tier's mass.
 * Tune here — discovery and hatch stay independent.
 */
export const DISCOVERY_RARITY_WEIGHTS: Record<CreatureRarity, number> = {
  common: 60,
  uncommon: 28,
  rare: 10,
  legendary: 2,
};

export const HATCH_RARITY_WEIGHTS: Record<CreatureRarity, number> = {
  common: 25,
  uncommon: 40,
  rare: 28,
  legendary: 7,
};

/** Class-unknown species get this multiplier inside their tier. */
export const UNSEEN_SPECIES_MULTIPLIER = 1.75;

/** Last N spawned species are down-weighted to reduce streaks. */
export const RECENT_SPECIES_WINDOW = 2;
export const RECENT_SPECIES_MULTIPLIER = 0.28;

/**
 * Discovery pity (session): after this many finds with no rare+,
 * the next find is forced into rare/legendary (still weighted 10:2).
 */
export const DISCOVERY_PITY_RARE_AFTER = 12;

/** Discovery pity: after this many finds with no legendary, force legendary. */
export const DISCOVERY_PITY_LEGENDARY_AFTER = 28;

/** Hatch pity (class): after this many hatches with no rare+, next is rare+. */
export const HATCH_PITY_RARE_AFTER = 4;

/** Hatch pity: after this many hatches with no legendary, next is legendary. */
export const HATCH_PITY_LEGENDARY_AFTER = 9;

export const CREATURE_RARITY: Record<string, CreatureRarity> = {
  "cloud-bunny": "common",
  squirrel: "common",
  hedgehog: "common",
  chipmunk: "common",
  "leaf-fox": "common",
  "sky-chirper": "common",
  raccoon: "uncommon",
  badger: "uncommon",
  woodpecker: "uncommon",
  "pond-frog": "uncommon",
  butterfly: "uncommon",
  "forest-bear": "rare",
  "moss-moose": "rare",
  "woodland-wolf": "rare",
  "forest-owl": "rare",
  "firefly-deer": "legendary",
  "moss-dragon": "legendary",
  "mushroom-sprite": "legendary",
};

export function rarityForCreature(creatureId: string): CreatureRarity {
  return CREATURE_RARITY[creatureId] ?? "common";
}

export function isRareOrBetter(rarity: CreatureRarity): boolean {
  return rarity === "rare" || rarity === "legendary";
}

export function speciesWeight(input: {
  creatureId: string;
  classKnownIds?: Iterable<string>;
  recentSpeciesIds?: string[];
}): number {
  const known = new Set(input.classKnownIds ?? []);
  const recent = new Set(
    (input.recentSpeciesIds ?? []).slice(-RECENT_SPECIES_WINDOW),
  );
  let weight = 1;
  if (!known.has(input.creatureId)) weight *= UNSEEN_SPECIES_MULTIPLIER;
  if (recent.has(input.creatureId)) weight *= RECENT_SPECIES_MULTIPLIER;
  return weight;
}

/** Hash to [0, 1). */
export function hashUnit(seed: string, salt: string): number {
  let h = 2166136261;
  const key = `${seed}:${salt}`;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1_000_000) / 1_000_000;
}

export function pickWeighted<T>(
  items: Array<{ item: T; weight: number }>,
  seed: string,
  salt: string,
): T | null {
  const positive = items.filter((row) => row.weight > 0);
  if (positive.length === 0) return items[0]?.item ?? null;
  const total = positive.reduce((sum, row) => sum + row.weight, 0);
  let cursor = hashUnit(seed, salt) * total;
  for (const row of positive) {
    cursor -= row.weight;
    if (cursor <= 0) return row.item;
  }
  return positive[positive.length - 1]!.item;
}

export interface RarityPickInput {
  seed: string;
  salt: string;
  roster: CreatureDefinition[];
  weights: Record<CreatureRarity, number>;
  classKnownIds?: string[];
  recentSpeciesIds?: string[];
  /** Force rarity pool, e.g. pity. */
  forceRarities?: CreatureRarity[];
}

/**
 * Two-stage pick: choose a rarity (among tiers that still have eligible
 * species), then a species inside that tier with unseen/recent modifiers.
 */
export function pickCreatureByRarity(input: RarityPickInput): string | null {
  if (input.roster.length === 0) return null;
  const byRarity = new Map<CreatureRarity, CreatureDefinition[]>();
  for (const rarity of RARITY_ORDER) byRarity.set(rarity, []);
  for (const def of input.roster) {
    byRarity.get(rarityForCreature(def.id))!.push(def);
  }

  const allowed = new Set(
    input.forceRarities ?? RARITY_ORDER.filter((r) => (byRarity.get(r)?.length ?? 0) > 0),
  );
  const rarityRows = RARITY_ORDER.filter(
    (r) => allowed.has(r) && (byRarity.get(r)?.length ?? 0) > 0,
  ).map((rarity) => ({
    item: rarity,
    weight: input.weights[rarity],
  }));

  const rarity =
    pickWeighted(rarityRows, input.seed, `${input.salt}:rarity`) ??
    rarityForCreature(input.roster[0]!.id);

  const pool = byRarity.get(rarity) ?? input.roster;
  const speciesRows = pool.map((def) => ({
    item: def.id,
    weight: speciesWeight({
      creatureId: def.id,
      classKnownIds: input.classKnownIds,
      recentSpeciesIds: input.recentSpeciesIds,
    }),
  }));
  return pickWeighted(speciesRows, input.seed, `${input.salt}:species`);
}

export function discoveryForceRarities(input: {
  pitySinceRare: number;
  pitySinceLegendary: number;
}): CreatureRarity[] | undefined {
  if (input.pitySinceLegendary >= DISCOVERY_PITY_LEGENDARY_AFTER) {
    return ["legendary"];
  }
  if (input.pitySinceRare >= DISCOVERY_PITY_RARE_AFTER) {
    return ["rare", "legendary"];
  }
  return undefined;
}

export function hatchForceRarities(input: {
  hatchesSinceRare: number;
  hatchesSinceLegendary: number;
}): CreatureRarity[] | undefined {
  if (input.hatchesSinceLegendary >= HATCH_PITY_LEGENDARY_AFTER) {
    return ["legendary"];
  }
  if (input.hatchesSinceRare >= HATCH_PITY_RARE_AFTER) {
    return ["rare", "legendary"];
  }
  return undefined;
}
