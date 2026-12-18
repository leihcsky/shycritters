/**
 * Session & state-machine types.
 */

export type SessionPhase =
  | "idle"
  | "requesting"
  | "running"
  | "paused"
  | "completed"
  | "error"
  | "ended";

export type RunningSubstate = "quiet" | "pending" | "loud" | "recovering";

export type SessionMode = "discovery" | "hatch" | "demo";

export type EggStagePercent = 0 | 20 | 50 | 80 | 100;
export type EggVariant = "gold" | "blue" | "star";
export type EggKind = "fusion" | "hatch";
export type EggRevealState =
  | "none"
  | "revealing"
  | "awaiting"
  | "dismissed"
  | "deferred";

export interface EggProgress {
  /** Stable id — hatch completion is idempotent per eggId */
  eggId: string;
  kind: EggKind;
  present: boolean;
  stagePercent: EggStagePercent;
  effectiveSeconds: number;
  targetSeconds: number;
  /** Design variant (Batch 01); not sequential stage art */
  variant: EggVariant;
  /** Chosen at egg creation so refresh does not re-roll */
  rewardCreatureId: string;
  revealState: EggRevealState;
  /** True after hatch-completed has been committed once */
  completed: boolean;
}

export interface SessionCreatureInstance {
  instanceId: string;
  creatureId: string;
  /** Normalized scene position */
  x: number;
  y: number;
  /** Shy mode hide */
  hidden: boolean;
  /** Sleepy mode rest */
  resting: boolean;
  /** Gentle mode — pause locomotion */
  motionPaused: boolean;
  /** CSS motion class hint from art batch */
  motion: "walk" | "hop" | "bob" | "fly" | "idle";
  facing: 1 | -1;
}

export interface SessionState {
  version: number;
  mode: SessionMode;
  phase: SessionPhase;
  runningSubstate: RunningSubstate | null;
  seed: string;
  classId: string;
  sceneId: string;
  startedAt: string | null;
  /** Effective in-band seconds (valid audio, not over-threshold, not paused/hidden) */
  effectiveQuietSeconds: number;
  /** Seconds of effective time needed before the next discovery */
  nextDiscoveryAtSeconds: number;
  /** Ordered unique discoveries this session (idempotent ids) */
  discoveredIds: string[];
  /** Total discovery spawns this session, including repeats. */
  discoveryCount: number;
  /** Recent spawned species ids — diversity down-weight. */
  recentSpeciesIds: string[];
  /** Finds since last rare-or-better (session pity). */
  pitySinceRare: number;
  /** Finds since last legendary (session pity). */
  pitySinceLegendary: number;
  creatures: SessionCreatureInstance[];
  egg: EggProgress | null;
  /**
   * Sound-effects mute (game audio). Does NOT disable microphone detection.
   * Default true per PRD (classroom starts without SFX).
   */
  sfxMuted: boolean;
  errorCode: string | null;
  errorMessage: string | null;
}

export const INITIAL_SESSION: SessionState = {
  version: 1,
  mode: "discovery",
  phase: "idle",
  runningSubstate: null,
  seed: "",
  classId: "default",
  sceneId: "forest",
  startedAt: null,
  effectiveQuietSeconds: 0,
  nextDiscoveryAtSeconds: 15,
  discoveredIds: [],
  discoveryCount: 0,
  recentSpeciesIds: [],
  pitySinceRare: 0,
  pitySinceLegendary: 0,
  creatures: [],
  egg: null,
  sfxMuted: true,
  errorCode: null,
  errorMessage: null,
};
