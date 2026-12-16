import type { DiscoveredCreature, HabitatResident } from "./creatures";
import type { EggProgress } from "./session";

export interface ClassProfile {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface HabitatProgress {
  classId: string;
  sceneId: string;
  /** Remainder seconds toward next 10-minute decor unlock */
  effectiveSecondsRemainder: number;
  unlockedDecorIds: string[];
  residents: HabitatResident[];
}

/** Incomplete egg saved across refresh / session end (Phase 2 minimal). */
export interface PendingEggSave {
  classId: string;
  sceneId: string;
  sessionSeed: string;
  egg: EggProgress;
  savedAt: string;
}

export interface ClassProgress {
  classId: string;
  discoveries: DiscoveredCreature[];
  habitats: HabitatProgress[];
  /** At most one unfinished egg per class (Phase 2) */
  pendingEgg: PendingEggSave | null;
}

export const DEFAULT_CLASS_ID = "default";
export const DEFAULT_CLASS_NAME = "My Class";
export const SUGGESTED_CLASS_LIMIT = 10;
