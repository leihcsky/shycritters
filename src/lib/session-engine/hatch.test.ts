import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "@/lib/types";
import { listCreatures } from "@/lib/creature-registry";
import { createSession, reduceSession } from "./state-machine";
import { createGameplayRuntime, tickGameplay } from "./discovery";
import {
  clampHatchMinutes,
  createHatchModeEgg,
  createFusionEgg,
  stageFromProgress,
  advanceEgg,
  dismissEggReveal,
  deferEggReveal,
} from "./hatch";

const roster = listCreatures("forest");

function runTicks(
  seconds: number,
  opts: {
    session: ReturnType<typeof createSession>;
    settings?: typeof DEFAULT_SETTINGS;
    smoothed?: number;
    audioValid?: boolean;
    hidden?: boolean;
    startMs?: number;
  },
) {
  let session = opts.session;
  let runtime = createGameplayRuntime();
  const settings = opts.settings ?? DEFAULT_SETTINGS;
  const ticks = Math.round(seconds * 10);
  const startMs = opts.startMs ?? 0;
  const allEvents: ReturnType<typeof tickGameplay>["events"] = [];
  for (let i = 0; i < ticks; i++) {
    const result = tickGameplay({
      session,
      settings,
      smoothed: opts.smoothed ?? 30,
      nowMonoMs: startMs + i * 100,
      runtime,
      roster,
      audioValid: opts.audioValid ?? true,
      documentHidden: opts.hidden,
      maxVisible: 6,
    });
    session = result.session;
    runtime = result.runtime;
    allEvents.push(...result.events);
  }
  return { session, runtime, events: allEvents };
}

describe("hatch helpers", () => {
  it("maps progress to 20/50/80/100 stages", () => {
    expect(stageFromProgress(0, 100)).toBe(0);
    expect(stageFromProgress(19, 100)).toBe(0);
    expect(stageFromProgress(20, 100)).toBe(20);
    expect(stageFromProgress(49, 100)).toBe(20);
    expect(stageFromProgress(50, 100)).toBe(50);
    expect(stageFromProgress(80, 100)).toBe(80);
    expect(stageFromProgress(100, 100)).toBe(100);
  });

  it("clamps hatch mode minutes to 1–60", () => {
    expect(clampHatchMinutes(0)).toBe(1);
    expect(clampHatchMinutes(2)).toBe(2);
    expect(clampHatchMinutes(61)).toBe(60);
  });

  it("locks reward creature id at egg creation (no re-roll)", () => {
    const a = createHatchModeEgg({
      seed: "same",
      targetMinutes: 5,
      roster,
      discoveredIds: [],
      eggId: "egg_fixed",
    });
    const b = createHatchModeEgg({
      seed: "same",
      targetMinutes: 5,
      roster,
      discoveredIds: [],
      eggId: "egg_fixed",
    });
    expect(a.rewardCreatureId).toBe(b.rewardCreatureId);
    expect(a.variant).toBe(b.variant);
  });
});

describe("fusion egg progress", () => {
  it("appears after fusionEggAfterMinutes of effective quiet", () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      fusionEnabled: true,
      hatch: {
        ...DEFAULT_SETTINGS.hatch,
        fusionEggAfterMinutes: 0.05, // 3s
        fusionHatchAfterMinutes: 0.1, // 6s
      },
      discovery: { firstAppearSeconds: 9999, subsequentAppearSeconds: 9999 },
    };
    const { session, events } = runTicks(3.2, {
      session: createSession({
        phase: "running",
        runningSubstate: "quiet",
        mode: "discovery",
        seed: "fusion-appear",
      }),
      settings,
    });
    expect(session.egg?.present).toBe(true);
    expect(session.egg?.kind).toBe("fusion");
    // Appear tick does not inherit prior quiet time; only post-appear ticks count.
    expect(session.egg?.effectiveSeconds ?? 99).toBeLessThan(1);
    expect(session.effectiveQuietSeconds).toBeGreaterThan(3);
    expect(events.some((e) => e.type === "egg-appeared")).toBe(true);
  });

  it("does not appear when fusion is disabled", () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      fusionEnabled: false,
      hatch: {
        ...DEFAULT_SETTINGS.hatch,
        fusionEggAfterMinutes: 0.05,
      },
      discovery: { firstAppearSeconds: 9999, subsequentAppearSeconds: 9999 },
    };
    const { session } = runTicks(5, {
      session: createSession({
        phase: "running",
        mode: "discovery",
        seed: "no-fusion",
      }),
      settings,
    });
    expect(session.egg).toBeNull();
  });

  it("advances stages then completes hatch once (idempotent)", () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      fusionEnabled: false,
      discovery: { firstAppearSeconds: 9999, subsequentAppearSeconds: 9999 },
    };
    const egg = createFusionEgg({
      seed: "stage",
      hatchAfterMinutes: 0.1, // 6s
      roster,
      discoveredIds: [],
      eggId: "egg_stage",
    });
    const first = runTicks(6.2, {
      session: createSession({
        phase: "running",
        mode: "discovery",
        seed: "stage",
        egg,
      }),
      settings,
    });
    expect(first.session.egg?.stagePercent).toBe(100);
    expect(first.session.egg?.completed).toBe(true);
    const completes = first.events.filter((e) => e.type === "hatch-completed");
    expect(completes).toHaveLength(1);

    const second = runTicks(2, {
      session: first.session,
      settings,
      startMs: 7000,
    });
    expect(
      second.events.filter((e) => e.type === "hatch-completed"),
    ).toHaveLength(0);
    expect(second.session.egg?.completed).toBe(true);
  });

  it("never regresses egg progress", () => {
    const egg = createHatchModeEgg({
      seed: "reg",
      targetMinutes: 1,
      roster,
      discoveredIds: [],
    });
    egg.effectiveSeconds = 30;
    egg.stagePercent = 50;
    const { egg: next } = advanceEgg({
      session: createSession({
        phase: "running",
        mode: "hatch",
        seed: "reg",
        egg,
      }),
      settings: DEFAULT_SETTINGS,
      accrueSeconds: 0,
      roster,
    });
    expect(next?.effectiveSeconds).toBe(30);
    expect(next?.stagePercent).toBe(50);
  });
});

