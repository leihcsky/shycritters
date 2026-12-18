import { describe, expect, it } from "vitest";
import { dbfsToRelative, rmsToDbfs, rmsToRelative, smoothRelative } from "./volume-math";

describe("volume-math", () => {
  it("maps silence-like RMS to very low relative volume", () => {
    expect(rmsToRelative(1e-6)).toBeLessThan(5);
  });

  it("maps strong RMS toward the top of the relative scale", () => {
    expect(rmsToRelative(0.5)).toBeGreaterThan(90);
  });

  it("converts RMS to negative dBFS for quiet signals", () => {
    expect(rmsToDbfs(0.001)).toBeLessThan(-50);
  });

  it("clamps dBFS mapping to 0–100", () => {
    expect(dbfsToRelative(-120)).toBe(0);
    expect(dbfsToRelative(0)).toBe(100);
  });

  it("smooths spikes without instantly matching the sample", () => {
    const smoothed = smoothRelative(20, 90, 0.55);
    expect(smoothed).toBeGreaterThan(20);
    expect(smoothed).toBeLessThan(90);
  });

  it("maps typical soft classroom speech above a whisper-level reading", () => {
    // ~−35 dBFS should sit mid-scale with the tighter uncalibrated span.
    expect(dbfsToRelative(-35)).toBeGreaterThan(40);
    expect(dbfsToRelative(-35)).toBeLessThan(70);
  });
});
