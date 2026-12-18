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
    expect(classifyBand(20, thresholds)).toBe("independent");
    expect(classifyBand(35, thresholds)).toBe("partner");
    expect(classifyBand(55, thresholds)).toBe("over");
  });

  it("uses distinct comfort limits per classroom activity", () => {
    expect(activityLimit(thresholdsForActivity("silent"))).toBe(20);
    expect(activityLimit(thresholdsForActivity("independent"))).toBe(40);
    expect(activityLimit(thresholdsForActivity("partner"))).toBe(65);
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
    // Mild-only level (just over the line) then clear-over (+20).
    const mildLevel = activityLimit(thresholds) + 5;
    const clearLevel = activityLimit(thresholds) + 25;
    let mild = 0;
    let clear = 0;
    let triggered = false;
    for (let i = 0; i < 20; i++) {
      const r = evaluateNoiseTick({
        smoothed: mildLevel,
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
        smoothed: clearLevel,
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
    const mildLevel = activityLimit(thresholds) + 5;
    const clearLevel = activityLimit(thresholds) + 25;
    let mild = 0;
    let clear = 0;
    for (let i = 0; i < 25; i++) {
      const r = evaluateNoiseTick({
        smoothed: mildLevel,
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
      smoothed: clearLevel,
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
      smoothed: activityLimit(thresholds) + 25,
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
      smoothed: 30,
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
      smoothed: 30,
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
