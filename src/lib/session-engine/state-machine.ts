import {
  INITIAL_SESSION,
  type EggProgress,
  type RunningSubstate,
  type SessionMode,
  type SessionState,
} from "@/lib/types";
import {
  deferEggReveal,
  dismissEggReveal,
  showDeferredEggReveal,
} from "./hatch";

export type SessionCommand =
  | {
      type: "START";
      mode?: SessionMode;
      classId: string;
      sceneId: string;
      seed: string;
      firstDiscoverySeconds?: number;
      sfxMuted?: boolean;
      /** Hatch Mode / resumed pending egg */
      egg?: EggProgress | null;
    }
  | { type: "MIC_GRANTED" }
  | { type: "MIC_DENIED"; message: string }
  | { type: "PAUSE" }
  | { type: "RESUME" }
  | { type: "END" }
  | { type: "RESET" }
  | { type: "COMPLETE" }
  | { type: "SET_RUNNING_SUBSTATE"; substate: RunningSubstate }
  | { type: "SET_SFX_MUTED"; sfxMuted: boolean }
  | { type: "DISMISS_EGG_REVEAL" }
  | { type: "DEFER_EGG_REVEAL" }
  | { type: "SHOW_DEFERRED_EGG_REVEAL" }
  | { type: "ABANDON_EGG" }
  | { type: "SET_EGG"; egg: EggProgress | null }
  | { type: "ERROR"; code: string; message: string };

export function createSession(partial?: Partial<SessionState>): SessionState {
  return { ...INITIAL_SESSION, ...partial };
}

/**
 * Pure session phase transitions.
 * Active pause wins over transient audio errors when already paused.
 * SFX mute is independent of microphone detection / Discovery.
 */
export function reduceSession(
  state: SessionState,
  command: SessionCommand,
): SessionState {
  switch (command.type) {
    case "START": {
      if (state.phase === "running" || state.phase === "requesting") {
        return state;
      }
      return {
        ...createSession(),
        mode: command.mode ?? "discovery",
        phase: "requesting",
        classId: command.classId,
        sceneId: command.sceneId,
        seed: command.seed,
        startedAt: new Date().toISOString(),
        nextDiscoveryAtSeconds: command.firstDiscoverySeconds ?? 15,
        sfxMuted: command.sfxMuted ?? true,
        creatures: [],
        discoveredIds: [],
        effectiveQuietSeconds: 0,
        egg: command.egg ?? null,
      };
    }
    case "MIC_GRANTED": {
      if (state.phase !== "requesting") return state;
      return {
        ...state,
        phase: "running",
        runningSubstate: "quiet",
        errorCode: null,
        errorMessage: null,
      };
    }
    case "MIC_DENIED": {
      if (state.phase !== "requesting") return state;
      return {
        ...state,
        phase: "error",
        errorCode: "permission-denied",
        errorMessage: command.message,
      };
    }
    case "PAUSE": {
      if (state.phase !== "running") return state;
      return { ...state, phase: "paused" };
    }
    case "RESUME": {
      if (state.phase !== "paused") return state;
      return {
        ...state,
        phase: "running",
        runningSubstate: state.runningSubstate ?? "quiet",
      };
    }
    case "END": {
      if (
        state.phase === "idle" ||
        state.phase === "ended" ||
        state.phase === "completed"
      ) {
        return state;
      }
      return {
        ...state,
        phase: "ended",
        runningSubstate: null,
      };
    }
    case "RESET": {
      return createSession({
        classId: state.classId,
        sceneId: state.sceneId,
        sfxMuted: state.sfxMuted,
      });
    }
    case "COMPLETE": {
      if (state.phase !== "running" && state.phase !== "paused") return state;
      return {
        ...state,
        phase: "completed",
        runningSubstate: null,
      };
    }
    case "SET_RUNNING_SUBSTATE": {
      if (state.phase !== "running") return state;
      return { ...state, runningSubstate: command.substate };
    }
    case "SET_SFX_MUTED": {
      return { ...state, sfxMuted: command.sfxMuted };
    }
    case "DISMISS_EGG_REVEAL": {
      const egg = dismissEggReveal(state.egg);
      // Hatch Mode: dismissing the reveal completes the session.
      if (state.mode === "hatch" && egg && !egg.present) {
        return {
          ...state,
          egg,
          phase: "completed",
          runningSubstate: null,
        };
      }
      return { ...state, egg };
    }
    case "DEFER_EGG_REVEAL": {
      return { ...state, egg: deferEggReveal(state.egg) };
    }
    case "SHOW_DEFERRED_EGG_REVEAL": {
      return { ...state, egg: showDeferredEggReveal(state.egg) };
    }
    case "ABANDON_EGG": {
      return { ...state, egg: null };
    }
    case "SET_EGG": {
      return { ...state, egg: command.egg };
    }
    case "ERROR": {
      if (state.phase === "paused" || state.phase === "ended") return state;
      return {
        ...state,
        phase: "error",
        errorCode: command.code,
        errorMessage: command.message,
        runningSubstate: null,
      };
    }
    default: {
      const _exhaustive: never = command;
      return _exhaustive;
    }
  }
}
