import { describe, expect, it } from "vitest";
import { clampDeltaMs } from "./clock";

describe("session clock", () => {
  it("clamps large wake deltas so background time is not backfilled", () => {
    expect(clampDeltaMs(5000)).toBe(250);
    expect(clampDeltaMs(16)).toBe(16);
    expect(clampDeltaMs(-10)).toBe(0);
  });
});
