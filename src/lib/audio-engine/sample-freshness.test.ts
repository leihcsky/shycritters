import { describe, expect, it } from "vitest";
import { evaluateSampleFreshness } from "./sample-freshness";

describe("sample freshness", () => {
  it("rejects missing samples", () => {
    expect(
      evaluateSampleFreshness({ sample: null, nowMonoMs: 1000 }).valid,
    ).toBe(false);
  });

  it("rejects expired samples", () => {
    const result = evaluateSampleFreshness({
      sample: {
        t: 0,
        relative: 20,
        smoothed: 20,
        monoMs: 1000,
        valid: true,
      },
      nowMonoMs: 1400,
      maxAgeMs: 300,
    });
    expect(result.valid).toBe(false);
    expect(result.reason).toBe("expired");
  });

  it("accepts fresh valid samples", () => {
    const result = evaluateSampleFreshness({
      sample: {
        t: 0,
        relative: 20,
        smoothed: 20,
        monoMs: 1000,
        valid: true,
      },
      nowMonoMs: 1150,
    });
    expect(result.valid).toBe(true);
  });

  it("rejects marked-invalid and hidden", () => {
    expect(
      evaluateSampleFreshness({
        sample: { t: 0, relative: 1, smoothed: 1, monoMs: 1000, valid: false },
        nowMonoMs: 1050,
      }).reason,
    ).toBe("marked-invalid");
    expect(
      evaluateSampleFreshness({
        sample: { t: 0, relative: 1, smoothed: 1, monoMs: 1000, valid: true },
        nowMonoMs: 1050,
        documentHidden: true,
      }).reason,
    ).toBe("hidden");
  });
});
