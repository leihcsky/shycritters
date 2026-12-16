import { describe, expect, it } from "vitest";
import {
  buildPhase4AProgress,
  buildPhase4ASession,
  parsePhase4AScenario,
} from "./visual-review";

describe("phase 4A visual review fixtures", () => {
  it("parses known scenarios only", () => {
    expect(parsePhase4AScenario("empty")).toBe("empty");
    expect(parsePhase4AScenario("decor")).toBe("decor");
    expect(parsePhase4AScenario("nope")).toBeNull();
  });

  it("builds empty / many / fully-grown decor progress", () => {
    expect(
      buildPhase4AProgress("empty").habitats[0]?.residents,
    ).toHaveLength(0);
    expect(
      buildPhase4AProgress("many").habitats[0]?.residents.length,
    ).toBeGreaterThan(8);
    expect(
      buildPhase4AProgress("decor").habitats[0]?.unlockedDecorIds,
    ).toEqual(["rock", "grass", "berry-bush", "termite-mound"]);
  });

  it("builds hatch reveal and noise session overlays", () => {
    const hatch = buildPhase4ASession("hatch");
    expect(hatch.session.egg?.revealState).toBe("revealing");
    const noise = buildPhase4ASession("noise");
    expect(noise.session.runningSubstate).toBe("loud");
    expect(noise.forceLoud).toBe(true);
  });
});
