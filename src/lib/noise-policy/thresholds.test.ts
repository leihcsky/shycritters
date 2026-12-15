import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "@/lib/types";
import { classifyBand, evaluateNoiseTick } from "./thresholds";

describe("noise-policy", () => {
  const thresholds = DEFAULT_SETTINGS.thresholds;

  it("classifies relative bands", () => {
    expect(classifyBand(10, thresholds)).toBe("silent");
    expect(classifyBand(30, thresholds)).toBe("independent");
    expect(classifyBand(50, thresholds)).toBe("partner");
    expect(classifyBand(70, thresholds)).toBe("over");
  });

  it("skips accumulation while over threshold", () => {
    const result = evaluateNoiseTick({
      smoothed: 70,
      thresholds,
      overElapsedMs: 0,
      recoverElapsedMs: 0,
      currentlyLoud: false,
      dtMs: 100,
    });
    expect(result.events.some((e) => e.type === "skip-accumulate")).toBe(true);
    expect(result.events.some((e) => e.type === "accumulate")).toBe(false);
  });

  it("triggers after sustained mild over-threshold", () => {
    const result = evaluateNoiseTick({
      smoothed: 65,
      thresholds,
      overElapsedMs: 3000,
      recoverElapsedMs: 0,
      currentlyLoud: false,
      dtMs: 100,
    });
    expect(result.events.some((e) => e.type === "over-triggered")).toBe(true);
  });

  it("triggers faster for clear over (+20)", () => {
    const result = evaluateNoiseTick({
      smoothed: 85,
      thresholds,
      overElapsedMs: 1000,
      recoverElapsedMs: 0,
      currentlyLoud: false,
      dtMs: 100,
    });
    const event = result.events.find((e) => e.type === "over-triggered");
    expect(event).toMatchObject({ type: "over-triggered", clear: true });
  });

  it("recovers after sustained below-threshold band", () => {
    const result = evaluateNoiseTick({
      smoothed: 50,
      thresholds,
      overElapsedMs: 0,
      recoverElapsedMs: 2000,
      currentlyLoud: true,
      dtMs: 100,
    });
    expect(result.events.some((e) => e.type === "recovered")).toBe(true);
  });
});
