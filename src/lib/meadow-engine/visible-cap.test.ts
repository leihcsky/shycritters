import { describe, expect, it } from "vitest";
import { latestVisibleMeadowInstances } from "./runtime";

describe("latestVisibleMeadowInstances", () => {
  it("keeps the newest instances when over the draw cap", () => {
    const instances = Array.from({ length: 12 }, (_, i) => ({
      instanceId: `id_${i}`,
      creatureId: "leaf-fox",
    }));
    const visible = latestVisibleMeadowInstances(instances, 5);
    expect(visible.map((v) => v.instanceId)).toEqual([
      "id_7",
      "id_8",
      "id_9",
      "id_10",
      "id_11",
    ]);
  });

  it("does not drop rewards when under the cap", () => {
    const instances = [
      { instanceId: "a", creatureId: "cloud-bunny" },
      { instanceId: "b", creatureId: "moss-dragon" },
    ];
    expect(latestVisibleMeadowInstances(instances, 40)).toHaveLength(2);
  });
});
