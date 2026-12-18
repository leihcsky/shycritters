import { describe, expect, it } from "vitest";
import {
  buildPhase4AProgress,
  buildPhase4ASession,
  densityCount,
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

  it("parses six and density scenarios", () => {
    expect(parsePhase4AScenario("six")).toBe("six");
    expect(parsePhase4AScenario("d5")).toBe("d5");
    expect(parsePhase4AScenario("d60")).toBe("d60");
    expect(parsePhase4AScenario("d150")).toBe("d150");
    expect(parsePhase4AScenario("d7")).toBeNull();
    expect(densityCount("d40")).toBe(40);
    expect(densityCount("d150")).toBe(150);
    expect(densityCount("six")).toBeNull();
    expect(densityCount("many")).toBeNull();
  });

  it("seeds six forest creatures and dN residents", () => {
    const six = buildPhase4AProgress("six").habitats[0]?.residents ?? [];
    expect(six).toHaveLength(6);
    expect(new Set(six.map((r) => r.creatureId)).size).toBe(6);
    for (const scenario of [
      "d5",
      "d10",
      "d20",
      "d40",
      "d50",
      "d60",
      "d80",
      "d100",
      "d150",
    ] as const) {
      expect(buildPhase4AProgress(scenario).habitats[0]?.residents).toHaveLength(
        densityCount(scenario)!,
      );
    }
    const session = buildPhase4ASession("d20").session;
    expect(session.phase).toBe("running");
    expect(session.runningSubstate).toBe("quiet");
    expect(session.creatures).toHaveLength(20);
    expect(session.discoveryCount).toBe(20);
  });

  it("builds hatch reveal and noise session overlays", () => {
    const hatch = buildPhase4ASession("hatch");
    expect(hatch.session.egg?.revealState).toBe("revealing");
    const noise = buildPhase4ASession("noise");
    expect(noise.session.runningSubstate).toBe("loud");
    expect(noise.forceLoud).toBe(true);
  });
});
