import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "@/lib/types";
import { listCreatures } from "@/lib/creature-registry";
import { createSession } from "./state-machine";
import {
  applyFeedback,
  feedbackVisualFlags,
  createGameplayRuntime,
  tickGameplay,
} from "./discovery";

function runSeconds(
  seconds: number,
  opts: {
    smoothed: number;
    feedbackMode?: "shy" | "gentle" | "sleepy";
    audioValid?: boolean;
    hidden?: boolean;
  },
) {
  let session = createSession({
    phase: "running",
    runningSubstate: "quiet",
    seed: "test-seed",
    nextDiscoveryAtSeconds: 15,
    sfxMuted: true,
  });
  let runtime = createGameplayRuntime();
  const settings = {
    ...DEFAULT_SETTINGS,
    feedbackMode: opts.feedbackMode ?? "shy",
    discovery: { firstAppearSeconds: 15, subsequentAppearSeconds: 120 },
  };
  const ticks = Math.round(seconds * 10);
  for (let i = 0; i < ticks; i++) {
    const result = tickGameplay({
      session,
      settings,
      smoothed: opts.smoothed,
      nowMonoMs: i * 100,
      runtime,
      roster: listCreatures("forest"),
      audioValid: opts.audioValid ?? true,
      documentHidden: opts.hidden,
      maxVisible: 6,
    });
    session = result.session;
    runtime = result.runtime;
  }
  return { session, runtime };
}

