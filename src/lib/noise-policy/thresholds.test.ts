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
    expect(result.events.some((e) => e.type === "accumulate")).toBe(false);
  });

  it("triggers after sustained mild over-threshold (3s)", () => {
    const result = evaluateNoiseTick({
      smoothed: 65,
      thresholds,
      mildOverElapsedMs: 3000,
      clearOverElapsedMs: 0,
      recoverElapsedMs: 0,
      currentlyLoud: false,
      dtMs: 100,
    });
    expect(result.events.some((e) => e.type === "over-triggered")).toBe(true);
  });

  it("triggers clear over only after continuous 1s clear (+20)", () => {
    const early = evaluateNoiseTick({
      smoothed: 85,
      thresholds,
      mildOverElapsedMs: 0,
      clearOverElapsedMs: 500,
      recoverElapsedMs: 0,
      currentlyLoud: false,
      dtMs: 100,
    });
    expect(early.events.some((e) => e.type === "over-triggered")).toBe(false);

    const hit = evaluateNoiseTick({
      smoothed: 85,
      thresholds,
      mildOverElapsedMs: 0,
      clearOverElapsedMs: 1000,
      recoverElapsedMs: 0,
      currentlyLoud: false,
      dtMs: 100,
    });
    expect(hit.events.find((e) => e.type === "over-triggered")).toMatchObject({
      clear: true,
    });
  });

  it("does not let a brief clear spike inherit the mild timer", () => {
    // 2.5s mild, then 200ms clear spike — must NOT trigger via inherited 2.5s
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
    expect(spike.mildOverElapsedMs).toBe(0);
    expect(spike.clearOverElapsedMs).toBe(200);
    expect(spike.events.some((e) => e.type === "over-triggered")).toBe(false);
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
