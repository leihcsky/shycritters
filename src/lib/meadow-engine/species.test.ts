import { describe, expect, it } from "vitest";
import {
  MEADOW_SPECIES,
  SPECIES_ART_IDS,
  speciesIndexForCreatureId,
} from "./species";

describe("meadow species", () => {
  it("keeps eighteen species index-aligned with meadow.js", () => {
    expect(MEADOW_SPECIES).toHaveLength(18);
    expect(SPECIES_ART_IDS[0]).toBe("firefly_deer");
    expect(SPECIES_ART_IDS[3]).toBe("leaf_fox");
    expect(SPECIES_ART_IDS[17]).toBe("woodpecker");
    expect(speciesIndexForCreatureId("leaf-fox")).toBe(3);
    expect(speciesIndexForCreatureId("pond-frog")).toBe(2);
  });
});
