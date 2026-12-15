import { describe, expect, it } from "vitest";
import { DEFAULT_DEMO_CONFIG, isDemoIsolated } from "./index";

describe("demo-engine stub", () => {
  it("never requests the microphone and isolates progress", () => {
    expect(DEFAULT_DEMO_CONFIG.useMicrophone).toBe(false);
    expect(isDemoIsolated(DEFAULT_DEMO_CONFIG)).toBe(true);
  });
});
