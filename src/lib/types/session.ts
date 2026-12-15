/**
 * Session & state-machine types.
 * Phase 0B: structure + pure transitions; live mic / discovery logic arrives in Phase 1+.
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

export interface EggProgress {
  present: boolean;
  /** 0 | 20 | 50 | 80 | 100 */
  stagePercent: number;
  effectiveSeconds: number;
  targetSeconds: number;
}

export interface SessionCreatureInstance {
  instanceId: string;
  creatureId: string;
  /** Normalized scene position */
  x: number;
  y: number;
  hidden: boolean;
  resting: boolean;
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
  effectiveQuietSeconds: number;
  creatures: SessionCreatureInstance[];
  egg: EggProgress | null;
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
  creatures: [],
  egg: null,
  errorCode: null,
  errorMessage: null,
};
