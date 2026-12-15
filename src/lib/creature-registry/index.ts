import type { CreatureDefinition } from "@/lib/types";
import { FOREST_SIX } from "./forest-six";

export * from "./forest-six";

const byId = new Map<string, CreatureDefinition>(
  FOREST_SIX.map((c) => [c.id, c]),
);

export function listCreatures(habitat?: CreatureDefinition["habitat"]): CreatureDefinition[] {
  if (!habitat) return [...FOREST_SIX];
  return FOREST_SIX.filter((c) => c.habitat === habitat);
}

export function getCreature(id: string): CreatureDefinition | undefined {
  return byId.get(id);
}

export function listCreatureIds(habitat?: CreatureDefinition["habitat"]): string[] {
  return listCreatures(habitat).map((c) => c.id);
}
