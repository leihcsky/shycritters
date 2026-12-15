import { describe, expect, it } from "vitest";
import { generateSimulatedSamples, VolumeSimulator } from "./simulate";

describe("volume simulator", () => {
  it("emits deterministic sustained-loud samples with fixed RNG", () => {
    const samples = generateSimulatedSamples(10, {
      pattern: "sustained-loud",
      random: () => 0.5,
    });
    expect(samples).toHaveLength(10);
    expect(samples.every((s) => s.relative >= 80)).toBe(true);
    expect(samples[0]?.t).toBe(0);
    expect(samples[1]?.t).toBe(100);
  });

  it("creates a single spike near the midpoint", () => {
    const samples = generateSimulatedSamples(5, {
      pattern: "spike",
      random: () => 0,
    });
    const peak = samples.reduce((max, s) => Math.max(max, s.relative), 0);
    expect(peak).toBeGreaterThanOrEqual(90);
  });

  it("supports manual override on the push simulator", () => {
    const sim = new VolumeSimulator({ pattern: "quiet", random: () => 0.5 });
    sim.setManualLevel(77);
    const sample = sim.tick();
    expect(sample.relative).toBe(77);
  });
});
