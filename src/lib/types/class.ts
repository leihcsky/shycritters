import type { DiscoveredCreature, HabitatResident } from "./creatures";
import type { EggKind, EggProgress, EggVariant, SessionMode } from "./session";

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

/**
 * Independent hatch event (idempotent on eggId).
 * Phase 3 habitat residents can consume these records without re-deriving from discoveries.
 */
export interface HatchRecord {
  eggId: string;
  creatureId: string;
  kind: EggKind;
  variant: EggVariant;
  sceneId: string;
  sessionSeed: string;
  completedAt: string;
  source: "hatch";
}

/** Incomplete egg saved across refresh / pause / end. */
export interface PendingEggSave {
  /** Schema version for pending-egg payload */
  version: number;
  classId: string;
  sceneId: string;
  sessionSeed: string;
  /** Play mode to restore on Continue */
  mode: Extract<SessionMode, "discovery" | "hatch">;
  egg: EggProgress;
  savedAt: string;
}

export interface ClassProgress {
  /** 1 = Phase 2 pending only; 2 = + hatches[] */
  version: number;
  classId: string;
  discoveries: DiscoveredCreature[];
  /** Idempotent hatch events keyed by eggId */
  hatches: HatchRecord[];
  habitats: HabitatProgress[];
  /** At most one unfinished egg per class */
  pendingEgg: PendingEggSave | null;
}

export const DEFAULT_CLASS_ID = "default";
export const DEFAULT_CLASS_NAME = "My Class";
export const SUGGESTED_CLASS_LIMIT = 10;
export const CLASS_PROGRESS_VERSION = 2;
export const PENDING_EGG_VERSION = 1;
