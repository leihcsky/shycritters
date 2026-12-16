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
  /** Remainder seconds toward next 10-minute (600s) decor unlock */
  effectiveSecondsRemainder: number;
  unlockedDecorIds: string[];
  residents: HabitatResident[];
  /**
   * Quiet seconds already committed per session seed — prevents double-counting
   * across pause / refresh / resume for the same classroom session.
   */
  committedQuietBySeed: Record<string, number>;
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
  /** 1 = Phase 2 pending; 2 = + hatches; 3 = habitat residents/growth fields */
  version: number;
  classId: string;
  discoveries: DiscoveredCreature[];
  /** Idempotent hatch events keyed by eggId */
  hatches: HatchRecord[];
  habitats: HabitatProgress[];
  /** At most one unfinished egg per class */
  pendingEgg: PendingEggSave | null;
  /**
   * Monotonic revision bumped on every in-memory mutation.
   * Used so older async IndexedDB writes cannot overwrite newer snapshots.
   */
  revision: number;
}

export const DEFAULT_CLASS_ID = "default";
export const DEFAULT_CLASS_NAME = "My Class";
export const SUGGESTED_CLASS_LIMIT = 10;
export const CLASS_PROGRESS_VERSION = 3;
export const PENDING_EGG_VERSION = 1;
/** Seconds of effective quiet per decor unlock (PRD: 10 minutes) */
export const HABITAT_DECOR_INTERVAL_SECONDS = 600;