describe("hatch mode", () => {
  it("starts with an egg present", () => {
    const egg = createHatchModeEgg({
      seed: "hatch-start",
      targetMinutes: 2,
      roster,
      discoveredIds: [],
    });
    let state = createSession();
    state = reduceSession(state, {
      type: "START",
      mode: "hatch",
      classId: "default",
      sceneId: "forest",
      seed: "hatch-start",
      egg,
    });
    expect(state.mode).toBe("hatch");
    expect(state.egg?.present).toBe(true);
    expect(state.egg?.targetSeconds).toBe(120);
  });

  it("does not accumulate egg time while loud, paused, hidden, or invalid", () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      discovery: { firstAppearSeconds: 9999, subsequentAppearSeconds: 9999 },
    };
    const egg = createHatchModeEgg({
      seed: "gates",
      targetMinutes: 1,
      roster,
      discoveredIds: [],
      eggId: "egg_gates",
    });
    egg.targetSeconds = 60;

    const loud = runTicks(5, {
      session: createSession({
        phase: "running",
        mode: "hatch",
        seed: "gates",
        egg: { ...egg },
      }),
      settings,
      smoothed: 90,
    });
    expect(loud.session.egg?.effectiveSeconds ?? 0).toBe(0);

    const hidden = runTicks(5, {
      session: createSession({
        phase: "running",
        mode: "hatch",
        seed: "gates",
        egg: { ...egg },
      }),
      settings,
      hidden: true,
    });
    expect(hidden.session.egg?.effectiveSeconds ?? 0).toBe(0);

    const invalid = runTicks(5, {
      session: createSession({
        phase: "running",
        mode: "hatch",
        seed: "gates",
        egg: { ...egg },
      }),
      settings,
      audioValid: false,
    });
    expect(invalid.session.egg?.effectiveSeconds ?? 0).toBe(0);

    const paused = runTicks(5, {
      session: createSession({
        phase: "paused",
        mode: "hatch",
        seed: "gates",
        egg: { ...egg },
      }),
      settings,
    });
    expect(paused.session.egg?.effectiveSeconds ?? 0).toBe(0);
  });

  it("restores pending egg without changing reward", () => {
    const pending = createHatchModeEgg({
      seed: "pending",
      targetMinutes: 5,
      roster,
      discoveredIds: [],
      eggId: "egg_pending",
    });
    pending.effectiveSeconds = 90;
    pending.stagePercent = 20;
    const state = reduceSession(createSession(), {
      type: "START",
      mode: "hatch",
      classId: "default",
      sceneId: "forest",
      seed: "pending",
      egg: pending,
    });
    expect(state.egg?.rewardCreatureId).toBe(pending.rewardCreatureId);
    expect(state.egg?.effectiveSeconds).toBe(90);
    expect(state.egg?.stagePercent).toBe(20);
  });
});

describe("egg reveal commands", () => {
  it("dismisses and defers reveal without clearing completion", () => {
    const egg = createHatchModeEgg({
      seed: "reveal",
      targetMinutes: 1,
      roster,
      discoveredIds: [],
    });
    egg.completed = true;
    egg.stagePercent = 100;
    egg.revealState = "revealing";
    expect(dismissEggReveal(egg)?.revealState).toBe("dismissed");
    expect(deferEggReveal(egg)?.revealState).toBe("deferred");
    expect(dismissEggReveal(egg)?.completed).toBe(true);
  });
});
