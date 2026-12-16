import { describe, expect, it } from "vitest";
import { createSession, reduceSession } from "./state-machine";

describe("session state machine", () => {
  it("starts into requesting then running after mic grant", () => {
    let state = createSession();
    state = reduceSession(state, {
      type: "START",
      classId: "default",
      sceneId: "forest",
      seed: "abc",
    });
    expect(state.phase).toBe("requesting");
    state = reduceSession(state, { type: "MIC_GRANTED" });
    expect(state.phase).toBe("running");
    expect(state.runningSubstate).toBe("quiet");
  });

  it("ignores duplicate START while running", () => {
    let state = createSession({ phase: "running", seed: "a" });
    state = reduceSession(state, {
      type: "START",
      classId: "default",
      sceneId: "forest",
      seed: "b",
    });
    expect(state.seed).toBe("a");
  });

  it("pauses and resumes", () => {
    let state = createSession({ phase: "running", runningSubstate: "quiet" });
    state = reduceSession(state, { type: "PAUSE" });
    expect(state.phase).toBe("paused");
    state = reduceSession(state, { type: "RESUME" });
    expect(state.phase).toBe("running");
  });

  it("records mic denial as error", () => {
    let state = createSession({ phase: "requesting" });
    state = reduceSession(state, {
      type: "MIC_DENIED",
      message: "Permission denied",
    });
    expect(state.phase).toBe("error");
    expect(state.errorCode).toBe("permission-denied");
  });

  it("keeps paused state when an error arrives", () => {
    let state = createSession({ phase: "paused" });
    state = reduceSession(state, {
      type: "ERROR",
      code: "disconnected",
      message: "track ended",
    });
    expect(state.phase).toBe("paused");
  });

  it("reset returns to idle without changing class/scene defaults on empty", () => {
    let state = createSession({
      phase: "running",
      classId: "c1",
      sceneId: "forest",
      seed: "xyz",
      effectiveQuietSeconds: 40,
    });
    state = reduceSession(state, { type: "RESET" });
    expect(state.phase).toBe("idle");
    expect(state.effectiveQuietSeconds).toBe(0);
    expect(state.classId).toBe("c1");
  });

  it("starts discovery after mic grant with sfx muted independently", () => {
    let state = createSession();
    state = reduceSession(state, {
      type: "START",
      classId: "default",
      sceneId: "forest",
      seed: "sfx",
      sfxMuted: true,
    });
    state = reduceSession(state, { type: "MIC_GRANTED" });
    expect(state.phase).toBe("running");
    expect(state.sfxMuted).toBe(true);
    state = reduceSession(state, { type: "SET_SFX_MUTED", sfxMuted: false });
    expect(state.phase).toBe("running");
    expect(state.sfxMuted).toBe(false);
  });

  it("starts Hatch Mode with provided egg and can abandon it", () => {
    let state = createSession();
    state = reduceSession(state, {
      type: "START",
      mode: "hatch",
      classId: "default",
      sceneId: "forest",
      seed: "egg",
      egg: {
        eggId: "e1",
        kind: "hatch",
        present: true,
        stagePercent: 0,
        effectiveSeconds: 0,
        targetSeconds: 120,
        variant: "gold",
        rewardCreatureId: "leaf-fox",
        revealState: "none",
        completed: false,
      },
    });
    expect(state.mode).toBe("hatch");
    expect(state.egg?.eggId).toBe("e1");
    state = reduceSession(state, { type: "ABANDON_EGG" });
    expect(state.egg).toBeNull();
  });
});
