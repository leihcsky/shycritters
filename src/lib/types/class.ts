import type { DiscoveredCreature, HabitatResident } from "./creatures";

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

export interface ClassProgress {
  classId: string;
  discoveries: DiscoveredCreature[];
  habitats: HabitatProgress[];
}

export const DEFAULT_CLASS_ID = "default";
export const DEFAULT_CLASS_NAME = "My Class";
export const SUGGESTED_CLASS_LIMIT = 10;
