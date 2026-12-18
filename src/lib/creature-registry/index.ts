import type { CreatureDefinition } from "@/lib/types";
import {
  FOREST_EIGHTEEN,
  FOREST_SIX_IDS,
} from "./forest-eighteen";

export * from "./forest-eighteen";
export * from "./rarity";
/** @deprecated Prefer FOREST_EIGHTEEN; kept for older imports. */
export { FOREST_EIGHTEEN as FOREST_SIX } from "./forest-eighteen";

const byId = new Map<string, CreatureDefinition>(
  FOREST_EIGHTEEN.map((c) => [c.id, c]),
);

export function listCreatures(
  habitat?: CreatureDefinition["habitat"],
): CreatureDefinition[] {
  if (!habitat) return [...FOREST_EIGHTEEN];
  return FOREST_EIGHTEEN.filter((c) => c.habitat === habitat);
}

export function getCreature(id: string): CreatureDefinition | undefined {
  return byId.get(id);
}

export function listCreatureIds(
  habitat?: CreatureDefinition["habitat"],
): string[] {
  return listCreatures(habitat).map((c) => c.id);
}

/** Original six ids still present in the eighteen roster. */
export function listForestSix(): CreatureDefinition[] {
  return FOREST_SIX_IDS.map((id) => byId.get(id)!).filter(Boolean);
}
