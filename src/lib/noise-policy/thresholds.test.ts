import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, thresholdsForActivity } from "@/lib/types/settings";
import {
  activityLimit,
  classifyBand,
  evaluateNoiseTick,
} from "./thresholds";

describe("noise-policy", () => {
  const thresholds = DEFAULT_SETTINGS.thresholds;

  it("classifies relative bands", () => {
    expect(classifyBand(10, thresholds)).toBe("silent");
    expect(classifyBand(30, thresholds)).toBe("independent");
    expect(classifyBand(50, thresholds)).toBe("partner");
    expect(classifyBand(70, thresholds)).toBe("over");
  });

  it("uses distinct comfort limits per classroom activity", () => {
    expect(activityLimit(thresholdsForActivity("silent"))).toBe(35);
    expect(activityLimit(thresholdsForActivity("independent"))).toBe(60);
    expect(activityLimit(thresholdsForActivity("partner"))).toBe(75);
  });

  it("skips accumulation while over threshold", () => {
    const result = evaluateNoiseTick({
      smoothed: 70,
      thresholds,
      mildOverElapsedMs: 0,
      clearOverElapsedMs: 0,
      recoverElapsedMs: 0,
      currentlyLoud: false,
      dtMs: 100,
    });
    expect(result.events.some((e) => e.type === "skip-accumulate")).toBe(true);
  });

  it("mild timer includes continuous clear-over time", () => {
    // 2s mild (65) + 1s clear (85) => mild=3000 triggers
    let mild = 0;
    let clear = 0;
    let triggered = false;
    for (let i = 0; i < 20; i++) {
      const r = evaluateNoiseTick({
        smoothed: 65,
        thresholds,
        mildOverElapsedMs: mild,
        clearOverElapsedMs: clear,
        recoverElapsedMs: 0,
        currentlyLoud: false,
        dtMs: 100,
      });
      mild = r.mildOverElapsedMs;
      clear = r.clearOverElapsedMs;
    }
    expect(mild).toBe(2000);
    for (let i = 0; i < 10; i++) {
      const r = evaluateNoiseTick({
        smoothed: 85,
        thresholds,
        mildOverElapsedMs: mild,
        clearOverElapsedMs: clear,
        recoverElapsedMs: 0,
        currentlyLoud: false,
        dtMs: 100,
      });
      mild = r.mildOverElapsedMs;
      clear = r.clearOverElapsedMs;
      if (r.events.some((e) => e.type === "over-triggered")) triggered = true;
    }
    expect(mild).toBe(3000);
    expect(clear).toBe(1000);
    expect(triggered).toBe(true);
  });

  it("brief clear spike after mild does not fire until a full condition is met", () => {
    let mild = 0;
    let clear = 0;
    for (let i = 0; i < 25; i++) {
      const r = evaluateNoiseTick({
        smoothed: 65,
        thresholds,
        mildOverElapsedMs: mild,
        clearOverElapsedMs: clear,
        recoverElapsedMs: 0,
        currentlyLoud: false,
        dtMs: 100,
      });
      mild = r.mildOverElapsedMs;
      clear = r.clearOverElapsedMs;
      expect(r.events.some((e) => e.type === "over-triggered")).toBe(false);
    }
    expect(mild).toBe(2500);
    const spike = evaluateNoiseTick({
      smoothed: 85,
      thresholds,
      mildOverElapsedMs: mild,
      clearOverElapsedMs: clear,
      recoverElapsedMs: 0,
      currentlyLoud: false,
      dtMs: 200,
    });
    // Mild continues during clear; clear only has 200ms — no trigger yet.
    expect(spike.mildOverElapsedMs).toBe(2700);
    expect(spike.clearOverElapsedMs).toBe(200);
    expect(spike.events.some((e) => e.type === "over-triggered")).toBe(false);
  });

  it("clear-over alone triggers after continuous 1s", () => {
    const hit = evaluateNoiseTick({
      smoothed: 85,
      thresholds,
      mildOverElapsedMs: 900,
      clearOverElapsedMs: 1000,
      recoverElapsedMs: 0,
      currentlyLoud: false,
      dtMs: 100,
    });
    expect(hit.events.find((e) => e.type === "over-triggered")).toMatchObject({
      clear: true,
    });
  });

  it("accumulates during recovery wait below limit-5", () => {
    const result = evaluateNoiseTick({
      smoothed: 50,
      thresholds,
      mildOverElapsedMs: 0,
      clearOverElapsedMs: 0,
      recoverElapsedMs: 500,
      currentlyLoud: true,
      dtMs: 100,
    });
    expect(result.events.some((e) => e.type === "accumulate")).toBe(true);
  });

  it("recovers after sustained below-threshold band", () => {
    const result = evaluateNoiseTick({
      smoothed: 50,
      thresholds,
      mildOverElapsedMs: 0,
      clearOverElapsedMs: 0,
      recoverElapsedMs: 2000,
      currentlyLoud: true,
      dtMs: 100,
    });
    expect(result.events.some((e) => e.type === "recovered")).toBe(true);
  });
});
