import { describe, expect, it } from "vitest";
import { meadowMaxVisibleForFrame } from "./display-density";

describe("meadowMaxVisibleForFrame", () => {
  it("keeps the hard cap on projector-sized frames", () => {
    expect(meadowMaxVisibleForFrame(1920, 1080)).toBe(40);
    expect(meadowMaxVisibleForFrame(1366, 768)).toBe(40);
  });

  it("reduces density on phone-sized portrait letterbox frames", () => {
    // 390×844 shell → ~390×219 scene frame
    expect(meadowMaxVisibleForFrame(390, 219)).toBe(10);
    expect(meadowMaxVisibleForFrame(360, 202)).toBe(10);
  });

  it("uses a mid cap on tablet landscape frames", () => {
    expect(meadowMaxVisibleForFrame(1024, 576)).toBe(22);
  });

  it("never exceeds the hard cap override", () => {
    expect(meadowMaxVisibleForFrame(1920, 1080, 8)).toBe(8);
  });
});
