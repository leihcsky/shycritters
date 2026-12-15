import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "@/lib/types";
import { listCreatures } from "@/lib/creature-registry";
import { createSession } from "./state-machine";
import {
  applyFeedback,
  createGameplayRuntime,
  tickGameplay,
} from "./discovery";

function runSeconds(
  seconds: number,
  opts: {
    smoothed: number;
    feedbackMode?: "shy" | "gentle" | "sleepy";
    muted?: boolean;
    hidden?: boolean;
  },
) {
  let session = createSession({
    phase: "running",
    runningSubstate: "quiet",
    seed: "test-seed",
    nextDiscoveryAtSeconds: 15,
    muted: opts.muted ?? false,
  });
  let runtime = createGameplayRuntime();
  const settings = {
    ...DEFAULT_SETTINGS,
    feedbackMode: opts.feedbackMode ?? "shy",
    discovery: { firstAppearSeconds: 15, subsequentAppearSeconds: 120 },
  };
  // 100ms ticks
  const ticks = Math.round(seconds * 10);
  for (let i = 0; i < ticks; i++) {
    const result = tickGameplay({
      session,
      settings,
      smoothed: opts.smoothed,
      nowMonoMs: i * 100,
      runtime,
      roster: listCreatures("forest"),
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

  it("does not accumulate while muted or hidden", () => {
    const muted = runSeconds(20, { smoothed: 30, muted: true });
    expect(muted.session.discoveredIds.length).toBe(0);
    const hidden = runSeconds(20, { smoothed: 30, hidden: true });
    expect(hidden.session.discoveredIds.length).toBe(0);
  });

  it("hides creatures in shy mode after sustained loudness", () => {
    // First discover
    let { session, runtime } = runSeconds(15.2, { smoothed: 30, feedbackMode: "shy" });
    expect(session.creatures[0]?.hidden).toBe(false);
    // Then go loud for >3s
    for (let i = 0; i < 40; i++) {
      const result = tickGameplay({
        session,
        settings: { ...DEFAULT_SETTINGS, feedbackMode: "shy" },
        smoothed: 80,
        nowMonoMs: 2000 + i * 100,
        runtime,
        roster: listCreatures("forest"),
      });
      session = result.session;
      runtime = result.runtime;
    }
    expect(runtime.currentlyLoud).toBe(true);
    expect(session.creatures.every((c) => c.hidden)).toBe(true);
    // Discoveries are not removed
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
      });
      session = result.session;
      runtime = result.runtime;
    }
    const before = session.discoveredIds;
    for (let i = 0; i < 30; i++) {
      const result = tickGameplay({
        session,
        settings: DEFAULT_SETTINGS,
        smoothed: 40,
        nowMonoMs: 8000 + i * 100,
        runtime,
        roster: listCreatures("forest"),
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
    expect(session.discoveredIds.length).toBe(6);
    const motions = new Set(session.creatures.map((c) => c.motion));
    expect(motions.size).toBeGreaterThan(1);
  });
});