describe("discovery gameplay", () => {
  it("discovers first critter after 15s effective quiet volume", () => {
    const { session } = runSeconds(15.2, { smoothed: 30 });
    expect(session.discoveredIds.length).toBe(1);
    expect(session.creatures).toHaveLength(1);
  });

  it("does not accumulate while over threshold", () => {
    const { session } = runSeconds(20, { smoothed: 85 });
    expect(session.discoveredIds.length).toBe(0);
    expect(session.effectiveQuietSeconds).toBe(0);
  });

  it("does not accumulate without a valid audio sample (no stale reuse)", () => {
    const invalid = runSeconds(20, { smoothed: 30, audioValid: false });
    expect(invalid.session.discoveredIds.length).toBe(0);
    expect(invalid.session.effectiveQuietSeconds).toBe(0);
  });

  it("does not accumulate while document is hidden", () => {
    const hidden = runSeconds(20, { smoothed: 30, hidden: true });
    expect(hidden.session.discoveredIds.length).toBe(0);
  });

  it("does not backfill after a gap without valid audio", () => {
    let session = createSession({
      phase: "running",
      seed: "gap",
      nextDiscoveryAtSeconds: 15,
    });
    let runtime = createGameplayRuntime();
    // 5s valid
    for (let i = 0; i < 50; i++) {
      const r = tickGameplay({
        session,
        settings: DEFAULT_SETTINGS,
        smoothed: 30,
        nowMonoMs: i * 100,
        runtime,
        roster: listCreatures("forest"),
        audioValid: true,
      });
      session = r.session;
      runtime = r.runtime;
    }
    expect(session.effectiveQuietSeconds).toBeGreaterThan(4);
    const before = session.effectiveQuietSeconds;
    // 10s gap invalid (sleep)
    for (let i = 50; i < 150; i++) {
      const r = tickGameplay({
        session,
        settings: DEFAULT_SETTINGS,
        smoothed: 30,
        nowMonoMs: i * 100,
        runtime,
        roster: listCreatures("forest"),
        audioValid: false,
      });
      session = r.session;
      runtime = r.runtime;
    }
    expect(session.effectiveQuietSeconds).toBe(before);
    // resume 1s valid — only +1s, not +11s
    for (let i = 150; i < 160; i++) {
      const r = tickGameplay({
        session,
        settings: DEFAULT_SETTINGS,
        smoothed: 30,
        nowMonoMs: i * 100,
        runtime,
        roster: listCreatures("forest"),
        audioValid: true,
      });
      session = r.session;
      runtime = r.runtime;
    }
    expect(session.effectiveQuietSeconds).toBeGreaterThan(before);
    expect(session.effectiveQuietSeconds).toBeLessThan(before + 1.2);
  });

  it("hides creatures in shy mode after sustained loudness", () => {
    let { session, runtime } = runSeconds(15.2, { smoothed: 30, feedbackMode: "shy" });
    expect(session.creatures[0]?.hidden).toBe(false);
    for (let i = 0; i < 40; i++) {
      const result = tickGameplay({
        session,
        settings: { ...DEFAULT_SETTINGS, feedbackMode: "shy" },
        smoothed: 80,
        nowMonoMs: 2000 + i * 100,
        runtime,
        roster: listCreatures("forest"),
        audioValid: true,
      });
      session = result.session;
      runtime = result.runtime;
    }
    expect(runtime.currentlyLoud).toBe(true);
    expect(session.creatures.every((c) => c.hidden)).toBe(true);
    expect(session.discoveredIds.length).toBe(1);
  });

  it("pauses motion in gentle mode and rests in sleepy mode", () => {
    const base = runSeconds(15.2, { smoothed: 30 });
    const gentle = applyFeedback(base.session.creatures, "gentle", true);
    expect(gentle[0]?.motionPaused).toBe(true);
    expect(gentle[0]?.hidden).toBe(false);
    const sleepy = applyFeedback(base.session.creatures, "sleepy", true);
    expect(sleepy[0]?.resting).toBe(true);
  });

  it("exposes shared feedback flags for permanent residents", () => {
    expect(feedbackVisualFlags("shy", true)).toEqual({
      hidden: true,
      resting: false,
      motionPaused: false,
    });
    expect(feedbackVisualFlags("gentle", true).motionPaused).toBe(true);
    expect(feedbackVisualFlags("sleepy", true).resting).toBe(true);
    expect(feedbackVisualFlags("shy", false)).toEqual({
      hidden: false,
      resting: false,
      motionPaused: false,
    });
  });

  it("recovers original creatures without re-awarding", () => {
    let { session, runtime } = runSeconds(15.2, { smoothed: 30 });
    for (let i = 0; i < 40; i++) {
      const result = tickGameplay({
        session,
        settings: DEFAULT_SETTINGS,
        smoothed: 80,
        nowMonoMs: 3000 + i * 100,
        runtime,
        roster: listCreatures("forest"),
        audioValid: true,
      });
      session = result.session;
      runtime = result.runtime;
    }
    const before = session.discoveredIds;
    for (let i = 0; i < 30; i++) {
      const result = tickGameplay({
        session,
        settings: DEFAULT_SETTINGS,
        // Must sit at least recoverDelta (5) under the goal line to recover.
        smoothed: 30,
        nowMonoMs: 8000 + i * 100,
        runtime,
        roster: listCreatures("forest"),
        audioValid: true,
      });
      session = result.session;
      runtime = result.runtime;
    }
    expect(runtime.currentlyLoud).toBe(false);
    expect(session.creatures.every((c) => !c.hidden)).toBe(true);
    expect(session.discoveredIds).toEqual(before);
  });

  it("assigns distinct motion types across forest six", () => {
    const { session } = runSeconds(15 + 120 * 5 + 1, { smoothed: 30 });
    expect(session.creatures).toHaveLength(6);
    expect(session.discoveryCount).toBe(6);
    expect(session.discoveredIds.length).toBeGreaterThan(0);
    expect(session.discoveredIds.length).toBeLessThanOrEqual(6);
    const motions = new Set(session.creatures.map((c) => c.motion));
    expect(motions.size).toBeGreaterThan(1);
  });

  it("keeps discovering after the draw cap and allows repeats", () => {
    let session = createSession({
      phase: "running",
      runningSubstate: "quiet",
      seed: "cap-repeats",
      nextDiscoveryAtSeconds: 15,
    });
    let runtime = createGameplayRuntime();
    const settings = {
      ...DEFAULT_SETTINGS,
      discovery: { firstAppearSeconds: 15, subsequentAppearSeconds: 2 },
    };
    for (let i = 0; i < 400; i++) {
      const result = tickGameplay({
        session,
        settings,
        smoothed: 30,
        nowMonoMs: i * 100,
        runtime,
        roster: listCreatures("forest").filter((c) =>
          ["cloud-bunny", "squirrel"].includes(c.id),
        ),
        audioValid: true,
        maxVisible: 6,
      });
      session = result.session;
      runtime = result.runtime;
    }
    expect(session.creatures.length).toBeGreaterThan(6);
    expect(session.discoveryCount).toBe(session.creatures.length);
    expect(session.discoveredIds.length).toBeLessThanOrEqual(2);
    const ids = session.creatures.map((c) => c.creatureId);
    expect(new Set(ids).size).toBeLessThan(ids.length);
  });

  it("does not block discovery when sfx is muted", () => {
    const { session } = runSeconds(15.2, { smoothed: 30 });
    expect(session.sfxMuted).toBe(true);
    expect(session.discoveredIds.length).toBe(1);
  });

  it("resets noise timers on sample interrupt and does not backfill", () => {
    let session = createSession({
      phase: "running",
      seed: "interrupt",
      nextDiscoveryAtSeconds: 15,
    });
    let runtime = createGameplayRuntime();
    // Build mild over progress
    for (let i = 0; i < 20; i++) {
      const r = tickGameplay({
        session,
        settings: DEFAULT_SETTINGS,
        smoothed: 80,
        nowMonoMs: i * 100,
        runtime,
        roster: listCreatures("forest"),
        audioValid: true,
      });
      session = r.session;
      runtime = r.runtime;
    }
    expect(runtime.mildOverElapsedMs).toBeGreaterThan(0);
    // Sample invalid — timers reset, clock re-anchored
    const gap = tickGameplay({
      session,
      settings: DEFAULT_SETTINGS,
      smoothed: 80,
      nowMonoMs: 5000,
      runtime,
      roster: listCreatures("forest"),
      audioValid: false,
    });
    expect(gap.runtime.mildOverElapsedMs).toBe(0);
    expect(gap.runtime.clearOverElapsedMs).toBe(0);
    expect(gap.runtime.recoverElapsedMs).toBe(0);
  });

  it("resets noise timers when paused and re-anchors on resume", () => {
    let session = createSession({
      phase: "running",
      seed: "pause",
      nextDiscoveryAtSeconds: 15,
    });
    let runtime = createGameplayRuntime();
    for (let i = 0; i < 15; i++) {
      const r = tickGameplay({
        session,
        settings: DEFAULT_SETTINGS,
        smoothed: 80,
        nowMonoMs: i * 100,
        runtime,
        roster: listCreatures("forest"),
        audioValid: true,
      });
      session = r.session;
      runtime = r.runtime;
    }
    expect(runtime.mildOverElapsedMs).toBeGreaterThan(0);

    session = { ...session, phase: "paused" };
    const paused = tickGameplay({
      session,
      settings: DEFAULT_SETTINGS,
      smoothed: 80,
      nowMonoMs: 10_000,
      runtime,
      roster: listCreatures("forest"),
      audioValid: true,
    });
    expect(paused.runtime.mildOverElapsedMs).toBe(0);
    expect(paused.runtime.lastMonoMs).toBe(10_000);

    session = { ...paused.session, phase: "running" };
    runtime = paused.runtime;
    const resumed = tickGameplay({
      session,
      settings: DEFAULT_SETTINGS,
      smoothed: 30,
      nowMonoMs: 20_000,
      runtime,
      roster: listCreatures("forest"),
      audioValid: true,
    });
    // clampDeltaMs(10000) => 250ms accumulate only — no 10s backfill
    expect(resumed.session.effectiveQuietSeconds).toBeLessThan(0.3);
  });
});
