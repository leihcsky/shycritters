import type { HabitatResident } from "@/lib/types/creatures";
import type { CreatureDefinition } from "@/lib/types/creatures";
import { placeCreature } from "./layout";

/** Soft production cap — density fixtures may raise via maxVisible. */
export const MAX_VISIBLE_RESIDENTS = 40;

export interface PlacedResident {
  residentId: string;
  creatureId: string;
  x: number;
  y: number;
  facing: 1 | -1;
  motion: "walk" | "hop" | "bob" | "fly" | "idle";
}

export interface PlacedDecor {
  id: string;
  x: number;
  y: number;
  zIndex: number;
}

/** Preset decor anchors — open clearing, low density (PRD comfort). */
export const FOREST_DECOR_SLOTS: Record<string, { x: number; y: number; zIndex: number }> = {
  rock: { x: 0.22, y: 0.78, zIndex: 2 },
  grass: { x: 0.72, y: 0.8, zIndex: 2 },
  "berry-bush": { x: 0.38, y: 0.74, zIndex: 3 },
  "termite-mound": { x: 0.58, y: 0.76, zIndex: 3 },
};

function hashFacing(seed: string): 1 | -1 {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return (h & 1) === 0 ? 1 : -1;
}

function motionFor(zone: CreatureDefinition["activityZone"]): PlacedResident["motion"] {
  switch (zone) {
    case "low-air":
    case "mid-air":
    case "high-air":
      return "fly";
    case "water-edge":
      return "bob";
    default:
      return "walk";
  }
}

/**
 * Place permanent residents separately from temporary discovery creatures.
 * Caps visible count with calm rotation by arrival order.
 */
export function layoutResidents(input: {
  residents: HabitatResident[];
  roster: CreatureDefinition[];
  seed: string;
  maxVisible?: number;
  rotationOffset?: number;
}): PlacedResident[] {
  const max = input.maxVisible ?? MAX_VISIBLE_RESIDENTS;
  const ordered = [...input.residents].sort((a, b) =>
    a.arrivedAt.localeCompare(b.arrivedAt),
  );
  if (ordered.length === 0) return [];

  const offset =
    ordered.length <= max
      ? 0
      : Math.abs(input.rotationOffset ?? 0) % ordered.length;
  const visible: HabitatResident[] = [];
  for (let i = 0; i < Math.min(max, ordered.length); i++) {
    visible.push(ordered[(offset + i) % ordered.length]!);
  }

  return visible.map((resident, index) => {
    const def = input.roster.find((c) => c.id === resident.creatureId);
    const zone = def?.activityZone ?? "ground";
    const pos = placeCreature({
      creatureId: resident.creatureId,
      activityZone: zone,
      index: index + 100, // offset slots from discovery indices
      seed: `${input.seed}:resident:${resident.residentId}`,
    });
    // Nudge toward edges slightly so discovery critters keep the center band.
    const x = Math.min(0.92, Math.max(0.08, pos.x * 0.85 + (index % 2 === 0 ? 0.05 : 0.12)));
    return {
      residentId: resident.residentId,
      creatureId: resident.creatureId,
      x,
      y: pos.y,
      facing: hashFacing(resident.residentId),
      motion: motionFor(zone),
    };
  });
}

export function layoutUnlockedDecor(unlockedIds: string[]): PlacedDecor[] {
  return unlockedIds
    .map((id) => {
      const slot = FOREST_DECOR_SLOTS[id];
      if (!slot) return null;
      return { id, ...slot };
    })
    .filter(Boolean) as PlacedDecor[];
}

export function habitatFullyGrown(
  unlockedIds: string[],
  decorOrder: string[],
): boolean {
  if (decorOrder.length === 0) return false;
  return decorOrder.every((id) => unlockedIds.includes(id));
}
