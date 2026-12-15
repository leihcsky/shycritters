import { describe, expect, it } from "vitest";
import { buildCalibration, calibrationMatchesDevice } from "./calibration";

describe("calibration", () => {
  it("accepts contrasting background vs speech samples", () => {
    const backgroundDbfs = Array.from({ length: 50 }, () => -55);
    const speechDbfs = Array.from({ length: 50 }, () => -35);
    const result = buildCalibration({
      backgroundDbfs,
      speechDbfs,
      deviceId: "dev-1",
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.calibration.floorDbfs).toBeLessThan(result.calibration.ceilingDbfs);
      expect(result.calibration.deviceId).toBe("dev-1");
    }
  });

  it("rejects insufficient contrast", () => {
    const samples = Array.from({ length: 50 }, () => -40);
    const result = buildCalibration({
      backgroundDbfs: samples,
      speechDbfs: samples,
      deviceId: null,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("insufficient-contrast");
  });

  it("rejects clipping-like speech peaks", () => {
    const result = buildCalibration({
      backgroundDbfs: Array.from({ length: 50 }, () => -50),
      speechDbfs: Array.from({ length: 50 }, () => -0.2),
      deviceId: null,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("clipping");
  });

  it("matches device ids", () => {
    const cal = {
      version: 1 as const,
      floorDbfs: -60,
      ceilingDbfs: -10,
      capturedAt: new Date().toISOString(),
      deviceId: "abc",
      backgroundP90: -55,
      speechP50: -30,
    };
    expect(calibrationMatchesDevice(cal, "abc")).toBe(true);
    expect(calibrationMatchesDevice(cal, "other")).toBe(false);
  });
});
